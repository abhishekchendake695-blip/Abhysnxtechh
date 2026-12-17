# Abhishek Tech Solutions — website + client management platform

Full-stack agency platform: public website, 5-step project inquiry system, client portal, admin
dashboard, quotations, invoices and Razorpay payments.

- **Frontend:** React 18, Vite, TypeScript (strict), Tailwind CSS, Framer Motion, Lucide icons
- **Backend:** Node.js, Express, TypeScript (strict), REST API
- **Data:** Supabase (PostgreSQL, Auth, Storage) with Row Level Security
- **Payments:** Razorpay — server-side signature verification and webhook
- **Email:** Resend (configurable; logs instead of sending when unconfigured)

This build is deliberately **35 files**. Related modules are grouped into single files by
responsibility, so each file is large but the map is short. See §2 for what lives where.

---

## 1. Setup

### 1.1 Install

```bash
npm install
npm --prefix server install
```

### 1.2 Database

Supabase → **SQL Editor**, run in order:

1. `supabase/schema.sql` — tables, functions, triggers, RLS policies, storage bucket
2. `supabase/seed.sql` — six service pages, sample (unpublished) case studies, admin notes

Or with the CLI: `supabase db push` after placing `schema.sql` in `supabase/migrations/`.

### 1.3 Environment

```bash
cp .env.example .env          # frontend: VITE_* public values only
cp .env.example server/.env   # backend: secrets
```

Frontend needs `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`.
Backend needs `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`,
`CLIENT_ORIGIN`. The API refuses to start if a required key is missing.

Never put the service-role key in a `VITE_*` variable — it would ship to the browser.

### 1.4 Run

```bash
npm run dev:all        # web :5173 + API :4000
npm run dev            # web only
npm run api:dev        # API only
npm run build          # type-check + production build
```

### 1.5 Admin account

There is no admin sign-up form.

