/* Pages: support */
import { ArrowLeft, Clock, Compass, Home, Mail, MapPin, MessageCircle, Search, Send } from 'lucide-react';
import { isValidEmail, useDocumentMeta } from './core';
import { site } from './content';
import { Badge, Button, ButtonLink, Card, Input, Textarea } from './ui';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { ApiError, publicApi } from './api';
import { useToast } from './providers';

/* ---------- from pages/contact/ContactPage.tsx ---------- */
export function ContactPage() {
  useDocumentMeta(
    'Contact',
    'Email, WhatsApp or send a message. Replies come from the engineer who would do the work, usually within one business day.',
  );

  const whatsappHref = site.whatsapp
    ? `https://wa.me/${site.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        'Hi Abhishek Tech Solutions, I have a project enquiry.',
      )}`
    : null;

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <Badge tone="brand">Contact</Badge>
          <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">Let's talk about the build</h1>
          <p className="mt-3 max-w-md text-[15px] leading-7 text-muted">
            Tell us what you need. You get a reply from the person who would actually do the work — not a call centre.
          </p>

          <div className="mt-6 space-y-3">
            <a href={`mailto:${site.email}`} className="card card-hover flex items-center gap-3 p-4">
              <div className="rounded-xl bg-brand/10 p-2.5 text-brand">
                <Mail className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted">Email</p>
                <p className="text-[13.5px] font-semibold text-ink">{site.email}</p>
              </div>
            </a>

            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer noopener"
                className="card card-hover flex items-center gap-3 p-4"
              >
                <div className="rounded-xl bg-success/10 p-2.5 text-success">
                  <MessageCircle className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted">WhatsApp</p>
                  <p className="text-[13.5px] font-semibold text-ink">Message us directly</p>
                </div>
              </a>
            ) : null}

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-brand/10 p-2.5 text-brand">
                  <MapPin className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted">Based in</p>
                  <p className="text-[13.5px] font-semibold text-ink">{site.location}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[12.5px] text-muted">
                <Clock className="h-4 w-4" aria-hidden />
                {site.workingHours}
              </div>
            </Card>
          </div>

          <p className="mt-5 text-[12px] leading-6 text-muted">
            Prefer to share documents and requirements at once? Use the{' '}
            <a href="/quote" className="font-semibold text-brand hover:underline">
              project brief form
            </a>{' '}
            — it accepts file attachments and gives you a reference number.
          </p>
        </div>

        <ContactForm />
      </div>
    </div>
  );
}

/* ---------- from pages/legal/PrivacyPolicyPage.tsx ---------- */
export function PrivacyPolicyPage() {
  useDocumentMeta('Privacy policy', 'How Abhishek Tech Solutions collects, uses, stores and deletes personal data.');

  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-3xl prose-copy">
        <h1 className="text-3xl font-semibold text-ink">Privacy policy</h1>
        <p className="mt-2 text-[13px] text-muted">Last updated: 17 December 2026</p>

        <h3>Who we are</h3>
        <p>
          {site.name} (“we”, “us”) is a software development studio based in India. For any privacy question, write to{' '}
          <a href={`mailto:${site.email}`} className="text-brand hover:underline">
            {site.email}
          </a>
          .
        </p>

        <h3>What we collect</h3>
        <ul>
          <li>
            <strong>Enquiry data:</strong> name, email, phone number, country, company name, project description,
            budget range, deadline and any files you attach to a project brief.
          </li>
          <li>
            <strong>Account data:</strong> email address, password hash (stored by our authentication provider, never
            visible to us), profile details and billing details you add.
          </li>
          <li>
            <strong>Project data:</strong> messages, milestones, files, quotations, invoices and payment references
            related to your projects.
          </li>
          <li>
            <strong>Technical data:</strong> a hashed version of the IP address used when submitting an enquiry, to
            prevent spam and duplicate submissions, plus standard server logs.
          </li>
        </ul>

        <h3>Why we process it</h3>
        <p>
          To reply to enquiries, prepare quotations, deliver contracted work, issue invoices, meet legal and tax
          obligations, and protect the service from abuse. We do not sell personal data and we do not add enquirers to
          marketing lists without consent.
        </p>

        <h3>Where it is stored</h3>
        <p>
          Data is stored in a PostgreSQL database and private object storage provided by Supabase, and processed by our
          API servers. Transactional email is delivered through our email provider. Payment card details are handled
          entirely by our payment gateway (Razorpay); we only store the payment reference, amount and status.
        </p>

        <h3>How long we keep it</h3>
        <p>
          Enquiries that do not become projects are kept for up to 24 months. Project, invoice and payment records are
          retained for the period required by Indian tax and accounting law (currently eight years). You can ask us to
          delete an enquiry earlier, subject to those obligations.
        </p>

        <h3>Your rights</h3>
        <p>
          Under India's Digital Personal Data Protection Act, 2023 you can request access to your personal data,
          correction of inaccurate data, and erasure where we have no legal obligation to retain it. Write to{' '}
          {site.email} and we will respond within 30 days. If you are in the EU or UK, you also have rights under GDPR,
          including data portability and the right to object.
        </p>

        <h3>Cookies and local storage</h3>
        <p>
          We use browser local storage for your theme preference and your authentication session. We do not run
          advertising trackers. Any analytics, if enabled, is configured to avoid identifying individual visitors.
        </p>

        <h3>Security</h3>
        <p>
          Access is enforced server-side with role-based checks and database row-level security. Passwords are handled
          by our authentication provider, secrets never reach the browser, and file uploads are restricted by type and
          size. No system is perfectly secure; if you discover a vulnerability, tell us at {site.email} and we will
          respond quickly.
        </p>

        <h3>Changes</h3>
        <p>
          We will update this page when our practices change, and material changes will be announced by email to
          registered clients.
        </p>
      </div>
    </div>
  );
}

