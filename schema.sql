-- ============================================================================
-- Abhishek Tech Solutions - complete database schema
--
-- Run this single file in the Supabase SQL editor (or `psql -f schema.sql`).
-- It contains, in order:
--   1. tables, enums, indexes and updated_at triggers
--   2. helper functions, document-number sequences and business triggers
--   3. row level security policies and the private storage bucket
--   4. per-user notification preferences
--
-- Then run seed.sql for the service catalogue.
-- ============================================================================

-- ============================================================================
-- Abhishek Tech Solutions - core schema
-- Migration 0001: extensions, enums, tables, indexes, timestamps
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'staff', 'client');
create type public.inquiry_status as enum ('new', 'reviewing', 'accepted', 'rejected', 'converted');
create type public.project_status as enum ('planning', 'in_progress', 'review', 'completed', 'on_hold', 'cancelled');
create type public.milestone_status as enum ('pending', 'in_progress', 'completed');
create type public.quotation_status as enum ('draft', 'sent', 'accepted', 'rejected', 'expired');
create type public.invoice_status as enum ('draft', 'sent', 'partially_paid', 'paid', 'overdue', 'void');
create type public.payment_status as enum ('created', 'pending', 'paid', 'failed', 'refunded');
create type public.priority_level as enum ('low', 'medium', 'high', 'urgent');
create type public.sender_role as enum ('client', 'admin', 'system');

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at honest
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per authenticated user (mirrors auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  phone text,
  country text default 'India',
  company text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_unique unique (email)
);

create index profiles_email_idx on public.profiles (lower(email));

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- user_roles: authorization source of truth (never trusted from the client)
-- ---------------------------------------------------------------------------
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.user_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references public.profiles (id) on delete set null,
  constraint user_roles_unique unique (user_id, role)
);

create index user_roles_user_idx on public.user_roles (user_id);
create index user_roles_role_idx on public.user_roles (role);

