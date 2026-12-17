/* Admin controllers: dashboard, clients, inquiries, projects, finance,
   website content and payment verification. */
import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { env, paymentsEnabled, supabaseAdmin, supabasePublic } from './config';
import { ApiError, assertDb, asyncHandler, getPagination, logger, normaliseEmail, toPaise } from './http';
import { createOrder, emailTemplates, fetchPayment, notifyUser, recordAudit, sendEmail, uploadBuffer, verifyPaymentSignature, verifyWebhookSignature } from './services';

/* ---------- from controllers/admin.controller.ts ---------- */
const siteUrlAdmin = () => env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173';

/* -------------------------------------------------------------------------- */
/* Overview                                                                   */
/* -------------------------------------------------------------------------- */

export const stats = asyncHandler(async (_req: Request, res: Response) => {
  const [clients, inquiries, newInquiries, activeProjects, completedProjects, invoices, payments] =
    await Promise.all([
      supabaseAdmin.from('clients').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('project_inquiries').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('project_inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
      supabaseAdmin
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .in('status', ['planning', 'in_progress', 'review']),
      supabaseAdmin.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
      supabaseAdmin.from('invoices').select('total, amount_paid, status, currency'),
      supabaseAdmin.from('payments').select('amount, status, created_at').eq('status', 'paid'),
    ]);

  const invoiceRows = invoices.data ?? [];
  const paymentRows = payments.data ?? [];

  const outstanding = invoiceRows
    .filter((invoice) => !['paid', 'void', 'draft'].includes(invoice.status))
    .reduce((sum, invoice) => sum + Number(invoice.total) - Number(invoice.amount_paid), 0);

  const revenue = paymentRows.reduce((sum, payment) => sum + Number(payment.amount), 0);

  // Revenue for the last 6 months, oldest first.
  const monthly: Array<{ month: string; total: number }> = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const total = paymentRows
      .filter((payment) => String(payment.created_at).slice(0, 7) === key)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    monthly.push({ month: key, total });
  }

  const { data: recentInquiries } = await supabaseAdmin
    .from('project_inquiries')
    .select('id, reference_id, full_name, title, category, status, priority, created_at')
    .order('created_at', { ascending: false })
    .limit(6);

  res.json({
    data: {
      totals: {
        clients: clients.count ?? 0,
        inquiries: inquiries.count ?? 0,
        newInquiries: newInquiries.count ?? 0,
        activeProjects: activeProjects.count ?? 0,
        completedProjects: completedProjects.count ?? 0,
        outstandingAmount: outstanding,
        revenue,
      },
      revenueByMonth: monthly,
      recentInquiries: recentInquiries ?? [],
    },
  });
});

/* -------------------------------------------------------------------------- */
/* Clients                                                                    */
/* -------------------------------------------------------------------------- */

export const listClients = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  let query = supabaseAdmin
    .from('clients')
    .select(
      'id, company_name, country, status, created_at, profiles!inner(id, full_name, email, phone)',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search) {
    query = query.or(`company_name.ilike.%${search}%,profiles.full_name.ilike.%${search}%,profiles.email.ilike.%${search}%`);
  }

  const { data, error, count } = await query;
  if (error) throw ApiError.internal(`Could not load clients: ${error.message}`);

  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

export const getClient = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: client, error } = await supabaseAdmin
    .from('clients')
    .select('*, profiles(id, full_name, email, phone, country, company, created_at)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the client');
  if (!client) throw ApiError.notFound('Client not found');

  const [projects, invoices, inquiries] = await Promise.all([
    supabaseAdmin
      .from('projects')
      .select('id, project_code, title, status, progress, deadline, budget, currency')
      .eq('client_id', id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('invoices')
      .select('id, invoice_number, total, amount_paid, status, due_date')
      .eq('client_id', id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('project_inquiries')
      .select('id, reference_id, title, status, created_at')
      .eq('client_id', id)
      .order('created_at', { ascending: false }),
  ]);

  res.json({
    data: {
      client,
      projects: projects.data ?? [],
      invoices: invoices.data ?? [],
      inquiries: inquiries.data ?? [],
    },
  });
});

export const updateClient = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const body = req.body as Record<string, string | undefined>;

  const patch: Record<string, unknown> = {};
  if (body.companyName !== undefined) patch.company_name = body.companyName;
  if (body.billingAddress !== undefined) patch.billing_address = body.billingAddress;
  if (body.gstin !== undefined) patch.gstin = body.gstin;
  if (body.country !== undefined) patch.country = body.country;
  if (body.status !== undefined) patch.status = body.status;
  if (body.notes !== undefined) patch.notes = body.notes;

  if (Object.keys(patch).length === 0) throw ApiError.badRequest('Nothing to update');

  const { error } = await supabaseAdmin.from('clients').update(patch).eq('id', id);
  if (error) throw ApiError.internal('Could not update the client');

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'client.updated',
    entity: 'clients',
    entityId: id,
    metadata: patch,
  });

  res.json({ data: { updated: true } });
});

/* -------------------------------------------------------------------------- */
/* Inquiries                                                                  */
/* -------------------------------------------------------------------------- */

