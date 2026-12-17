/* Integrations: transactional email, Supabase Storage, Razorpay, audit trail
   and per-user notification preferences. */
import { emailEnabled, env, paymentsEnabled, supabaseAdmin } from './config';
import { ApiError, escapeHtml, logger, sanitizeFileName } from './http';
import { createHmac, timingSafeEqual } from 'node:crypto';

/* ---------- from services/email.service.ts ---------- */
interface MailPayload {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  text?: string;
}

export interface MailResult {
  sent: boolean;
  provider: string;
  reason?: string;
}

const BRAND = 'Abhishek Tech Solutions';
const BRAND_COLOR = '#4f46e5';

function layout(title: string, bodyHtml: string, footerNote?: string): string {
  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4f5fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6e8f0;">
    <tr><td style="padding:22px 28px;background:linear-gradient(120deg,#4f46e5,#22d3ee);color:#ffffff;">
      <div style="font-size:18px;font-weight:700;letter-spacing:-0.2px;">${BRAND}</div>
      <div style="font-size:13px;opacity:0.9;margin-top:2px;">Software engineering studio</div>
    </td></tr>
    <tr><td style="padding:28px;">
      <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#0f172a;">${escapeHtml(title)}</h1>
      ${bodyHtml}
    </td></tr>
    <tr><td style="padding:18px 28px;background:#f8f9fd;border-top:1px solid #e6e8f0;font-size:12px;color:#5b6478;">
      ${footerNote ?? `This email was sent by ${BRAND}. Reply to this message to talk to our team.`}
    </td></tr>
  </table>
</body></html>`;
}

function paragraph(text: string): string {
  return `<p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#334155;">${text}</p>`;
}