1. Supabase → **Authentication → Users → Add user** (confirm the email).
2. SQL editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from public.profiles where email = 'abhishekchendake23@gmail.com'
on conflict do nothing;
```

3. Sign in at `/admin/login`.

---

## 2. The 35 files

| # | File | What it holds |
|---|------|---------------|
| 1 | `package.json` | frontend deps + scripts |
| 2 | `tsconfig.json` | strict TS config, `@/*` alias |
| 3 | `vite.config.ts` | React + PostCSS/Tailwind, API proxy, chunks, **build-time robots.txt + sitemap.xml** |
| 4 | `tailwind.config.ts` | design tokens (colours via CSS variables, fonts, shadows) |
| 5 | `index.html` | shell, meta, inline SVG favicon, fonts |
| 6 | `.env.example` | every variable, frontend + backend |
| 7 | `.gitignore` | ignores node_modules, dist, `.env` |
| 8 | `README.md` | this file (setup + deployment) |
| 9 | `src/main.tsx` | entry: providers, router, error boundary |
| 10 | `src/App.tsx` | all routes, lazy-loaded per area |
| 11 | `src/styles.css` | Tailwind layers, theme variables (light/dark), component classes |
| 12 | `src/types.ts` | domain types shared by pages and the API client |
| 13 | `src/lib/core.ts` | `cn`, formatters, validation rules, build stamp, Razorpay loader, Supabase client, `useAsyncData`, `useDocumentMeta` |
| 14 | `src/lib/api.ts` | typed API client (public, auth, client, admin, payments) + `ApiError` |
| 15 | `src/context/providers.tsx` | theme, toast and auth providers |
| 16 | `src/components/ui.tsx` | button, fields, card, badge, modal, skeletons, table, progress, toasts icons, empty/error states, reveal, page header |
| 17 | `src/components/layout.tsx` | navbar, footer, public layout, dashboard shell, route guards, auth frame |
| 18 | `src/data/content.ts` | site copy: company, nav, process, pricing bands, FAQ, values, stack |
| 19 | `src/pages/marketing.tsx` | home, about, pricing, FAQ |
| 20 | `src/pages/catalog.tsx` | services index, service detail, portfolio, case study |
| 21 | `src/pages/support.tsx` | contact (+form), privacy, terms, 404 |
| 22 | `src/pages/quote.tsx` | quote page + the 5-step inquiry wizard |
| 23 | `src/pages/auth.tsx` | login, register, admin login, forgot, reset password |
| 24 | `src/pages/client.tsx` | client dashboard, projects, project detail, invoices, quotations, messages, settings |
| 25 | `src/pages/admin.tsx` | admin dashboard, inquiries, projects, project detail, clients, finance, messages, content, settings |
| 26 | `server/package.json` | API deps + scripts |
| 27 | `server/tsconfig.json` | CommonJS build to `server/dist` |
| 28 | `server/src/config.ts` | env validation (zod) + Supabase admin/anon clients |
| 29 | `server/src/http.ts` | errors, logger, helpers, auth middleware, validation, rate limits, security headers, uploads, error handler, **all zod schemas** |
| 30 | `server/src/services.ts` | email (Resend), storage, Razorpay, audit trail, notification preferences |
| 31 | `server/src/public.controllers.ts` | public site, inquiry, auth and client-portal controllers |
| 32 | `server/src/admin.controllers.ts` | admin, finance, content and payment controllers |
| 33 | `server/src/index.ts` | Express app, every route, health check, server start |
| 34 | `supabase/schema.sql` | complete schema + RLS + storage bucket |
| 35 | `supabase/seed.sql` | service catalogue + sample portfolio + admin notes |

Robots and sitemap are generated at build time by `vite.config.ts`, so they cannot drift from the
route list.

---

## 3. How it works

**Inquiry flow.** `/quote` wizard (draft saved in the browser) → `POST /api/inquiries` (multipart)
→ duplicate guard (same email + title within 24h) → row with reference `ATS-YYMM-XXXXXX` →
attachments to a private bucket → admin email + client confirmation → admin inbox.

Accepting an inquiry creates the client record (optionally a Supabase user with a password-reset
email), the project with a sequence code (`PRJ-26-01001`) and a kickoff conversation.

**Authorization.** The browser sends a Supabase access token; `requireAuth` verifies it, then
re-reads roles and the client id **from the database** on every request. `requireAdmin` guards
`/api/admin/*`, `requireClient` guards `/api/client/*`. RLS policies in `schema.sql` protect any
direct PostgREST access made with the public anon key.

**Payments.** `POST /api/payments/order` → Razorpay order for the outstanding amount → checkout →
`POST /api/payments/verify` recomputes the HMAC signature, re-reads the payment from Razorpay and
requires `captured`/`authorized`. A database trigger recalculates `invoices.amount_paid` and status,
so the browser can never mark an invoice paid. `POST /api/payments/webhook` (raw body, signature
checked) handles the same transition if the browser never returns.

**Email.** With `EMAIL_PROVIDER=disabled` messages are logged and the API response says the email
was not delivered. `/admin/settings` holds per-admin notification switches.

---

## 4. Security

- Secrets only in `server/.env`; the browser bundle holds the anon key only.
- `helmet` headers, CORS allowlist, `x-powered-by` off, `trust proxy` for correct client IPs.
- Rate limits: 300/15 min baseline, 5 inquiries/hour/IP, 20 auth/15 min, 30 payments/10 min.
- Zod validation on every mutating route; unknown fields dropped.
- Uploads: 10 MB per file, 5 files, MIME allowlist, private bucket, 15-minute signed URLs.
- Honeypot + duplicate guard on public forms; audit trail in `audit_logs`.

---

## 5. Deployment

Frontend → Vercel (static `dist/`), API → Render/Railway/Fly (long-running Node), database →
Supabase. The API must not be serverless: the webhook needs the raw body and the rate limiter keeps
state in memory.

**Vercel:** framework Vite, build `npm run build`, output `dist`, SPA rewrite to `/index.html`
(e.g. `{ "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }] }`).
Env: the five `VITE_*` values.

**Render:** root `server`, build `npm install && npm run build`, start `npm start`, health
`/api/health`, plus every server env variable. Set `CLIENT_ORIGIN` to the exact frontend origin
(comma-separate several).

**Razorpay:** add test keys, webhook `https://api.your-domain.com/api/payments/webhook` with
`payment.captured`, `payment.failed`, `order.paid`, secret = `RAZORPAY_WEBHOOK_SECRET`. Payments stay
disabled (and the UI says so) while the keys are empty.

**Resend:** verify the sending domain, set `EMAIL_API_KEY` and `EMAIL_FROM`.

**Smoke test after deploy:** `/api/health` → ok · submit an inquiry with an attachment · accept it in
`/admin/inquiries` · issue an invoice · pay with a test card · sign in as the client · request a
password reset.

---

## 6. Before going live

1. **Pricing** in `src/data/content.ts` — indicative figures, confirm them.
2. **Portfolio** — seeded rows are marked *(sample)* and unpublished; replace with real work.
3. **Testimonials** — none seeded; add only real client quotes.
4. **Contact details** — `VITE_CONTACT_EMAIL`, `VITE_WHATSAPP_NUMBER`, GitHub link.
5. **Legal pages** — have counsel review privacy and terms.
6. **Domain** — `SITE_URL` in `vite.config.ts`, and `VITE_SITE_URL`.

## 7. Known limitations

- Grouping modules into 35 files means large files (the admin pages file is ~1.5k lines) and fewer
  merge-friendly boundaries. The original per-component layout is easier for teams.
- No generated Supabase types; queries are typed by hand and by the zod schemas.
- No automated tests; the critical paths are meant to be verified manually against a test project.
- Email and payments need real credentials; without them the API degrades visibly, never silently.