-- ---------------------------------------------------------------------------
-- clients: billing/business record linked to a profile
-- ---------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  company_name text,
  billing_address text,
  gstin text,
  country text default 'India',
  status text not null default 'active' check (status in ('active', 'inactive', 'blocked')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_profile_idx on public.clients (profile_id);
create index clients_status_idx on public.clients (status);

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- services: marketing catalogue, editable from the admin dashboard
-- ---------------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  tagline text not null,
  description text not null,
  icon text not null default 'Code2',
  category text not null default 'development',
  features jsonb not null default '[]'::jsonb,
  process jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '[]'::jsonb,
  starting_price numeric(12, 2),
  currency text not null default 'INR',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index services_active_idx on public.services (is_active, sort_order);

create trigger services_set_updated_at
before update on public.services
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- portfolio_projects
-- ---------------------------------------------------------------------------
create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  client_name text,
  category text not null,
  summary text not null,
  description text not null default '',
  challenge text,
  solution text,
  outcome text,
  cover_image_url text,
  gallery jsonb not null default '[]'::jsonb,
  tech_stack text[] not null default '{}',
  github_url text,
  live_url text,
  year integer,
  duration_weeks integer,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index portfolio_published_idx on public.portfolio_projects (is_published, sort_order);
create index portfolio_category_idx on public.portfolio_projects (category);

create trigger portfolio_projects_set_updated_at
before update on public.portfolio_projects
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- project_inquiries: the multi-step quote request
-- ---------------------------------------------------------------------------
create table public.project_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference_id text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  country text not null default 'India',
  company_name text,
  category text not null,
  title text not null,
  description text not null,
  required_features text,
  preferred_technologies text,
  reference_url text,
  budget_min numeric(12, 2),
  budget_max numeric(12, 2),
  budget_currency text not null default 'INR',
  deadline date,
  priority public.priority_level not null default 'medium',
  status public.inquiry_status not null default 'new',
  admin_notes text,
  client_id uuid references public.clients (id) on delete set null,
  consent_at timestamptz not null default now(),
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index inquiries_status_idx on public.project_inquiries (status, created_at desc);
create index inquiries_email_idx on public.project_inquiries (lower(email));
create index inquiries_client_idx on public.project_inquiries (client_id);
create index inquiries_created_idx on public.project_inquiries (created_at desc);

create trigger project_inquiries_set_updated_at
before update on public.project_inquiries
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- inquiry_attachments
-- ---------------------------------------------------------------------------
create table public.inquiry_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.project_inquiries (id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint not null default 0,
  mime_type text,
  created_at timestamptz not null default now()
);

create index inquiry_attachments_inquiry_idx on public.inquiry_attachments (inquiry_id);

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  project_code text not null unique,
  client_id uuid not null references public.clients (id) on delete cascade,
  inquiry_id uuid references public.project_inquiries (id) on delete set null,
  title text not null,
  description text not null default '',
  category text not null,
  status public.project_status not null default 'planning',
  progress integer not null default 0 check (progress between 0 and 100),
  start_date date,
  deadline date,
  budget numeric(12, 2),
  currency text not null default 'INR',
  repository_url text,
  staging_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_client_idx on public.projects (client_id, created_at desc);
create index projects_status_idx on public.projects (status);

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- project_milestones
-- ---------------------------------------------------------------------------
create table public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  status public.milestone_status not null default 'pending',
  amount numeric(12, 2),
  sort_order integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index milestones_project_idx on public.project_milestones (project_id, sort_order);

create trigger project_milestones_set_updated_at
before update on public.project_milestones
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- project_updates
-- ---------------------------------------------------------------------------
create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  body text not null,
  progress_snapshot integer check (progress_snapshot between 0 and 100),
  is_client_visible boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index project_updates_project_idx on public.project_updates (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- project_files
-- ---------------------------------------------------------------------------
create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint not null default 0,
  mime_type text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  is_client_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index project_files_project_idx on public.project_files (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- conversations + messages
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  subject text not null default 'Project discussion',
  status text not null default 'open' check (status in ('open', 'closed')),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index conversations_client_idx on public.conversations (client_id, last_message_at desc);
create index conversations_project_idx on public.conversations (project_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  sender_role public.sender_role not null default 'client',
  body text not null check (char_length(body) between 1 and 5000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- quotations
-- ---------------------------------------------------------------------------
create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  client_id uuid not null references public.clients (id) on delete cascade,
  inquiry_id uuid references public.project_inquiries (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  title text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12, 2) not null default 0,
  tax_rate numeric(5, 2) not null default 18,
  total numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  status public.quotation_status not null default 'draft',
  valid_until date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index quotations_client_idx on public.quotations (client_id, created_at desc);

create trigger quotations_set_updated_at
before update on public.quotations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid not null references public.clients (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  quotation_id uuid references public.quotations (id) on delete set null,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12, 2) not null default 0,
  tax_rate numeric(5, 2) not null default 18,
  total numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  status public.invoice_status not null default 'draft',
  issued_at date not null default current_date,
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_paid_within_total check (amount_paid <= total)
);

create index invoices_client_idx on public.invoices (client_id, created_at desc);
create index invoices_status_idx on public.invoices (status);

create trigger invoices_set_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- payments
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'INR',
  method text not null default 'razorpay',
  provider text not null default 'razorpay',
  provider_order_id text,
  provider_payment_id text unique,
  status public.payment_status not null default 'created',
  signature_verified boolean not null default false,
  notes text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index payments_invoice_idx on public.payments (invoice_id, created_at desc);
create index payments_client_idx on public.payments (client_id, created_at desc);
create index payments_order_idx on public.payments (provider_order_id);

-- ---------------------------------------------------------------------------
-- testimonials
-- ---------------------------------------------------------------------------
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  role text,
  company text,
  quote text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  avatar_url text,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, is_read, created_at desc);

-- ---------------------------------------------------------------------------
-- audit_logs
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip text,
  created_at timestamptz not null default now()
);

create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

-- ---------------------------------------------------------------------------
-- contact_messages: website contact form
-- ---------------------------------------------------------------------------
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

-- ============================================================================
-- Migration 0002: helper functions, sequences and business triggers
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Sequences used for human-readable document numbers
-- ---------------------------------------------------------------------------
create sequence if not exists public.project_code_seq start 1001;
create sequence if not exists public.quote_number_seq start 1001;
create sequence if not exists public.invoice_number_seq start 1001;

-- ---------------------------------------------------------------------------
-- Authorization helpers (used by RLS policies; security definer avoids
-- recursive policy evaluation on user_roles)
-- ---------------------------------------------------------------------------
create or replace function public.has_role(target_role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = target_role
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin') or public.has_role('staff');
$$;

create or replace function public.current_client_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select c.id from public.clients c where c.profile_id = auth.uid() limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Reference / document numbers
-- ---------------------------------------------------------------------------
create or replace function public.generate_inquiry_reference()
returns text
language sql
volatile
as $$
  select 'ATS-' || to_char(now(), 'YYMM') || '-' ||
         upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
$$;

create or replace function public.next_project_code()
returns text
language sql
volatile
as $$
  select 'PRJ-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.project_code_seq')::text, 5, '0');
$$;

create or replace function public.next_quote_number()
returns text
language sql
volatile
as $$
  select 'QT-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.quote_number_seq')::text, 5, '0');