function detailTable(rows: Array<[string, string]>): string {
  const body = rows
    .map(
      ([label, value]) => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #eef0f6;font-size:13px;color:#64748b;width:38%;">${escapeHtml(label)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #eef0f6;font-size:13px;color:#0f172a;font-weight:500;">${escapeHtml(value)}</td>
      </tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;border:1px solid #eef0f6;border-radius:12px;overflow:hidden;">${body}</table>`;
}

function button(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;background:${BRAND_COLOR};color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:10px;font-size:14px;font-weight:600;">${escapeHtml(label)}</a>`;
}

/**
 * Sends transactional email through Resend. When the provider is not
 * configured the call is logged and reported as unsent - the API never claims
 * an email was delivered when it was not.
 */
export async function sendEmail(payload: MailPayload): Promise<MailResult> {
  if (!emailEnabled) {
    logger.warn('Email provider not configured - message not sent', {
      to: payload.to,
      subject: payload.subject,
    });
    return { sent: false, provider: 'disabled', reason: 'EMAIL_PROVIDER is not configured' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: Array.isArray(payload.to) ? payload.to : [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        reply_to: payload.replyTo,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      logger.error('Email provider rejected the message', { status: response.status, detail });
      return { sent: false, provider: 'resend', reason: `Provider responded ${response.status}` };
    }

    return { sent: true, provider: 'resend' };
  } catch (error) {
    logger.error('Email send failed', error);
    return { sent: false, provider: 'resend', reason: 'Network error talking to the provider' };
  }
}

export const emailTemplates = {
  adminNewInquiry(input: {
    referenceId: string;
    fullName: string;
    email: string;
    phone: string;
    company?: string | null;
    category: string;
    title: string;
    description: string;
    budget?: string | null;
    deadline?: string | null;
    priority: string;
    attachments: number;
  }) {
    return {
      subject: `New inquiry ${input.referenceId} - ${input.title}`,
      html: layout(
        `New project inquiry ${input.referenceId}`,
        paragraph(`A new request arrived on the website. Reference <strong>${escapeHtml(input.referenceId)}</strong>.`) +
          detailTable([
            ['Client', input.fullName],
            ['Email', input.email],
            ['Phone', input.phone],
            ['Company', input.company ?? 'Not provided'],
            ['Category', input.category],
            ['Project', input.title],
            ['Budget', input.budget ?? 'Not specified'],
            ['Deadline', input.deadline ?? 'Not specified'],
            ['Priority', input.priority],
            ['Attachments', String(input.attachments)],
          ]) +
          paragraph(`<strong>Description</strong><br/>${escapeHtml(input.description).replace(/\n/g, '<br/>')}`),
      ),
    };
  },

  clientInquiryConfirmation(input: {
    referenceId: string;
    fullName: string;
    title: string;
    siteUrl: string;
  }) {
    return {
      subject: `We received your project request (${input.referenceId})`,
      html: layout(
        `Thanks, ${input.fullName.split(' ')[0]}`,
        paragraph(
          `We have received your request for <strong>${escapeHtml(input.title)}</strong>. Your reference number is <strong>${escapeHtml(input.referenceId)}</strong>.`,
        ) +
          paragraph('A senior engineer reviews every request personally. Expect a reply within one business day with next steps and a rough estimate.') +
          paragraph(button(`${input.siteUrl}/login`, 'Create your client account')) +
          paragraph(
            'Creating an account with this email address lets you track the project, quotations and invoices in one place.',
          ),
      ),
    };
  },

  inquiryStatusChanged(input: {
    referenceId: string;
    fullName: string;
    title: string;
    status: string;
    siteUrl: string;
  }) {
    return {
      subject: `Update on your request ${input.referenceId}`,
      html: layout(
        `Your request is now "${input.status}"`,
        paragraph(
          `Hello ${escapeHtml(input.fullName)}, the request <strong>${escapeHtml(input.title)}</strong> (${escapeHtml(input.referenceId)}) has moved to <strong>${escapeHtml(input.status)}</strong>.`,
        ) + paragraph(button(`${input.siteUrl}/login`, 'Open your dashboard')),
      ),
    };
  },

  invoiceIssued(input: {
    invoiceNumber: string;
    clientName: string;
    total: string;
    dueDate?: string | null;
    siteUrl: string;
  }) {
    return {
      subject: `Invoice ${input.invoiceNumber} from Abhishek Tech Solutions`,
      html: layout(
        `Invoice ${input.invoiceNumber}`,
        paragraph(`Hello ${escapeHtml(input.clientName)}, a new invoice is available in your dashboard.`) +
          detailTable([
            ['Invoice', input.invoiceNumber],
            ['Amount', input.total],
            ['Due date', input.dueDate ?? 'On receipt'],
          ]) +
          paragraph(button(`${input.siteUrl}/client/invoices`, 'View and pay invoice')),
      ),
    };
  },

  paymentReceived(input: { invoiceNumber: string; amount: string; paymentId: string }) {
    return {
      subject: `Payment received for invoice ${input.invoiceNumber}`,
      html: layout(
        'Payment received - thank you',
        paragraph(
          `We have verified your payment of <strong>${escapeHtml(input.amount)}</strong> against invoice <strong>${escapeHtml(input.invoiceNumber)}</strong>.`,
        ) +
          detailTable([
            ['Invoice', input.invoiceNumber],
            ['Amount', input.amount],
            ['Payment reference', input.paymentId],
          ]) +
          paragraph('A receipt is available in your client dashboard.'),
      ),
    };
  },

  milestoneCompleted(input: { projectTitle: string; milestoneTitle: string; siteUrl: string }) {
    return {
      subject: `Milestone completed - ${input.projectTitle}`,
      html: layout(
        `Milestone completed: ${input.milestoneTitle}`,
        paragraph(
          `Good news - <strong>${escapeHtml(input.milestoneTitle)}</strong> on <strong>${escapeHtml(input.projectTitle)}</strong> is complete.`,
        ) + paragraph(button(`${input.siteUrl}/client/projects`, 'See project progress')),
      ),
    };
  },

  newMessage(input: { from: string; projectTitle: string; preview: string; siteUrl: string }) {
    return {
      subject: `New message from ${input.from}`,
      html: layout(
        'You have a new message',
        paragraph(
          `${escapeHtml(input.from)} sent a message about <strong>${escapeHtml(input.projectTitle)}</strong>:`,
        ) +
          paragraph(`<em>"${escapeHtml(input.preview)}"</em>`) +
          paragraph(button(`${input.siteUrl}/client/messages`, 'Reply in your dashboard')),
      ),
    };
  },

  contactMessage(input: { name: string; email: string; subject: string; message: string }) {
    return {
      subject: `Website contact: ${input.subject}`,
      html: layout(
        'New contact form message',
        detailTable([
          ['Name', input.name],
          ['Email', input.email],
          ['Subject', input.subject],
        ]) + paragraph(escapeHtml(input.message).replace(/\n/g, '<br/>')),
      ),
    };
  },
};

/* ---------- from services/storage.service.ts ---------- */
export interface StoredFile {
  path: string;
  name: string;
  size: number;
  mimeType: string;
}

/** Uploads a buffer to the private Supabase Storage bucket. */
export async function uploadBuffer(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: string,
): Promise<StoredFile> {
  const path = `${folder}/${sanitizeFileName(originalName)}`;

  const { error } = await supabaseAdmin.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(path, buffer, { contentType: mimeType, upsert: false });

  if (error) {
    logger.error('Storage upload failed', error.message);
    throw new ApiError(502, 'We could not store your attachment. Please try again.', 'storage_error');
  }

  return { path, name: originalName, size: buffer.byteLength, mimeType };
}

/** Creates a short-lived signed URL for a private object. */
export async function createSignedUrl(path: string, expiresInSeconds = 900): Promise<string | null> {
  const { data, error } = await supabaseAdmin.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data) {
    logger.warn('Could not sign storage path', { path, error: error?.message });
    return null;
  }
  return data.signedUrl;
}

export async function removeObject(path: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([path]);
  if (error) logger.warn('Could not delete storage object', { path, error: error.message });
}

/* ---------- from services/razorpay.service.ts ---------- */
const RAZORPAY_API = 'https://api.razorpay.com/v1';

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

function authHeader(): string {
  const token = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  return `Basic ${token}`;
}

export function assertPaymentsConfigured(): void {
  if (!paymentsEnabled) {
    throw ApiError.notConfigured(
      'Online payments are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.',
    );
  }
}

/** Creates a Razorpay order. Amount must be in paise (integer). */
export async function createOrder(input: {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  assertPaymentsConfigured();

  const response = await fetch(`${RAZORPAY_API}/orders`, {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amountInPaise,
      currency: 'INR',
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
    }),
  });

  const payload = (await response.json()) as RazorpayOrder & { error?: { description?: string } };

  if (!response.ok) {
    logger.error('Razorpay order creation failed', payload);
    throw new ApiError(
      502,
      payload.error?.description ?? 'Payment gateway rejected the order. Check your Razorpay keys.',
      'payment_gateway_error',
    );
  }

  return payload;
}

