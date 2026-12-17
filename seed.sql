-- ============================================================================
-- Seed data
-- Run after the migrations:  supabase db reset   (or paste into the SQL editor)
--
-- Services are real capability descriptions and safe to publish.
-- Portfolio rows are UNPUBLISHED SAMPLES that show the structure - replace them
-- with real client work before publishing. No testimonials are seeded on
-- purpose: only publish quotes a client has actually given you.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Services
-- ---------------------------------------------------------------------------
insert into public.services
  (slug, title, tagline, description, icon, category, features, process, deliverables, starting_price, is_active, sort_order)
values
(
  'website-development',
  'Website Development',
  'Fast, accessible websites that turn visitors into enquiries.',
  'We build marketing sites, portals and booking platforms as proper applications, not page builders. Every build ships with semantic HTML, real performance budgets, structured metadata and forms that actually deliver to your inbox.

Typical engagements run four to eight weeks. You get a staging URL from week two, and every page is reviewed on a real phone before launch.',
  'Globe',
  'development',
  '["Business and corporate websites","E-commerce storefronts","Portfolio and personal sites","High-conversion landing pages","Booking and reservation platforms","Educational and membership portals","Core Web Vitals tuning","Analytics and conversion tracking"]'::jsonb,
  '["Discovery call and written scope","Wireframes and content structure","Design system and page designs","Build in two-week sprints","QA on real devices and browsers","Launch, monitoring and handover"]'::jsonb,
  '["Responsive production website","Admin-editable content where needed","SEO metadata and sitemap","Analytics setup","Deployment and documentation","30 days of bug fixes"]'::jsonb,
  45000, true, 1
),
(
  'ai-machine-learning',
  'AI & Machine Learning',
  'AI features that solve a real workflow, not a demo.',
  'We build AI into products where it earns its place: support deflection, document processing, recommendations and internal assistants. Every feature is measured against a baseline, with cost per request and fallback behaviour defined before launch.

We are honest about limits. If a rule-based system does the job at a tenth of the cost, we will say so.',
  'Brain',
  'ai',
  '["Support chatbots grounded in your own documents","Internal assistants for staff workflows","Recommendation engines","Predictive analytics and forecasting","Document extraction and automation","Semantic search over your content","Evaluation harnesses and guardrails","Cost and latency monitoring"]'::jsonb,
  '["Workflow audit and success metric","Data review and cleaning plan","Prototype and offline evaluation","Integration with your application","Guardrails, logging and cost controls","Monitoring and iteration plan"]'::jsonb,
  '["Working AI feature in production","Evaluation results against a baseline","Prompt and configuration files","Cost model per request","Monitoring dashboard","Documentation for your team"]'::jsonb,
  150000, true, 2
),
(
  'android-development',
  'Android App Development',
  'Kotlin apps built for real devices and poor networks.',
  'Native Android development in Kotlin with Jetpack Compose. We build business apps, field tools and customer apps that work offline, sync safely and survive Play Store review.

Every release goes through an internal testing track first, with crash reporting wired up before the first external build.',
  'Smartphone',
  'mobile',
  '["Kotlin and Jetpack Compose UI","Offline-first data sync","Authentication and role-based screens","Push notifications","Play Store submission and release management","Crash reporting and analytics","In-app payments","Tablet and foldable layouts"]'::jsonb,
  '["Scope and device matrix","Architecture and data model","Compose UI build in sprints","Internal testing track release","Play Store review and staged rollout","Post-launch monitoring"]'::jsonb,
  '["Signed release build","Play Store listing assets","Source repository","Crash reporting setup","Release notes and documentation","60 days of post-launch fixes"]'::jsonb,
  180000, true, 3
),
(
  'business-software',
  'Business Software',
  'Custom CRM, ERP and billing systems that replace spreadsheets.',
  'We build the internal systems small and mid-sized businesses actually need: inventory, billing, CRM, HR and reporting. Designed around how your team already works, with roles and audit trails from day one.

These systems usually replace three to six spreadsheets and one WhatsApp group. We migrate the existing data and run both systems in parallel until you are confident.',
  'Building2',
  'software',
  '["CRM and sales pipelines","ERP and inventory management","Hospital and clinic management","School and institute administration","Billing, invoicing and GST reports","Custom dashboards and MIS reports","Role-based access and audit logs","Data migration from spreadsheets"]'::jsonb,
  '["Process mapping with your team","Data model and migration plan","Core modules in sprints","Parallel run with existing process","Staff training and documentation","Support retainer or handover"]'::jsonb,
  '["Production system with migrations","Role and permission matrix","Data migration scripts","Staff training sessions","Operations runbook","Warranty period support"]'::jsonb,
  250000, true, 4
),
(
  'education-software',
  'Education Software',
  'Admissions, attendance, fees and results in one place.',
  'Software for schools, coaching institutes and training companies. We build admissions pipelines, attendance, fee collection with receipts, examinations and parent communication — sized for institutes that do not want an enterprise licence.

Fee collection integrates with a payment gateway, with reconciliation reports your accountant can sign off on.',
  'GraduationCap',
  'education',
  '["Admissions and enquiry pipeline","Attendance and timetable","Fee collection and receipts","Examination and result publishing","Parent and student portals","Staff and payroll records","Transport and hostel modules","Reports for management and audits"]'::jsonb,
  '["Process mapping with admin staff","Data model and fee structure setup","Module-by-module delivery","Pilot with one department","Full rollout and training","Support during the academic cycle"]'::jsonb,
  '["Web portal for staff and parents","Fee reconciliation reports","Data import from existing records","Training for admin staff","Documentation","Support during first term"]'::jsonb,
  200000, true, 5
),
(
  'ecommerce-development',
  'E-commerce Development',
  'Storefronts built for Indian payments, logistics and returns.',
  'Custom storefronts and marketplace integrations. We handle catalogues, variants, GST-compliant invoicing, Razorpay payments with server-side verification, shipping partner APIs and returns.

If a hosted platform already fits, we will tell you and integrate instead of rebuilding.',
  'ShoppingCart',
  'commerce',
  '["Custom storefront and catalogue","Cart, checkout and order management","Razorpay and UPI payments","GST invoices and credit notes","Shipping partner integrations","Returns and refund workflows","Inventory sync with your ERP","Abandoned cart and conversion analytics"]'::jsonb,
  '["Catalogue and pricing review","Storefront design and build","Payment and shipping integration","Test orders and reconciliation","Load testing before launch","Launch and post-launch monitoring"]'::jsonb,
  '["Production storefront","Admin panel for orders and catalogue","Payment and shipping integrations","GST-compliant invoice templates","Analytics and funnel tracking","30 days of bug fixes"]'::jsonb,
  150000, true, 6
)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Portfolio (samples - unpublished until you replace them with real work)
-- ---------------------------------------------------------------------------
insert into public.portfolio_projects
  (slug, title, client_name, category, summary, description, challenge, solution, outcome, tech_stack, year, duration_weeks, is_featured, is_published, sort_order)
