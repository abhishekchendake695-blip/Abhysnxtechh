/* Pages: admin */
import { ArrowLeft, ArrowRight, Banknote, BellRing, Briefcase, CalendarClock, CheckCircle2, ExternalLink, FileText, Filter, FolderKanban, KeyRound, MessageSquare, Paperclip, Pencil, Plus, Receipt, Save, Search, Send, ShieldCheck, Trash2, TrendingUp, Upload, Users, Wallet, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { budgetLabel, categoryLabels, cn, formatCurrency, formatDate, formatDateTime, formatFileSize, passwordProblem, priorityLabels, projectStatusLabels, relativeTime, useAsyncData, useDocumentMeta } from './core';
import { ApiError, adminApi, authApi } from './api';
import { Badge, Button, ButtonLink, Card, CardHeader, Checkbox, DataState, EmptyState, Input, Modal, PageHeader, ProgressBar, Select, SkeletonCard, SkeletonRows, StatCard, StatusPill, TableShell, Td, Textarea, Th } from './ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth, useToast } from './providers';
import type { Inquiry, InquiryStatus, LineItem, Message, MilestoneStatus, PortfolioProject, Service, Testimonial } from './types';

/* ---------- from pages/admin/AdminDashboardPage.tsx ---------- */
export function AdminDashboardPage() {
  useDocumentMeta('Admin overview', 'Business overview: inquiries, projects, revenue and outstanding payments.');
  const { data, loading, error, reload } = useAsyncData(() => adminApi.stats(), []);

  const maxRevenue = Math.max(1, ...(data?.revenueByMonth ?? []).map((item) => item.total));

  return (
    <div>
      <PageHeader
        title="Business overview"
        description="Live numbers from the database — no cached dashboards."
        actions={
          <>
            <ButtonLink to="/admin/inquiries" variant="secondary" size="sm">
              Review inquiries
            </ButtonLink>
            <ButtonLink to="/admin/finance" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Finance
            </ButtonLink>
          </>
        }
      />

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        skeleton={
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
            <SkeletonCard />
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="New inquiries" value={data?.totals.newInquiries ?? 0} icon={<Briefcase className="h-4 w-4" />} hint={`${data?.totals.inquiries ?? 0} total`} />
            <StatCard label="Active projects" value={data?.totals.activeProjects ?? 0} icon={<FolderKanban className="h-4 w-4" />} tone="brand" />
            <StatCard
              label="Verified revenue"
              value={formatCurrency(data?.totals.revenue ?? 0)}
              icon={<TrendingUp className="h-4 w-4" />}
              tone="success"
            />
            <StatCard
              label="Outstanding"
              value={formatCurrency(data?.totals.outstandingAmount ?? 0)}
              icon={<Wallet className="h-4 w-4" />}
              tone={data?.totals.outstandingAmount ? 'warning' : 'success'}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card>
              <CardHeader title="Revenue, last 6 months" description="Only verified payments count." />
              <div className="flex h-44 items-end gap-2">
                {(data?.revenueByMonth ?? []).map((month) => {
                  const height = Math.round((month.total / maxRevenue) * 100);
                  return (
                    <div key={month.month} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[10px] text-muted">
                        {month.total > 0 ? formatCurrency(month.total) : '—'}
                      </span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-brand/60 to-brand transition-all"
                          style={{ height: `${Math.max(height, month.total > 0 ? 6 : 1)}%` }}
                          title={`${month.month}: ${formatCurrency(month.total)}`}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-muted">{month.month.slice(5)}/{month.month.slice(2, 4)}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted">Clients</p>
                    <p className="text-xl font-semibold text-ink">{data?.totals.clients ?? 0}</p>
                  </div>
                  <Users className="h-5 w-5 text-brand" aria-hidden />
                </div>
                <Link to="/admin/clients" className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
                  Manage clients <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted">Completed projects</p>
                    <p className="text-xl font-semibold text-ink">{data?.totals.completedProjects ?? 0}</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
                </div>
                <Link to="/admin/projects" className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
                  Open projects <ArrowRight className="h-3 w-3" aria-hidden />
                </Link>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader
              title="Latest inquiries"
              description="Newest first. Accept one to create a project and client account."
              action={
                <ButtonLink to="/admin/inquiries" variant="ghost" size="sm">
                  All inquiries
                </ButtonLink>
              }
            />
            {(data?.recentInquiries ?? []).length === 0 ? (
              <EmptyState title="No inquiries yet" description="Website submissions appear here in real time." />
            ) : (
              <ul className="divide-y divide-line">
                {(data?.recentInquiries ?? []).map((inquiry) => (
                  <li key={inquiry.id}>
                    <Link
                      to="/admin/inquiries"
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 transition hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-ink">{inquiry.title}</p>
                        <p className="text-[11px] text-muted">
                          <span className="font-mono">{inquiry.reference_id}</span> · {inquiry.full_name} ·{' '}
                          {relativeTime(inquiry.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={inquiry.priority} />
                        <StatusPill status={inquiry.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </DataState>
    </div>
  );
}

/* ---------- from pages/admin/AdminInquiriesPage.tsx ---------- */
const INQUIRY_STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'converted', label: 'Converted' },
];

export function AdminInquiriesPage() {
  useDocumentMeta('Inquiries', 'Review, qualify and convert project inquiries into engagements.');

  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ status: 'all', search: '' });
  const { data, loading, error, reload } = useAsyncData(() => adminApi.inquiries(query), [query]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const detail = useAsyncData(
    async () => (activeId ? adminApi.inquiry(activeId) : Promise.resolve(null)),
    [activeId],
  );

  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptForm, setAcceptForm] = useState({ projectTitle: '', budget: '', deadline: '', createClientAccount: true });

  const inquiry: Inquiry | null = detail.data?.inquiry ?? null;

  const openInquiry = (row: Inquiry) => {
    setActiveId(row.id);
    setNotes(row.admin_notes ?? '');
    setAcceptForm({
      projectTitle: row.title,
      budget: row.budget_max ? String(row.budget_max) : '',
      deadline: row.deadline ?? '',
      createClientAccount: true,
    });
  };

  const updateStatus = async (next: InquiryStatus) => {
    if (!inquiry) return;
    try {
      await adminApi.updateInquiry(inquiry.id, { status: next });
      toast.success('Status updated', `Inquiry is now "${next}". The client has been emailed.`);
      detail.reload();
      reload();
    } catch (cause) {
      toast.error('Could not update', cause instanceof ApiError ? cause.message : 'Please retry.');
    }
  };

  const saveNotes = async () => {
    if (!inquiry) return;
    setSavingNotes(true);
    try {
      await adminApi.updateInquiry(inquiry.id, { adminNotes: notes });
      toast.success('Notes saved', 'Internal only — the client never sees these.');
      detail.reload();
    } catch (cause) {
      toast.error('Could not save notes', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSavingNotes(false);
    }
  };

  const accept = async () => {
    if (!inquiry) return;
    setAccepting(true);
    try {
      const result = await adminApi.acceptInquiry(inquiry.id, {
        projectTitle: acceptForm.projectTitle || undefined,
        budget: acceptForm.budget ? Number(acceptForm.budget) : undefined,
        deadline: acceptForm.deadline || undefined,
        createClientAccount: acceptForm.createClientAccount,
      });
      toast.success(
        'Project created',
        `${result.project.project_code}${result.accountCreated ? ' · client account created, reset link emailed' : ''}`,
      );
      setActiveId(null);
      reload();
    } catch (cause) {
      toast.error('Could not accept', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setAccepting(false);
    }
  };

  const rows = data?.data ?? [];
  const total = data?.meta.total ?? 0;

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
    return counts;
  }, [rows]);

  return (
    <div>
      <PageHeader
        title="Inquiries"
        description={`${total} total request${total === 1 ? '' : 's'}. Accepting one creates the client record, project and kickoff thread.`}
      />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Input
          label="Search"
          placeholder="Name, email, title or reference"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          containerClassName="w-full sm:w-72"
        />
        <Select
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={INQUIRY_STATUS_OPTIONS}
          containerClassName="w-full sm:w-44"
        />
        <Button
          onClick={() => setQuery({ status, search: search.trim() })}
          leftIcon={<Filter className="h-4 w-4" />}
        >
          Apply
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setSearch('');
            setStatus('all');
            setQuery({ status: 'all', search: '' });
          }}
          leftIcon={<X className="h-4 w-4" />}
        >
          Reset
        </Button>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonRows rows={6} />}>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No inquiries match"
            description="Try a different status or clear the search."
          />
        ) : (
          <TableShell>
            <thead>
              <tr>
                <Th>Reference</Th>
                <Th>Client</Th>
                <Th>Project</Th>
                <Th>Priority</Th>
                <Th>Status</Th>
                <Th>Received</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-bg/50">
                  <Td className="font-mono text-[11.5px]">{row.reference_id}</Td>
                  <Td>
                    <p className="text-[12.5px] font-medium">{row.full_name}</p>
                    <p className="text-[11px] text-muted">{row.email}</p>
                  </Td>
                  <Td>
                    <p className="max-w-[220px] truncate text-[12.5px]">{row.title}</p>
                    <p className="text-[11px] text-muted">{categoryLabels[row.category]}</p>
                  </Td>
                  <Td>
                    <StatusPill status={row.priority} label={priorityLabels[row.priority]} />
                  </Td>
                  <Td>
                    <StatusPill status={row.status} />
                  </Td>
                  <Td className="text-[11.5px] text-muted">{formatDate(row.created_at)}</Td>
                  <Td className="text-right">
                    <Button size="sm" variant="secondary" onClick={() => openInquiry(row)}>
                      Open
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </DataState>

      {Object.keys(statusCounts).length > 0 ? (
        <p className="mt-3 text-[11.5px] text-muted">
          On this page: {Object.entries(statusCounts).map(([key, value]) => `${key} ${value}`).join(' · ')}
        </p>
      ) : null}

      <Modal
        open={Boolean(activeId)}
        onClose={() => setActiveId(null)}
        title={inquiry ? inquiry.title : 'Inquiry'}
        description={inquiry ? `${inquiry.reference_id} · received ${formatDateTime(inquiry.created_at)}` : undefined}
        size="lg"
      >
        {detail.loading ? (
          <SkeletonRows rows={6} />
        ) : detail.error ? (
          <p className="text-[13px] text-danger">{detail.error}</p>
        ) : inquiry ? (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ['Contact', inquiry.full_name],
                ['Email', inquiry.email],
                ['Phone', inquiry.phone],
                ['Country', inquiry.country],
                ['Company', inquiry.company_name ?? 'Not provided'],
                ['Category', categoryLabels[inquiry.category]],
                ['Budget', budgetLabel(inquiry.budget_min, inquiry.budget_max, inquiry.budget_currency)],
                ['Deadline', formatDate(inquiry.deadline)],
                ['Priority', priorityLabels[inquiry.priority]],
                ['Reference link', inquiry.reference_url ?? 'None'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line bg-bg/40 px-2.5 py-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
                  <p className="break-words text-[12.5px] text-ink">{value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Description</p>
              <p className="mt-1 whitespace-pre-line rounded-lg border border-line p-2.5 text-[12.5px] leading-6 text-ink">
                {inquiry.description}
              </p>
            </div>

            {inquiry.required_features ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Required features</p>
                <p className="mt-1 whitespace-pre-line text-[12.5px] leading-6 text-muted">{inquiry.required_features}</p>
              </div>
            ) : null}

            {(detail.data?.attachments ?? []).length > 0 ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Attachments</p>
                <ul className="mt-1 space-y-1">
                  {(detail.data?.attachments ?? []).map((file) => (
                    <li key={file.id} className="truncate text-[12px] text-ink">
                      {file.file_name}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Update status"
                value={inquiry.status}
                onChange={(event) => void updateStatus(event.target.value as InquiryStatus)}
                options={INQUIRY_STATUS_OPTIONS.filter((option) => option.value !== 'all')}
                hint="The client is emailed on every change."
              />
              <div className="flex items-end">
                {inquiry.status === 'converted' ? (
                  <p className="flex items-center gap-1.5 text-[12px] text-success">
                    <CheckCircle2 className="h-4 w-4" aria-hidden /> Converted to a project
                  </p>
                ) : (
                  <Button
                    onClick={() => void accept()}
                    loading={accepting}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    fullWidth
                  >
                    Accept &amp; create project
                  </Button>
                )}
              </div>
            </div>

            {inquiry.status !== 'converted' ? (
              <Card className="bg-bg/40 p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Project details on accept</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input
                    label="Project title"
                    value={acceptForm.projectTitle}
                    onChange={(event) => setAcceptForm({ ...acceptForm, projectTitle: event.target.value })}
                  />
                  <Input
                    label="Budget (INR)"
                    type="number"
                    value={acceptForm.budget}
                    onChange={(event) => setAcceptForm({ ...acceptForm, budget: event.target.value })}
                  />
                  <Input
                    label="Deadline"
                    type="date"
                    value={acceptForm.deadline}
                    onChange={(event) => setAcceptForm({ ...acceptForm, deadline: event.target.value })}
                  />
                </div>
              </Card>
            ) : null}

            <div>
              <Textarea
                label="Internal notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                hint="Never shown to the client."
              />
              <div className="mt-2 flex justify-end">
                <Button size="sm" variant="secondary" onClick={() => void saveNotes()} loading={savingNotes}>
                  Save notes
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- from pages/admin/AdminProjectsPage.tsx ---------- */
const PROJECT_STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'planning', label: 'Planning' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'review', label: 'In review' },
  { value: 'completed', label: 'Completed' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'cancelled', label: 'Cancelled' },
];

const CATEGORY_OPTIONS = [
  { value: 'website', label: 'Website' },
  { value: 'ai_ml', label: 'AI / ML' },
  { value: 'android', label: 'Android app' },
  { value: 'business_software', label: 'Business software' },
  { value: 'education_software', label: 'Education software' },
];

export function AdminProjectsPage() {
  useDocumentMeta('Projects', 'Create projects, track progress and manage delivery.');
  const toast = useToast();

  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ status: 'all', search: '' });
  const { data, loading, error, reload } = useAsyncData(() => adminApi.projects(query), [query]);

  const clients = useAsyncData(() => adminApi.clients({}), []);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    title: '',
    category: 'website',
    description: '',
    status: 'planning',
    budget: '',
    deadline: '',
    startDate: new Date().toISOString().slice(0, 10),
  });

  const create = async () => {
    if (!form.clientId) {
      toast.error('Pick a client', 'A project must belong to a client record.');
      return;
    }
    if (form.title.trim().length < 3) {
      toast.error('Title too short', 'Give the project a clear name.');
      return;
    }
    setSaving(true);
    try {
      await adminApi.createProject({
        clientId: form.clientId,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        status: form.status,
        progress: 0,
        startDate: form.startDate || undefined,
        deadline: form.deadline || undefined,
        budget: form.budget ? Number(form.budget) : undefined,
        currency: 'INR',
      });
      toast.success('Project created', 'Add milestones to start tracking delivery.');
      setOpen(false);
      setForm({ ...form, title: '', description: '', budget: '', deadline: '' });
      reload();
    } catch (cause) {
      toast.error('Could not create project', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const rows = data?.data ?? [];

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Delivery tracking, milestones and client-visible updates."
        actions={
          <Button size="sm" onClick={() => setOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            New project
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Input
          label="Search"
          placeholder="Title or project code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          containerClassName="w-full sm:w-64"
        />
        <Select
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={PROJECT_STATUS_OPTIONS}
          containerClassName="w-full sm:w-44"
        />
        <Button onClick={() => setQuery({ status, search: search.trim() })} leftIcon={<Search className="h-4 w-4" />}>
          Apply
        </Button>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonRows rows={5} />}>
        {rows.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" />}
            title="No projects yet"
            description="Create one here, or accept an inquiry to generate it automatically."
            action={<Button size="sm" onClick={() => setOpen(true)}>New project</Button>}
          />
        ) : (
          <TableShell>
            <thead>
              <tr>
                <Th>Project</Th>
                <Th>Client</Th>
                <Th>Status</Th>
                <Th>Progress</Th>
                <Th>Deadline</Th>
                <Th className="text-right">Budget</Th>
                <Th className="text-right"></Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-bg/50">
                  <Td>
                    <p className="max-w-[220px] truncate text-[12.5px] font-medium">{row.title}</p>
                    <p className="font-mono text-[10.5px] text-muted">{row.project_code}</p>
                  </Td>
                  <Td>
                    <p className="text-[12px]">{row.clients?.profiles?.full_name ?? row.clients?.company_name ?? '—'}</p>
                    <p className="text-[10.5px] text-muted">{row.clients?.profiles?.email ?? ''}</p>
                  </Td>
                  <Td>
                    <StatusPill status={row.status} label={projectStatusLabels[row.status]} />
                  </Td>
                  <Td className="w-32">
                    <ProgressBar value={row.progress} label="" />
                  </Td>
                  <Td className="text-[11.5px] text-muted">{formatDate(row.deadline)}</Td>
                  <Td className="text-right text-[12px]">
                    {row.budget ? formatCurrency(Number(row.budget), row.currency) : '—'}
                  </Td>
                  <Td className="text-right">
                    <Link
                      to={`/admin/projects/${row.id}`}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                    >
                      Open <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </DataState>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New project"
        description="Projects appear immediately in the client dashboard."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void create()} loading={saving}>
              Create project
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Client"
            value={form.clientId}
            onChange={(event) => setForm({ ...form, clientId: event.target.value })}
            options={[
              { value: '', label: 'Select a client…' },
              ...(clients.data?.data ?? []).map((client) => ({
                value: client.id,
                label: `${client.profiles?.full_name ?? 'Client'}${client.company_name ? ` · ${client.company_name}` : ''} (${client.profiles?.email ?? ''})`,
              })),
            ]}
          />
          <Input label="Project title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              options={CATEGORY_OPTIONS}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              options={PROJECT_STATUS_OPTIONS.filter((option) => option.value !== 'all')}
            />
            <Input
              label="Budget (INR)"
              type="number"
              value={form.budget}
              onChange={(event) => setForm({ ...form, budget: event.target.value })}
            />
            <Input
              label="Deadline"
              type="date"
              value={form.deadline}
              onChange={(event) => setForm({ ...form, deadline: event.target.value })}
            />
          </div>
          <Input
            label="Description"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            hint="Visible to the client."
          />
        </div>
      </Modal>
    </div>
  );
}

/* ---------- from pages/admin/AdminProjectDetailPage.tsx ---------- */
const MILESTONE_STATUS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
];

export function AdminProjectDetailPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { data, loading, error, reload } = useAsyncData(() => adminApi.project(id), [id]);

  const [progress, setProgress] = useState<number | null>(null);
  const [savingProgress, setSavingProgress] = useState(false);

  const [milestone, setMilestone] = useState({ title: '', dueDate: '', amount: '', status: 'pending' });
  const [addingMilestone, setAddingMilestone] = useState(false);

  const [update, setUpdate] = useState({ title: '', body: '', progressSnapshot: '', isClientVisible: true });
  const [postingUpdate, setPostingUpdate] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  useDocumentMeta(data?.project.title ?? 'Project', 'Milestones, updates and files for this project.');

  const currentProgress = progress ?? data?.project.progress ?? 0;

  const saveProgress = async (value: number) => {
    setSavingProgress(true);
    try {
      await adminApi.updateProject(id, { progress: value });
      toast.success('Progress updated', `Client dashboard now shows ${value}%.`);
      reload();
    } catch (cause) {
      toast.error('Could not update', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSavingProgress(false);
    }
  };

  const addMilestone = async () => {
    if (milestone.title.trim().length < 2) {
      toast.error('Add a title', 'Milestone titles show in the client portal.');
      return;
    }
    setAddingMilestone(true);
    try {
      await adminApi.createMilestone(id, {
        title: milestone.title.trim(),
        dueDate: milestone.dueDate || undefined,
        amount: milestone.amount ? Number(milestone.amount) : undefined,
        status: milestone.status,
        sortOrder: (data?.milestones.length ?? 0) + 1,
      });
      toast.success('Milestone added', 'Visible to the client immediately.');
      setMilestone({ title: '', dueDate: '', amount: '', status: 'pending' });
      reload();
    } catch (cause) {
      toast.error('Could not add milestone', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setAddingMilestone(false);
    }
  };

  const setMilestoneStatus = async (milestoneId: string, status: MilestoneStatus) => {
    try {
      await adminApi.updateMilestone(id, milestoneId, { status });
      toast.success('Milestone updated', status === 'completed' ? 'Client notified by email.' : 'Status saved.');
      reload();
    } catch (cause) {
      toast.error('Could not update', cause instanceof ApiError ? cause.message : 'Please retry.');
    }
  };

  const removeMilestone = async (milestoneId: string) => {
    try {
      await adminApi.deleteMilestone(id, milestoneId);
      toast.info('Milestone deleted', 'It is removed from the client view.');
      reload();
    } catch (cause) {
      toast.error('Could not delete', cause instanceof ApiError ? cause.message : 'Please retry.');
    }
  };

  const postUpdate = async () => {
    if (update.title.trim().length < 3 || update.body.trim().length < 3) {
      toast.error('Add a title and body', 'Both are required.');
      return;
    }
    setPostingUpdate(true);
    try {
      await adminApi.createUpdate(id, {
        title: update.title.trim(),
        body: update.body.trim(),
        progressSnapshot: update.progressSnapshot ? Number(update.progressSnapshot) : undefined,
        isClientVisible: update.isClientVisible,
      });
      toast.success('Update published', update.isClientVisible ? 'Client notified.' : 'Internal only.');
      setUpdate({ title: '', body: '', progressSnapshot: '', isClientVisible: true });
      reload();
    } catch (cause) {
      toast.error('Could not publish', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setPostingUpdate(false);
    }
  };

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
      await adminApi.uploadFile(id, file, true);
      toast.success('File uploaded', 'The client can download it from their dashboard.');
      reload();
    } catch (cause) {
      toast.error('Upload failed', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <Link to="/admin/projects" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-brand">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All projects
      </Link>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonCard />}>
        {data ? (
          <>
            <PageHeader
              title={data.project.title}
              description={`${data.project.project_code} · ${data.project.category} · client ${data.project.clients?.profiles?.email ?? ''}`}
              actions={<StatusPill status={data.project.status} label={projectStatusLabels[data.project.status]} />}
            />

            <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <div className="space-y-4">
                <Card>
                  <CardHeader title="Delivery progress" description="Drag the slider and save — the client sees it immediately." />
                  <div className="space-y-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={currentProgress}
                      onChange={(event) => setProgress(Number(event.target.value))}
                      className="w-full accent-brand"
                      aria-label="Project progress"
                    />
                    <ProgressBar value={currentProgress} label="Progress" />
                    <div className="flex items-center justify-between">
                      <Select
                        label="Status"
                        value={data.project.status}
                        onChange={(event) => {
                          void adminApi
                            .updateProject(id, { status: event.target.value })
                            .then(() => {
                              toast.success('Status updated', 'Client dashboard reflects the change.');
                              reload();
                            })
                            .catch((cause: unknown) =>
                              toast.error('Could not update', cause instanceof ApiError ? cause.message : 'Retry.'),
                            );
                        }}
                        options={[
                          { value: 'planning', label: 'Planning' },
                          { value: 'in_progress', label: 'In progress' },
                          { value: 'review', label: 'In review' },
                          { value: 'completed', label: 'Completed' },
                          { value: 'on_hold', label: 'On hold' },
                          { value: 'cancelled', label: 'Cancelled' },
                        ]}
                        containerClassName="w-44"
                      />
                      <Button onClick={() => void saveProgress(currentProgress)} loading={savingProgress}>
                        Save progress
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Milestones" description="Completing a milestone emails the client." />
                  {data.milestones.length === 0 ? (
                    <p className="text-[13px] text-muted">No milestones yet — add the first one below.</p>
                  ) : (
                    <ul className="space-y-2">
                      {data.milestones.map((item) => (
                        <li key={item.id} className="rounded-xl border border-line p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                              <p className="flex items-center gap-2 text-[11px] text-muted">
                                <CalendarClock className="h-3 w-3" aria-hidden />
                                {formatDate(item.due_date)}
                                {item.amount ? ` · ${formatCurrency(Number(item.amount))}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <select
                                value={item.status}
                                onChange={(event) => void setMilestoneStatus(item.id, event.target.value as MilestoneStatus)}
                                className="h-8 rounded-lg border border-line bg-surface px-2 text-[11.5px] text-ink"
                                aria-label={`Status for ${item.title}`}
                              >
                                {MILESTONE_STATUS.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => void removeMilestone(item.id)}
                                className="rounded p-1.5 text-muted hover:text-danger"
                                aria-label={`Delete ${item.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          {item.completed_at ? (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-success">
                              <CheckCircle2 className="h-3 w-3" aria-hidden /> Completed {formatDate(item.completed_at)}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 grid gap-2 rounded-xl border border-dashed border-line p-3 sm:grid-cols-[1fr_130px_120px_auto]">
                    <Input
                      label="New milestone"
                      value={milestone.title}
                      onChange={(event) => setMilestone({ ...milestone, title: event.target.value })}
                      placeholder="Design handover"
                    />
                    <Input
                      label="Due"
                      type="date"
                      value={milestone.dueDate}
                      onChange={(event) => setMilestone({ ...milestone, dueDate: event.target.value })}
                    />
                    <Input
                      label="Amount"
                      type="number"
                      value={milestone.amount}
                      onChange={(event) => setMilestone({ ...milestone, amount: event.target.value })}
                    />
                    <div className="flex items-end">
                      <Button size="sm" onClick={() => void addMilestone()} loading={addingMilestone} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                        Add
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Publish an update" description="Shown in the client dashboard and emailed if client-visible." />
                  <div className="space-y-3">
                    <Input
                      label="Title"
                      value={update.title}
                      onChange={(event) => setUpdate({ ...update, title: event.target.value })}
                      placeholder="Sprint 3 complete"
                    />
                    <Textarea
                      label="Update"
                      rows={4}
                      value={update.body}
                      onChange={(event) => setUpdate({ ...update, body: event.target.value })}
                      placeholder="What shipped, what is next, what is blocked."
                    />
                    <div className="flex flex-wrap items-end gap-3">
                      <Input
                        label="Progress snapshot (%)"
                        type="number"
                        min={0}
                        max={100}
                        value={update.progressSnapshot}
                        onChange={(event) => setUpdate({ ...update, progressSnapshot: event.target.value })}
                        containerClassName="w-40"
                      />
                      <label className="flex items-center gap-2 pb-2 text-[12.5px] text-muted">
                        <input
                          type="checkbox"
                          checked={update.isClientVisible}
                          onChange={(event) => setUpdate({ ...update, isClientVisible: event.target.checked })}
                          className="h-4 w-4 rounded border-line text-brand"
                        />
                        Visible to client
                      </label>
                      <Button onClick={() => void postUpdate()} loading={postingUpdate} leftIcon={<Send className="h-4 w-4" />}>
                        Publish
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Published updates" />
                  {data.updates.length === 0 ? (
                    <p className="text-[13px] text-muted">No updates yet.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {data.updates.map((item) => (
                        <li key={item.id} className="rounded-xl border border-line p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                            <span className="text-[10.5px] text-muted">{formatDateTime(item.created_at)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-muted">{item.body}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              <aside className="space-y-4">
                <Card>
                  <CardHeader title="Files" description="Shared with the client via expiring links." />
                  {data.files.length === 0 ? (
                    <p className="text-[13px] text-muted">No files yet.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {data.files.map((file) => (
                        <li key={file.id} className="flex items-center gap-2 rounded-lg border border-line p-2">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11.5px] text-ink">{file.file_name}</p>
                            <p className="text-[10px] text-muted">{formatFileSize(file.file_size)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <input
                    ref={fileInput}
                    type="file"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadFile(file);
                      event.target.value = '';
                    }}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    className="mt-3"
                    loading={uploading}
                    onClick={() => fileInput.current?.click()}
                    leftIcon={<Upload className="h-3.5 w-3.5" />}
                  >
                    Upload file
                  </Button>
                  <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-muted">
                    <Paperclip className="h-3 w-3" aria-hidden /> Max 10 MB per file
                  </p>
                </Card>

                <Card>
                  <CardHeader title="Invoices" />
                  {data.invoices.length === 0 ? (
                    <p className="text-[13px] text-muted">No invoices for this project.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {data.invoices.map((invoice) => (
                        <li key={invoice.id} className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="font-mono">{invoice.invoice_number}</span>
                          <span className="text-muted">{formatCurrency(Number(invoice.total))}</span>
                          <StatusPill status={invoice.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/admin/finance" className="mt-3 inline-block text-[12px] font-semibold text-brand hover:underline">
                    Go to finance
                  </Link>
                </Card>
              </aside>
            </div>
          </>
        ) : (
          <EmptyState title="Project not found" />
        )}
      </DataState>
    </div>
  );
}

/* ---------- from pages/admin/AdminClientsPage.tsx ---------- */
export function AdminClientsPage() {
  useDocumentMeta('Clients', 'Client accounts, projects and billing history.');
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useAsyncData(() => adminApi.clients({ search: query }), [query]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const detail = useAsyncData(async () => (activeId ? adminApi.client(activeId) : Promise.resolve(null)), [activeId]);
  const [edit, setEdit] = useState({ companyName: '', billingAddress: '', gstin: '', status: 'active', notes: '' });
  const [saving, setSaving] = useState(false);

  const openClient = async (id: string) => {
    setActiveId(id);
    try {
      const result = await adminApi.client(id);
      setEdit({
        companyName: result.client.company_name ?? '',
        billingAddress: result.client.billing_address ?? '',
        gstin: result.client.gstin ?? '',
        status: result.client.status,
        notes: '',
      });
    } catch {
      /* the modal shows its own error state */
    }
  };

  const save = async () => {
    if (!activeId) return;
    setSaving(true);
    try {
      await adminApi.updateClient(activeId, edit);
      toast.success('Client updated', 'Changes saved.');
      detail.reload();
      reload();
    } catch (cause) {
      toast.error('Could not save', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const rows = data?.data ?? [];

  return (
    <div>
      <PageHeader title="Clients" description="Every account that can sign in to the client portal." />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Input
          label="Search clients"
          placeholder="Name, email or company"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          containerClassName="w-full sm:w-80"
          onKeyDown={(event) => event.key === 'Enter' && setQuery(search.trim())}
        />
        <Button onClick={() => setQuery(search.trim())} leftIcon={<Search className="h-4 w-4" />}>
          Search
        </Button>
      </div>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonRows rows={5} />}>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No clients yet"
            description="Clients are created when someone registers, or when you accept an inquiry."
          />
        ) : (
          <TableShell>
            <thead>
              <tr>
                <Th>Client</Th>
                <Th>Company</Th>
                <Th>Country</Th>
                <Th>Status</Th>
                <Th>Since</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-bg/50">
                  <Td>
                    <p className="text-[12.5px] font-medium">{row.profiles?.full_name || 'Unnamed'}</p>
                    <p className="text-[11px] text-muted">{row.profiles?.email}</p>
                  </Td>
                  <Td className="text-[12px]">{row.company_name ?? '—'}</Td>
                  <Td className="text-[12px] text-muted">{row.country ?? '—'}</Td>
                  <Td>
                    <StatusPill status={row.status} />
                  </Td>
                  <Td className="text-[11.5px] text-muted">{formatDate(row.created_at)}</Td>
                  <Td className="text-right">
                    <Button size="sm" variant="secondary" onClick={() => void openClient(row.id)}>
                      Open
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </DataState>

      <Modal
        open={Boolean(activeId)}
        onClose={() => setActiveId(null)}
        title={detail.data?.client.profiles?.full_name ?? 'Client'}
        description={detail.data?.client.profiles?.email}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActiveId(null)}>
              Close
            </Button>
            <Button onClick={() => void save()} loading={saving}>
              Save changes
            </Button>
          </>
        }
      >
        {detail.loading ? (
          <SkeletonRows rows={4} />
        ) : detail.error ? (
          <p className="text-[13px] text-danger">{detail.error}</p>
        ) : detail.data ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Company name"
                value={edit.companyName}
                onChange={(event) => setEdit({ ...edit, companyName: event.target.value })}
              />
              <Input
                label="GSTIN"
                value={edit.gstin}
                onChange={(event) => setEdit({ ...edit, gstin: event.target.value })}
              />
              <Select
                label="Account status"
                value={edit.status}
                onChange={(event) => setEdit({ ...edit, status: event.target.value })}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                  { value: 'blocked', label: 'Blocked' },
                ]}
              />
              <Input
                label="Phone"
                value={detail.data.client.profiles?.phone ?? ''}
                disabled
                hint="The client edits this themselves."
              />
            </div>
            <Textarea
              label="Billing address"
              rows={2}
              value={edit.billingAddress}
              onChange={(event) => setEdit({ ...edit, billingAddress: event.target.value })}
            />
            <Textarea
              label="Internal notes"
              rows={2}
              value={edit.notes}
              onChange={(event) => setEdit({ ...edit, notes: event.target.value })}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Projects</p>
                {(detail.data.projects ?? []).length === 0 ? (
                  <p className="mt-1 text-[12px] text-muted">None yet.</p>
                ) : (
                  <ul className="mt-1.5 space-y-1.5">
                    {(detail.data.projects ?? []).map((project) => (
                      <li key={project.id} className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate">{project.title}</span>
                        <StatusPill status={project.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Invoices</p>
                {(detail.data.invoices ?? []).length === 0 ? (
                  <p className="mt-1 text-[12px] text-muted">None yet.</p>
                ) : (
                  <ul className="mt-1.5 space-y-1.5">
                    {(detail.data.invoices ?? []).map((invoice) => (
                      <li key={invoice.id} className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-mono">{invoice.invoice_number}</span>
                        <span className="text-muted">
                          {formatCurrency(Number(invoice.total), invoice.currency)}
                        </span>
                        <StatusPill status={invoice.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- from pages/admin/AdminFinancePage.tsx ---------- */
type FinanceTab = 'invoices' | 'quotations' | 'payments';

const EMPTY_ITEM: LineItem = { description: '', quantity: 1, unitPrice: 0 };

export function AdminFinancePage() {
  useDocumentMeta('Finance', 'Quotations, invoices and payments — verified amounts only.');
  const toast = useToast();

  const [tab, setTab] = useState<FinanceTab>('invoices');
  const invoices = useAsyncData(() => adminApi.invoices(), []);
  const quotations = useAsyncData(() => adminApi.quotations(), []);
  const payments = useAsyncData(() => adminApi.payments(), []);
  const clients = useAsyncData(() => adminApi.clients({}), []);

  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    clientId: '',
    items: [EMPTY_ITEM],
    taxRate: '18',
    dueDate: '',
    notes: '',
    status: 'sent',
  });

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ invoiceId: '', amount: '', method: 'bank_transfer', notes: '' });

  const subtotal = invoiceForm.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const tax = (subtotal * Number(invoiceForm.taxRate || 0)) / 100;
  const total = subtotal + tax;

  const createInvoice = async () => {
    if (!invoiceForm.clientId) {
      toast.error('Pick a client', 'Invoices must belong to a client record.');
      return;
    }
    const items = invoiceForm.items.filter((item) => item.description.trim().length > 0);
    if (items.length === 0) {
      toast.error('Add a line item', 'At least one item with a description is required.');
      return;
    }
    setSavingInvoice(true);
    try {
      await adminApi.createInvoice({
        clientId: invoiceForm.clientId,
        items,
        taxRate: Number(invoiceForm.taxRate || 0),
        currency: 'INR',
        dueDate: invoiceForm.dueDate || undefined,
        notes: invoiceForm.notes || undefined,
        status: invoiceForm.status,
      });
      toast.success('Invoice created', invoiceForm.status === 'draft' ? 'Saved as draft.' : 'Client notified by email.');
      setInvoiceOpen(false);
      setInvoiceForm({ clientId: '', items: [EMPTY_ITEM], taxRate: '18', dueDate: '', notes: '', status: 'sent' });
      invoices.reload();
    } catch (cause) {
      toast.error('Could not create invoice', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSavingInvoice(false);
    }
  };

  const recordPayment = async () => {
    if (!paymentForm.invoiceId || !paymentForm.amount) {
      toast.error('Missing details', 'Pick an invoice and enter the amount received.');
      return;
    }
    setSavingPayment(true);
    try {
      await adminApi.recordPayment({
        invoiceId: paymentForm.invoiceId,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        notes: paymentForm.notes || undefined,
      });
      toast.success('Payment recorded', 'Invoice status recalculated from verified payments.');
      setPaymentOpen(false);
      setPaymentForm({ invoiceId: '', amount: '', method: 'bank_transfer', notes: '' });
      invoices.reload();
      payments.reload();
    } catch (cause) {
      toast.error('Could not record payment', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSavingPayment(false);
    }
  };

  const openInvoices = (invoices.data?.data ?? []).filter((invoice) => !['paid', 'void'].includes(invoice.status));

  return (
    <div>
      <PageHeader
        title="Finance"
        description="Invoices are marked paid only by verified payments — never by a frontend click."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPaymentOpen(true)} leftIcon={<Banknote className="h-3.5 w-3.5" />}>
              Record payment
            </Button>
            <Button size="sm" onClick={() => setInvoiceOpen(true)} leftIcon={<Plus className="h-3.5 w-3.5" />}>
              New invoice
            </Button>
          </>
        }
      />

      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-surface p-1">
        {(['invoices', 'quotations', 'payments'] as FinanceTab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'flex-1 rounded-lg px-3 py-2 text-[12.5px] font-medium capitalize transition',
              tab === item ? 'bg-brand/10 text-brand' : 'text-muted hover:text-ink',
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'invoices' ? (
        <DataState loading={invoices.loading} error={invoices.error} onRetry={invoices.reload} skeleton={<SkeletonRows rows={5} />}>
          {(invoices.data?.data ?? []).length === 0 ? (
            <EmptyState icon={<Receipt className="h-6 w-6" />} title="No invoices" description="Create the first invoice to start billing." />
          ) : (
            <TableShell>
              <thead>
                <tr>
                  <Th>Invoice</Th>
                  <Th>Client</Th>
                  <Th className="text-right">Total</Th>
                  <Th className="text-right">Paid</Th>
                  <Th>Due</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {(invoices.data?.data ?? []).map((invoice) => (
                  <tr key={invoice.id} className="transition hover:bg-bg/50">
                    <Td className="font-mono text-[11.5px]">{invoice.invoice_number}</Td>
                    <Td className="text-[12px]">
                      {invoice.clients?.profiles?.full_name ?? invoice.clients?.company_name ?? '—'}
                    </Td>
                    <Td className="text-right text-[12px] font-semibold">
                      {formatCurrency(Number(invoice.total), invoice.currency)}
                    </Td>
                    <Td className="text-right text-[12px] text-muted">
                      {formatCurrency(Number(invoice.amount_paid), invoice.currency)}
                    </Td>
                    <Td className="text-[11.5px] text-muted">{formatDate(invoice.due_date)}</Td>
                    <Td>
                      <StatusPill status={invoice.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </DataState>
      ) : null}

      {tab === 'quotations' ? (
        <DataState loading={quotations.loading} error={quotations.error} onRetry={quotations.reload} skeleton={<SkeletonRows rows={4} />}>
          {(quotations.data?.data ?? []).length === 0 ? (
            <EmptyState title="No quotations" description="Quotations are created from an inquiry or directly for a client." />
          ) : (
            <div className="space-y-2">
              {(quotations.data?.data ?? []).map((quote) => (
                <Card key={quote.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-muted">{quote.quote_number}</p>
                    <p className="truncate text-[13px] font-semibold text-ink">{quote.title}</p>
                    <p className="text-[11px] text-muted">Valid until {formatDate(quote.valid_until)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-ink">
                      {formatCurrency(Number(quote.total), quote.currency)}
                    </span>
                    <StatusPill status={quote.status} />
                    <select
                      value={quote.status}
                      onChange={(event) => {
                        void adminApi
                          .updateQuotationStatus(quote.id, event.target.value)
                          .then(() => {
                            toast.success('Quotation updated', 'Status saved.');
                            quotations.reload();
                          })
                          .catch((cause: unknown) =>
                            toast.error('Could not update', cause instanceof ApiError ? cause.message : 'Retry.'),
                          );
                      }}
                      className="h-8 rounded-lg border border-line bg-surface px-2 text-[11.5px]"
                      aria-label={`Status for ${quote.quote_number}`}
                    >
                      {['draft', 'sent', 'accepted', 'rejected', 'expired'].map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </DataState>
      ) : null}

      {tab === 'payments' ? (
        <DataState loading={payments.loading} error={payments.error} onRetry={payments.reload} skeleton={<SkeletonRows rows={4} />}>
          {(payments.data?.data ?? []).length === 0 ? (
            <EmptyState title="No payments" description="Verified gateway payments and manual entries appear here." />
          ) : (
            <TableShell>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Invoice</Th>
                  <Th>Method</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Verified</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {(payments.data?.data ?? []).map((payment) => (
                  <tr key={payment.id} className="transition hover:bg-bg/50">
                    <Td className="text-[11.5px] text-muted">{formatDate(payment.created_at)}</Td>
                    <Td className="font-mono text-[11.5px]">{payment.invoices?.invoice_number ?? '—'}</Td>
                    <Td className="text-[12px]">{payment.method}</Td>
                    <Td className="text-right text-[12px] font-semibold">
                      {formatCurrency(Number(payment.amount), payment.currency)}
                    </Td>
                    <Td className="text-[11.5px] text-muted">{payment.verified_at ? formatDate(payment.verified_at) : '—'}</Td>
                    <Td>
                      <StatusPill status={payment.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </DataState>
      ) : null}

      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        title="New invoice"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInvoiceOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void createInvoice()} loading={savingInvoice}>
              Create invoice
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Client"
            value={invoiceForm.clientId}
            onChange={(event) => setInvoiceForm({ ...invoiceForm, clientId: event.target.value })}
            options={[
              { value: '', label: 'Select a client…' },
              ...(clients.data?.data ?? []).map((client) => ({
                value: client.id,
                label: `${client.profiles?.full_name ?? 'Client'} (${client.profiles?.email ?? ''})`,
              })),
            ]}
          />

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-ink">Line items</p>
            {invoiceForm.items.map((item, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_70px_110px_auto]">
                <Input
                  label={index === 0 ? 'Description' : undefined}
                  value={item.description}
                  onChange={(event) => {
                    const items = [...invoiceForm.items];
                    items[index] = { ...item, description: event.target.value };
                    setInvoiceForm({ ...invoiceForm, items });
                  }}
                />
                <Input
                  label={index === 0 ? 'Qty' : undefined}
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(event) => {
                    const items = [...invoiceForm.items];
                    items[index] = { ...item, quantity: Number(event.target.value) };
                    setInvoiceForm({ ...invoiceForm, items });
                  }}
                />
                <Input
                  label={index === 0 ? 'Rate' : undefined}
                  type="number"
                  value={item.unitPrice}
                  onChange={(event) => {
                    const items = [...invoiceForm.items];
                    items[index] = { ...item, unitPrice: Number(event.target.value) };
                    setInvoiceForm({ ...invoiceForm, items });
                  }}
                />
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() =>
                      setInvoiceForm({
                        ...invoiceForm,
                        items: invoiceForm.items.length > 1 ? invoiceForm.items.filter((_, i) => i !== index) : [EMPTY_ITEM],
                      })
                    }
                    className="mb-1 rounded p-2 text-muted hover:text-danger"
                    aria-label="Remove line"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setInvoiceForm({ ...invoiceForm, items: [...invoiceForm.items, EMPTY_ITEM] })}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Add line
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Tax rate (%)"
              type="number"
              value={invoiceForm.taxRate}
              onChange={(event) => setInvoiceForm({ ...invoiceForm, taxRate: event.target.value })}
            />
            <Input
              label="Due date"
              type="date"
              value={invoiceForm.dueDate}
              onChange={(event) => setInvoiceForm({ ...invoiceForm, dueDate: event.target.value })}
            />
            <Select
              label="Status"
              value={invoiceForm.status}
              onChange={(event) => setInvoiceForm({ ...invoiceForm, status: event.target.value })}
              options={[
                { value: 'draft', label: 'Draft (not visible)' },
                { value: 'sent', label: 'Issued (client notified)' },
              ]}
            />
          </div>

          <Textarea
            label="Notes"
            rows={2}
            value={invoiceForm.notes}
            onChange={(event) => setInvoiceForm({ ...invoiceForm, notes: event.target.value })}
          />

          <div className="rounded-xl border border-line bg-bg/50 p-3 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="text-ink">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax ({invoiceForm.taxRate || 0}%)</span>
              <span className="text-ink">{formatCurrency(tax)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-line pt-1 font-semibold">
              <span className="text-ink">Total</span>
              <span className="text-ink">{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        title="Record a manual payment"
        description="Use for bank transfers, UPI or cash. Gateway payments are verified automatically."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPaymentOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void recordPayment()} loading={savingPayment}>
              Record payment
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            label="Invoice"
            value={paymentForm.invoiceId}
            onChange={(event) => {
              const selected = openInvoices.find((invoice) => invoice.id === event.target.value);
              setPaymentForm({
                ...paymentForm,
                invoiceId: event.target.value,
                amount: selected ? String(Number(selected.total) - Number(selected.amount_paid)) : paymentForm.amount,
              });
            }}
            options={[
              { value: '', label: 'Select an open invoice…' },
              ...openInvoices.map((invoice) => ({
                value: invoice.id,
                label: `${invoice.invoice_number} · due ${formatCurrency(Number(invoice.total) - Number(invoice.amount_paid))}`,
              })),
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Amount received"
              type="number"
              value={paymentForm.amount}
              onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })}
            />
            <Select
              label="Method"
              value={paymentForm.method}
              onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}
              options={[
                { value: 'bank_transfer', label: 'Bank transfer' },
                { value: 'upi', label: 'UPI' },
                { value: 'cash', label: 'Cash' },
                { value: 'cheque', label: 'Cheque' },
              ]}
            />
          </div>
          <Textarea
            label="Reference / notes"
            rows={2}
            value={paymentForm.notes}
            onChange={(event) => setPaymentForm({ ...paymentForm, notes: event.target.value })}
            placeholder="UTR or transaction reference"
          />
        </div>
      </Modal>
    </div>
  );
}

/* ---------- from pages/admin/AdminMessagesPage.tsx ---------- */
export function AdminMessagesPage() {
  useDocumentMeta('Messages', 'Client conversations and support threads.');
  const toast = useToast();

  const conversations = useAsyncData(() => adminApi.conversations(), []);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!activeId && (conversations.data ?? []).length > 0) {
      setActiveId((conversations.data ?? [])[0].id);
    }
  }, [conversations.data, activeId]);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    setLoadingThread(true);
    adminApi
      .conversation(activeId)
      .then((result) => {
        if (!cancelled) setMessages(result.messages);
      })
      .catch((error: unknown) => {
        if (!cancelled) toast.error('Could not load thread', error instanceof ApiError ? error.message : 'Retry.');
      })
      .finally(() => {
        if (!cancelled) setLoadingThread(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId, toast]);

  const reply = async () => {
    if (!activeId || draft.trim().length === 0) return;
    setSending(true);
    try {
      const message = await adminApi.reply(activeId, draft.trim());
      setMessages((current) => [...current, message]);
      setDraft('');
      conversations.reload();
    } catch (error) {
      toast.error('Reply not sent', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSending(false);
    }
  };

  const active = (conversations.data ?? []).find((item) => item.id === activeId) ?? null;

  return (
    <div>
      <PageHeader title="Messages" description="Replies notify the client in-app and by email." />

      <DataState
        loading={conversations.loading}
        error={conversations.error}
        onRetry={conversations.reload}
        skeleton={<SkeletonRows rows={4} />}
      >
        {(conversations.data ?? []).length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="No conversations"
            description="Threads appear here when a client writes from their dashboard."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
            <Card className="p-2">
              <ul className="space-y-1">
                {(conversations.data ?? []).map((conversation) => (
                  <li key={conversation.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(conversation.id)}
                      className={cn(
                        'w-full rounded-lg px-3 py-2.5 text-left transition',
                        activeId === conversation.id ? 'bg-brand/10' : 'hover:bg-bg',
                      )}
                    >
                      <p className="truncate text-[12.5px] font-semibold text-ink">{conversation.subject}</p>
                      <p className="truncate text-[11px] text-muted">
                        {conversation.clients?.profiles?.full_name ?? conversation.clients?.company_name ?? 'Client'} ·{' '}
                        {relativeTime(conversation.last_message_at)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex min-h-[440px] flex-col p-0">
              <div className="border-b border-line px-4 py-3">
                <p className="text-[13.5px] font-semibold text-ink">{active?.subject ?? 'Select a conversation'}</p>
                <p className="text-[11px] text-muted">
                  {active?.clients?.profiles?.email ?? ''} {active ? `· ${active.status}` : ''}
                </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" style={{ maxHeight: 440 }}>
                {loadingThread ? (
                  <SkeletonRows rows={3} />
                ) : messages.length === 0 ? (
                  <p className="text-[13px] text-muted">No messages yet.</p>
                ) : (
                  messages.map((message) => {
                    const mine = message.sender_role === 'admin';
                    return (
                      <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                        <div
                          className={cn(
                            'max-w-[85%] rounded-2xl px-3.5 py-2.5',
                            mine
                              ? 'rounded-br-md bg-brand text-white'
                              : 'rounded-bl-md border border-line bg-bg text-ink',
                          )}
                        >
                          <p className="whitespace-pre-line text-[12.5px] leading-6">{message.body}</p>
                          <p className={cn('mt-1 text-[10px]', mine ? 'text-white/70' : 'text-muted')}>
                            {mine ? 'You' : 'Client'} · {formatDateTime(message.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-line p-3">
                <div className="flex items-end gap-2">
                  <Textarea
                    rows={2}
                    placeholder="Reply to the client…"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    containerClassName="flex-1"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        void reply();
                      }
                    }}
                  />
                  <Button onClick={() => void reply()} loading={sending} disabled={!activeId || draft.trim().length === 0}>
                    <Send className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </DataState>
    </div>
  );
}

/* ---------- from pages/admin/AdminContentPage.tsx ---------- */
type ContentTab = 'services' | 'portfolio' | 'testimonials';

const linesToArray = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

const ServiceForm = ({
  value,
  onClose,
  onSaved,
}: {
  value?: Service;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    slug: value?.slug ?? '',
    title: value?.title ?? '',
    tagline: value?.tagline ?? '',
    description: value?.description ?? '',
    icon: value?.icon ?? 'Code2',
    category: value?.category ?? 'development',
    features: (value?.features ?? []).join('\n'),
    process: (value?.process ?? []).join('\n'),
    deliverables: (value?.deliverables ?? []).join('\n'),
    startingPrice: value?.starting_price ? String(value.starting_price) : '',
    isActive: value?.is_active ?? true,
    sortOrder: String(value?.sort_order ?? 0),
  });

  const save = async () => {
    if (form.slug.trim().length < 2 || form.title.trim().length < 2) {
      toast.error('Slug and title are required', 'The slug appears in the page URL.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        icon: form.icon.trim() || 'Code2',
        category: form.category.trim() || 'development',
        features: linesToArray(form.features),
        process: linesToArray(form.process),
        deliverables: linesToArray(form.deliverables),
        startingPrice: form.startingPrice ? Number(form.startingPrice) : undefined,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (value) await adminApi.updateService(value.id, payload);
      else await adminApi.createService(payload);
      toast.success(value ? 'Service updated' : 'Service created', 'The website reflects this immediately.');
      onSaved();
      onClose();
    } catch (cause) {
      toast.error('Could not save', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <Input
            label="Slug"
            value={form.slug}
            onChange={(event) => setForm({ ...form, slug: event.target.value })}
            hint="lowercase-with-dashes"
          />
        </div>
        <Input label="Tagline" value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} />
        <Textarea
          label="Description"
          rows={4}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Icon" value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} hint="Code2, Brain, Smartphone…" />
          <Input label="Category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <Input
            label="Starting price (INR)"
            type="number"
            value={form.startingPrice}
            onChange={(event) => setForm({ ...form, startingPrice: event.target.value })}
          />
        </div>
        <Textarea
          label="Features (one per line)"
          rows={4}
          value={form.features}
          onChange={(event) => setForm({ ...form, features: event.target.value })}
        />
        <Textarea
          label="Process steps (one per line)"
          rows={4}
          value={form.process}
          onChange={(event) => setForm({ ...form, process: event.target.value })}
        />
        <Textarea
          label="Deliverables (one per line)"
          rows={3}
          value={form.deliverables}
          onChange={(event) => setForm({ ...form, deliverables: event.target.value })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} />
          <div className="flex items-end pb-2">
            <Checkbox
              label="Active (visible on the website)"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
            />
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={() => void save()} loading={saving}>
          {value ? 'Save changes' : 'Create service'}
        </Button>
      </div>
    </>
  );
};

const PortfolioForm = ({
  value,
  onClose,
  onSaved,
}: {
  value?: PortfolioProject;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    slug: value?.slug ?? '',
    title: value?.title ?? '',
    clientName: value?.client_name ?? '',
    category: value?.category ?? '',
    summary: value?.summary ?? '',
    description: value?.description ?? '',
    challenge: value?.challenge ?? '',
    solution: value?.solution ?? '',
    outcome: value?.outcome ?? '',
    coverImageUrl: value?.cover_image_url ?? '',
    techStack: (value?.tech_stack ?? []).join(', '),
    githubUrl: value?.github_url ?? '',
    liveUrl: value?.live_url ?? '',
    year: value?.year ? String(value.year) : '',
    durationWeeks: value?.duration_weeks ? String(value.duration_weeks) : '',
    isFeatured: value?.is_featured ?? false,
    isPublished: value?.is_published ?? true,
    sortOrder: String(value?.sort_order ?? 0),
  });

  const save = async () => {
    if (form.slug.trim().length < 2 || form.title.trim().length < 2 || form.summary.trim().length < 10) {
      toast.error('Missing details', 'Slug, title and a summary of at least 10 characters are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        slug: form.slug.trim(),
        title: form.title.trim(),
        clientName: form.clientName.trim() || undefined,
        category: form.category.trim() || 'Web application',
        summary: form.summary.trim(),
        description: form.description.trim(),
        challenge: form.challenge.trim() || undefined,
        solution: form.solution.trim() || undefined,
        outcome: form.outcome.trim() || undefined,
        coverImageUrl: form.coverImageUrl.trim() || undefined,
        techStack: form.techStack.split(',').map((item) => item.trim()).filter(Boolean),
        githubUrl: form.githubUrl.trim() || undefined,
        liveUrl: form.liveUrl.trim() || undefined,
        year: form.year ? Number(form.year) : undefined,
        durationWeeks: form.durationWeeks ? Number(form.durationWeeks) : undefined,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (value) await adminApi.updatePortfolio(value.id, payload);
      else await adminApi.createPortfolio(payload);
      toast.success(value ? 'Case study updated' : 'Case study created', 'Published to the portfolio.');
      onSaved();
      onClose();
    } catch (cause) {
      toast.error('Could not save', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <Input label="Slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Client" value={form.clientName} onChange={(event) => setForm({ ...form, clientName: event.target.value })} />
          <Input label="Category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <Input label="Year" type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} />
        </div>
        <Textarea label="Summary" rows={2} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} />
        <Textarea label="Description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        <Textarea label="Challenge" rows={2} value={form.challenge} onChange={(event) => setForm({ ...form, challenge: event.target.value })} />
        <Textarea label="What we built" rows={2} value={form.solution} onChange={(event) => setForm({ ...form, solution: event.target.value })} />
        <Textarea label="Outcome" rows={2} value={form.outcome} onChange={(event) => setForm({ ...form, outcome: event.target.value })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Tech stack (comma separated)" value={form.techStack} onChange={(event) => setForm({ ...form, techStack: event.target.value })} />
          <Input label="Cover image URL" value={form.coverImageUrl} onChange={(event) => setForm({ ...form, coverImageUrl: event.target.value })} />
          <Input label="Live URL" value={form.liveUrl} onChange={(event) => setForm({ ...form, liveUrl: event.target.value })} />
          <Input label="GitHub URL" value={form.githubUrl} onChange={(event) => setForm({ ...form, githubUrl: event.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Duration (weeks)" type="number" value={form.durationWeeks} onChange={(event) => setForm({ ...form, durationWeeks: event.target.value })} />
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} />
          <div className="space-y-1.5 pb-1">
            <Checkbox label="Featured on home" checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />
            <Checkbox label="Published" checked={form.isPublished} onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={() => void save()} loading={saving}>
          {value ? 'Save changes' : 'Create case study'}
        </Button>
      </div>
    </>
  );
};

const TestimonialForm = ({
  value,
  onClose,
  onSaved,
}: {
  value?: Testimonial;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    clientName: value?.client_name ?? '',
    role: value?.role ?? '',
    company: value?.company ?? '',
    quote: value?.quote ?? '',
    rating: String(value?.rating ?? 5),
    isPublished: true,
    sortOrder: '0',
  });

  const save = async () => {
    if (form.clientName.trim().length < 2 || form.quote.trim().length < 20) {
      toast.error('Missing details', 'A name and a quote of at least 20 characters are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        clientName: form.clientName.trim(),
        role: form.role.trim() || undefined,
        company: form.company.trim() || undefined,
        quote: form.quote.trim(),
        rating: Number(form.rating),
        isPublished: form.isPublished,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (value) await adminApi.updateTestimonial(value.id, payload);
      else await adminApi.createTestimonial(payload);
      toast.success(value ? 'Testimonial updated' : 'Testimonial added', 'Live on the website.');
      onSaved();
      onClose();
    } catch (cause) {
      toast.error('Could not save', cause instanceof ApiError ? cause.message : 'Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Client name" value={form.clientName} onChange={(event) => setForm({ ...form, clientName: event.target.value })} />
          <Input label="Role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Company" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
          <Select
            label="Rating"
            value={form.rating}
            onChange={(event) => setForm({ ...form, rating: event.target.value })}
            options={[5, 4, 3, 2, 1].map((value_) => ({ value: String(value_), label: `${value_} star${value_ > 1 ? 's' : ''}` }))}
          />
        </div>
        <Textarea label="Quote" rows={4} value={form.quote} onChange={(event) => setForm({ ...form, quote: event.target.value })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} />
          <div className="flex items-end pb-2">
            <Checkbox label="Published" checked={form.isPublished} onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={() => void save()} loading={saving}>
          {value ? 'Save changes' : 'Add testimonial'}
        </Button>
      </div>
    </>
  );
};

export function AdminContentPage() {
  useDocumentMeta('Website content', 'Manage services, portfolio case studies and testimonials.');
  const toast = useToast();

  const [tab, setTab] = useState<ContentTab>('services');
  const services = useAsyncData(() => adminApi.services(), []);
  const portfolio = useAsyncData(() => adminApi.portfolio(), []);
  const testimonials = useAsyncData(() => adminApi.testimonials(), []);

  const [serviceModal, setServiceModal] = useState<{ open: boolean; value?: Service }>({ open: false });
  const [portfolioModal, setPortfolioModal] = useState<{ open: boolean; value?: PortfolioProject }>({ open: false });
  const [testimonialModal, setTestimonialModal] = useState<{ open: boolean; value?: Testimonial }>({ open: false });

  return (
    <div>
      <PageHeader
        title="Website content"
        description="Everything here is served live to the public website — no redeploy needed."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => {
              if (tab === 'services') setServiceModal({ open: true });
              else if (tab === 'portfolio') setPortfolioModal({ open: true });
              else setTestimonialModal({ open: true });
            }}
          >
            New {tab === 'services' ? 'service' : tab === 'portfolio' ? 'case study' : 'testimonial'}
          </Button>
        }
      />

      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-surface p-1">
        {(['services', 'portfolio', 'testimonials'] as ContentTab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              'flex-1 rounded-lg px-3 py-2 text-[12.5px] font-medium capitalize transition',
              tab === item ? 'bg-brand/10 text-brand' : 'text-muted hover:text-ink',
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'services' ? (
        <DataState loading={services.loading} error={services.error} onRetry={services.reload} skeleton={<SkeletonRows rows={4} />}>
          {(services.data ?? []).length === 0 ? (
            <EmptyState title="No services" description="Create the first service to populate the website." />
          ) : (
            <div className="space-y-2">
              {(services.data ?? []).map((service) => (
                <Card key={service.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      {service.title}
                      {service.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Retired</Badge>}
                    </p>
                    <p className="truncate text-[11.5px] text-muted">/services/{service.slug}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/services/${service.slug}`}
                      className="rounded p-1.5 text-muted hover:text-brand"
                      aria-label="Preview service page"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <Button size="sm" variant="secondary" onClick={() => setServiceModal({ open: true, value: service })} leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                      Edit
                    </Button>
                    {service.is_active ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          void adminApi
                            .retireService(service.id)
                            .then(() => {
                              toast.info('Service retired', 'Hidden from the website.');
                              services.reload();
                            })
                            .catch((cause: unknown) =>
                              toast.error('Could not retire', cause instanceof ApiError ? cause.message : 'Retry.'),
                            );
                        }}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      >
                        Retire
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </DataState>
      ) : null}

      {tab === 'portfolio' ? (
        <DataState loading={portfolio.loading} error={portfolio.error} onRetry={portfolio.reload} skeleton={<SkeletonRows rows={4} />}>
          {(portfolio.data ?? []).length === 0 ? (
            <EmptyState title="No case studies" description="Publish your first case study to fill the portfolio page." />
          ) : (
            <div className="space-y-2">
              {(portfolio.data ?? []).map((project) => (
                <Card key={project.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                      {project.title}
                      {project.is_published ? <Badge tone="success">Published</Badge> : <Badge tone="neutral">Draft</Badge>}
                      {project.is_featured ? <Badge tone="brand">Featured</Badge> : null}
                    </p>
                    <p className="truncate text-[11.5px] text-muted">
                      {project.category} · /portfolio/{project.slug}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setPortfolioModal({ open: true, value: project })} leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                      Edit
                    </Button>
                    {project.is_published ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          void adminApi
                            .unpublishPortfolio(project.id)
                            .then(() => {
                              toast.info('Unpublished', 'Hidden from the public portfolio.');
                              portfolio.reload();
                            })
                            .catch((cause: unknown) =>
                              toast.error('Could not unpublish', cause instanceof ApiError ? cause.message : 'Retry.'),
                            );
                        }}
                      >
                        Unpublish
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </DataState>
      ) : null}

      {tab === 'testimonials' ? (
        <DataState loading={testimonials.loading} error={testimonials.error} onRetry={testimonials.reload} skeleton={<SkeletonRows rows={3} />}>
          {(testimonials.data ?? []).length === 0 ? (
            <EmptyState title="No testimonials" description="Add real client feedback — never invent quotes." />
          ) : (
            <div className="space-y-2">
              {(testimonials.data ?? []).map((item) => (
                <Card key={item.id} className="flex flex-wrap items-start justify-between gap-3 p-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink">
                      {item.client_name} {item.company ? <span className="text-muted">· {item.company}</span> : null}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-muted">{item.quote}</p>
                    <StatusPill status={item.rating >= 4 ? 'active' : 'reviewing'} label={`${item.rating}/5`} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setTestimonialModal({ open: true, value: item })} leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        void adminApi
                          .deleteTestimonial(item.id)
                          .then(() => {
                            toast.info('Testimonial deleted', 'Removed from the website.');
                            testimonials.reload();
                          })
                          .catch((cause: unknown) =>
                            toast.error('Could not delete', cause instanceof ApiError ? cause.message : 'Retry.'),
                          );
                      }}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </DataState>
      ) : null}

      <Modal open={serviceModal.open} onClose={() => setServiceModal({ open: false })} title={serviceModal.value ? 'Edit service' : 'New service'} size="lg">
        <ServiceForm
          value={serviceModal.value}
          onClose={() => setServiceModal({ open: false })}
          onSaved={services.reload}
        />
      </Modal>

      <Modal open={portfolioModal.open} onClose={() => setPortfolioModal({ open: false })} title={portfolioModal.value ? 'Edit case study' : 'New case study'} size="lg">
        <PortfolioForm
          value={portfolioModal.value}
          onClose={() => setPortfolioModal({ open: false })}
          onSaved={portfolio.reload}
        />
      </Modal>

      <Modal open={testimonialModal.open} onClose={() => setTestimonialModal({ open: false })} title={testimonialModal.value ? 'Edit testimonial' : 'New testimonial'}>
        <TestimonialForm
          value={testimonialModal.value}
          onClose={() => setTestimonialModal({ open: false })}
          onSaved={testimonials.reload}
        />
      </Modal>
    </div>
  );
}

/* ---------- from pages/admin/AdminSettingsPage.tsx ---------- */
type Prefs = { newInquiry: boolean; contactMessage: boolean; newMessage: boolean; payment: boolean };

const PREF_LABELS: Array<{ key: keyof Prefs; label: string; hint: string }> = [
  { key: 'newInquiry', label: 'New project inquiry', hint: 'Email when a client submits the quote form.' },
  { key: 'contactMessage', label: 'Contact form message', hint: 'Email when someone uses the contact page.' },
  { key: 'newMessage', label: 'Client message', hint: 'Email when a client replies in a thread.' },
  { key: 'payment', label: 'Payment received', hint: 'Email when a payment is verified.' },
];

export function AdminSettingsPage() {
  useDocumentMeta('Admin settings', 'Administrator profile, password and email notification switches.');
  const { me, updateProfile, refreshMe } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({ fullName: '', phone: '', country: '', company: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ next: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const preferences = useAsyncData(() => authApi.preferences(), []);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!me) return;
    setProfile({
      fullName: me.profile.full_name ?? '',
      phone: me.profile.phone ?? '',
      country: me.profile.country ?? '',
      company: me.profile.company ?? '',
    });
  }, [me]);

  useEffect(() => {
    if (preferences.data) setPrefs(preferences.data);
  }, [preferences.data]);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfile(profile);
      await refreshMe();
      toast.success('Profile updated', 'Your administrator details are saved.');
    } catch (error) {
      toast.error('Could not save', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async () => {
    const problem = passwordProblem(passwords.next);
    if (problem) {
      toast.error('Password not strong enough', problem);
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error('Passwords do not match', 'Re-enter the confirmation.');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword(passwords.next);
      setPasswords({ next: '', confirm: '' });
      toast.success('Password changed', 'Other sessions stay signed in until they expire.');
    } catch (error) {
      toast.error('Could not change password', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSavingPassword(false);
    }
  };

  const savePrefs = async () => {
    if (!prefs) return;
    setSavingPrefs(true);
    try {
      const updated = await authApi.updatePreferences(prefs);
      setPrefs(updated);
      toast.success('Notification settings saved', 'These apply to emails sent to your admin address.');
    } catch (error) {
      toast.error('Could not save', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div>
      <PageHeader title="Settings" description="Your administrator account and which emails you receive." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Administrator profile" description="Shown on internal audit entries and notifications." />
          <div className="space-y-3">
            <Input label="Full name" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} />
            <Input label="Email" value={me?.profile.email ?? ''} disabled hint="Change the sign-in email in Supabase Auth." />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Phone" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
              <Input label="Country" value={profile.country} onChange={(event) => setProfile({ ...profile, country: event.target.value })} />
            </div>
            <Input label="Company" value={profile.company} onChange={(event) => setProfile({ ...profile, company: event.target.value })} />
            <div className="flex justify-end">
              <Button onClick={() => void saveProfile()} loading={savingProfile} leftIcon={<Save className="h-4 w-4" />}>
                Save profile
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Email notifications"
              description="Switching one off stops the email — the record still appears in the dashboard."
            />
            <DataState loading={preferences.loading} error={preferences.error} onRetry={preferences.reload} skeleton={<SkeletonRows rows={4} />}>
              <div className="space-y-3">
                {PREF_LABELS.map((item) => (
                  <div key={item.key} className="rounded-xl border border-line bg-bg/40 p-3">
                    <Checkbox
                      label={
                        <span>
                          <span className="block text-[13px] font-medium text-ink">{item.label}</span>
                          <span className="block text-[11.5px] text-muted">{item.hint}</span>
                        </span>
                      }
                      checked={prefs?.[item.key] ?? true}
                      onChange={(event) =>
                        setPrefs((current) =>
                          current ? { ...current, [item.key]: event.target.checked } : current,
                        )
                      }
                    />
                  </div>
                ))}
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted">
                    <BellRing className="h-3.5 w-3.5" aria-hidden /> Applies to {me?.profile.email}
                  </p>
                  <Button onClick={() => void savePrefs()} loading={savingPrefs} size="sm">
                    Save
                  </Button>
                </div>
              </div>
            </DataState>
          </Card>

          <Card>
            <CardHeader title="Password" description="Use a password manager — this account can see every client." />
            <div className="space-y-3">
              <Input
                label="New password"
                type="password"
                value={passwords.next}
                onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                autoComplete="new-password"
                hint="8+ characters, letters and numbers"
              />
              <Input
                label="Confirm new password"
                type="password"
                value={passwords.confirm}
                onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                autoComplete="new-password"
              />
              <Button
                variant="secondary"
                onClick={() => void savePassword()}
                loading={savingPassword}
                leftIcon={<KeyRound className="h-4 w-4" />}
              >
                Update password
              </Button>
            </div>
          </Card>

          <div className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[11.5px] leading-5 text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
            Roles are managed in the database (<code className="font-mono">user_roles</code>). Admin access is
            re-checked server-side on every request, so removing the role takes effect immediately.
          </div>
        </div>
      </div>
    </div>
  );
}

