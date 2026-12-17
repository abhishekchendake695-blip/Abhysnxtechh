import { supabase } from './core';
import type {
  AdminStats,
  AppNotification,
  ClientRecord,
  Conversation,
  Inquiry,
  Invoice,
  MeResponse,
  Message,
  Milestone,
  Paginated,
  Payment,
  PortfolioProject,
  Profile,
  Project,
  ProjectFile,
  ProjectUpdate,
  Quotation,
  Service,
  Testimonial,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Array<{ field: string; message: string }> | null;

  constructor(
    status: number,
    message: string,
    code = 'api_error',
    details?: Array<{ field: string; message: string }> | null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details ?? null;
  }

  fieldError(field: string): string | undefined {
    return this.details?.find((detail) => detail.field === field)?.message;
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, auth = false } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) Object.assign(headers, await authHeader());

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the API server. Check that it is running and VITE_API_BASE_URL points to it.',
      'network_error',
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? ((await response.json()) as Record<string, unknown>)
    : null;

  if (!response.ok) {
    const errorBody = (payload?.error ?? {}) as {
      message?: string;
      code?: string;
      details?: Array<{ field: string; message: string }> | null;
    };
    throw new ApiError(
      response.status,
      errorBody.message ?? `Request failed with status ${response.status}`,
      errorBody.code ?? 'api_error',
      errorBody.details ?? null,
    );
  }

  return (payload?.data ?? payload) as T;
}

/* -------------------------------------------------------------------------- */
/* Public                                                                     */
/* -------------------------------------------------------------------------- */

export const publicApi = {
  services: () => request<Service[]>('/public/services'),
  service: (slug: string) => request<Service>(`/public/services/${slug}`),
  portfolio: (category?: string) =>
    request<PortfolioProject[]>(
      `/public/portfolio${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`,
    ),
  portfolioProject: (slug: string) =>
    request<{ data: PortfolioProject; related: PortfolioProject[] } | PortfolioProject>(
      `/public/portfolio/${slug}`,
    ),
  testimonials: () => request<Testimonial[]>('/public/testimonials'),
  stats: () =>
    request<{ completedProjects: number; clients: number; services: number; caseStudies: number }>(
      '/public/stats',
    ),
  config: () =>
    request<{ paymentsEnabled: boolean; emailEnabled: boolean; currency: string; paymentProvider: string }>(
      '/public/config',
    ),
  contact: (payload: { name: string; email: string; phone?: string; subject: string; message: string }) =>
    request<{ received: boolean; emailDelivered: boolean; note: string }>('/public/contact', {
      method: 'POST',
      body: payload,
    }),
  submitInquiry: (formData: FormData) =>
    request<{
      referenceId: string;
      id: string;
      attachmentsSaved: number;
      notifications: { adminEmail: boolean; clientEmail: boolean; note: string };
    }>('/inquiries', { method: 'POST', formData }),
  lookupInquiry: (payload: { reference: string; email: string }) =>
    request<{
      referenceId: string;
      title: string;
      category: string;
      status: string;
      priority: string;
      createdAt: string;
      note?: string;
    }>('/inquiries/lookup', { method: 'POST', body: payload }),
};

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

export const authApi = {
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    country: string;
    company?: string;
  }) =>
    request<{
      user: { id: string; email: string };
      session: { access_token: string; refresh_token: string; expires_at: number } | null;
      requiresSignIn: boolean;
    }>('/auth/register', { method: 'POST', body: payload }),
  me: () => request<MeResponse>('/auth/me', { auth: true }),
  updateProfile: (payload: Record<string, string | undefined>) =>
    request<{ updated: boolean }>('/auth/me', { method: 'PATCH', body: payload, auth: true }),
  changePassword: (password: string) =>
    request<{ updated: boolean }>('/auth/password', { method: 'POST', body: { password }, auth: true }),
  preferences: () =>
    request<{ newInquiry: boolean; contactMessage: boolean; newMessage: boolean; payment: boolean }>(
      '/auth/preferences',
      { auth: true },
    ),
  updatePreferences: (payload: Partial<{ newInquiry: boolean; contactMessage: boolean; newMessage: boolean; payment: boolean }>) =>
    request<{ newInquiry: boolean; contactMessage: boolean; newMessage: boolean; payment: boolean }>(
      '/auth/preferences',
      { method: 'PATCH', body: payload, auth: true },
    ),
  forgotPassword: (email: string) =>
    request<{ sent: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    }),
};

/* -------------------------------------------------------------------------- */
/* Client portal                                                              */
/* -------------------------------------------------------------------------- */

