/**
 * Static site content: company details, navigation, marketing copy.
 * Pricing figures are indicative starting points - confirm them with the
 * business owner before publishing (see README "Content to review").
 */

export const site = {
  name: 'Abhishek Tech Solutions',
  shortName: 'ATS',
  tagline: 'Software built to run a business, not just to look good.',
  description:
    'A software engineering studio building production-grade websites, AI products, Android apps and business systems for clients in India and worldwide.',
  email: import.meta.env.VITE_CONTACT_EMAIL || 'abhishekchendake23@gmail.com',
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || '',
  location: 'Remote-first · India',
  responseTime: 'Replies within one business day',
  siteUrl: import.meta.env.VITE_SITE_URL || 'https://abhishektechsolutions.com',
  github: 'https://github.com/abhishekchendake',
  workingHours: 'Mon – Sat, 10:00 – 19:00 IST',
};

export const navigation = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Portfolio', href: '/portfolio' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export const footerLinks = {
  company: [
    { label: 'About us', href: '/about' },
    { label: 'Portfolio', href: '/portfolio' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Contact', href: '/contact' },
    { label: 'FAQ', href: '/faq' },
  ],
  services: [
    { label: 'Website development', href: '/services/website-development' },
    { label: 'AI & machine learning', href: '/services/ai-machine-learning' },
    { label: 'Android development', href: '/services/android-development' },
    { label: 'Business software', href: '/services/business-software' },
    { label: 'Education software', href: '/services/education-software' },
    { label: 'E-commerce development', href: '/services/ecommerce-development' },
  ],
  legal: [
    { label: 'Privacy policy', href: '/privacy' },
    { label: 'Terms & conditions', href: '/terms' },
    { label: 'Client login', href: '/login' },
    { label: 'Get a free quote', href: '/quote' },
  ],
};

export const heroHighlights = [
  'Senior engineers only — no hand-offs to juniors',
  'Fixed scope, milestone billing, written estimates',
  'You own the code, the repo and the database',
];

export const processSteps = [
  {
    title: 'Discovery call',
    duration: '30 minutes',
    description:
      'We talk through the problem, the users and the constraints. You leave with a straight answer on whether we are the right studio for it.',
  },
  {
    title: 'Written scope & estimate',
    duration: '2–4 working days',
    description:
      'A scope document with features, milestones, timeline and a fixed price band. No hourly surprises later.',
  },
  {
    title: 'Design & architecture',
    duration: '1–2 weeks',
    description:
      'Wireframes, database schema and API contract are agreed before a line of production code is written.',
  },
  {
    title: 'Build in two-week sprints',
    duration: 'Project dependent',
    description:
      'Every sprint ends with a working staging build you can click through, plus a progress note in your dashboard.',
  },
  {
    title: 'Launch & handover',
    duration: 'Final week',
    description:
      'Deployment, monitoring, documentation and a walkthrough. Your repository and infrastructure stay in your name.',
  },
  {
    title: 'Support',
    duration: 'Optional retainer',
    description:
      'Bug fixes, small features and monitoring under a monthly retainer, or a clean handover to your own team.',
  },
];

export const pricingPlans = [
  {
    name: 'Launch',
    price: '₹45,000',
    priceNote: 'starting from',
    description: 'A fast, credible web presence with the essentials done properly.',
    features: [
      'Up to 6 pages, custom design',
      'Mobile-first responsive build',
      'Contact and enquiry forms with email alerts',
      'Basic on-page SEO and analytics',
      'Deployment and 30 days of fixes',
    ],
    cta: 'Start a website project',
    href: '/quote?category=website',
    highlighted: false,
  },
  {
    name: 'Product',
    price: '₹1,80,000',
    priceNote: 'starting from',
    description: 'A real application: accounts, data, dashboards and payments.',
    features: [
      'Custom application with database and API',
      'Authentication, roles and permissions',
      'Admin dashboard and reporting',
      'Payment gateway integration',
      'Staging environment and CI deploy',
      '90 days of post-launch support',
    ],
    cta: 'Discuss your product',
    href: '/quote?category=business_software',
    highlighted: true,
  },
  {
    name: 'Platform',
    price: 'On request',
    priceNote: 'scoped per engagement',
    description: 'Multi-module systems, AI features and long-running partnerships.',
    features: [
      'Multi-tenant architecture and integrations',
      'AI/ML features and data pipelines',
      'Dedicated sprint team',
      'Security review and load testing',
      'SLA-backed support retainer',
    ],
    cta: 'Book a technical call',
    href: '/contact',
    highlighted: false,
  },
];