export const listInquiries = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  let query = supabaseAdmin
    .from('project_inquiries')
    .select('id, reference_id, full_name, email, company_name, category, title, priority, status, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status && status !== 'all') query = query.eq('status', status);
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,email.ilike.%${search}%,title.ilike.%${search}%,reference_id.ilike.%${search}%`,
    );
  }

  const { data, error, count } = await query;
  if (error) throw ApiError.internal(`Could not load inquiries: ${error.message}`);

  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

export const getInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: inquiry, error } = await supabaseAdmin
    .from('project_inquiries')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the inquiry');
  if (!inquiry) throw ApiError.notFound('Inquiry not found');

  const [attachments, quotations, projects] = await Promise.all([
    supabaseAdmin
      .from('inquiry_attachments')
      .select('id, file_name, file_path, file_size, mime_type')
      .eq('inquiry_id', id),
    supabaseAdmin.from('quotations').select('id, quote_number, total, status').eq('inquiry_id', id),
    supabaseAdmin.from('projects').select('id, project_code, title, status').eq('inquiry_id', id),
  ]);

  res.json({
    data: {
      inquiry,
      attachments: attachments.data ?? [],
      quotations: quotations.data ?? [],
      projects: projects.data ?? [],
    },
  });
});

export const updateInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, adminNotes } = req.body as { status?: string; adminNotes?: string };

  const patch: Record<string, unknown> = {};
  if (status) patch.status = status;
  if (adminNotes !== undefined) patch.admin_notes = adminNotes;

  if (Object.keys(patch).length === 0) throw ApiError.badRequest('Nothing to update');

  const { data: inquiry, error } = await supabaseAdmin
    .from('project_inquiries')
    .update(patch)
    .eq('id', id)
    .select('id, reference_id, full_name, email, title, status')
    .single();

  if (error) throw ApiError.internal('Could not update the inquiry');

  if (status) {
    const template = emailTemplates.inquiryStatusChanged({
      referenceId: inquiry.reference_id,
      fullName: inquiry.full_name,
      title: inquiry.title,
      status,
      siteUrl: siteUrlAdmin(),
    });
    void sendEmail({ to: inquiry.email, subject: template.subject, html: template.html });
  }

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'inquiry.updated',
    entity: 'project_inquiries',
    entityId: id,
    metadata: patch,
  });

  res.json({ data: inquiry });
});

export const acceptInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { projectTitle, budget, deadline, createClientAccount } = req.body as {
    projectTitle?: string;
    budget?: number;
    deadline?: string;
    createClientAccount: boolean;
  };

  const { data: inquiry, error } = await supabaseAdmin
    .from('project_inquiries')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the inquiry');
  if (!inquiry) throw ApiError.notFound('Inquiry not found');
  if (inquiry.status === 'converted') throw ApiError.conflict('This inquiry already has a project');

  const email = normaliseEmail(inquiry.email);
  let accountCreated = false;

  // 1. Resolve (or create) the client record.
  const { data: existingProfile } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email')
    .eq('email', email)
    .maybeSingle();

  let profileId = existingProfile?.id ?? null;

  if (!profileId && createClientAccount) {
    const temporaryPassword = `${randomBytes(18).toString('base64url')}Aa1`;
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        full_name: inquiry.full_name,
        phone: inquiry.phone,
        country: inquiry.country,
        company: inquiry.company_name ?? '',
        account_type: 'client',
      },
    });

    if (createError || !created.user) {
      logger.warn('Could not create the client account', createError?.message);
    } else {
      profileId = created.user.id;
      accountCreated = true;
      // The user sets their own password through the reset link.
      void supabasePublic.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrlAdmin()}/reset-password`,
      });
    }
  }

  let clientId = inquiry.client_id as string | null;

  if (!clientId && profileId) {
    const { data: existingClient } = await supabaseAdmin
      .from('clients')
      .select('id')
      .eq('profile_id', profileId)
      .maybeSingle();

    if (existingClient) {
      clientId = existingClient.id;
    } else {
      const { data: newClient, error: clientError } = await supabaseAdmin
        .from('clients')
        .insert({
          profile_id: profileId,
          company_name: inquiry.company_name,
          country: inquiry.country,
          status: 'active',
          notes: `Created from inquiry ${inquiry.reference_id}`,
        })
        .select('id')
        .single();
      if (clientError || !newClient) throw ApiError.internal('Could not create the client record');
      clientId = newClient.id;
    }
  }

  if (!clientId) {
    throw ApiError.badRequest(
      'No client account could be linked. Create the account first or link the inquiry manually.',
    );
  }

  // 2. Project code from the database sequence.
  const { data: codeData } = await supabaseAdmin.rpc('next_project_code');
  const projectCode = typeof codeData === 'string' ? codeData : `PRJ-${Date.now().toString().slice(-6)}`;

  const { data: project, error: projectError } = await supabaseAdmin
    .from('projects')
    .insert({
      project_code: projectCode,
      client_id: clientId,
      inquiry_id: inquiry.id,
      title: projectTitle ?? inquiry.title,
      description: inquiry.description,
      category: inquiry.category,
      status: 'planning',
      progress: 0,
      start_date: new Date().toISOString().slice(0, 10),
      deadline: deadline ?? inquiry.deadline,
      budget: budget ?? inquiry.budget_max ?? inquiry.budget_min,
      currency: inquiry.budget_currency,
    })
    .select('*')
    .single();

  if (projectError || !project) throw ApiError.internal('Could not create the project');

  // 3. Kick off the conversation with a welcome message.
  const { data: conversation } = await supabaseAdmin
    .from('conversations')
    .insert({
      client_id: clientId,
      project_id: project.id,
      subject: `Kickoff - ${project.title}`,
    })
    .select('id')
    .single();

  if (conversation) {
    await supabaseAdmin.from('messages').insert({
      conversation_id: conversation.id,
      sender_id: req.auth!.userId,
      sender_role: 'admin',
      body: `Welcome aboard. Project ${projectCode} is created and our team will share the plan here shortly.`,
    });
  }

  await supabaseAdmin
    .from('project_inquiries')
    .update({ status: 'converted', client_id: clientId })
    .eq('id', inquiry.id);

  if (profileId) {
    await notifyUser({
      userId: profileId,
      type: 'project_created',
      title: `Project ${projectCode} created`,
      body: `Your project "${project.title}" is now in our pipeline.`,
      link: '/client/projects',
    });
  }

  const template = emailTemplates.inquiryStatusChanged({
    referenceId: inquiry.reference_id,
    fullName: inquiry.full_name,
    title: inquiry.title,
    status: 'accepted',
    siteUrl: siteUrlAdmin(),
  });
  void sendEmail({ to: inquiry.email, subject: template.subject, html: template.html });

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'inquiry.accepted',
    entity: 'project_inquiries',
    entityId: inquiry.id,
    metadata: { projectId: project.id, projectCode, accountCreated },
  });

  res.status(201).json({ data: { project, accountCreated } });
});