export const clientApi = {
  dashboard: () =>
    request<{
      projects: Array<Pick<Project, 'id' | 'project_code' | 'title' | 'status' | 'progress' | 'deadline' | 'updated_at'>>;
      invoices: Array<Pick<Invoice, 'id' | 'invoice_number' | 'total' | 'amount_paid' | 'currency' | 'status' | 'due_date'>>;
      quotations: Array<Pick<Quotation, 'id' | 'quote_number' | 'total' | 'currency' | 'status' | 'valid_until'>>;
      notifications: AppNotification[];
      summary: {
        activeProjects: number;
        completedProjects: number;
        outstandingAmount: number;
        pendingQuotations: number;
      };
    }>('/client/dashboard', { auth: true }),

  projects: () => request<Project[]>('/client/projects', { auth: true }),
  project: (id: string) =>
    request<{ project: Project; milestones: Milestone[]; updates: ProjectUpdate[]; files: ProjectFile[] }>(
      `/client/projects/${id}`,
      { auth: true },
    ),

  invoices: () => request<Invoice[]>('/client/invoices', { auth: true }),
  quotations: () => request<Quotation[]>('/client/quotations', { auth: true }),
  payments: () => request<Payment[]>('/client/payments', { auth: true }),

  conversations: () => request<Conversation[]>('/client/conversations', { auth: true }),
  conversation: (id: string) =>
    request<{ conversation: Conversation; messages: Message[] }>(`/client/conversations/${id}`, {
      auth: true,
    }),
  sendMessage: (conversationId: string, body: string) =>
    request<Message>(`/client/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: { body },
      auth: true,
    }),
  createConversation: (payload: { subject: string; projectId?: string; message: string }) =>
    request<Conversation>('/client/conversations', { method: 'POST', body: payload, auth: true }),
  support: (payload: { subject: string; message: string }) =>
    request<{ conversation: Conversation; emailDelivered: boolean }>('/client/support', {
      method: 'POST',
      body: payload,
      auth: true,
    }),

  notifications: () => request<AppNotification[]>('/client/notifications', { auth: true }),
  markNotificationRead: (id: string) =>
    request<{ updated: boolean }>(`/client/notifications/${id}/read`, {
      method: 'PATCH',
      auth: true,
    }),

  createPaymentOrder: (invoiceId: string) =>
    request<{
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
      invoiceNumber: string;
    }>('/payments/order', { method: 'POST', body: { invoiceId }, auth: true }),

  verifyPayment: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ status: string; invoiceStatus: string | null; invoiceNumber: string | null }>(
      '/payments/verify',
      { method: 'POST', body: payload, auth: true },
    ),
};

/* -------------------------------------------------------------------------- */
/* Admin                                                                      */
/* -------------------------------------------------------------------------- */

export interface AdminClientRow {
  id: string;
  company_name: string | null;
  country: string | null;
  status: string;
  created_at: string;
  profiles: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone'> | null;
}

export interface AdminProjectRow extends Project {
  clients?: { id: string; company_name: string | null; profiles: Pick<Profile, 'full_name' | 'email'> | null } | null;
}

export const adminApi = {
  stats: () => request<AdminStats>('/admin/stats', { auth: true }),

  clients: (params: { search?: string; page?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<Paginated<AdminClientRow>>(`/admin/clients${suffix}`, { auth: true });
  },
  client: (id: string) =>
    request<{
      client: ClientRecord & { profiles: Profile | null };
      projects: Project[];
      invoices: Invoice[];
      inquiries: Inquiry[];
    }>(`/admin/clients/${id}`, { auth: true }),
  updateClient: (id: string, payload: Record<string, string | undefined>) =>
    request<{ updated: boolean }>(`/admin/clients/${id}`, { method: 'PATCH', body: payload, auth: true }),

  inquiries: (params: { status?: string; search?: string; page?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<Paginated<Inquiry>>(`/admin/inquiries${suffix}`, { auth: true });
  },
  inquiry: (id: string) =>
    request<{
      inquiry: Inquiry;
      attachments: ProjectFile[];
      quotations: Quotation[];
      projects: Project[];
    }>(`/admin/inquiries/${id}`, { auth: true }),
  updateInquiry: (id: string, payload: { status?: string; adminNotes?: string }) =>
    request<Inquiry>(`/admin/inquiries/${id}`, { method: 'PATCH', body: payload, auth: true }),
  acceptInquiry: (
    id: string,
    payload: { projectTitle?: string; budget?: number; deadline?: string; createClientAccount?: boolean },
  ) =>
    request<{ project: Project; accountCreated: boolean }>(`/admin/inquiries/${id}/accept`, {
      method: 'POST',
      body: payload,
      auth: true,
    }),

  projects: (params: { status?: string; search?: string; page?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return request<Paginated<AdminProjectRow>>(`/admin/projects${suffix}`, { auth: true });
  },
  project: (id: string) =>
    request<{
      project: AdminProjectRow;
      milestones: Milestone[];
      updates: ProjectUpdate[];
      files: ProjectFile[];
      invoices: Invoice[];
    }>(`/admin/projects/${id}`, { auth: true }),
  createProject: (payload: Record<string, unknown>) =>
    request<Project>('/admin/projects', { method: 'POST', body: payload, auth: true }),
  updateProject: (id: string, payload: Record<string, unknown>) =>
    request<Project>(`/admin/projects/${id}`, { method: 'PATCH', body: payload, auth: true }),

  createMilestone: (projectId: string, payload: Record<string, unknown>) =>
    request<Milestone>(`/admin/projects/${projectId}/milestones`, {
      method: 'POST',
      body: payload,
      auth: true,
    }),
  updateMilestone: (projectId: string, milestoneId: string, payload: Record<string, unknown>) =>
    request<Milestone>(`/admin/projects/${projectId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    }),
  deleteMilestone: (projectId: string, milestoneId: string) =>
    request<{ deleted: boolean }>(`/admin/projects/${projectId}/milestones/${milestoneId}`, {
      method: 'DELETE',
      auth: true,
    }),

  createUpdate: (projectId: string, payload: Record<string, unknown>) =>
    request<ProjectUpdate>(`/admin/projects/${projectId}/updates`, {
      method: 'POST',
      body: payload,
      auth: true,
    }),
  uploadFile: (projectId: string, file: File, isClientVisible = true) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('isClientVisible', String(isClientVisible));
    return request<ProjectFile>(`/admin/projects/${projectId}/files`, {
      method: 'POST',
      formData,
      auth: true,
    });
  },

  conversations: () =>
    request<
      Array<
        Conversation & {
          clients?: { company_name: string | null; profiles: Pick<Profile, 'full_name' | 'email'> | null } | null;
        }
      >
    >('/admin/conversations', { auth: true }),
  conversation: (id: string) =>
    request<{ conversation: Conversation; messages: Message[] }>(`/admin/conversations/${id}`, {
      auth: true,
    }),
  reply: (id: string, body: string) =>
    request<Message>(`/admin/conversations/${id}/reply`, {
      method: 'POST',
      body: { body },
      auth: true,
    }),

  quotations: () => request<Paginated<Quotation & { clients?: unknown }>>('/admin/quotations', { auth: true }),
  createQuotation: (payload: Record<string, unknown>) =>
    request<Quotation>('/admin/quotations', { method: 'POST', body: payload, auth: true }),
  updateQuotationStatus: (id: string, status: string) =>
    request<Quotation>(`/admin/quotations/${id}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true,
    }),

  invoices: (status?: string) =>
    request<Paginated<Invoice & { clients?: { company_name: string | null; profiles?: { full_name: string } | null } | null }>>(
      `/admin/invoices${status && status !== 'all' ? `?status=${status}` : ''}`,
      { auth: true },
    ),
  createInvoice: (payload: Record<string, unknown>) =>
    request<Invoice>('/admin/invoices', { method: 'POST', body: payload, auth: true }),
  updateInvoice: (id: string, payload: Record<string, unknown>) =>
    request<Invoice>(`/admin/invoices/${id}`, { method: 'PATCH', body: payload, auth: true }),

  payments: () => request<Paginated<Payment & { invoices?: { invoice_number: string } | null }>>('/admin/payments', {
    auth: true,
  }),
  recordPayment: (payload: { invoiceId: string; amount: number; method: string; notes?: string }) =>
    request<Payment>('/admin/payments', { method: 'POST', body: payload, auth: true }),

  services: () => request<Service[]>('/admin/services', { auth: true }),
  createService: (payload: Record<string, unknown>) =>
    request<Service>('/admin/services', { method: 'POST', body: payload, auth: true }),
  updateService: (id: string, payload: Record<string, unknown>) =>
    request<Service>(`/admin/services/${id}`, { method: 'PUT', body: payload, auth: true }),
  retireService: (id: string) =>
    request<{ retired: boolean }>(`/admin/services/${id}`, { method: 'DELETE', auth: true }),

  portfolio: () => request<PortfolioProject[]>('/admin/portfolio', { auth: true }),
  createPortfolio: (payload: Record<string, unknown>) =>
    request<PortfolioProject>('/admin/portfolio', { method: 'POST', body: payload, auth: true }),
  updatePortfolio: (id: string, payload: Record<string, unknown>) =>
    request<PortfolioProject>(`/admin/portfolio/${id}`, { method: 'PUT', body: payload, auth: true }),
  unpublishPortfolio: (id: string) =>
    request<{ unpublished: boolean }>(`/admin/portfolio/${id}`, { method: 'DELETE', auth: true }),

  testimonials: () => request<Testimonial[]>('/admin/testimonials', { auth: true }),
  createTestimonial: (payload: Record<string, unknown>) =>
    request<Testimonial>('/admin/testimonials', { method: 'POST', body: payload, auth: true }),
  updateTestimonial: (id: string, payload: Record<string, unknown>) =>
    request<Testimonial>(`/admin/testimonials/${id}`, { method: 'PUT', body: payload, auth: true }),
  deleteTestimonial: (id: string) =>
    request<{ deleted: boolean }>(`/admin/testimonials/${id}`, { method: 'DELETE', auth: true }),

  contactMessages: () =>
    request<Array<{ id: string; name: string; email: string; subject: string; message: string; created_at: string }>>(
      '/admin/contact-messages',
      { auth: true },
    ),
  auditLogs: () =>
    request<Paginated<{ id: number; actor_email: string | null; action: string; entity: string; created_at: string }>>(
      '/admin/audit-logs',
      { auth: true },
    ),
};
