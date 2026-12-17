export type InquiryCategory =
  | 'website'
  | 'ai_ml'
  | 'android'
  | 'business_software'
  | 'education_software'
  | 'other';

export type InquiryStatus = 'new' | 'reviewing' | 'accepted' | 'rejected' | 'converted';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type ProjectStatus = 'planning' | 'in_progress' | 'review' | 'completed' | 'on_hold' | 'cancelled';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed';
export type InvoiceStatus = 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'void';
export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
export type PaymentStatus = 'created' | 'pending' | 'paid' | 'failed' | 'refunded';

export interface Service {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: string;
  category: string;
  features: string[];
  process: string[];
  deliverables: string[];
  starting_price: number | null;
  currency: string;
  is_active: boolean;
  sort_order: number;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  client_name: string | null;
  category: string;
  summary: string;
  description: string;
  challenge: string | null;
  solution: string | null;
  outcome: string | null;
  cover_image_url: string | null;
  gallery: string[];
  tech_stack: string[];
  github_url: string | null;
  live_url: string | null;
  year: number | null;
  duration_weeks: number | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface Testimonial {
  id: string;
  client_name: string;
  role: string | null;
  company: string | null;
  quote: string;
  rating: number;
  avatar_url: string | null;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  company: string | null;
  avatar_url: string | null;
}

export interface ClientRecord {
  id: string;
  company_name: string | null;
  billing_address: string | null;
  gstin: string | null;
  country: string | null;
  status: string;
  created_at?: string;
}

export interface MeResponse {
  profile: Profile;
  roles: Array<'admin' | 'staff' | 'client'>;
  isAdmin: boolean;
  client: ClientRecord | null;
  unreadNotifications: number;
}

export interface Inquiry {
  id: string;
  reference_id: string;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  company_name: string | null;
  category: InquiryCategory;
  title: string;
  description: string;
  required_features: string | null;
  preferred_technologies: string | null;
  reference_url: string | null;
  budget_min: number | null;
  budget_max: number | null;
  budget_currency: string;
  deadline: string | null;
  priority: Priority;
  status: InquiryStatus;
  admin_notes: string | null;
  client_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  project_code: string;
  client_id: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  progress: number;
  start_date: string | null;
  deadline: string | null;
  budget: number | null;
  currency: string;
  repository_url?: string | null;
  staging_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: MilestoneStatus;
  amount: number | null;
  sort_order: number;
  completed_at: string | null;
}

export interface ProjectUpdate {
  id: string;
  project_id: string;
  title: string;
  body: string;
  progress_snapshot: number | null;
  is_client_visible?: boolean;
  created_at: string;
}

export interface ProjectFile {
  id: string;
  project_id?: string;
  file_name: string;
  file_path?: string;
  file_size: number;
  mime_type: string | null;
  created_at: string;
  url?: string | null;
}

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id?: string;
  project_id: string | null;
  items: LineItem[];
  subtotal: number;
  tax_rate: number;
  total: number;
  amount_paid: number;
  currency: string;
  status: InvoiceStatus;
  issued_at: string;
  due_date: string | null;
  notes: string | null;
  created_at?: string;
}

export interface Quotation {
  id: string;
  quote_number: string;
  title: string;
  items: LineItem[];
  subtotal: number;
  tax_rate: number;
  total: number;
  currency: string;
  status: QuotationStatus;
  valid_until: string | null;
  notes: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus;
  provider_payment_id: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  subject: string;
  project_id: string | null;
  status: 'open' | 'closed';
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  sender_id: string | null;
  sender_role: 'client' | 'admin' | 'system';
  body: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminStats {
  totals: {
    clients: number;
    inquiries: number;
    newInquiries: number;
    activeProjects: number;
    completedProjects: number;
    outstandingAmount: number;
    revenue: number;
  };
  revenueByMonth: Array<{ month: string; total: number }>;
  recentInquiries: Array<
    Pick<Inquiry, 'id' | 'reference_id' | 'full_name' | 'title' | 'category' | 'status' | 'priority' | 'created_at'>
  >;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface InquirySubmission {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  companyName?: string;
  category: InquiryCategory;
  title: string;
  description: string;
  requiredFeatures?: string;
  preferredTechnologies?: string;
  referenceUrl?: string;
  budgetMin?: number;
  budgetMax?: number;
  budgetCurrency: string;
  deadline?: string;
  priority: Priority;
  consent: boolean;
}