/* -------------------------------------------------------------------------- */
/* Projects                                                                   */
/* -------------------------------------------------------------------------- */

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  let query = supabaseAdmin
    .from('projects')
    .select(
      'id, project_code, title, status, progress, deadline, budget, currency, client_id, created_at, clients(id, company_name, profiles(full_name, email))',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status && status !== 'all') query = query.eq('status', status);
  if (search) query = query.or(`title.ilike.%${search}%,project_code.ilike.%${search}%`);

  const { data, error, count } = await query;
  if (error) throw ApiError.internal(`Could not load projects: ${error.message}`);

  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: project, error } = await supabaseAdmin
    .from('projects')
    .select('*, clients(id, company_name, profiles(full_name, email, phone))')
    .eq('id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the project');
  if (!project) throw ApiError.notFound('Project not found');

  const [milestones, updates, files, invoices] = await Promise.all([
    supabaseAdmin
      .from('project_milestones')
      .select('*')
      .eq('project_id', id)
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('project_updates')
      .select('*')
      .eq('project_id', id)
      .order('created_at', { ascending: false }),
    supabaseAdmin.from('project_files').select('*').eq('project_id', id),
    supabaseAdmin
      .from('invoices')
      .select('id, invoice_number, total, amount_paid, status')
      .eq('project_id', id),
  ]);

  res.json({
    data: {
      project,
      milestones: milestones.data ?? [],
      updates: updates.data ?? [],
      files: files.data ?? [],
      invoices: invoices.data ?? [],
    },
  });
});

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;

  const { data: clientRow } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('id', String(body.clientId))
    .maybeSingle();
  if (!clientRow) throw ApiError.badRequest('That client does not exist');

  const { data: codeData } = await supabaseAdmin.rpc('next_project_code');
  const projectCode = typeof codeData === 'string' ? codeData : `PRJ-${Date.now().toString().slice(-6)}`;

  const { data, error } = await supabaseAdmin
    .from('projects')
    .insert({
      project_code: projectCode,
      client_id: body.clientId,
      title: body.title,
      description: body.description ?? '',
      category: body.category,
      status: body.status ?? 'planning',
      progress: body.progress ?? 0,
      start_date: body.startDate ?? null,
      deadline: body.deadline ?? null,
      budget: body.budget ?? null,
      currency: body.currency ?? 'INR',
      repository_url: body.repositoryUrl ?? null,
      staging_url: body.stagingUrl ?? null,
    })
    .select('*')
    .single();

  if (error || !data) throw ApiError.internal('Could not create the project');

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'project.created',
    entity: 'projects',
    entityId: data.id,
    metadata: { projectCode },
  });

  res.status(201).json({ data });
});

export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const body = req.body as Record<string, unknown>;

  const patch: Record<string, unknown> = {};
  const map: Record<string, string> = {
    title: 'title',
    description: 'description',
    category: 'category',
    status: 'status',
    progress: 'progress',
    startDate: 'start_date',
    deadline: 'deadline',
    budget: 'budget',
    currency: 'currency',
    repositoryUrl: 'repository_url',
    stagingUrl: 'staging_url',
  };
  for (const [key, column] of Object.entries(map)) {
    if (body[key] !== undefined) patch[column] = body[key];
  }

  if (Object.keys(patch).length === 0) throw ApiError.badRequest('Nothing to update');

  const { data, error } = await supabaseAdmin
    .from('projects')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not update the project');

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'project.updated',
    entity: 'projects',
    entityId: id,
    metadata: patch,
  });

  res.json({ data });
});

/* -------------------------------------------------------------------------- */
/* Milestones, updates, files                                                 */
/* -------------------------------------------------------------------------- */

async function assertProjectAccess(projectId: string) {
  const { data } = await supabaseAdmin
    .from('projects')
    .select('id, client_id, title, clients(profiles(id, email, full_name))')
    .eq('id', projectId)
    .maybeSingle();
  if (!data) throw ApiError.notFound('Project not found');
  return data;
}

