/* Public site, inquiry, authentication and client-portal controllers. */
import type { Request, Response } from 'express';
import { allowedOrigins, env, supabaseAdmin, supabasePublic } from './config';
import { ApiError, assertDb, asyncHandler, hashIp, logger, normaliseEmail } from './http';
import type { InquiryInput } from './http';
import { adminWantsEmail, createSignedUrl, emailTemplates, notifyUser, recordAudit, sendEmail, uploadBuffer } from './services';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

/* ---------- from controllers/public.controller.ts ---------- */
export const listServices = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    'Could not load services',
  );
  res.json({ data });
});

export const getService = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const { data, error } = await supabaseAdmin
    .from('services')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load this service');
  if (!data) throw ApiError.notFound('That service does not exist');
  res.json({ data });
});

export const listPortfolio = asyncHandler(async (req: Request, res: Response) => {
  let query = supabaseAdmin
    .from('portfolio_projects')
    .select('id, slug, title, client_name, category, summary, cover_image_url, tech_stack, year, is_featured, live_url, github_url')
    .eq('is_published', true)
    .order('sort_order', { ascending: true });

  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  if (category && category !== 'all') query = query.eq('category', category);

  const featured = req.query.featured;
  if (featured === 'true') query = query.eq('is_featured', true);

  const data = assertDb(await query, 'Could not load the portfolio');
  res.json({ data });
});

export const getPortfolioProject = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const { data, error } = await supabaseAdmin
    .from('portfolio_projects')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load this project');
  if (!data) throw ApiError.notFound('That project does not exist');

  const { data: related } = await supabaseAdmin
    .from('portfolio_projects')
    .select('id, slug, title, category, summary, cover_image_url, tech_stack')
    .eq('is_published', true)
    .eq('category', data.category)
    .neq('id', data.id)
    .limit(3);

  res.json({ data, related: related ?? [] });
});

export const listTestimonials = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('testimonials')
      .select('id, client_name, role, company, quote, rating, avatar_url')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    'Could not load testimonials',
  );
  res.json({ data });
});

export const publicStats = asyncHandler(async (_req: Request, res: Response) => {
  const [projects, clients, services] = await Promise.all([
    supabaseAdmin.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
    supabaseAdmin.from('clients').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('services').select('id', { count: 'exact', head: true }).eq('is_active', true),
  ]);

  const portfolio = await supabaseAdmin
    .from('portfolio_projects')
    .select('id', { count: 'exact', head: true })
    .eq('is_published', true);

  res.json({
    data: {
      completedProjects: projects.count ?? 0,
      clients: clients.count ?? 0,
      services: services.count ?? 0,
      caseStudies: portfolio.count ?? 0,
    },
  });
});

export const submitContactMessage = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, phone, subject, message } = req.body as {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  };

  const { error } = await supabaseAdmin.from('contact_messages').insert({
    name,
    email,
    phone: phone ?? null,
    subject,
    message,
  });

  if (error) throw ApiError.internal('We could not save your message');

  const template = emailTemplates.contactMessage({ name, email, subject, message });
  const delivery = (await adminWantsEmail('contactMessage'))
    ? await sendEmail({
        to: env.ADMIN_EMAIL,
        subject: template.subject,
        html: template.html,
        replyTo: email,
      })
    : { sent: false, provider: 'preferences', reason: 'Contact-form emails are switched off' };

  await recordAudit({
    action: 'contact_message.created',
    entity: 'contact_messages',
    entityId: email,
    metadata: { subject },
    ip: hashIp(req.ip),
  });

  res.status(201).json({
    data: {
      received: true,
      emailDelivered: delivery.sent,
      note: delivery.sent
        ? 'Your message is with our team. We reply within one business day.'
        : 'Your message is saved. Email delivery is not configured on this deployment, so our team will see it in the dashboard.',
    },
  });
});

/* ---------- from controllers/inquiry.controller.ts ---------- */
const DUPLICATE_WINDOW_HOURS = 24;