export const faqs = [
  {
    question: 'How quickly can you start?',
    answer:
      'Discovery calls usually happen within two working days. If the scope is clear, most projects start inside one to two weeks. Urgent launches can sometimes be accommodated — mention the deadline in your enquiry.',
  },
  {
    question: 'Do you work with clients outside India?',
    answer:
      'Yes. We work with clients across time zones and invoice in INR, USD, EUR, GBP or AED. Calls are scheduled in your working hours, and written updates keep things moving between calls.',
  },
  {
    question: 'Who owns the code?',
    answer:
      'You do. The repository, the database and the deployment accounts are created in your name. We hand over documentation at launch, and there is no lock-in to our tooling.',
  },
  {
    question: 'How does payment work?',
    answer:
      'Projects are split into milestones. Typically 30% to start, then payments against delivered milestones. Invoices appear in your client dashboard and can be paid online where the gateway is enabled, or by bank transfer.',
  },
  {
    question: 'Can you take over an existing project?',
    answer:
      'Often, yes. We start with a paid technical audit of the codebase, then quote the work needed. If the existing stack is a poor fit we will say so plainly rather than rebuild quietly.',
  },
  {
    question: 'What technologies do you use?',
    answer:
      'React, TypeScript, Node.js and PostgreSQL are our defaults. Android work is Kotlin with Jetpack Compose. AI features run on Python services. We pick boring, well-supported technology so your team can maintain it later.',
  },
  {
    question: 'Do you provide support after launch?',
    answer:
      'Every project includes a warranty period for bugs. After that, most clients take a monthly support retainer covering fixes, monitoring and small improvements.',
  },
  {
    question: 'What happens to my data and files?',
    answer:
      'Project files are stored in a private bucket and only your account can read them. We never share client data, and we delete staging copies on request. See the privacy policy for the full detail.',
  },
  {
    question: 'Can you sign an NDA?',
    answer:
      'Yes. Send your NDA with the enquiry, or ask us for a mutual NDA before sharing sensitive details.',
  },
  {
    question: 'What if my requirements change mid-project?',
    answer:
      'Small changes are absorbed. Anything that shifts scope or timeline is written up as a change request with its own estimate, and you approve it in writing before we build it.',
  },
];

export const values = [
  {
    title: 'Boring reliability',
    description:
      'We choose proven stacks, write tests where they matter and deploy with a rollback path. Novelty is not a feature.',
  },
  {
    title: 'Plain-language reporting',
    description:
      'Progress is measured in working software, not hours logged. You get a staging build and a written note every sprint.',
  },
  {
    title: 'No hidden hand-offs',
    description:
      'The engineer who scopes your project is the engineer who builds it. No junior bait-and-switch after signing.',
  },
  {
    title: 'You keep the keys',
    description:
      'Repositories, databases and deployments live in accounts you control. Leaving us is a handover, not a hostage negotiation.',
  },
];

export const techStack = [
  'React',
  'TypeScript',
  'Node.js',
  'Express',
  'PostgreSQL',
  'Supabase',
  'Tailwind CSS',
  'Kotlin',
  'Jetpack Compose',
  'Python',
  'PyTorch',
  'Razorpay',
  'Vercel',
  'Docker',
];

export const budgetOptions = [
  { label: 'Under ₹50,000', min: 0, max: 50000 },
  { label: '₹50,000 – ₹1,50,000', min: 50000, max: 150000 },
  { label: '₹1,50,000 – ₹5,00,000', min: 150000, max: 500000 },
  { label: '₹5,00,000 – ₹15,00,000', min: 500000, max: 1500000 },
  { label: 'Above ₹15,00,000', min: 1500000, max: 5000000 },
  { label: 'Not sure yet', min: undefined, max: undefined },
];