export const createMilestone = asyncHandler(async (req: Request, res: Response) => {
  const { id: projectId } = req.params;
  await assertProjectAccess(projectId);
  const body = req.body as Record<string, unknown>;

  const { data, error } = await supabaseAdmin
    .from('project_milestones')
    .insert({
      project_id: projectId,
      title: body.title,
      description: body.description ?? null,
      due_date: body.dueDate ?? null,
      status: body.status ?? 'pending',
      amount: body.amount ?? null,
      sort_order: body.sortOrder ?? 0,
    })
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not create the milestone');
  res.status(201).json({ data });
});

export const updateMilestone = asyncHandler(async (req: Request, res: Response) => {
  const { id: projectId, milestoneId } = req.params;
  const body = req.body as Record<string, unknown>;

  const patch: Record<string, unknown> = {};
  if (body.title !== undefined) patch.title = body.title;
  if (body.description !== undefined) patch.description = body.description;
  if (body.dueDate !== undefined) patch.due_date = body.dueDate;
  if (body.status !== undefined) patch.status = body.status;
  if (body.amount !== undefined) patch.amount = body.amount;
  if (body.sortOrder !== undefined) patch.sort_order = body.sortOrder;

  if (Object.keys(patch).length === 0) throw ApiError.badRequest('Nothing to update');

  const { data, error } = await supabaseAdmin
    .from('project_milestones')
    .update(patch)
    .eq('id', milestoneId)
    .eq('project_id', projectId)
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not update the milestone');

  if (patch.status === 'completed') {
    const project = await assertProjectAccess(projectId);
    const clientProfile = (project.clients as { profiles?: { id: string; email: string } } | null)?.profiles;
    if (clientProfile) {
      await notifyUser({
        userId: clientProfile.id,
        type: 'milestone_completed',
        title: `Milestone completed: ${data.title}`,
        body: `Progress update on ${project.title}.`,
        link: '/client/projects',
      });
      const template = emailTemplates.milestoneCompleted({
        projectTitle: project.title,
        milestoneTitle: data.title,
        siteUrl: siteUrlAdmin(),
      });
      void sendEmail({ to: clientProfile.email, subject: template.subject, html: template.html });
    }
  }

  res.json({ data });
});

export const deleteMilestone = asyncHandler(async (req: Request, res: Response) => {
  const { id: projectId, milestoneId } = req.params;
  const { error } = await supabaseAdmin
    .from('project_milestones')
    .delete()
    .eq('id', milestoneId)
    .eq('project_id', projectId);
  if (error) throw ApiError.internal('Could not delete the milestone');
  res.json({ data: { deleted: true } });
});

export const createProjectUpdate = asyncHandler(async (req: Request, res: Response) => {
  const { id: projectId } = req.params;
  const project = await assertProjectAccess(projectId);
  const body = req.body as {
    title: string;
    body: string;
    progressSnapshot?: number;
    isClientVisible: boolean;
  };

  const { data, error } = await supabaseAdmin
    .from('project_updates')
    .insert({
      project_id: projectId,
      title: body.title,
      body: body.body,
      progress_snapshot: body.progressSnapshot ?? null,
      is_client_visible: body.isClientVisible,
      created_by: req.auth!.userId,
    })
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not publish the update');

  if (body.progressSnapshot !== undefined) {
    await supabaseAdmin.from('projects').update({ progress: body.progressSnapshot }).eq('id', projectId);
  }

  const clientProfile = (project.clients as { profiles?: { id: string } } | null)?.profiles;
  if (body.isClientVisible && clientProfile) {
    await notifyUser({
      userId: clientProfile.id,
      type: 'project_update',
      title: body.title,
      body: `New update on ${project.title}.`,
      link: '/client/projects',
    });
  }

  res.status(201).json({ data });
});

export const uploadProjectFile = asyncHandler(async (req: Request, res: Response) => {
  const { id: projectId } = req.params;
  await assertProjectAccess(projectId);

  const file = (req.file as Express.Multer.File | undefined) ?? undefined;
  if (!file) throw ApiError.badRequest('Attach a file to upload');

  const stored = await uploadBuffer(file.buffer, file.originalname, file.mimetype, `projects/${projectId}`);

  const { data, error } = await supabaseAdmin
    .from('project_files')
    .insert({
      project_id: projectId,
      file_name: stored.name,
      file_path: stored.path,
      file_size: stored.size,
      mime_type: stored.mimeType,
      uploaded_by: req.auth!.userId,
      is_client_visible: req.body.isClientVisible !== 'false',
    })
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not save the file record');
  res.status(201).json({ data });
});

/* -------------------------------------------------------------------------- */
/* Admin-side conversations                                                   */
/* -------------------------------------------------------------------------- */

export const listConversations = asyncHandler(async (req: Request, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .select('id, subject, status, last_message_at, client_id, project_id, clients(company_name, profiles(full_name, email))')
    .order('last_message_at', { ascending: false })
    .limit(50);

  if (error) throw ApiError.internal('Could not load conversations');
  res.json({ data: data ?? [] });
});

export const getConversation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const { data: conversation, error } = await supabaseAdmin
    .from('conversations')
    .select('id, subject, status, client_id, project_id, last_message_at')
    .eq('id', id)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the conversation');
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const { data: messages } = await supabaseAdmin
    .from('messages')
    .select('id, sender_id, sender_role, body, created_at')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true });

  res.json({ data: { conversation, messages: messages ?? [] } });
});

