/* Pages: client */
import { ArrowLeft, ArrowRight, Bell, CalendarClock, CheckCircle2, CreditCard, Download, ExternalLink, FileText, FolderKanban, GitBranch, Info, KeyRound, LifeBuoy, MessageSquare, Milestone as MilestoneIcon, Plus, Receipt, Save, Send, Wallet } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth, useToast } from './providers';
import { cn, formatCurrency, formatDate, formatDateTime, formatFileSize, invoiceStatusLabels, openCheckout, projectStatusLabels, relativeTime, useAsyncData, useDocumentMeta } from './core';
import { ApiError, authApi, clientApi, publicApi } from './api';
import { Badge, Button, ButtonLink, Card, CardHeader, DataState, EmptyState, Input, Modal, PageHeader, ProgressBar, SkeletonCard, SkeletonRows, StatCard, StatusPill, TableShell, Td, Textarea, Th } from './ui';
import { useEffect, useState } from 'react';
import { site } from './content';
import type { Invoice, Message } from './types';

/* ---------- from pages/client/ClientDashboardPage.tsx ---------- */
export function ClientDashboardPage() {
  useDocumentMeta('Client dashboard', 'Your projects, invoices and updates in one place.');
  const { me } = useAuth();
  const { data, loading, error, reload } = useAsyncData(() => clientApi.dashboard(), []);

  const firstName = (me?.profile.full_name || me?.profile.email || '').split(' ')[0];

  return (
    <div>
      <PageHeader
        title={firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        description="Everything about your engagement with us, in one place."
        actions={
          <>
            <ButtonLink to="/client/messages" variant="secondary" size="sm">
              Message the team
            </ButtonLink>
            <ButtonLink to="/client/projects" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              My projects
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
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Active projects" value={data?.summary.activeProjects ?? 0} icon={<FolderKanban className="h-4 w-4" />} />
            <StatCard
              label="Completed"
              value={data?.summary.completedProjects ?? 0}
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="success"
            />
            <StatCard
              label="Outstanding"
              value={formatCurrency(data?.summary.outstandingAmount ?? 0)}
              icon={<Wallet className="h-4 w-4" />}
              tone={data?.summary.outstandingAmount ? 'warning' : 'success'}
            />
            <StatCard
              label="Quotations pending"
              value={data?.summary.pendingQuotations ?? 0}
              icon={<Receipt className="h-4 w-4" />}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader
                title="Your projects"
                description="Live progress, milestones and deadlines."
                action={
                  <ButtonLink to="/client/projects" variant="ghost" size="sm">
                    View all
                  </ButtonLink>
                }
              />
              {(data?.projects ?? []).length === 0 ? (
                <EmptyState
                  title="No projects yet"
                  description="Once we accept your brief and create the project, it appears here with a live progress bar."
                  action={<ButtonLink to="/quote" size="sm">Start a project brief</ButtonLink>}
                />
              ) : (
                <ul className="space-y-3">
                  {(data?.projects ?? []).slice(0, 4).map((project) => (
                    <li key={project.id}>
                      <Link
                        to={`/client/projects/${project.id}`}
                        className="block rounded-xl border border-line bg-bg/40 p-3.5 transition hover:border-brand/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-ink">{project.title}</p>
                            <p className="font-mono text-[11px] text-muted">{project.project_code}</p>
                          </div>
                          <StatusPill status={project.status} label={projectStatusLabels[project.status]} />
                        </div>
                        <ProgressBar value={project.progress} className="mt-3" />
                        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                          Deadline: {formatDate(project.deadline)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader
                  title="Recent invoices"
                  action={
                    <ButtonLink to="/client/invoices" variant="ghost" size="sm">
                      All
                    </ButtonLink>
                  }
                />
                {(data?.invoices ?? []).length === 0 ? (
                  <p className="text-[13px] text-muted">No invoices issued yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {(data?.invoices ?? []).slice(0, 3).map((invoice) => (
                      <li key={invoice.id} className="flex items-center justify-between gap-2 rounded-lg border border-line p-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-[12px] text-ink">{invoice.invoice_number}</p>
                          <p className="text-[11px] text-muted">
                            {formatCurrency(Number(invoice.total), invoice.currency)} · due {formatDate(invoice.due_date)}
                          </p>
                        </div>
                        <StatusPill status={invoice.status} label={invoiceStatusLabels[invoice.status]} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card>
                <CardHeader title="Notifications" />
                {(data?.notifications ?? []).length === 0 ? (
                  <p className="text-[13px] text-muted">Nothing new right now.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {(data?.notifications ?? []).slice(0, 4).map((notification) => (
                      <li key={notification.id} className="flex items-start gap-2">
                        <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium text-ink">{notification.title}</p>
                          <p className="text-[11px] text-muted">{relativeTime(notification.created_at)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>

          {(data?.quotations ?? []).length > 0 ? (
            <Card>
              <CardHeader title="Quotations" description="Review and accept a quote to start the project." />
              <div className="flex flex-wrap gap-2">
                {(data?.quotations ?? []).map((quote) => (
                  <Link
                    key={quote.id}
                    to="/client/quotations"
                    className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[12.5px] text-ink hover:border-brand/40"
                  >
                    <Badge tone={quote.status === 'sent' ? 'brand' : 'neutral'}>{quote.status}</Badge>
                    <span className="font-mono">{quote.quote_number}</span>
                    <span className="text-muted">{formatCurrency(Number(quote.total), quote.currency)}</span>
                  </Link>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </DataState>
    </div>
  );
}

/* ---------- from pages/client/ClientProjectsPage.tsx ---------- */
export function ClientProjectsPage() {
  useDocumentMeta('My projects', 'Every project we are running for you, with live progress and deadlines.');
  const { data, loading, error, reload } = useAsyncData(() => clientApi.projects(), []);

  return (
    <div>
      <PageHeader
        title="My projects"
        description="Progress is updated by the team at the end of each sprint."
        actions={<ButtonLink to="/client/messages" variant="secondary" size="sm">Ask for an update</ButtonLink>}
      />

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonRows rows={4} />}>
        {(data ?? []).length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" />}
            title="No projects yet"
            description="Your projects appear here once we accept your brief and set up the engagement."
            action={<ButtonLink to="/quote" size="sm">Start a project brief</ButtonLink>}
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {(data ?? []).map((project) => (
              <Link key={project.id} to={`/client/projects/${project.id}`} className="block h-full">
                <Card className="card-hover flex h-full flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-muted">{project.project_code}</p>
                      <h2 className="mt-0.5 truncate text-[15px] font-semibold text-ink">{project.title}</h2>
                    </div>
                    <StatusPill status={project.status} label={projectStatusLabels[project.status]} />
                  </div>

                  <p className="mt-2 line-clamp-2 text-[12.5px] leading-6 text-muted">{project.description}</p>

                  <ProgressBar value={project.progress} className="mt-4" label="Delivery progress" />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11.5px] text-muted">
                    <span className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden />
                      {formatDate(project.deadline)}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-brand">
                      {project.budget ? formatCurrency(Number(project.budget), project.currency) : 'Budget on file'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </DataState>
    </div>
  );
}

/* ---------- from pages/client/ClientProjectDetailPage.tsx ---------- */
export function ClientProjectDetailPage() {
  const { id = '' } = useParams();
  const { data, loading, error, reload } = useAsyncData(() => clientApi.project(id), [id]);

  useDocumentMeta(data?.project.title ?? 'Project', 'Project progress, milestones, updates and files.');

  return (
    <div>
      <Link to="/client/projects" className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-brand">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All projects
      </Link>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonCard />}>
        {data ? (
          <>
            <PageHeader
              title={data.project.title}
              description={`${data.project.project_code} · ${data.project.category}`}
              actions={
                <>
                  <StatusPill status={data.project.status} label={projectStatusLabels[data.project.status]} />
                  <ButtonLink to="/client/messages" variant="secondary" size="sm">
                    Message the team
                  </ButtonLink>
                </>
              }
            />

            <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <div className="space-y-4">
                <Card>
                  <ProgressBar value={data.project.progress} label="Overall progress" />
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {[
                      { label: 'Started', value: formatDate(data.project.start_date) },
                      { label: 'Deadline', value: formatDate(data.project.deadline) },
                      {
                        label: 'Budget',
                        value: data.project.budget
                          ? formatCurrency(Number(data.project.budget), data.project.currency)
                          : 'On file',
                      },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl border border-line bg-bg/50 p-2.5">
                        <p className="text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                        <p className="mt-0.5 text-[12.5px] font-semibold text-ink">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  {data.project.description ? (
                    <p className="mt-4 border-t border-line pt-3 text-[13px] leading-6 text-muted">
                      {data.project.description}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.project.staging_url ? (
                      <a
                        href={data.project.staging_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium text-ink hover:border-brand/40"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Staging build
                      </a>
                    ) : null}
                    {data.project.repository_url ? (
                      <a
                        href={data.project.repository_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium text-ink hover:border-brand/40"
                      >
                        <GitBranch className="h-3.5 w-3.5" aria-hidden /> Repository
                      </a>
                    ) : null}
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Milestones" description="Payments are tied to these checkpoints." />
                  {data.milestones.length === 0 ? (
                    <p className="text-[13px] text-muted">No milestones set yet.</p>
                  ) : (
                    <ol className="space-y-2">
                      {data.milestones.map((milestone) => (
                        <li
                          key={milestone.id}
                          className="flex items-start gap-3 rounded-xl border border-line bg-bg/40 p-3"
                        >
                          <span
                            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                              milestone.status === 'completed'
                                ? 'bg-success/15 text-success'
                                : milestone.status === 'in_progress'
                                  ? 'bg-brand/15 text-brand'
                                  : 'bg-line/60 text-muted'
                            }`}
                          >
                            {milestone.status === 'completed' ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                            ) : (
                              <MilestoneIcon className="h-3.5 w-3.5" aria-hidden />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[13px] font-semibold text-ink">{milestone.title}</p>
                              <StatusPill status={milestone.status} />
                            </div>
                            {milestone.description ? (
                              <p className="mt-0.5 text-[12px] leading-5 text-muted">{milestone.description}</p>
                            ) : null}
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                              <span className="flex items-center gap-1">
                                <CalendarClock className="h-3 w-3" aria-hidden />
                                {formatDate(milestone.due_date)}
                              </span>
                              {milestone.amount ? (
                                <span>{formatCurrency(Number(milestone.amount), data.project.currency)}</span>
                              ) : null}
                              {milestone.completed_at ? (
                                <Badge tone="success">Done {formatDate(milestone.completed_at)}</Badge>
                              ) : null}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>

                <Card>
                  <CardHeader title="Project updates" description="Written notes from the end of each sprint." />
                  {data.updates.length === 0 ? (
                    <p className="text-[13px] text-muted">No updates published yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {data.updates.map((update) => (
                        <li key={update.id} className="rounded-xl border border-line p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[13px] font-semibold text-ink">{update.title}</p>
                            <span className="text-[11px] text-muted">{formatDateTime(update.created_at)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-line text-[12.5px] leading-6 text-muted">{update.body}</p>
                          {update.progress_snapshot !== null ? (
                            <p className="mt-2 text-[11px] text-brand">Progress at this update: {update.progress_snapshot}%</p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              <aside className="space-y-4">
                <Card>
                  <CardHeader title="Files" description="Deliverables and shared documents." />
                  {data.files.length === 0 ? (
                    <p className="text-[13px] text-muted">No files shared yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {data.files.map((file) => (
                        <li key={file.id} className="flex items-center justify-between gap-2 rounded-lg border border-line p-2.5">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-medium text-ink">{file.file_name}</p>
                              <p className="text-[10.5px] text-muted">{formatFileSize(file.file_size)}</p>
                            </div>
                          </div>
                          {file.url ? (
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="rounded p-1.5 text-brand hover:bg-brand/10"
                              aria-label={`Download ${file.file_name}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <span className="text-[10px] text-muted">Link expired</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-[11px] text-muted">Download links expire after 15 minutes for security.</p>
                </Card>

                <Card>
                  <CardHeader title="Invoices for this project" />
                  <ButtonLink to="/client/invoices" variant="secondary" size="sm" fullWidth>
                    Open invoices
                  </ButtonLink>
                </Card>
              </aside>
            </div>
          </>
        ) : (
          <EmptyState title="Project not found" description="It may belong to another account." />
        )}
      </DataState>
    </div>
  );
}

/* ---------- from pages/client/ClientInvoicesPage.tsx ---------- */
export function ClientInvoicesPage() {
  useDocumentMeta('Invoices', 'Invoices, payment status and online payment for your projects.');

  const { me } = useAuth();
  const toast = useToast();
  const invoices = useAsyncData(() => clientApi.invoices(), []);
  const payments = useAsyncData(() => clientApi.payments(), []);
  const config = useAsyncData(() => publicApi.config(), []);

  const [active, setActive] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState(false);

  const remaining = (invoice: Invoice) => Number(invoice.total) - Number(invoice.amount_paid);

  const startPayment = async (invoice: Invoice) => {
    setPaying(true);
    try {
      const order = await clientApi.createPaymentOrder(invoice.id);

      const opened = await openCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: site.name,
        description: `Invoice ${order.invoiceNumber}`,
        prefill: { name: me?.profile.full_name, email: me?.profile.email, contact: me?.profile.phone ?? undefined },
        onSuccess: async (response) => {
          try {
            const verification = await clientApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success(
              'Payment verified',
              `${order.invoiceNumber} is now ${verification.invoiceStatus ?? 'updated'}.`,
            );
            invoices.reload();
            payments.reload();
            setActive(null);
          } catch (error) {
            toast.error(
              'Payment verification failed',
              error instanceof ApiError
                ? error.message
                : 'The payment went through but we could not verify it. Contact us with the payment reference.',
            );
          } finally {
            setPaying(false);
          }
        },
        onDismiss: () => {
          setPaying(false);
          toast.info('Payment cancelled', 'No amount was charged.');
        },
      });

      if (!opened) {
        toast.error('Payment window blocked', 'Your browser blocked the checkout script. Disable blockers and retry.');
        setPaying(false);
      }
    } catch (error) {
      toast.error(
        'Could not start payment',
        error instanceof ApiError ? error.message : 'Please try again, or use bank transfer.',
      );
      setPaying(false);
    }
  };

  return (
    <div>
      <PageHeader title="Invoices" description="Amounts are in INR unless the invoice says otherwise. GST is included where applicable." />

      {config.data && !config.data.paymentsEnabled ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-[12.5px] leading-6 text-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          Online payment is not enabled on this deployment. Invoices can be settled by bank transfer — email{' '}
          <a href={`mailto:${site.email}`} className="font-semibold text-brand hover:underline">
            {site.email}
          </a>{' '}
          for the account details.
        </div>
      ) : null}

      <DataState loading={invoices.loading} error={invoices.error} onRetry={invoices.reload} skeleton={<SkeletonRows rows={4} />}>
        {(invoices.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="No invoices yet"
            description="Invoices appear here as soon as they are issued, with their payment status."
          />
        ) : (
          <div className="space-y-4">
            <TableShell>
              <thead>
                <tr>
                  <Th>Invoice</Th>
                  <Th>Issued</Th>
                  <Th>Due</Th>
                  <Th className="text-right">Total</Th>
                  <Th className="text-right">Paid</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {(invoices.data ?? []).map((invoice) => (
                  <tr key={invoice.id} className="transition hover:bg-bg/50">
                    <Td className="font-mono text-[12px]">{invoice.invoice_number}</Td>
                    <Td className="text-[12px] text-muted">{formatDate(invoice.issued_at)}</Td>
                    <Td className="text-[12px] text-muted">{formatDate(invoice.due_date)}</Td>
                    <Td className="text-right text-[12.5px] font-semibold">
                      {formatCurrency(Number(invoice.total), invoice.currency)}
                    </Td>
                    <Td className="text-right text-[12.5px] text-muted">
                      {formatCurrency(Number(invoice.amount_paid), invoice.currency)}
                    </Td>
                    <Td>
                      <StatusPill status={invoice.status} label={invoiceStatusLabels[invoice.status]} />
                    </Td>
                    <Td className="text-right">
                      {['paid', 'void'].includes(invoice.status) ? (
                        <span className="text-[11.5px] text-muted">—</span>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => {
                            setActive(invoice);
                            if (config.data?.paymentsEnabled) void startPayment(invoice);
                          }}
                          leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                        >
                          Pay
                        </Button>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableShell>

            <Card>
              <h2 className="text-sm font-semibold text-ink">Payment history</h2>
              {(payments.data ?? []).length === 0 ? (
                <p className="mt-2 text-[13px] text-muted">No payments recorded yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {(payments.data ?? []).map((payment) => (
                    <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <p className="text-[12.5px] font-medium text-ink">
                          {formatCurrency(Number(payment.amount), payment.currency)} · {payment.method}
                        </p>
                        <p className="text-[11px] text-muted">
                          {formatDate(payment.created_at)}
                          {payment.provider_payment_id ? ` · ref ${payment.provider_payment_id}` : ''}
                        </p>
                      </div>
                      <StatusPill status={payment.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </DataState>

      <Modal
        open={Boolean(active) && !paying && !config.data?.paymentsEnabled}
        onClose={() => setActive(null)}
        title="Pay by bank transfer"
        description={active ? `Invoice ${active.invoice_number}` : undefined}
      >
        {active ? (
          <div className="space-y-3 text-[13px] leading-6 text-muted">
            <p>
              Outstanding on this invoice:{' '}
              <strong className="text-ink">{formatCurrency(remaining(active), active.currency)}</strong>
            </p>
            <p>
              Email{' '}
              <a href={`mailto:${site.email}`} className="font-semibold text-brand hover:underline">
                {site.email}
              </a>{' '}
              quoting invoice {active.invoice_number} and we will send bank details within one business day. The invoice
              is marked paid once the transfer is confirmed — not before.
            </p>
            {active.notes ? <p className="rounded-lg bg-bg p-2.5 text-[12px]">{active.notes}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setActive(null)}>
                Close
              </Button>
              <a
                href={`mailto:${site.email}?subject=${encodeURIComponent(`Bank transfer for invoice ${active.invoice_number}`)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-[13px] font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" aria-hidden /> Email for bank details
              </a>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

/* ---------- from pages/client/ClientQuotationsPage.tsx ---------- */
export function ClientQuotationsPage() {
  useDocumentMeta('Quotations', 'Quotations issued to your account, with line items and validity.');
  const { data, loading, error, reload } = useAsyncData(() => clientApi.quotations(), []);

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Accept a quote in writing (email is fine) and we convert it into a project."
        actions={<ButtonLink to="/client/messages" variant="secondary" size="sm">Ask about a quote</ButtonLink>}
      />

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonRows rows={3} />}>
        {(data ?? []).length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No quotations yet"
            description="After we review your brief you receive a quotation here, usually within 2–4 working days."
          />
        ) : (
          <div className="space-y-3">
            {(data ?? []).map((quote) => (
              <Card key={quote.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-muted">{quote.quote_number}</p>
                    <h2 className="mt-0.5 text-[15px] font-semibold text-ink">{quote.title}</h2>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      Issued {formatDate(quote.created_at)} · valid until {formatDate(quote.valid_until)}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusPill status={quote.status} />
                    <p className="mt-1 text-lg font-semibold text-ink">
                      {formatCurrency(Number(quote.total), quote.currency)}
                    </p>
                    <p className="text-[10.5px] text-muted">incl. {quote.tax_rate}% tax</p>
                  </div>
                </div>

                {quote.items.length > 0 ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-[12.5px]">
                      <thead>
                        <tr className="text-[10.5px] uppercase tracking-wider text-muted">
                          <th className="pb-1.5 font-semibold">Item</th>
                          <th className="pb-1.5 text-right font-semibold">Qty</th>
                          <th className="pb-1.5 text-right font-semibold">Rate</th>
                          <th className="pb-1.5 text-right font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {quote.items.map((item, index) => (
                          <tr key={index} className="border-t border-line">
                            <td className="py-1.5 text-ink">{item.description}</td>
                            <td className="py-1.5 text-right text-muted">{item.quantity}</td>
                            <td className="py-1.5 text-right text-muted">
                              {formatCurrency(item.unitPrice, quote.currency)}
                            </td>
                            <td className="py-1.5 text-right font-medium text-ink">
                              {formatCurrency(item.quantity * item.unitPrice, quote.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {quote.notes ? <p className="mt-3 rounded-lg bg-bg p-2.5 text-[12px] leading-5 text-muted">{quote.notes}</p> : null}
              </Card>
            ))}
          </div>
        )}
      </DataState>
    </div>
  );
}

/* ---------- from pages/client/ClientMessagesPage.tsx ---------- */
export function ClientMessagesPage() {
  useDocumentMeta('Messages', 'Talk to the team about your projects, files and next steps.');
  const { me } = useAuth();
  const toast = useToast();

  const conversations = useAsyncData(() => clientApi.conversations(), []);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newBody, setNewBody] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!activeId && (conversations.data ?? []).length > 0) {
      setActiveId((conversations.data ?? [])[0].id);
    }
  }, [conversations.data, activeId]);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    setThreadLoading(true);
    clientApi
      .conversation(activeId)
      .then((result) => {
        if (!cancelled) setMessages(result.messages);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error('Could not load messages', error instanceof ApiError ? error.message : 'Please retry.');
        }
      })
      .finally(() => {
        if (!cancelled) setThreadLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId, toast]);

  const send = async () => {
    if (!activeId || draft.trim().length === 0) return;
    setSending(true);
    try {
      const message = await clientApi.sendMessage(activeId, draft.trim());
      setMessages((current) => [...current, message]);
      setDraft('');
      conversations.reload();
    } catch (error) {
      toast.error('Message not sent', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSending(false);
    }
  };

  const createThread = async () => {
    if (newSubject.trim().length < 3 || newBody.trim().length === 0) {
      toast.error('Add a subject and message', 'Both fields are required.');
      return;
    }
    setCreating(true);
    try {
      const conversation = await clientApi.createConversation({
        subject: newSubject.trim(),
        message: newBody.trim(),
      });
      toast.success('Conversation started', 'The team has been notified.');
      setNewOpen(false);
      setNewSubject('');
      setNewBody('');
      conversations.reload();
      setActiveId(conversation.id);
    } catch (error) {
      toast.error('Could not start the conversation', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setCreating(false);
    }
  };

  const activeConversation = (conversations.data ?? []).find((item) => item.id === activeId) ?? null;

  return (
    <div>
      <PageHeader
        title="Messages"
        description="Written threads with our team. Email notifications go out for every reply."
        actions={
          <Button size="sm" onClick={() => setNewOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            New conversation
          </Button>
        }
      />

      <DataState
        loading={conversations.loading}
        error={conversations.error}
        onRetry={conversations.reload}
        skeleton={<SkeletonRows rows={3} />}
      >
        {(conversations.data ?? []).length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="No conversations yet"
            description="Start a thread with a question, a change request or a support issue."
            action={<Button size="sm" onClick={() => setNewOpen(true)}>Start a conversation</Button>}
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-[280px_1fr]">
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
                      <p className="truncate text-[13px] font-semibold text-ink">{conversation.subject}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{relativeTime(conversation.last_message_at)}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex min-h-[420px] flex-col p-0">
              <div className="border-b border-line px-4 py-3">
                <p className="text-[13.5px] font-semibold text-ink">{activeConversation?.subject ?? 'Select a conversation'}</p>
                <p className="text-[11px] text-muted">
                  {activeConversation ? `Last activity ${relativeTime(activeConversation.last_message_at)}` : ''}
                </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" style={{ maxHeight: 420 }}>
                {threadLoading ? (
                  <SkeletonRows rows={3} />
                ) : messages.length === 0 ? (
                  <p className="text-[13px] text-muted">No messages in this thread yet.</p>
                ) : (
                  messages.map((message) => {
                    const mine = message.sender_role === 'client';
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
                            {mine ? me?.profile.full_name || 'You' : 'Abhishek Tech Solutions'} ·{' '}
                            {formatDateTime(message.created_at)}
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
                    placeholder="Write a message…"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    containerClassName="flex-1"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        void send();
                      }
                    }}
                  />
                  <Button onClick={() => void send()} loading={sending} disabled={!activeId || draft.trim().length === 0}>
                    <Send className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
                <p className="mt-1 text-[10.5px] text-muted">Enter sends · Shift + Enter adds a new line</p>
              </div>
            </Card>
          </div>
        )}
      </DataState>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New conversation"
        description="Tell us what you need. Replies arrive here and by email."
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void createThread()} loading={creating}>
              Start conversation
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Subject"
            value={newSubject}
            onChange={(event) => setNewSubject(event.target.value)}
            placeholder="Change request for the booking flow"
          />
          <Textarea
            label="Message"
            rows={5}
            value={newBody}
            onChange={(event) => setNewBody(event.target.value)}
            placeholder="Describe the question or change in a few sentences."
          />
        </div>
      </Modal>
    </div>
  );
}

/* ---------- from pages/client/ClientSettingsPage.tsx ---------- */
export function ClientSettingsPage() {
  useDocumentMeta('Account settings', 'Update your profile, billing details and password.');

  const { me, updateProfile, refreshMe } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    country: '',
    company: '',
    billingAddress: '',
    gstin: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ next: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const [support, setSupport] = useState({ subject: '', message: '' });
  const [sendingSupport, setSendingSupport] = useState(false);

  useEffect(() => {
    if (!me) return;
    setProfile({
      fullName: me.profile.full_name ?? '',
      phone: me.profile.phone ?? '',
      country: me.profile.country ?? '',
      company: me.client?.company_name ?? me.profile.company ?? '',
      billingAddress: me.client?.billing_address ?? '',
      gstin: me.client?.gstin ?? '',
    });
  }, [me]);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profile.fullName,
        phone: profile.phone,
        country: profile.country,
        company: profile.company,
        billingAddress: profile.billingAddress,
        gstin: profile.gstin,
      });
      toast.success('Profile updated', 'Your details are saved.');
    } catch (error) {
      toast.error('Could not save', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async () => {
    if (passwords.next.length < 8) {
      toast.error('Password too short', 'Use at least 8 characters with a letter and a number.');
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
      toast.success('Password changed', 'Use the new password next time you sign in.');
    } catch (error) {
      toast.error('Could not change password', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSavingPassword(false);
    }
  };

  const sendSupport = async () => {
    if (support.subject.trim().length < 3 || support.message.trim().length < 10) {
      toast.error('Add more detail', 'A subject and at least 10 characters are required.');
      return;
    }
    setSendingSupport(true);
    try {
      const result = await clientApi.support({ subject: support.subject.trim(), message: support.message.trim() });
      setSupport({ subject: '', message: '' });
      await refreshMe();
      toast.success(
        'Support request opened',
        result.emailDelivered ? 'Our team has been emailed.' : 'Saved to the dashboard; email is not configured.',
      );
    } catch (error) {
      toast.error('Could not open the request', error instanceof ApiError ? error.message : 'Please retry.');
    } finally {
      setSendingSupport(false);
    }
  };

  return (
    <div>
      <PageHeader title="Account settings" description="Keep your contact and billing details current — invoices use them." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profile" description="Used on quotations, invoices and project documents." />
          <div className="space-y-3">
            <Input label="Full name" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} />
            <Input label="Email" value={me?.profile.email ?? ''} disabled hint="Contact us to change the sign-in email." />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Phone" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
              <Input label="Country" value={profile.country} onChange={(event) => setProfile({ ...profile, country: event.target.value })} />
            </div>
            <Input label="Company" value={profile.company} onChange={(event) => setProfile({ ...profile, company: event.target.value })} />
            <Textarea
              label="Billing address"
              rows={3}
              value={profile.billingAddress}
              onChange={(event) => setProfile({ ...profile, billingAddress: event.target.value })}
            />
            <Input
              label="GSTIN (optional)"
              value={profile.gstin}
              onChange={(event) => setProfile({ ...profile, gstin: event.target.value })}
              hint="Needed only if you claim input tax credit."
            />
            <div className="flex items-center justify-between pt-1">
              <p className="text-[11px] text-muted">Client since {formatDate(me?.client?.created_at ?? null)}</p>
              <Button onClick={() => void saveProfile()} loading={savingProfile} leftIcon={<Save className="h-4 w-4" />}>
                Save changes
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Password" description="Changing your password signs out other sessions." />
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
                onClick={() => void changePassword()}
                loading={savingPassword}
                variant="secondary"
                leftIcon={<KeyRound className="h-4 w-4" />}
              >
                Update password
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Support request" description="Opens a conversation and notifies the team." />
            <div className="space-y-3">
              <Input
                label="Subject"
                value={support.subject}
                onChange={(event) => setSupport({ ...support, subject: event.target.value })}
                placeholder="Staging build is not loading"
              />
              <Textarea
                label="What is happening?"
                rows={4}
                value={support.message}
                onChange={(event) => setSupport({ ...support, message: event.target.value })}
              />
              <Button
                onClick={() => void sendSupport()}
                loading={sendingSupport}
                variant="secondary"
                leftIcon={<LifeBuoy className="h-4 w-4" />}
              >
                Send support request
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

