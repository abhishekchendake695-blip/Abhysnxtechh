/* Pages: quote */
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, Paperclip, Send, ShieldCheck, Trash2, User, Wallet, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { FILE_RULES, categoryLabels, cn, isValidEmail, isValidPhone, isValidUrl, priorityLabels, requiredText, useDocumentMeta } from './core';
import type { InquiryCategory, Priority } from './types';
import { Badge, Button, ButtonLink, Checkbox, Input, Select, Textarea } from './ui';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, publicApi } from './api';
import { useToast } from './providers';
import { budgetOptions, site } from './content';

/* ---------- from pages/quote/GetQuotePage.tsx ---------- */
const VALID_CATEGORIES: InquiryCategory[] = [
  'website',
  'ai_ml',
  'android',
  'business_software',
  'education_software',
  'other',
];

export function GetQuotePage() {
  useDocumentMeta(
    'Get a free quote',
    'Share your project requirements and receive a written scope and fixed price band within 2–4 working days.',
  );

  const [params] = useSearchParams();
  const requested = params.get('category') ?? '';
  const initialCategory = VALID_CATEGORIES.includes(requested as InquiryCategory)
    ? (requested as InquiryCategory)
    : undefined;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mb-6 max-w-2xl">
        <Badge tone="brand">Free quote</Badge>
        <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">Tell us what you need built</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          Five short steps. You get a reference number immediately and a written scope with a fixed price band within
          2–4 working days. No payment, no obligation.
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
          Your brief is stored privately and only visible to our team.
        </p>
      </div>

      <ProjectInquiryWizard initialCategory={initialCategory} />
    </div>
  );
}

/* ---------- from components/forms/ProjectInquiryWizard.tsx ---------- */
const STEPS = [
  { title: 'Your details', icon: User },
  { title: 'Project type', icon: FileText },
  { title: 'Requirements', icon: FileText },
  { title: 'Budget & timeline', icon: Wallet },
  { title: 'Review', icon: CheckCircle2 },
] as const;

const CATEGORY_OPTIONS: Array<{ value: InquiryCategory; label: string; hint: string }> = [
  { value: 'website', label: 'Website', hint: 'Business site, landing page, booking or portal' },
  { value: 'ai_ml', label: 'AI / ML', hint: 'Chatbot, assistant, recommendations, automation' },
  { value: 'android', label: 'Android application', hint: 'Kotlin app for customers or staff' },
  { value: 'business_software', label: 'Business software', hint: 'CRM, ERP, inventory, billing, dashboards' },
  { value: 'education_software', label: 'Education software', hint: 'School, coaching or LMS platform' },
  { value: 'other', label: 'Something else', hint: 'Tell us in the requirements step' },
];

const MAX_FILES = FILE_RULES.maxFiles;
const MAX_FILE_BYTES = FILE_RULES.maxBytes;
const DRAFT_KEY = 'ats-inquiry-draft';

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  companyName: string;
  category: InquiryCategory;
  title: string;
  description: string;
  requiredFeatures: string;
  preferredTechnologies: string;
  referenceUrl: string;
  budgetOption: string;
  deadline: string;
  priority: Priority;
  consent: boolean;
  website: string;
}

const INITIAL: FormState = {
  fullName: '',
  email: '',
  phone: '',
  country: 'India',
  companyName: '',
  category: 'website',
  title: '',
  description: '',
  requiredFeatures: '',
  preferredTechnologies: '',
  referenceUrl: '',
  budgetOption: 'Not sure yet',
  deadline: '',
  priority: 'medium',
  consent: false,
  website: '',
};

type Errors = Partial<Record<keyof FormState, string>>;