export const replyToConversation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { body } = req.body as { body: string };

  const { data: conversation } = await supabaseAdmin
    .from('conversations')
    .select('id, client_id, subject')
    .eq('id', id)
    .maybeSingle();
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const { data: message, error } = await supabaseAdmin
    .from('messages')
    .insert({
      conversation_id: id,
      sender_id: req.auth!.userId,
      sender_role: 'admin',
      body,
    })
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not send the reply');

  const { data: clientProfile } = await supabaseAdmin
    .from('clients')
    .select('profiles(id, email)')
    .eq('id', conversation.client_id)
    .maybeSingle();

  const profile = (clientProfile as { profiles?: { id: string; email: string } } | null)?.profiles;
  if (profile) {
    await notifyUser({
      userId: profile.id,
      type: 'message',
      title: 'New message from our team',
      body: body.slice(0, 120),
      link: '/client/messages',
    });
    const template = emailTemplates.newMessage({
      from: 'Abhishek Tech Solutions',
      projectTitle: conversation.subject,
      preview: body.slice(0, 160),
      siteUrl: siteUrlAdmin(),
    });
    void sendEmail({ to: profile.email, subject: template.subject, html: template.html });
  }

  res.status(201).json({ data: message });
});

/* -------------------------------------------------------------------------- */
/* Contact messages + audit trail                                             */
/* -------------------------------------------------------------------------- */

export const listContactMessages = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100),
    'Could not load contact messages',
  );
  res.json({ data });
});

export const listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const { data, error, count } = await supabaseAdmin
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw ApiError.internal('Could not load audit logs');
  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

/* ---------- from controllers/finance.controller.ts ---------- */
interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeTotals(items: LineItem[], taxRate: number) {
  const subtotal = round2(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
  const tax = round2((subtotal * taxRate) / 100);
  return { subtotal, total: round2(subtotal + tax) };
}

const siteUrlFinance = () => env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173';

interface ClientContact {
  id: string;
  companyName: string | null;
  profile: { id: string; full_name: string; email: string } | null;
}

async function clientContact(clientId: string): Promise<ClientContact> {
  const { data: client, error } = await supabaseAdmin
    .from('clients')
    .select('id, company_name, profile_id')
    .eq('id', clientId)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the client');
  if (!client) throw ApiError.badRequest('Client not found');

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email')
    .eq('id', client.profile_id)
    .maybeSingle();

  return { id: client.id, companyName: client.company_name, profile: profile ?? null };
}

/* -------------------------------------------------------------------------- */
/* Quotations                                                                 */
/* -------------------------------------------------------------------------- */

export const listQuotations = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const { data, error, count } = await supabaseAdmin
    .from('quotations')
    .select('*, clients(id, company_name, profiles(full_name, email))', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw ApiError.internal('Could not load quotations');
  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

export const createQuotation = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    clientId: string;
    inquiryId?: string;
    projectId?: string;
    title: string;
    items: LineItem[];
    taxRate: number;
    currency: string;
    validUntil?: string;
    notes?: string;
    status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  };

  await clientContact(body.clientId);
  const { subtotal, total } = computeTotals(body.items, body.taxRate);

  const { data: numberData } = await supabaseAdmin.rpc('next_quote_number');
  const quoteNumber =
    typeof numberData === 'string' ? numberData : `QT-${Date.now().toString().slice(-6)}`;

  const { data, error } = await supabaseAdmin
    .from('quotations')
    .insert({
      quote_number: quoteNumber,
      client_id: body.clientId,
      inquiry_id: body.inquiryId ?? null,
      project_id: body.projectId ?? null,
      title: body.title,
      items: body.items,
      subtotal,
      tax_rate: body.taxRate,
      total,
      currency: body.currency,
      valid_until: body.validUntil ?? null,
      notes: body.notes ?? null,
      status: body.status,
    })
    .select('*')
    .single();

  if (error || !data) throw ApiError.internal('Could not create the quotation');

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'quotation.created',
    entity: 'quotations',
    entityId: data.id,
    metadata: { quoteNumber, total },
  });

  res.status(201).json({ data });
});

export const updateQuotationStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body as { status: string };

  const { data, error } = await supabaseAdmin
    .from('quotations')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not update the quotation');
  res.json({ data });
});

/* -------------------------------------------------------------------------- */
/* Invoices                                                                   */
/* -------------------------------------------------------------------------- */

export const listInvoices = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const status = typeof req.query.status === 'string' ? req.query.status : '';

  let query = supabaseAdmin
    .from('invoices')
    .select('*, clients(id, company_name, profiles(full_name, email))', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status && status !== 'all') query = query.eq('status', status);

  const { data, error, count } = await query;
  if (error) throw ApiError.internal('Could not load invoices');
  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