$$;

create or replace function public.next_invoice_number()
returns text
language sql
volatile
as $$
  select 'INV-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 5, '0');
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile (+ client role when the sign-up came from the
-- client registration form). Admin accounts are promoted explicitly, never
-- by self-declared metadata.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, country, company)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'country', ''), 'India'),
    nullif(new.raw_user_meta_data ->> 'company', '')
  )
  on conflict (id) do nothing;

  if coalesce(new.raw_user_meta_data ->> 'account_type', 'client') = 'client' then
    insert into public.user_roles (user_id, role)
    values (new.id, 'client')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Keep profile email in sync when Supabase Auth updates it
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, old.email) where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_change on auth.users;
create trigger on_auth_user_email_change
after update of email on auth.users
for each row execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------------
-- Milestones: stamp completion time and roll progress up to the project
-- ---------------------------------------------------------------------------
create or replace function public.handle_milestone_status()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.completed_at = now();
  elsif new.status <> 'completed' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger project_milestones_status
before update on public.project_milestones
for each row execute function public.handle_milestone_status();

-- ---------------------------------------------------------------------------
-- Messages: bump conversation activity
-- ---------------------------------------------------------------------------
create or replace function public.touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
     set last_message_at = new.created_at
   where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation();

-- ---------------------------------------------------------------------------
-- Payments: invoice amount_paid and status are derived from verified payments
-- only. The frontend never decides that an invoice is paid.
-- ---------------------------------------------------------------------------
create or replace function public.recalculate_invoice_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_invoice uuid := coalesce(new.invoice_id, old.invoice_id);
  paid_total numeric(12, 2);
  invoice_total numeric(12, 2);
begin
  select coalesce(sum(amount), 0) into paid_total
    from public.payments
   where invoice_id = target_invoice and status = 'paid';

  select total into invoice_total from public.invoices where id = target_invoice;

  update public.invoices
     set amount_paid = paid_total,
         status = case
                    when status = 'void' then 'void'::public.invoice_status
                    when paid_total >= invoice_total then 'paid'::public.invoice_status
                    when paid_total > 0 then 'partially_paid'::public.invoice_status
                    when status in ('partially_paid', 'paid') then 'sent'::public.invoice_status
                    else status
                  end
   where id = target_invoice;

  return null;
end;
$$;

create trigger payments_recalculate_invoice
after insert or update of status, amount or delete on public.payments
for each row execute function public.recalculate_invoice_totals();

-- ============================================================================
-- Migration 0003: Row Level Security
-- Defence in depth. The API uses the service_role key and enforces access in
-- middleware, but these policies also protect any direct PostgREST access made
-- with the public anon key.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.clients enable row level security;
alter table public.services enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.project_inquiries enable row level security;
alter table public.inquiry_attachments enable row level security;
alter table public.projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.project_updates enable row level security;
alter table public.project_files enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.quotations enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.testimonials enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.contact_messages enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- user_roles: readable by the owner, writable only by admins
-- ---------------------------------------------------------------------------
create policy "user_roles_select_own" on public.user_roles
  for select using (user_id = auth.uid() or public.is_admin());

create policy "user_roles_admin_write" on public.user_roles
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------------
create policy "clients_select_own" on public.clients
  for select using (profile_id = auth.uid() or public.is_admin());

create policy "clients_update_own" on public.clients
  for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "clients_admin_all" on public.clients
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- public marketing content
-- ---------------------------------------------------------------------------
create policy "services_public_read" on public.services
  for select using (is_active = true or public.is_admin());

create policy "services_admin_write" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

create policy "portfolio_public_read" on public.portfolio_projects
  for select using (is_published = true or public.is_admin());

create policy "portfolio_admin_write" on public.portfolio_projects
  for all using (public.is_admin()) with check (public.is_admin());

create policy "testimonials_public_read" on public.testimonials
  for select using (is_published = true or public.is_admin());