export function ProjectInquiryWizard({ initialCategory }: { initialCategory?: InquiryCategory }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(() => {
    const base = { ...INITIAL, category: initialCategory ?? INITIAL.category };
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<FormState>;
        return { ...base, ...parsed, consent: false, website: '' };
      }
    } catch {
      /* corrupt draft - ignore */
    }
    return base;
  });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    referenceId: string;
    attachmentsSaved: number;
    note: string;
  } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (result) return;
    const { consent: _consent, website: _website, ...rest } = form;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
    } catch {
      /* storage full or blocked - drafts are best effort */
    }
  }, [form, result]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const budget = useMemo(
    () => budgetOptions.find((option) => option.label === form.budgetOption) ?? budgetOptions[budgetOptions.length - 1],
    [form.budgetOption],
  );

  const validateStep = (index: number): boolean => {
    const next: Errors = {};

    if (index === 0) {
      next.fullName = requiredText(form.fullName, 2, 'Enter your full name');
      if (!isValidEmail(form.email)) next.email = 'Enter a valid email address';
      if (form.phone.trim().length < 7) next.phone = 'Enter a reachable phone number';
      else if (!isValidPhone(form.phone)) next.phone = 'Digits, spaces, + and - only';
      next.country = requiredText(form.country, 2, 'Enter your country');
    }

    if (index === 2) {
      next.title = requiredText(form.title, 4, 'Give the project a short title');
      next.description = requiredText(form.description, 30, 'Describe the project in at least 30 characters');
      if (form.referenceUrl.trim() && !isValidUrl(form.referenceUrl)) {
        next.referenceUrl = 'Enter a full URL starting with http:// or https://';
      }
    }

    if (index === 4) {
      if (!form.consent) next.consent = 'Please accept the privacy policy';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const goBack = () => {
    setStep((current) => Math.max(0, current - 1));
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const accepted: File[] = [];
    for (const file of Array.from(incoming)) {
      if (file.size > MAX_FILE_BYTES) {
        toast.error('File too large', `${file.name} is larger than 10 MB.`);
        continue;
      }
      if (files.length + accepted.length >= MAX_FILES) {
        toast.error('Too many files', `You can attach up to ${MAX_FILES} files.`);
        break;
      }
      accepted.push(file);
    }
    setFiles((current) => [...current, ...accepted]);
  };

  const submit = async () => {
    if (!validateStep(0) || !validateStep(2) || !validateStep(4)) {
      toast.error('Check the highlighted fields', 'Some required details are missing.');
      return;
    }

    const formData = new FormData();
    formData.append('fullName', form.fullName.trim());
    formData.append('email', form.email.trim());
    formData.append('phone', form.phone.trim());
    formData.append('country', form.country.trim());
    if (form.companyName.trim()) formData.append('companyName', form.companyName.trim());
    formData.append('category', form.category);
    formData.append('title', form.title.trim());
    formData.append('description', form.description.trim());
    if (form.requiredFeatures.trim()) formData.append('requiredFeatures', form.requiredFeatures.trim());
    if (form.preferredTechnologies.trim()) formData.append('preferredTechnologies', form.preferredTechnologies.trim());
    if (form.referenceUrl.trim()) formData.append('referenceUrl', form.referenceUrl.trim());
    if (budget.min !== undefined) formData.append('budgetMin', String(budget.min));
    if (budget.max !== undefined) formData.append('budgetMax', String(budget.max));
    formData.append('budgetCurrency', 'INR');
    if (form.deadline) formData.append('deadline', form.deadline);
    formData.append('priority', form.priority);
    formData.append('consent', String(form.consent));
    files.forEach((file) => formData.append('attachments', file));

    setSubmitting(true);
    try {
      const response = await publicApi.submitInquiry(formData);
      window.localStorage.removeItem(DRAFT_KEY);
      setResult({
        referenceId: response.referenceId,
        attachmentsSaved: response.attachmentsSaved,
        note: response.notifications.note,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.details?.length) {
          const mapped: Errors = {};
          for (const detail of error.details) {
            mapped[detail.field as keyof FormState] = detail.message;
          }
          setErrors(mapped);
        }
        toast.error('Request not submitted', error.message);
      } else {
        toast.error('Request not submitted', 'Please try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="card mx-auto max-w-2xl p-6 text-center sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-7 w-7" aria-hidden />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-ink">Your request is in</h2>
        <p className="mt-2 text-[13.5px] leading-6 text-muted">
          Reference <span className="font-mono font-semibold text-ink">{result.referenceId}</span> — keep this number
          for any follow-up.
        </p>

        <div className="mt-5 rounded-xl border border-line bg-bg/60 p-4 text-left">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-muted">What happens next</p>
          <ol className="mt-2 space-y-2 text-[13px] leading-6 text-muted">
            <li>1. A senior engineer reads the brief and checks feasibility.</li>
            <li>2. You receive a written scope and price band, usually within 2–4 working days.</li>
            <li>3. If you approve, we schedule the kickoff and open your project dashboard.</li>
          </ol>
          <p className="mt-3 border-t border-line pt-3 text-[12px] text-muted">{result.note}</p>
          {result.attachmentsSaved > 0 ? (
            <p className="mt-1 text-[12px] text-muted">
              {result.attachmentsSaved} attachment{result.attachmentsSaved > 1 ? 's' : ''} saved with the request.
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ButtonLink to="/register" state={{ email: form.email }}>Create a client account</ButtonLink>
          <ButtonLink to="/portfolio" variant="secondary">
            Browse our work
          </ButtonLink>
        </div>
        <p className="mt-4 text-[12px] text-muted">
          Questions? Email{' '}
          <a href={`mailto:${site.email}`} className="font-semibold text-brand hover:underline">
            {site.email}
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="card p-5 sm:p-6">
        {/* Stepper */}
        <ol className="mb-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            const active = index === step;
            const complete = index < step;
            return (
              <li key={item.title} className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => index < step && setStep(index)}
                  disabled={index > step}
                  className={cn(
                    'flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition',
                    active && 'bg-brand/10 text-brand',
                    complete && 'text-success hover:bg-success/10',
                    !active && !complete && 'text-muted',
                  )}
                  aria-current={active ? 'step' : undefined}
                >
                  <span
                    className={cn(
                      'grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px]',
                      active && 'border-brand bg-brand text-white',
                      complete && 'border-success bg-success text-white',
                      !active && !complete && 'border-line',
                    )}
                  >
                    {complete ? <Check className="h-3 w-3" /> : index + 1}
                  </span>
                  <span className="hidden truncate sm:inline">{item.title}</span>
                </button>
                {index < STEPS.length - 1 ? <span className="h-px flex-1 bg-line" aria-hidden /> : null}
              </li>
            );
          })}
        </ol>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
          >
            {step === 0 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Who are we quoting for?</h2>
                  <p className="mt-1 text-[13px] text-muted">We reply to this email with the written estimate.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full name"
                    required
                    value={form.fullName}
                    onChange={(event) => update('fullName', event.target.value)}
                    error={errors.fullName}
                    autoComplete="name"
                  />
                  <Input
                    label="Email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    error={errors.email}
                    autoComplete="email"
                  />
                  <Input
                    label="Mobile number"
                    required
                    value={form.phone}
                    onChange={(event) => update('phone', event.target.value)}
                    error={errors.phone}
                    placeholder="+91 98765 43210"
                    autoComplete="tel"
                  />
                  <Input
                    label="Country"
                    required
                    value={form.country}
                    onChange={(event) => update('country', event.target.value)}
                    error={errors.country}
                    autoComplete="country-name"
                  />
                </div>
                <Input
                  label="Company name (optional)"
                  value={form.companyName}
                  onChange={(event) => update('companyName', event.target.value)}
                  autoComplete="organization"
                />
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">What kind of project is this?</h2>
                  <p className="mt-1 text-[13px] text-muted">Pick the closest match — we can refine it later.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CATEGORY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => update('category', option.value)}
                      className={cn(
                        'rounded-xl border p-3.5 text-left transition',
                        form.category === option.value
                          ? 'border-brand bg-brand/10'
                          : 'border-line bg-surface hover:border-brand/40',
                      )}
                      aria-pressed={form.category === option.value}
                    >
                      <p className="text-[13.5px] font-semibold text-ink">{option.label}</p>
                      <p className="mt-0.5 text-[11.5px] leading-5 text-muted">{option.hint}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Tell us what to build</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    The more concrete the brief, the more accurate the estimate. Attach documents if you have them.
                  </p>
                </div>
                <Input
                  label="Project title"
                  required
                  value={form.title}
                  onChange={(event) => update('title', event.target.value)}
                  error={errors.title}
                  placeholder="Inventory and billing system for a retail chain"
                />
                <Textarea
                  label="Detailed description"
                  required
                  rows={6}
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                  error={errors.description}
                  hint="What problem does it solve? Who uses it? What must it do on day one?"
                />
                <Textarea
                  label="Required features"
                  rows={4}
                  value={form.requiredFeatures}
                  onChange={(event) => update('requiredFeatures', event.target.value)}
                  hint="One per line is easiest to read."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Preferred technologies (optional)"
                    value={form.preferredTechnologies}
                    onChange={(event) => update('preferredTechnologies', event.target.value)}
                    placeholder="React, Node.js, PostgreSQL"
                  />
                  <Input
                    label="Reference website (optional)"
                    value={form.referenceUrl}
                    onChange={(event) => update('referenceUrl', event.target.value)}
                    error={errors.referenceUrl}
                    placeholder="https://example.com"
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-ink">Attachments (optional)</p>
                  <div
                    className="rounded-xl border border-dashed border-line bg-bg/40 p-3.5"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      addFiles(event.dataTransfer.files);
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[12px] text-muted">
                        <Paperclip className="h-3.5 w-3.5" aria-hidden />
                        PDF, DOCX, XLSX, PNG, JPG, ZIP · up to 5 files, 10 MB each
                      </p>
                      <Button type="button" variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
                        Choose files
                      </Button>
                    </div>
                    <input
                      ref={fileInput}
                      type="file"
                      multiple
                      className="hidden"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt,.zip"
                      onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = '';
                      }}
                    />
                    {files.length > 0 ? (
                      <ul className="mt-3 space-y-1.5">
                        {files.map((file, index) => (
                          <li
                            key={`${file.name}-${index}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5"
                          >
                            <span className="truncate text-[12px] text-ink">{file.name}</span>
                            <button
                              type="button"
                              onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                              className="rounded p-1 text-muted hover:text-danger"
                              aria-label={`Remove ${file.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Budget and timeline</h2>
                  <p className="mt-1 text-[13px] text-muted">
                    A realistic range helps us scope the right solution instead of guessing.
                  </p>
                </div>
                <Select
                  label="Estimated budget"
                  value={form.budgetOption}
                  onChange={(event) => update('budgetOption', event.target.value)}
                  options={budgetOptions.map((option) => ({ value: option.label, label: option.label }))}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Preferred deadline (optional)"
                    type="date"
                    value={form.deadline}
                    onChange={(event) => update('deadline', event.target.value)}
                    min={new Date().toISOString().slice(0, 10)}
                  />
                  <Select
                    label="Priority"
                    value={form.priority}
                    onChange={(event) => update('priority', event.target.value as Priority)}
                    options={(Object.keys(priorityLabels) as Priority[]).map((value) => ({
                      value,
                      label: priorityLabels[value],
                    }))}
                  />
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-3.5 text-[12px] leading-6 text-muted">
                  <p className="font-semibold text-ink">How we quote</p>
                  <p className="mt-1">
                    You receive a fixed price band per milestone. If the scope is unclear, we quote a paid discovery
                    phase first so neither side is guessing.
                  </p>
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink">Review and submit</h2>
                  <p className="mt-1 text-[13px] text-muted">Click any section to jump back and edit it.</p>
                </div>

                <div className="divide-y divide-line rounded-xl border border-line">
                  {[
                    {
                      label: 'Your details',
                      step: 0,
                      rows: [
                        ['Name', form.fullName],
                        ['Email', form.email],
                        ['Phone', form.phone],
                        ['Country', form.country],
                        ['Company', form.companyName || 'Not provided'],
                      ],
                    },
                    {
                      label: 'Project type',
                      step: 1,
                      rows: [['Category', categoryLabels[form.category]]],
                    },
                    {
                      label: 'Requirements',
                      step: 2,
                      rows: [
                        ['Title', form.title],
                        ['Description', form.description],
                        ['Features', form.requiredFeatures || 'Not listed'],
                        ['Technologies', form.preferredTechnologies || 'Open to suggestions'],
                        ['Reference', form.referenceUrl || 'None'],
                        ['Attachments', files.length ? files.map((file) => file.name).join(', ') : 'None'],
                      ],
                    },
                    {
                      label: 'Budget & timeline',
                      step: 3,
                      rows: [
                        ['Budget', form.budgetOption],
                        ['Deadline', form.deadline || 'Flexible'],
                        ['Priority', priorityLabels[form.priority]],
                      ],
                    },
                  ].map((section) => (
                    <div key={section.label} className="p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{section.label}</p>
                        <button
                          type="button"
                          onClick={() => setStep(section.step)}
                          className="text-[11.5px] font-semibold text-brand hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="mt-2 space-y-1">
                        {section.rows.map(([key, value]) => (
                          <div key={key} className="grid grid-cols-[110px_1fr] gap-2 text-[12.5px]">
                            <dt className="text-muted">{key}</dt>
                            <dd className="break-words text-ink">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>

                <Checkbox
                  label={
                    <>
                      I agree to the{' '}
                      <Link to="/privacy" className="font-semibold text-brand hover:underline" target="_blank">
                        privacy policy
                      </Link>{' '}
                      and consent to being contacted about this request.
                    </>
                  }
                  checked={form.consent}
                  onChange={(event) => update('consent', event.target.checked)}
                  error={errors.consent}
                />

                {/* Honeypot */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  value={form.website}
                  onChange={(event) => update('website', event.target.value)}
                  className="hidden"
                />
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={goBack}
            disabled={step === 0 || submitting}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>

          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={goNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Continue
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => void submit()}
              loading={submitting}
              rightIcon={<Send className="h-4 w-4" />}
            >
              Submit request
            </Button>
          )}
        </div>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-24 lg:self-start">
        <div className="card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Step {step + 1} of 5</p>
          <p className="mt-1 text-[13px] font-semibold text-ink">{STEPS[step].title}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
          <ul className="mt-3 space-y-1.5 text-[11.5px] leading-5 text-muted">
            <li className="flex items-start gap-1.5">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
              Draft saved in this browser
            </li>
            <li className="flex items-start gap-1.5">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
              No payment required to enquire
            </li>
            <li className="flex items-start gap-1.5">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
              {site.responseTime}
            </li>
          </ul>
        </div>

        <div className="card p-4">
          <Badge tone="brand">Tip</Badge>
          <p className="mt-2 text-[12px] leading-6 text-muted">
            Attach an existing spreadsheet, a competitor link or a rough wireframe. It usually saves a full round of
            questions and tightens the estimate.
          </p>
        </div>

        {files.length > 0 ? (
          <div className="card p-4">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
              Attached
              <button type="button" onClick={() => setFiles([])} className="text-danger" aria-label="Remove all files">
                <X className="h-3.5 w-3.5" />
              </button>
            </p>
            <ul className="mt-2 space-y-1">
              {files.map((file) => (
                <li key={file.name} className="truncate text-[11.5px] text-ink">
                  {file.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