export const createInvoice = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as {
    clientId: string;
    projectId?: string;
    quotationId?: string;
    items: LineItem[];
    taxRate: number;
    currency: string;
    dueDate?: string;
    notes?: string;
    status: 'draft' | 'sent' | 'paid' | 'void';
  };

  const contact = await clientContact(body.clientId);
  const { subtotal, total } = computeTotals(body.items, body.taxRate);

  const { data: numberData } = await supabaseAdmin.rpc('next_invoice_number');
  const invoiceNumber =
    typeof numberData === 'string' ? numberData : `INV-${Date.now().toString().slice(-6)}`;

  const { data, error } = await supabaseAdmin
    .from('invoices')
    .insert({
      invoice_number: invoiceNumber,
      client_id: body.clientId,
      project_id: body.projectId ?? null,
      quotation_id: body.quotationId ?? null,
      items: body.items,
      subtotal,
      tax_rate: body.taxRate,
      total,
      currency: body.currency,
      due_date: body.dueDate ?? null,
      notes: body.notes ?? null,
      status: body.status,
    })
    .select('*')
    .single();

  if (error || !data) throw ApiError.internal('Could not create the invoice');

  if (body.status !== 'draft' && contact.profile) {
    const template = emailTemplates.invoiceIssued({
      invoiceNumber,
      clientName: contact.profile.full_name || contact.profile.email,
      total: `${body.currency} ${total.toLocaleString('en-IN')}`,
      dueDate: body.dueDate ?? null,
      siteUrl: siteUrlFinance(),
    });
    void sendEmail({ to: contact.profile.email, subject: template.subject, html: template.html });
    await notifyUser({
      userId: contact.profile.id,
      type: 'invoice',
      title: `Invoice ${invoiceNumber} is ready`,
      body: `${body.currency} ${total.toLocaleString('en-IN')}`,
      link: '/client/invoices',
    });
  }

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'invoice.created',
    entity: 'invoices',
    entityId: data.id,
    metadata: { invoiceNumber, total },
  });

  res.status(201).json({ data });
});

export const updateInvoice = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, dueDate, notes } = req.body as {
    status?: string;
    dueDate?: string;
    notes?: string;
  };

  const patch: Record<string, unknown> = {};
  if (status) patch.status = status;
  if (dueDate !== undefined) patch.due_date = dueDate;
  if (notes !== undefined) patch.notes = notes;

  if (Object.keys(patch).length === 0) throw ApiError.badRequest('Nothing to update');

  const { data, error } = await supabaseAdmin
    .from('invoices')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw ApiError.internal('Could not update the invoice');
  res.json({ data });
});

/* -------------------------------------------------------------------------- */
/* Payments                                                                   */
/* -------------------------------------------------------------------------- */

export const listPayments = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, limit, page } = getPagination(req.query as Record<string, unknown>);
  const { data, error, count } = await supabaseAdmin
    .from('payments')
    .select('*, invoices(invoice_number), clients(company_name, profiles(full_name))', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw ApiError.internal('Could not load payments');
  res.json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
});

/** Manual record (bank transfer, UPI, cash). Admin-only, fully audited. */
export const recordManualPayment = asyncHandler(async (req: Request, res: Response) => {
  const { invoiceId, amount, method, notes } = req.body as {
    invoiceId: string;
    amount: number;
    method: string;
    notes?: string;
  };

  const { data: invoice, error } = await supabaseAdmin
    .from('invoices')
    .select('id, client_id, invoice_number, total, amount_paid, currency, status')
    .eq('id', invoiceId)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the invoice');
  if (!invoice) throw ApiError.notFound('Invoice not found');
  if (invoice.status === 'void') throw ApiError.badRequest('This invoice is void');

  const remaining = Number(invoice.total) - Number(invoice.amount_paid);
  if (amount > remaining + 0.01) {
    throw ApiError.badRequest(
      `Amount exceeds the outstanding balance of ${invoice.currency} ${remaining.toFixed(2)}`,
    );
  }

  const { data: payment, error: paymentError } = await supabaseAdmin
    .from('payments')
    .insert({
      invoice_id: invoice.id,
      client_id: invoice.client_id,
      amount,
      currency: invoice.currency,
      method,
      provider: 'manual',
      status: 'paid',
      signature_verified: false,
      notes: notes ?? null,
      verified_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (paymentError || !payment) throw ApiError.internal('Could not record the payment');

  const contact = await clientContact(invoice.client_id);
  if (contact.profile) {
    const template = emailTemplates.paymentReceived({
      invoiceNumber: invoice.invoice_number,
      amount: `${invoice.currency} ${amount.toLocaleString('en-IN')}`,
      paymentId: payment.id.slice(0, 8).toUpperCase(),
    });
    void sendEmail({ to: contact.profile.email, subject: template.subject, html: template.html });
  }

  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'payment.recorded_manually',
    entity: 'payments',
    entityId: payment.id,
    metadata: { invoiceId, amount, method },
  });

  res.status(201).json({ data: payment });
});

/* ---------- from controllers/content.controller.ts ---------- */
/* -------------------------------------------------------------------------- */
/* Services                                                                   */
/* -------------------------------------------------------------------------- */

export const listServices = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin.from('services').select('*').order('sort_order', { ascending: true }),
    'Could not load services',
  );
  res.json({ data });
});

function serviceRow(body: Record<string, unknown>) {
  return {
    slug: body.slug,
    title: body.title,
    tagline: body.tagline,
    description: body.description,
    icon: body.icon,
    category: body.category,
    features: body.features,
    process: body.process,
    deliverables: body.deliverables,
    starting_price: body.startingPrice ?? null,
    is_active: body.isActive,
    sort_order: body.sortOrder,
  };
}

export const createService = asyncHandler(async (req: Request, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('services')
    .insert(serviceRow(req.body as Record<string, unknown>))
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw ApiError.conflict('A service with that slug already exists');
    throw ApiError.internal('Could not create the service');
  }
  res.status(201).json({ data });
});

export const updateService = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { data, error } = await supabaseAdmin
    .from('services')
    .update(serviceRow(req.body as Record<string, unknown>))
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw ApiError.internal('Could not update the service');
  res.json({ data });
});

export const deleteService = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  // Soft delete: the slug stays reserved and published links keep working.
  const { error } = await supabaseAdmin.from('services').update({ is_active: false }).eq('id', id);
  if (error) throw ApiError.internal('Could not retire the service');
  await recordAudit({
    actorId: req.auth!.userId,
    actorEmail: req.auth!.email,
    action: 'service.retired',
    entity: 'services',
    entityId: id,
  });
  res.json({ data: { retired: true } });
});