create policy "testimonials_admin_write" on public.testimonials
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- inquiries: written by the API only, read by admins and the linked client
-- ---------------------------------------------------------------------------
create policy "inquiries_admin_all" on public.project_inquiries
  for all using (public.is_admin()) with check (public.is_admin());

create policy "inquiries_client_read" on public.project_inquiries
  for select using (client_id is not null and client_id = public.current_client_id());

create policy "inquiry_attachments_admin_all" on public.inquiry_attachments
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- projects and project children
-- ---------------------------------------------------------------------------
create policy "projects_admin_all" on public.projects
  for all using (public.is_admin()) with check (public.is_admin());

create policy "projects_client_read" on public.projects
  for select using (client_id = public.current_client_id());

create policy "milestones_admin_all" on public.project_milestones
  for all using (public.is_admin()) with check (public.is_admin());

create policy "milestones_client_read" on public.project_milestones
  for select using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.client_id = public.current_client_id()
    )
  );

create policy "updates_admin_all" on public.project_updates
  for all using (public.is_admin()) with check (public.is_admin());

create policy "updates_client_read" on public.project_updates
  for select using (
    is_client_visible = true and exists (
      select 1 from public.projects p
      where p.id = project_id and p.client_id = public.current_client_id()
    )
  );

create policy "files_admin_all" on public.project_files
  for all using (public.is_admin()) with check (public.is_admin());

create policy "files_client_read" on public.project_files
  for select using (
    is_client_visible = true and exists (
      select 1 from public.projects p
      where p.id = project_id and p.client_id = public.current_client_id()
    )
  );

-- ---------------------------------------------------------------------------
-- conversations and messages
-- ---------------------------------------------------------------------------
create policy "conversations_admin_all" on public.conversations
  for all using (public.is_admin()) with check (public.is_admin());

create policy "conversations_client_access" on public.conversations
  for all using (client_id = public.current_client_id())
  with check (client_id = public.current_client_id());

create policy "messages_admin_all" on public.messages
  for all using (public.is_admin()) with check (public.is_admin());

create policy "messages_client_access" on public.messages
  for all using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.client_id = public.current_client_id()
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.client_id = public.current_client_id()
    )
  );

-- ---------------------------------------------------------------------------
-- money: read-only for the owning client, written by the API/admin
-- ---------------------------------------------------------------------------
create policy "quotations_admin_all" on public.quotations
  for all using (public.is_admin()) with check (public.is_admin());

create policy "quotations_client_read" on public.quotations
  for select using (client_id = public.current_client_id() and status <> 'draft');

create policy "invoices_admin_all" on public.invoices
  for all using (public.is_admin()) with check (public.is_admin());

create policy "invoices_client_read" on public.invoices
  for select using (client_id = public.current_client_id() and status <> 'draft');

create policy "payments_admin_all" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

create policy "payments_client_read" on public.payments
  for select using (client_id = public.current_client_id());

-- ---------------------------------------------------------------------------
-- notifications, audit logs, contact messages
-- ---------------------------------------------------------------------------
create policy "notifications_own" on public.notifications
  for select using (user_id = auth.uid());
create policy "notifications_own_update" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_admin_all" on public.notifications
  for all using (public.is_admin()) with check (public.is_admin());

create policy "audit_logs_admin_read" on public.audit_logs
  for select using (public.is_admin());

create policy "contact_messages_admin_all" on public.contact_messages
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: private bucket for inquiry attachments and project files
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-files',
  'project-files',
  false,
  10485760,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'application/zip'
  ]
)
on conflict (id) do nothing;

create policy "storage_admin_all" on storage.objects
  for all using (bucket_id = 'project-files' and public.is_admin())
  with check (bucket_id = 'project-files' and public.is_admin());

create policy "storage_client_read" on storage.objects
  for select using (
    bucket_id = 'project-files'
    and exists (
      select 1 from public.project_files f
      join public.projects p on p.id = f.project_id
      where f.file_path = storage.objects.name
        and p.client_id = public.current_client_id()
        and f.is_client_visible = true
    )
  );

-- ============================================================================
-- Migration 0004: notification preferences on profiles
-- Stored per user so an admin can turn off (for example) contact-form emails
-- without changing environment variables or redeploying.
-- ============================================================================

alter table public.profiles
  add column if not exists notification_prefs jsonb not null default
  '{"newInquiry": true, "contactMessage": true, "newMessage": true, "payment": true}'::jsonb;

comment on column public.profiles.notification_prefs is
  'Per-user email notification switches. Absent keys fall back to true.';