values
(
  'sample-inventory-billing-system',
  'Inventory & Billing System (sample)',
  'Sample Retail Client',
  'Business software',
  'Replaced 11 spreadsheets with a single inventory and GST billing system across four outlets.',
  'This is a sample entry that shows the structure of a case study. Replace the copy with a real project before publishing it.',
  'Stock counts were reconciled weekly by hand and billing was split between three spreadsheets.',
  'We built a single Postgres-backed system with outlet-level stock, barcode billing, purchase orders and a daily reconciliation report.',
  'Stock reconciliation moved from a weekly half-day exercise to a five-minute daily check.',
  array['React','TypeScript','Node.js','PostgreSQL','Supabase'],
  2025, 14, false, false, 1
),
(
  'sample-coaching-admissions-portal',
  'Coaching Admissions Portal (sample)',
  'Sample Education Client',
  'Education software',
  'Admissions, attendance and fee collection for a coaching institute with 900 students.',
  'This is a sample entry. Replace with a real project before publishing.',
  'Enquiries lived in WhatsApp, fees in a register and attendance on paper.',
  'A single portal with an enquiry pipeline, attendance marking, online fee payment and parent notifications.',
  'Fee follow-up time dropped and monthly collection reports became a single click.',
  array['React','Node.js','PostgreSQL','Razorpay'],
  2025, 10, false, false, 2
)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Testimonials: intentionally empty.
-- Add only quotes a client has actually given, with their permission:
--
-- insert into public.testimonials (client_name, role, company, quote, rating, is_published, sort_order)
-- values ('Client name', 'Founder', 'Company', 'What they said, verbatim.', 5, true, 1);
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Admin access
-- 1. Create the user in Authentication > Users (email + password).
-- 2. Grant the admin role:
--
--    insert into public.user_roles (user_id, role)
--    select id, 'admin' from public.profiles where email = 'you@example.com'
--    on conflict do nothing;
--
-- There is deliberately no SQL here that creates a login for you.
-- ---------------------------------------------------------------------------