/* -------------------------------------------------------------------------- */
/* Portfolio                                                                  */
/* -------------------------------------------------------------------------- */

export const listPortfolio = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin
      .from('portfolio_projects')
      .select('*')
      .order('sort_order', { ascending: true }),
    'Could not load portfolio projects',
  );
  res.json({ data });
});

function portfolioRow(body: Record<string, unknown>) {
  return {
    slug: body.slug,
    title: body.title,
    client_name: body.clientName ?? null,
    category: body.category,
    summary: body.summary,
    description: body.description,
    challenge: body.challenge ?? null,
    solution: body.solution ?? null,
    outcome: body.outcome ?? null,
    cover_image_url: body.coverImageUrl ?? null,
    gallery: body.gallery,
    tech_stack: body.techStack,
    github_url: body.githubUrl ?? null,
    live_url: body.liveUrl ?? null,
    year: body.year ?? null,
    duration_weeks: body.durationWeeks ?? null,
    is_featured: body.isFeatured,
    is_published: body.isPublished,
    sort_order: body.sortOrder,
  };
}

export const createPortfolioProject = asyncHandler(async (req: Request, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('portfolio_projects')
    .insert(portfolioRow(req.body as Record<string, unknown>))
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw ApiError.conflict('A project with that slug already exists');
    throw ApiError.internal('Could not create the case study');
  }
  res.status(201).json({ data });
});

export const updatePortfolioProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { data, error } = await supabaseAdmin
    .from('portfolio_projects')
    .update(portfolioRow(req.body as Record<string, unknown>))
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw ApiError.internal('Could not update the case study');
  res.json({ data });
});

export const deletePortfolioProject = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { error } = await supabaseAdmin
    .from('portfolio_projects')
    .update({ is_published: false })
    .eq('id', id);
  if (error) throw ApiError.internal('Could not unpublish the case study');
  res.json({ data: { unpublished: true } });
});

/* -------------------------------------------------------------------------- */
/* Testimonials                                                               */
/* -------------------------------------------------------------------------- */

export const listTestimonials = asyncHandler(async (_req: Request, res: Response) => {
  const data = assertDb(
    await supabaseAdmin.from('testimonials').select('*').order('sort_order', { ascending: true }),
    'Could not load testimonials',
  );
  res.json({ data });
});

function testimonialRow(body: Record<string, unknown>) {
  return {
    client_name: body.clientName,
    role: body.role ?? null,
    company: body.company ?? null,
    quote: body.quote,
    rating: body.rating,
    is_published: body.isPublished,
    sort_order: body.sortOrder,
  };
}

export const createTestimonial = asyncHandler(async (req: Request, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('testimonials')
    .insert(testimonialRow(req.body as Record<string, unknown>))
    .select('*')
    .single();
  if (error) throw ApiError.internal('Could not create the testimonial');
  res.status(201).json({ data });
});

export const updateTestimonial = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { data, error } = await supabaseAdmin
    .from('testimonials')
    .update(testimonialRow(req.body as Record<string, unknown>))
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw ApiError.internal('Could not update the testimonial');
  res.json({ data });
});

export const deleteTestimonial = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { error } = await supabaseAdmin.from('testimonials').delete().eq('id', id);
  if (error) throw ApiError.internal('Could not delete the testimonial');
  res.json({ data: { deleted: true } });
});

/* ---------- from controllers/payment.controller.ts ---------- */
const siteUrlPayment = () => env.CLIENT_ORIGIN.split(',')[0] ?? 'http://localhost:5173';

/** Exposes only the publishable key id, never the secret. */
export const config = asyncHandler(async (_req: Request, res: Response) => {
  res.json({
    data: {
      enabled: paymentsEnabled,
      keyId: paymentsEnabled ? env.RAZORPAY_KEY_ID : null,
      currency: 'INR',
      provider: 'razorpay',
    },
  });
});

export const createPaymentOrder = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth!;
  const { invoiceId } = req.body as { invoiceId: string };

  if (!paymentsEnabled) {
    throw ApiError.notConfigured(
      'Online payments are not enabled on this deployment. Please contact us for a bank transfer.',
    );
  }

  const { data: invoice, error } = await supabaseAdmin
    .from('invoices')
    .select('id, invoice_number, client_id, total, amount_paid, currency, status')
    .eq('id', invoiceId)
    .eq('client_id', auth.clientId)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the invoice');
  if (!invoice) throw ApiError.notFound('Invoice not found');
  if (invoice.status === 'void') throw ApiError.badRequest('This invoice is void');
  if (invoice.status === 'draft') throw ApiError.badRequest('This invoice has not been issued yet');

  const remaining = Number(invoice.total) - Number(invoice.amount_paid);
  if (remaining <= 0) throw ApiError.badRequest('This invoice is already fully paid');

  const order = await createOrder({
    amountInPaise: toPaise(remaining),
    receipt: invoice.invoice_number,
    notes: { invoiceId: invoice.id, invoiceNumber: invoice.invoice_number },
  });

  const { error: insertError } = await supabaseAdmin.from('payments').insert({
    invoice_id: invoice.id,
    client_id: invoice.client_id,
    amount: remaining,
    currency: invoice.currency,
    method: 'razorpay',
    provider: 'razorpay',
    provider_order_id: order.id,
    status: 'created',
  });

  if (insertError) throw ApiError.internal('Could not start the payment');

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'payment.order_created',
    entity: 'invoices',
    entityId: invoice.id,
    metadata: { orderId: order.id, amount: remaining },
  });

  res.status(201).json({
    data: {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.RAZORPAY_KEY_ID,
      invoiceNumber: invoice.invoice_number,
    },
  });
});