/* ---------- from pages/legal/TermsPage.tsx ---------- */
export function TermsPage() {
  useDocumentMeta('Terms & conditions', 'Terms governing use of this website and software development engagements.');

  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-3xl prose-copy">
        <h1 className="text-3xl font-semibold text-ink">Terms & conditions</h1>
        <p className="mt-2 text-[13px] text-muted">Last updated: 17 December 2026</p>

        <h3>1. These terms</h3>
        <p>
          These terms govern your use of this website and any services provided by {site.name}. By submitting an
          enquiry or creating an account you accept them. A signed proposal or statement of work takes precedence over
          these terms where the two differ.
        </p>

        <h3>2. Quotes and scope</h3>
        <p>
          Prices shown on the website are indicative starting points, not offers. A binding quote is issued in writing
          after discovery and states the scope, deliverables, timeline and price. Work outside that scope is handled as
          a written change request with its own estimate and approval.
        </p>

        <h3>3. Payment</h3>
        <ul>
          <li>Projects are billed by milestone, typically 30% in advance.</li>
          <li>Invoices are payable within 7 days unless the proposal says otherwise.</li>
          <li>GST is charged where applicable.</li>
          <li>
            Online payments are processed by our payment gateway. An invoice is marked paid only after the payment is
            verified server-side or the bank transfer is confirmed.
          </li>
          <li>Late payment may pause delivery after written notice.</li>
        </ul>

        <h3>4. Client responsibilities</h3>
        <p>
          Timely feedback, content, access to third-party accounts and a single decision-maker. Delays caused by
          missing inputs shift the timeline accordingly.
        </p>

        <h3>5. Intellectual property</h3>
        <p>
          On full payment, you own the custom code, content and designs produced for your project. We retain ownership
          of our pre-existing tools, libraries and general know-how, and may reuse non-confidential patterns. Third-party
          components remain under their own licences.
        </p>

        <h3>6. Confidentiality</h3>
        <p>
          Both parties keep the other's non-public information confidential and use it only for the engagement. We will
          sign your NDA on request.
        </p>

        <h3>7. Warranty and support</h3>
        <p>
          We fix defects in delivered work free of charge for 30 days after launch (90 days for Product and Platform
          engagements). The warranty does not cover new features, third-party service changes, or issues caused by
          modifications made by others.
        </p>

        <h3>8. Limitation of liability</h3>
        <p>
          To the extent permitted by law, our total liability for any claim is limited to the fees paid for the
          specific engagement in the preceding six months. We are not liable for indirect or consequential loss,
          including lost profits or data, where reasonable backups were not maintained.
        </p>

        <h3>9. Suspension and termination</h3>
        <p>
          Either party may terminate with 14 days' written notice. You pay for work completed up to that date. We may
          suspend accounts used for unlawful activity, abuse of the service, or attempts to breach security.
        </p>

        <h3>10. Governing law</h3>
        <p>
          These terms are governed by the laws of India, with exclusive jurisdiction in the courts of Pune,
          Maharashtra. Disputes will first be attempted to be resolved by good-faith discussion.
        </p>

        <h3>11. Contact</h3>
        <p>
          Questions about these terms: <a href={`mailto:${site.email}`} className="text-brand hover:underline">{site.email}</a>.
        </p>
      </div>
    </div>
  );
}