function safeCompare(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const receivedBuffer = Buffer.from(received, 'utf8');
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

/**
 * Verifies `razorpay_signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)`.
 * This is the only thing that is allowed to mark a payment as captured.
 */
export function verifyPaymentSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const expected = createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest('hex');
  return safeCompare(expected, input.signature);
}

/** Verifies the `X-Razorpay-Signature` header of a webhook against the raw body. */
export function verifyWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;
  const expected = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  return safeCompare(expected, signature);
}

/** Fetches the authoritative payment record so we never trust client payloads. */
export async function fetchPayment(paymentId: string): Promise<{
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
} | null> {
  if (!paymentsEnabled) return null;
  const response = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader() },
  });
  if (!response.ok) {
    logger.warn('Could not fetch payment from Razorpay', { status: response.status, paymentId });
    return null;
  }
  return (await response.json()) as {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    status: string;
  };
}

/* ---------- from services/audit.service.ts ---------- */
export interface AuditInput {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}

/** Fire-and-forget audit trail. Never blocks the user's request. */
export async function recordAudit(input: AuditInput): Promise<void> {
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    actor_id: input.actorId ?? null,
    actor_email: input.actorEmail ?? null,
    action: input.action,
    entity: input.entity,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
    ip: input.ip ?? null,
  });
  if (error) logger.warn('Audit log write failed', error.message);
}

export async function notifyUser(input: {
  userId: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
}): Promise<void> {
  const { error } = await supabaseAdmin.from('notifications').insert({
    user_id: input.userId,
    type: input.type,
    title: input.title,
    body: input.body ?? '',
    link: input.link ?? null,
  });
  if (error) logger.warn('Notification write failed', error.message);
}

/* ---------- from services/preferences.service.ts ---------- */
export type NotificationKind = 'newInquiry' | 'contactMessage' | 'newMessage' | 'payment';

export interface NotificationPreferences {
  newInquiry: boolean;
  contactMessage: boolean;
  newMessage: boolean;
  payment: boolean;
}

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  newInquiry: true,
  contactMessage: true,
  newMessage: true,
  payment: true,
};

/**
 * Reads the admin's own notification switches. Unknown or missing keys default
 * to `true`, so a fresh install still notifies. When the admin profile cannot
 * be found the answer is `true` - never silently drop the notification.
 */
export async function adminWantsEmail(kind: NotificationKind): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('notification_prefs')
    .eq('email', env.ADMIN_EMAIL)
    .maybeSingle();

  if (error) {
    logger.warn('Could not read notification preferences', error.message);
    return true;
  }

  const prefs = {
    ...DEFAULT_PREFERENCES,
    ...((data?.notification_prefs ?? {}) as Partial<NotificationPreferences>),
  };

  return prefs[kind] !== false;
}