/**
 * Server-side verification. The browser signature alone is not enough: we also
 * read the payment back from Razorpay and require status = captured/authorized.
 */
export const verifyPayment = asyncHandler(async (req: Request, res: Response) => {
  const auth = req.auth!;
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };

  if (!paymentsEnabled) throw ApiError.notConfigured('Online payments are not enabled');

  const { data: paymentRow, error } = await supabaseAdmin
    .from('payments')
    .select('id, invoice_id, client_id, amount, currency, status')
    .eq('provider_order_id', razorpay_order_id)
    .eq('client_id', auth.clientId)
    .maybeSingle();

  if (error) throw ApiError.internal('Could not load the payment attempt');
  if (!paymentRow) throw ApiError.notFound('Unknown payment order');
  if (paymentRow.status === 'paid') {
    res.json({ data: { status: 'paid', alreadyVerified: true } });
    return;
  }

  const signatureValid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!signatureValid) {
    await supabaseAdmin.from('payments').update({ status: 'failed' }).eq('id', paymentRow.id);
    throw ApiError.badRequest('Payment signature verification failed. Nothing was charged.');
  }

  // Authoritative check against the gateway.
  const gatewayPayment = await fetchPayment(razorpay_payment_id);
  if (gatewayPayment && !['captured', 'authorized'].includes(gatewayPayment.status)) {
    await supabaseAdmin
      .from('payments')
      .update({ status: 'failed', provider_payment_id: razorpay_payment_id })
      .eq('id', paymentRow.id);
    throw ApiError.badRequest(`Razorpay reports the payment as "${gatewayPayment.status}"`);
  }

  const { error: updateError } = await supabaseAdmin
    .from('payments')
    .update({
      status: 'paid',
      provider_payment_id: razorpay_payment_id,
      signature_verified: true,
      verified_at: new Date().toISOString(),
    })
    .eq('id', paymentRow.id);

  if (updateError) throw ApiError.internal('Could not confirm the payment');

  // The database trigger recalculates invoices.amount_paid and status.
  const { data: invoice } = await supabaseAdmin
    .from('invoices')
    .select('invoice_number, total, amount_paid, status, currency')
    .eq('id', paymentRow.invoice_id)
    .maybeSingle();

  if (invoice) {
    const template = emailTemplates.paymentReceived({
      invoiceNumber: invoice.invoice_number,
      amount: `${invoice.currency} ${Number(paymentRow.amount).toLocaleString('en-IN')}`,
      paymentId: razorpay_payment_id,
    });
    void sendEmail({ to: auth.email, subject: template.subject, html: template.html });
    await notifyUser({
      userId: auth.userId,
      type: 'payment',
      title: `Payment received for ${invoice.invoice_number}`,
      body: `${invoice.currency} ${Number(paymentRow.amount).toLocaleString('en-IN')}`,
      link: '/client/invoices',
    });
  }

  await recordAudit({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'payment.verified',
    entity: 'payments',
    entityId: paymentRow.id,
    metadata: { razorpay_payment_id, invoiceId: paymentRow.invoice_id },
  });

  res.json({
    data: {
      status: 'paid',
      invoiceStatus: invoice?.status ?? null,
      invoiceNumber: invoice?.invoice_number ?? null,
    },
  });
});

/**
 * Razorpay webhook. The route is mounted with express.raw so the signature is
 * computed over the exact bytes Razorpay signed.
 */
export const webhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody ?? (Buffer.isBuffer(req.body) ? req.body : Buffer.from(''));

  if (!verifyWebhookSignature(rawBody, typeof signature === 'string' ? signature : undefined)) {
    logger.warn('Rejected Razorpay webhook with an invalid signature');
    res.status(400).json({ error: { code: 'invalid_signature', message: 'Signature mismatch' } });
    return;
  }

  const event = JSON.parse(rawBody.toString('utf8')) as {
    event: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } } };
  };

  const entity = event.payload?.payment?.entity;
  if (!entity?.order_id) {
    res.json({ received: true, ignored: true });
    return;
  }

  const { data: paymentRow } = await supabaseAdmin
    .from('payments')
    .select('id, status, amount, invoice_id')
    .eq('provider_order_id', entity.order_id)
    .maybeSingle();

  if (!paymentRow) {
    res.json({ received: true, unknownOrder: true });
    return;
  }

  if (['payment.captured', 'order.paid'].includes(event.event)) {
    if (paymentRow.status !== 'paid') {
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'paid',
          provider_payment_id: entity.id ?? null,
          signature_verified: true,
          verified_at: new Date().toISOString(),
        })
        .eq('id', paymentRow.id);
    }
  } else if (event.event === 'payment.failed') {
    await supabaseAdmin.from('payments').update({ status: 'failed' }).eq('id', paymentRow.id);
  }

  await recordAudit({
    action: `razorpay.${event.event}`,
    entity: 'payments',
    entityId: paymentRow.id,
    metadata: { orderId: entity.order_id, paymentId: entity.id ?? null },
  });

  res.json({ received: true });
});