/* ---------- from pages/NotFoundPage.tsx ---------- */
const LINKS = [
  { label: 'Services', href: '/services' },
  { label: 'Portfolio', href: '/portfolio' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Get a free quote', href: '/quote' },
  { label: 'Contact', href: '/contact' },
  { label: 'FAQ', href: '/faq' },
];

export function NotFoundPage() {
  useDocumentMeta('Page not found', 'That page does not exist. Browse services, portfolio or start a project brief.');

  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <div className="rounded-2xl bg-brand/10 p-3 text-brand">
        <Compass className="h-7 w-7" aria-hidden />
      </div>
      <p className="mt-5 font-mono text-[13px] text-muted">HTTP 404</p>
      <h1 className="mt-1 text-3xl font-semibold text-ink sm:text-4xl">This page took a different route</h1>
      <p className="mt-3 max-w-md text-[14px] leading-7 text-muted">
        The link may be old or mistyped. Everything below still works.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink to="/" leftIcon={<Home className="h-4 w-4" />}>
          Back to home
        </ButtonLink>
        <ButtonLink to="/quote" variant="secondary" leftIcon={<Search className="h-4 w-4" />}>
          Start a project brief
        </ButtonLink>
      </div>

      <Card className="mt-8 w-full max-w-lg text-left">
        <p className="text-[11px] uppercase tracking-wider text-muted">Popular pages</p>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                to={link.href}
                className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] text-ink transition hover:bg-bg hover:text-brand"
              >
                <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-muted" aria-hidden />
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ---------- from components/forms/ContactForm.tsx ---------- */
interface FormState {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  website: string;
}

const EMPTY: FormState = { name: '', email: '', phone: '', subject: '', message: '', website: '' };

export function ContactForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<{ note: string } | null>(null);
  const toast = useToast();

  const update = (key: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your name';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address';
    if (form.subject.trim().length < 3) next.subject = 'Add a short subject';
    if (form.message.trim().length < 20) next.message = 'Please write at least 20 characters';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await publicApi.contact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSent({ note: result.note });
      setForm(EMPTY);
      toast.success('Message sent', result.note);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.details?.length) {
          setErrors(
            Object.fromEntries(error.details.map((detail) => [detail.field, detail.message])) as Record<string, string>,
          );
        }
        toast.error('Message not sent', error.message);
      } else {
        toast.error('Message not sent', 'Please try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="card p-6 text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-success/15 text-success">
          <Send className="h-5 w-5" aria-hidden />
        </div>
        <h2 className="mt-3 text-base font-semibold text-ink">Message received</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-6 text-muted">{sent.note}</p>
        <Button variant="secondary" className="mt-4" onClick={() => setSent(null)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your name" required value={form.name} onChange={update('name')} error={errors.name} autoComplete="name" />
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          autoComplete="email"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone (optional)" value={form.phone} onChange={update('phone')} autoComplete="tel" />
        <Input label="Subject" required value={form.subject} onChange={update('subject')} error={errors.subject} />
      </div>
      <Textarea
        label="Message"
        required
        rows={5}
        value={form.message}
        onChange={update('message')}
        error={errors.message}
        placeholder="What are you trying to build, and what is the deadline?"
      />
      {/* Honeypot: hidden from users, filled only by bots. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={form.website}
        onChange={update('website')}
        className="hidden"
        aria-hidden
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] leading-5 text-muted">
          We use your details only to reply to this message. No marketing lists.
        </p>
        <Button type="submit" loading={submitting} leftIcon={<Send className="h-4 w-4" />}>
          Send message
        </Button>
      </div>
    </form>
  );
}