function buildReference(): string {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  return `ATS-${stamp}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function formatBudget(input: InquiryInput): string | null {
  if (input.budgetMin == null && input.budgetMax == null) return null;
  const fmt = (value: number) =>
    new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);
  if (input.budgetMin != null && input.budgetMax != null) {
    return `${input.budgetCurrency} ${fmt(input.budgetMin)} - ${fmt(input.budgetMax)}`;
  }
  if (input.budgetMin != null) return `${input.budgetCurrency} ${fmt(input.budgetMin)}+`;
  return `Up to ${input.budgetCurrency} ${fmt(input.budgetMax as number)}`;
}

export const createInquiry = asyncHandler(async (req: Request, res: Response) => {
  const payload = req.body as InquiryInput;
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const email = normaliseEmail(payload.email);

  // 1. Duplicate guard: same email + same title inside the window.
  const since = new Date(Date.now() - DUPLICATE_WINDOW_HOURS * 3600 * 1000).toISOString();
  const { data: recent, error: recentError } = await supabaseAdmin
    .from('project_inquiries')
    .select('id, reference_id, title')
    .eq('email', email)
    .gte('created_at', since)
    .limit(20);

  if (recentError) {
    logger.error('Duplicate check failed', recentError.message);
    throw ApiError.internal('We could not process the request, please retry');
  }

  const duplicate = (recent ?? []).find(
    (row) => row.title.trim().toLowerCase() === payload.title.trim().toLowerCase(),
  );

  if (duplicate) {
    throw ApiError.conflict(
      `You already sent this request (${duplicate.reference_id}). We will reply by email shortly.`,
      { referenceId: duplicate.reference_id },
    );
  }

  // 2. Persist the inquiry with a collision-safe reference.
  let reference = buildReference();
  let inserted: { id: string; reference_id: string } | null = null;

  for (let attempt = 0; attempt < 4 && !inserted; attempt += 1) {
    const { data, error } = await supabaseAdmin
      .from('project_inquiries')
      .insert({
        reference_id: reference,
        full_name: payload.fullName,
        email,
        phone: payload.phone,
        country: payload.country,
        company_name: payload.companyName ?? null,
        category: payload.category,
        title: payload.title,
        description: payload.description,
        required_features: payload.requiredFeatures ?? null,
        preferred_technologies: payload.preferredTechnologies ?? null,
        reference_url: payload.referenceUrl ?? null,
        budget_min: payload.budgetMin ?? null,
        budget_max: payload.budgetMax ?? null,
        budget_currency: payload.budgetCurrency,
        deadline: payload.deadline ?? null,
        priority: payload.priority,
        status: 'new',
        ip_hash: hashIp(req.ip),
        user_agent: req.headers['user-agent']?.slice(0, 250) ?? null,
      })
      .select('id, reference_id')
      .single();

    if (error) {
      if (error.code === '23505') {
        reference = buildReference();
        continue;
      }
      logger.error('Inquiry insert failed', error.message);
      throw ApiError.internal('We could not save your request. Please try again.');
    }
    inserted = data;
  }

  if (!inserted) throw ApiError.internal('We could not create a reference for your request');

  // 3. Attachments (non-fatal: the inquiry is already saved).
  const attachmentRows: Array<Record<string, unknown>> = [];
  for (const file of files) {
    try {
      const stored = await uploadBuffer(file.buffer, file.originalname, file.mimetype, `inquiries/${inserted.id}`);
      attachmentRows.push({
        inquiry_id: inserted.id,
        file_name: stored.name,
        file_path: stored.path,
        file_size: stored.size,
        mime_type: stored.mimeType,
      });
    } catch (error) {
      logger.warn('Attachment upload failed for inquiry', {
        reference: inserted.reference_id,
        file: file.originalname,
        error: error instanceof Error ? error.message : error,
      });
    }
  }

  if (attachmentRows.length > 0) {
    const { error } = await supabaseAdmin.from('inquiry_attachments').insert(attachmentRows);
    if (error) logger.warn('Attachment rows not saved', error.message);
  }

  // 4. Notifications: admin email, client confirmation, admin in-app record.
  const siteUrl = allowedOrigins[0] ?? 'http://localhost:5173';
  const budget = formatBudget(payload);

  const adminTemplate = emailTemplates.adminNewInquiry({
    referenceId: inserted.reference_id,
    fullName: payload.fullName,
    email,
    phone: payload.phone,
    company: payload.companyName,
    category: payload.category,
    title: payload.title,
    description: payload.description,
    budget,
    deadline: payload.deadline ?? null,
    priority: payload.priority,
    attachments: attachmentRows.length,
  });

  const clientTemplate = emailTemplates.clientInquiryConfirmation({
    referenceId: inserted.reference_id,
    fullName: payload.fullName,
    title: payload.title,
    siteUrl,
  });

  const adminOptIn = await adminWantsEmail('newInquiry');

  const [adminMail, clientMail] = await Promise.all([
    adminOptIn
      ? sendEmail({
          to: env.ADMIN_EMAIL,
          subject: adminTemplate.subject,
          html: adminTemplate.html,
          replyTo: email,
        })
      : Promise.resolve({ sent: false, provider: 'preferences', reason: 'New-inquiry emails are switched off' }),
    sendEmail({ to: email, subject: clientTemplate.subject, html: clientTemplate.html }),
  ]);

  await recordAudit({
    action: 'inquiry.created',
    entity: 'project_inquiries',
    entityId: inserted.id,
    metadata: { reference: inserted.reference_id, category: payload.category },
    ip: hashIp(req.ip),
  });

  // If the sender already has an account, drop an in-app notification too.
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (profile) {
    await notifyUser({
      userId: profile.id,
      type: 'inquiry_received',
      title: `Request ${inserted.reference_id} received`,
      body: 'Our team is reviewing your project brief.',
      link: '/client',
    });
  }

  res.status(201).json({
    data: {
      referenceId: inserted.reference_id,
      id: inserted.id,
      attachmentsSaved: attachmentRows.length,
      notifications: {
        adminEmail: adminMail.sent,
        clientEmail: clientMail.sent,
        note: adminMail.sent
          ? 'Our team has been notified by email.'
          : 'Saved to our dashboard. Email delivery is not configured on this deployment.',
      },
    },
  });
});

export const lookupInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { reference, email } = req.body as { reference: string; email: string };

  const { data, error } = await supabaseAdmin
    .from('project_inquiries')
    .select('reference_id, title, category, status, created_at, priority, admin_notes')
    .eq('reference_id', reference.trim().toUpperCase())
    .eq('email', normaliseEmail(email))
    .maybeSingle();

  if (error) throw ApiError.internal('Lookup failed');
  if (!data) throw ApiError.notFound('No request matches that reference and email');

  res.json({
    data: {
      referenceId: data.reference_id,
      title: data.title,
      category: data.category,
      status: data.status,
      priority: data.priority,
      createdAt: data.created_at,
      note: data.status === 'new' ? 'Received - awaiting review' : undefined,
    },
  });
});

/* ---------- from controllers/auth.controller.ts ---------- */
interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  country: string;
  company?: string;
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as RegisterInput;
  const email = normaliseEmail(input.email);

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.fullName,
      phone: input.phone,
      country: input.country,
      company: input.company ?? '',
      account_type: 'client',
    },
  });

  if (createError || !created.user) {
    const message = createError?.message ?? 'Could not create the account';
    if (/already|exists|registered/i.test(message)) {
      throw ApiError.conflict('An account with this email already exists. Try signing in instead.');
    }
    logger.error('Registration failed', message);
    throw ApiError.badRequest('We could not create your account. Please check your details.');
  }

  const userId = created.user.id;

  // The auth trigger creates the profile and role; make sure the client record
  // and any missing rows exist before the first dashboard load.
  await supabaseAdmin.from('profiles').upsert(
    {
      id: userId,
      full_name: input.fullName,
      email,
      phone: input.phone,
      country: input.country,
      company: input.company ?? null,
    },
    { onConflict: 'id' },
  );

  await supabaseAdmin
    .from('user_roles')
    .upsert({ user_id: userId, role: 'client' }, { onConflict: 'user_id,role' });

  const { data: clientRow } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle();

  if (!clientRow) {
    await supabaseAdmin.from('clients').insert({
      profile_id: userId,
      company_name: input.company ?? null,
      country: input.country,
      status: 'active',
    });
  }

  // Sign in so the browser receives a real Supabase session.
  const { data: sessionData, error: signInError } = await supabasePublic.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (signInError || !sessionData.session) {
    logger.warn('Auto sign-in after registration failed', signInError?.message);
    res.status(201).json({
      data: { user: { id: userId, email }, session: null, requiresSignIn: true },
    });
    return;
  }

  await recordAudit({
    actorId: userId,
    actorEmail: email,
    action: 'auth.registered',
    entity: 'profiles',
    entityId: userId,
  });

  res.status(201).json({
    data: {
      user: { id: userId, email },
      session: {
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
        expires_at: sessionData.session.expires_at,
      },
      requiresSignIn: false,
    },
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();

  const { data: client } = auth.clientId
    ? await supabaseAdmin
        .from('clients')
        .select('id, company_name, billing_address, gstin, country, status, created_at')
        .eq('id', auth.clientId)
        .maybeSingle()
    : { data: null };

  const { count: unread } = await supabaseAdmin
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', auth.userId)
    .eq('is_read', false);

  res.json({
    data: {
      profile: auth.profile,
      roles: auth.roles,
      isAdmin: auth.roles.includes('admin') || auth.roles.includes('staff'),
      client,
      unreadNotifications: unread ?? 0,
    },
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();

  const { fullName, phone, country, company, billingAddress, gstin } = req.body as {
    fullName?: string;
    phone?: string;
    country?: string;
    company?: string;
    billingAddress?: string;
    gstin?: string;
  };

  const profilePatch: Record<string, unknown> = {};
  if (fullName !== undefined) profilePatch.full_name = fullName;
  if (phone !== undefined) profilePatch.phone = phone;
  if (country !== undefined) profilePatch.country = country;
  if (company !== undefined) profilePatch.company = company;

  if (Object.keys(profilePatch).length > 0) {
    const { error } = await supabaseAdmin.from('profiles').update(profilePatch).eq('id', auth.userId);
    if (error) throw ApiError.internal('Could not update your profile');
  }

  const clientPatch: Record<string, unknown> = {};
  if (company !== undefined) clientPatch.company_name = company;
  if (billingAddress !== undefined) clientPatch.billing_address = billingAddress;
  if (gstin !== undefined) clientPatch.gstin = gstin;
  if (country !== undefined) clientPatch.country = country;

  if (auth.clientId && Object.keys(clientPatch).length > 0) {
    const { error } = await supabaseAdmin.from('clients').update(clientPatch).eq('id', auth.clientId);
    if (error) throw ApiError.internal('Could not update your billing details');
  }

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'profile.updated',
    entity: 'profiles',
    entityId: auth.userId,
  });

  res.json({ data: { updated: true } });
});

const DEFAULT_PREFERENCES = {
  newInquiry: true,
  contactMessage: true,
  newMessage: true,
  payment: true,
};

const preferenceSchema = z.object({
  newInquiry: z.boolean().optional(),
  contactMessage: z.boolean().optional(),
  newMessage: z.boolean().optional(),
  payment: z.boolean().optional(),
});

export const getPreferences = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('notification_prefs')
    .eq('id', auth.userId)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load your notification settings');

  res.json({
    data: { ...DEFAULT_PREFERENCES, ...((data?.notification_prefs ?? {}) as Record<string, boolean>) },
  });
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();
  const patch = req.body as z.infer<typeof preferenceSchema>;

  const { data: current } = await supabaseAdmin
    .from('profiles')
    .select('notification_prefs')
    .eq('id', auth.userId)
    .maybeSingle();

  const merged = {
    ...DEFAULT_PREFERENCES,
    ...((current?.notification_prefs ?? {}) as Record<string, boolean>),
    ...patch,
  };

  const { error } = await supabaseAdmin
    .from('profiles')
    .update({ notification_prefs: merged })
    .eq('id', auth.userId);

  if (error) throw ApiError.internal('Could not save your notification settings');

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'notifications.updated',
    entity: 'profiles',
    entityId: auth.userId,
    metadata: merged,
  });

  res.json({ data: merged });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();
  const { password } = req.body as { password: string };

  const { error } = await supabaseAdmin.auth.admin.updateUserById(auth.userId, { password });
  if (error) throw ApiError.badRequest(error.message);

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'auth.password_changed',
    entity: 'profiles',
    entityId: auth.userId,
  });

  res.json({ data: { updated: true } });
});

export const requestPasswordReset = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };
  const siteUrl = allowedOrigins[0] ?? 'http://localhost:5173';

  // Supabase returns success for unknown addresses too, which is what we want:
  // the endpoint must not reveal whether an account exists.
  await supabasePublic.auth.resetPasswordForEmail(normaliseEmail(email), {
    redirectTo: `${siteUrl}/reset-password`,
  });

  res.json({
    data: {
      sent: true,
      message: 'If an account exists for that address, a reset link is on its way.',
    },
  });
});

/* ---------- from controllers/client.controller.ts ---------- */
function clientId(req: Request): string {
  const id = req.auth?.clientId;
  if (!id) throw ApiError.forbidden('No client account is linked to this user');
  return id;
}

export const dashboard = asyncHandler(async (req: Request, res: Response) => {
  const id = clientId(req);

  const [projects, invoices, quotations, notifications] = await Promise.all([
    supabaseAdmin
      .from('projects')
      .select('id, project_code, title, status, progress, deadline, updated_at')
      .eq('client_id', id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('invoices')
      .select('id, invoice_number, total, amount_paid, currency, status, due_date')
      .eq('client_id', id)
      .neq('status', 'draft'),
    supabaseAdmin
      .from('quotations')
      .select('id, quote_number, total, currency, status, valid_until')
      .eq('client_id', id)
      .neq('status', 'draft'),
    supabaseAdmin
      .from('notifications')
      .select('id, type, title, body, link, is_read, created_at')
      .eq('user_id', req.auth!.userId)
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const invoiceRows = invoices.data ?? [];
  const outstanding = invoiceRows
    .filter((invoice) => invoice.status !== 'paid' && invoice.status !== 'void')
    .reduce((sum, invoice) => sum + Number(invoice.total) - Number(invoice.amount_paid), 0);

  res.json({
    data: {
      projects: projects.data ?? [],
      invoices: invoiceRows,
      quotations: quotations.data ?? [],
      notifications: notifications.data ?? [],
      summary: {
        activeProjects: (projects.data ?? []).filter((p) => !['completed', 'cancelled'].includes(p.status))
          .length,
        completedProjects: (projects.data ?? []).filter((p) => p.status === 'completed').length,
        outstandingAmount: outstanding,
        pendingQuotations: (quotations.data ?? []).filter((q) => q.status === 'sent').length,
      },
    },
  });
});

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('projects')
      .select('id, project_code, title, description, category, status, progress, start_date, deadline, budget, currency, staging_url, updated_at')
      .eq('client_id', clientId(req))
      .order('created_at', { ascending: false }),
    'Could not load your projects',
  );
  res.json({ data });
});

export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const id = clientId(req);
  const { id: projectId } = req.params;

  const { data: project, error } = await supabaseAdmin
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .eq('client_id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load this project');
  if (!project) throw ApiError.notFound('Project not found');

  const [milestones, updates, files] = await Promise.all([
    supabaseAdmin
      .from('project_milestones')
      .select('id, title, description, due_date, status, amount, completed_at, sort_order')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('project_updates')
      .select('id, title, body, progress_snapshot, created_at')
      .eq('project_id', projectId)
      .eq('is_client_visible', true)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('project_files')
      .select('id, file_name, file_path, file_size, mime_type, created_at')
      .eq('project_id', projectId)
      .eq('is_client_visible', true)
      .order('created_at', { ascending: false }),
  ]);

  const filesWithUrls = await Promise.all(
    (files.data ?? []).map(async (file) => ({
      ...file,
      url: await createSignedUrl(file.file_path),
    })),
  );

  res.json({
    data: {
      project,
      milestones: milestones.data ?? [],
      updates: updates.data ?? [],
      files: filesWithUrls,
    },
  });
});

export const listInvoices = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('invoices')
      .select('id, invoice_number, items, subtotal, tax_rate, total, amount_paid, currency, status, issued_at, due_date, project_id, notes')
      .eq('client_id', clientId(req))
      .neq('status', 'draft')
      .order('created_at', { ascending: false }),
    'Could not load your invoices',
  );
  res.json({ data });
});

export const listQuotations = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('quotations')
      .select('id, quote_number, title, items, subtotal, tax_rate, total, currency, status, valid_until, notes, created_at')
      .eq('client_id', clientId(req))
      .neq('status', 'draft')
      .order('created_at', { ascending: false }),
    'Could not load your quotations',
  );
  res.json({ data });
});

export const listPayments = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('payments')
      .select('id, invoice_id, amount, currency, method, status, provider_payment_id, created_at, verified_at')
      .eq('client_id', clientId(req))
      .order('created_at', { ascending: false }),
    'Could not load your payments',
  );
  res.json({ data });
});

export const listConversations = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('conversations')
      .select('id, subject, project_id, status, last_message_at, created_at, projects(title)')
      .eq('client_id', clientId(req))
      .order('last_message_at', { ascending: false }),
    'Could not load your messages',
  );
  res.json({ data });
});

export const getConversation = asyncHandler(async (req: Request, res: Response) => {
  const id = clientId(req);
  const { id: conversationId } = req.params;

  const { data: conversation, error } = await supabaseAdmin
    .from('conversations')
    .select('id, subject, project_id, status, last_message_at')
    .eq('id', conversationId)
    .eq('client_id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load this conversation');
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const { data: messages } = await supabaseAdmin
    .from('messages')
    .select('id, sender_id, sender_role, body, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  // Mark admin messages as read for this client.
  await supabaseAdmin
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('sender_role', 'admin')
    .is('read_at', null);

  res.json({ data: { conversation, messages: messages ?? [] } });
});

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth!;
  const id = clientId(req);
  const { id: conversationId } = req.params;
  const { body } = req.body as { body: string };

  const { data: conversation } = await supabaseAdmin
    .from('conversations')
    .select('id, subject, client_id, project_id')
    .eq('id', conversationId)
    .eq('client_id', id)
    .maybeSingle();

  if (!conversation) throw ApiError.notFound('Conversation not found');

  const { data: message, error } = await supabaseAdmin
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: auth.userId,
      sender_role: 'client',
      body,
    })
    .select('id, sender_id, sender_role, body, created_at')
    .single();

  if (error) throw ApiError.internal('Your message was not saved');

  const projectTitle = conversation.subject;
  const template = emailTemplates.newMessage({
    from: auth.profile.full_name || auth.email,
    projectTitle,
    preview: body.slice(0, 160),
    siteUrl: env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173',
  });

  void sendEmail({ to: env.ADMIN_EMAIL, subject: template.subject, html: template.html });

  res.status(201).json({ data: message });
});

export const createConversation = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth!;
  const id = clientId(req);
  const { subject, projectId, message } = req.body as {
    subject: string;
    projectId?: string;
    message: string;
  };

  if (projectId) {
    const { data: project } = await supabaseAdmin
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('client_id', id)
      .maybeSingle();
    if (!project) throw ApiError.forbidden('That project is not linked to your account');
  }

  const { data: conversation, error } = await supabaseAdmin
    .from('conversations')
    .insert({ client_id: id, project_id: projectId ?? null, subject })
    .select('id, subject, status, last_message_at')
    .single();

  if (error) throw ApiError.internal('Could not start the conversation');

  await supabaseAdmin.from('messages').insert({
    conversation_id: conversation.id,
    sender_id: auth.userId,
    sender_role: 'client',
    body: message,
  });

  const template = emailTemplates.newMessage({
    from: auth.profile.full_name || auth.email,
    projectTitle: subject,
    preview: message.slice(0, 160),
    siteUrl: env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173',
  });
  void sendEmail({ to: env.ADMIN_EMAIL, subject: template.subject, html: template.html });

  res.status(201).json({ data: conversation });
});

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('notifications')
      .select('id, type, title, body, link, is_read, created_at')
      .eq('user_id', req.auth!.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    'Could not load notifications',
  );
  res.json({ data });
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', req.auth!.userId);

  if (error) throw ApiError.internal('Could not update the notification');
  res.json({ data: { updated: true } });
});

export const requestSupport = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth!;
  const id = clientId(req);
  const { subject, message } = req.body as { subject: string; message: string };

  const { data: conversation, error } = await supabaseAdmin
    .from('conversations')
    .insert({ client_id: id, subject: `Support: ${subject}`, status: 'open' })
    .select('id, subject, status, last_message_at')
    .single();

  if (error) throw ApiError.internal('Could not open a support request');

  await supabaseAdmin.from('messages').insert({
    conversation_id: conversation.id,
    sender_id: auth.userId,
    sender_role: 'client',
    body: message,
  });

  const template = emailTemplates.newMessage({
    from: `${auth.profile.full_name || auth.email} (support)`,
    projectTitle: subject,
    preview: message.slice(0, 160),
    siteUrl: env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173',
  });
  const delivery = await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: template.subject,
    html: template.html,
  });

  if (!delivery.sent) logger.warn('Support request email not delivered', delivery.reason);

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'support.requested',
    entity: 'conversations',
    entityId: conversation.id,
  });

  await notifyUser({
    userId: auth.userId,
    type: 'support_opened',
    title: 'Support request opened',
    body: 'Our team will reply inside the messages area.',
    link: '/client/messages',
  });

  res.status(201).json({ data: { conversation, emailDelivered: delivery.sent } });
});

