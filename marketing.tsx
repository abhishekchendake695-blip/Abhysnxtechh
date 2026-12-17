/* Pages: marketing */
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Check, CheckCircle2, ChevronDown, Code2, HelpCircle, Layers, Mail, MapPin, MessageCircle, Rocket, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { publicApi } from './api';
import { cn, formatCurrency, useAsyncData, useDocumentMeta } from './core';
import { faqs, heroHighlights, pricingPlans, processSteps, site, techStack, values } from './content';
import { Badge, ButtonLink, Card, DataState, EmptyState, Reveal, SectionHeading, ServiceIcon, SkeletonCard } from './ui';

/* ---------- from pages/home/HomePage.tsx ---------- */
export function HomePage() {
  useDocumentMeta(
    'Software development agency',
    'Abhishek Tech Solutions builds websites, AI products, Android apps and business software with fixed scope, milestone billing and full code ownership.',
  );

  const services = useAsyncData(() => publicApi.services(), []);
  const featured = useAsyncData(() => publicApi.portfolio('all'), []);
  const testimonials = useAsyncData(() => publicApi.testimonials(), []);
  const stats = useAsyncData(() => publicApi.stats(), []);

  const featuredProjects = (featured.data ?? []).filter((project) => project.is_featured).slice(0, 3);
  const showcase = featuredProjects.length > 0 ? featuredProjects : (featured.data ?? []).slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 surface-grid opacity-[0.3]" aria-hidden />
        <div
          className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[380px] w-[680px] max-w-[110vw] -translate-x-1/2 rounded-full bg-brand/15 blur-[110px]"
          aria-hidden
        />
        <div className="container-page relative grid gap-12 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pb-24">
          <div className="min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-[12px] font-medium text-muted backdrop-blur"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              Taking on new projects for Q1 2027
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-5 text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]"
            >
              Software that runs the business,
              <span className="gradient-text"> not just the demo.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-5 max-w-xl text-[15px] leading-7 text-muted sm:text-base"
            >
              We design and build websites, AI products, Android apps and internal business systems. Fixed scope,
              written estimates, milestone billing and code that stays in your name.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-7 flex flex-wrap items-center gap-3"
            >
              <ButtonLink to="/quote" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Get a free quote
              </ButtonLink>
              <ButtonLink to="/portfolio" variant="secondary" size="lg">
                See our work
              </ButtonLink>
            </motion.div>

            <ul className="mt-8 grid gap-2.5 sm:grid-cols-3">
              {heroHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12.5px] leading-5 text-muted">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Hero visual: a live-looking project card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative min-w-0"
          >
            <div className="card w-full max-w-full overflow-hidden p-0 shadow-lift">
              <div className="flex items-center justify-between border-b border-line bg-bg/70 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                </div>
                <span className="font-mono text-[10.5px] text-muted">ats-client / projects</span>
              </div>
              <div className="space-y-4 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted">Active project</p>
                    <p className="text-sm font-semibold text-ink">Inventory + billing system</p>
                  </div>
                  <Badge tone="brand">In progress</Badge>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-muted">
                    <span>Sprint 4 of 6</span>
                    <span className="font-semibold text-ink">68%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-line/70">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '68%' }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className="h-full rounded-full bg-gradient-to-r from-brand to-accent"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 [&>*]:min-w-0">
                  {[
                    { label: 'Milestones', value: '5 / 7' },
                    { label: 'Invoices', value: 'Paid' },
                    { label: 'Next review', value: 'Fri' },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-line bg-bg/50 p-2.5">
                      <p className="truncate text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                      <p className="mt-0.5 truncate text-[13px] font-semibold text-ink">{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-line bg-bg/50 p-2.5">
                  <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                  <p className="text-[11.5px] leading-5 text-muted">
                    Every client gets this dashboard: progress, milestones, files and invoices in one place.
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-soft sm:block">
              <p className="text-[10px] uppercase tracking-wider text-muted">Response time</p>
              <p className="text-[13px] font-semibold text-ink">{site.responseTime}</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-line bg-surface/50">
        <div className="container-page grid grid-cols-2 gap-6 py-8 sm:grid-cols-4">
          {[
            { label: 'Case studies published', value: stats.data?.caseStudies },
            { label: 'Active service lines', value: stats.data?.services },
            { label: 'Completed projects', value: stats.data?.completedProjects },
            { label: 'Client accounts', value: stats.data?.clients },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-2xl font-semibold text-ink">{item.value ?? '—'}</p>
              <p className="mt-0.5 text-[12px] text-muted">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="What we build"
          title="Six service lines, one engineering standard"
          description="Every engagement starts with a written scope. You know what is being built, what it costs and when it ships before work begins."
          action={
            <ButtonLink to="/services" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              All services
            </ButtonLink>
          }
        />

        <div className="mt-8">
          <DataState
            loading={services.loading}
            error={services.error}
            onRetry={services.reload}
            skeleton={
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            }
          >
            {(services.data ?? []).length === 0 ? (
              <EmptyState
                title="No services published yet"
                description="Services are managed from the admin dashboard. Add your first service to populate this section."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(services.data ?? []).map((service, index) => (
                  <Reveal key={service.id} delay={index * 0.04}>
                    <Link to={`/services/${service.slug}`} className="block h-full">
                      <Card className="card-hover flex h-full flex-col">
                        <div className="mb-4 inline-flex w-fit rounded-xl bg-brand/10 p-2.5 text-brand">
                          <ServiceIcon name={service.icon} className="h-5 w-5" />
                        </div>
                        <h3 className="text-base font-semibold text-ink">{service.title}</h3>
                        <p className="mt-1.5 text-[13px] leading-6 text-muted">{service.tagline}</p>
                        <ul className="mt-4 space-y-1.5">
                          {service.features.slice(0, 3).map((feature) => (
                            <li key={feature} className="flex items-start gap-2 text-[12.5px] text-muted">
                              <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-auto flex items-center justify-between pt-5">
                          <span className="text-[12px] text-muted">
                            {service.starting_price
                              ? `From ${formatCurrency(service.starting_price, service.currency)}`
                              : 'Scoped per project'}
                          </span>
                          <span className="flex items-center gap-1 text-[12.5px] font-semibold text-brand">
                            Details <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </span>
                        </div>
                      </Card>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </DataState>
        </div>
      </section>

      {/* Process */}
      <section className="border-y border-line bg-surface/40 py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="How we work"
            title="A process that removes surprises"
            description="Six stages, each with a deliverable you can hold us to."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {processSteps.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.05}>
                <Card className="h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-muted">0{index + 1}</span>
                    <Badge>{step.duration}</Badge>
                  </div>
                  <h3 className="mt-3 text-[15px] font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-muted">{step.description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="Selected work"
          title="Case studies with the engineering detail"
          description="What the problem was, what we built and what changed for the client."
          action={
            <ButtonLink to="/portfolio" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Full portfolio
            </ButtonLink>
          }
        />
        <div className="mt-8">
          <DataState loading={featured.loading} error={featured.error} onRetry={featured.reload}>
            {showcase.length === 0 ? (
              <EmptyState
                title="No case studies yet"
                description="Published case studies appear here automatically once added from the admin dashboard."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {showcase.map((project, index) => (
                  <Reveal key={project.id} delay={index * 0.05}>
                    <Link to={`/portfolio/${project.slug}`} className="block h-full">
                      <Card className="card-hover flex h-full flex-col overflow-hidden p-0">
                        <div className="relative h-36 overflow-hidden bg-gradient-to-br from-brand/25 via-brand/10 to-accent/20">
                          {project.cover_image_url ? (
                            <img
                              src={project.cover_image_url}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="grid h-full place-items-center">
                              <Layers className="h-8 w-8 text-brand/60" aria-hidden />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <Badge tone="brand">{project.category}</Badge>
                          <h3 className="mt-2 text-[15px] font-semibold text-ink">{project.title}</h3>
                          <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-6 text-muted">{project.summary}</p>
                          <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                            {project.tech_stack.slice(0, 3).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-md bg-bg px-1.5 py-0.5 font-mono text-[10.5px] text-muted"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </Reveal>
                ))}
              </div>
            )}
          </DataState>
        </div>
      </section>

      {/* Testimonials */}
      {(testimonials.data ?? []).length > 0 ? (
        <section className="border-y border-line bg-surface/40 py-16 sm:py-20">
          <div className="container-page">
            <SectionHeading eyebrow="Client feedback" title="What clients say after launch" align="center" />
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {(testimonials.data ?? []).slice(0, 3).map((item, index) => (
                <Reveal key={item.id} delay={index * 0.05}>
                  <Card className="flex h-full flex-col">
                    <div className="flex gap-0.5" aria-label={`${item.rating} out of 5`}>
                      {Array.from({ length: item.rating }).map((_, starIndex) => (
                        <Star key={starIndex} className="h-3.5 w-3.5 fill-warning text-warning" aria-hidden />
                      ))}
                    </div>
                    <blockquote className="mt-3 flex-1 text-[13px] leading-6 text-ink">“{item.quote}”</blockquote>
                    <div className="mt-4 border-t border-line pt-3">
                      <p className="text-[13px] font-semibold text-ink">{item.client_name}</p>
                      <p className="text-[11.5px] text-muted">
                        {[item.role, item.company].filter(Boolean).join(' · ') || 'Client'}
                      </p>
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Stack + pricing teaser */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Technology" title="Boring, well-supported stacks" />
            <p className="mt-3 max-w-lg text-[14px] leading-7 text-muted">
              We pick technology your next developer can maintain. No experimental frameworks in production.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[11.5px] text-muted"
                >
                  {tech}
                </span>
              ))}
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, text: 'Server-side authorization on every route' },
                { icon: Code2, text: 'Typed end to end: TypeScript, no any' },
                { icon: Rocket, text: 'Deploy previews on every pull request' },
                { icon: Layers, text: 'Database migrations, never manual edits' },
              ].map((item) => (
                <div key={item.text} className="flex items-start gap-2 text-[12.5px] leading-5 text-muted">
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                  {item.text}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <SectionHeading eyebrow="Engagements" title="Three ways to start" />
            {pricingPlans.map((plan) => (
              <Link key={plan.name} to={plan.href} className="block">
                <div className="card card-hover flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-ink">
                      {plan.name}
                      {plan.highlighted ? (
                        <span className="ml-2 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand">
                          Popular
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-muted">{plan.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-ink">{plan.price}</p>
                    <p className="text-[10.5px] text-muted">{plan.priceNote}</p>
                  </div>
                </div>
              </Link>
            ))}
            <ButtonLink to="/pricing" variant="secondary" fullWidth>
              Compare engagement options
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-4">
        <div className="relative isolate overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-brand/10 via-surface to-accent/10 p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-brand/15 blur-3xl" aria-hidden />
          <div className="relative max-w-2xl">
            <Badge tone="brand">Free quote · no obligation</Badge>
            <h2 className="mt-4 text-2xl font-semibold leading-tight text-ink sm:text-3xl">
              Tell us what you need built. Get a written estimate in 2–4 working days.
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-muted">
              Share the problem, the users and the deadline. If we are not the right fit, we will say so and point
              you somewhere better.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to="/quote" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Start your project brief
              </ButtonLink>
              <ButtonLink to="/contact" variant="secondary" size="lg">
                Ask a question first
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------- from pages/about/AboutPage.tsx ---------- */
export function AboutPage() {
  useDocumentMeta(
    'About us',
    'A small software engineering studio building websites, AI products, Android apps and business systems with fixed scope and full code ownership.',
  );

  const whatsappHref = site.whatsapp ? `https://wa.me/${site.whatsapp.replace(/[^0-9]/g, '')}` : null;

  return (
    <div>
      <section className="border-b border-line bg-surface/40">
        <div className="container-page py-14 sm:py-16">
          <Badge tone="brand">About</Badge>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            A small studio that ships, documents and hands over cleanly
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted">
            Abhishek Tech Solutions is an independent software studio. We take on a small number of projects at a
            time so the engineer who scopes your work is the engineer who builds it.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-copy max-w-2xl">
          <h3>Why this studio exists</h3>
          <p>
            Most software projects fail for boring reasons: scope that was never written down, estimates that were
            guesses, and code nobody can maintain after the original developer leaves. We started this studio to do
            the opposite of that.
          </p>
          <p>
            Every engagement begins with a written scope, a fixed price band and a milestone plan. Every sprint ends
            with a staging build you can click through. Every project ends with a handover: repository, database,
            deployment and documentation in your name.
          </p>

          <h3>How we work</h3>
          <p>
            We work in two-week sprints with a written update at the end of each one. You always know what shipped,
            what is next and what is blocked. If something slips, you hear it from us before you notice it yourself.
          </p>
          <p>
            We are opinionated about technology, but not precious about it. React, TypeScript, Node.js and PostgreSQL
            are our defaults because they are boring, well-documented and easy to hire for. If your existing stack is
            a better fit, we work in that instead.
          </p>

          <h3>Who we work with</h3>
          <p>
            Founders building their first product, small businesses replacing spreadsheets with real systems, schools
            and clinics that need software built around how they actually operate. We are based in India and work with
            clients worldwide.
          </p>
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-ink">Talk to a human</h2>
            <div className="mt-3 space-y-2.5 text-[13px]">
              <a href={`mailto:${site.email}`} className="flex items-center gap-2 text-muted hover:text-brand">
                <Mail className="h-4 w-4" aria-hidden /> {site.email}
              </a>
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-2 text-muted hover:text-brand"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
                </a>
              ) : null}
              <p className="flex items-center gap-2 text-muted">
                <MapPin className="h-4 w-4" aria-hidden /> {site.location}
              </p>
              <p className="text-muted">{site.workingHours}</p>
            </div>
            <ButtonLink to="/quote" className="mt-4" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
              Start a project brief
            </ButtonLink>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-ink">Stack we default to</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {techStack.map((tech) => (
                <span key={tech} className="rounded-md bg-bg px-2 py-1 font-mono text-[11px] text-muted">
                  {tech}
                </span>
              ))}
            </div>
          </Card>
        </aside>
      </section>

      <section className="border-y border-line bg-surface/40 py-14">
        <div className="container-page">
          <SectionHeading eyebrow="Principles" title="Four rules we do not bend" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {values.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.05}>
                <Card className="h-full">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                    <div>
                      <h3 className="text-[14px] font-semibold text-ink">{value.title}</h3>
                      <p className="mt-1 text-[13px] leading-6 text-muted">{value.description}</p>
                    </div>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeading eyebrow="Process" title="From first call to handover" />
        <ol className="mt-8 space-y-3">
          {processSteps.map((step, index) => (
            <li key={step.title} className="card flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-5">
              <div className="flex items-center gap-3 sm:w-56 sm:shrink-0">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 font-mono text-[12px] font-semibold text-brand">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{step.title}</p>
                  <p className="text-[11px] text-muted">{step.duration}</p>
                </div>
              </div>
              <p className="text-[13px] leading-6 text-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ---------- from pages/pricing/PricingPage.tsx ---------- */
export function PricingPage() {
  useDocumentMeta(
    'Pricing',
    'Indicative pricing for websites, applications and platform engagements. Fixed scope, milestone billing, no hourly surprises.',
  );

  return (
    <div>
      <section className="border-b border-line bg-surface/40">
        <div className="container-page py-14 text-center sm:py-16">
          <Badge tone="brand">Pricing</Badge>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Fixed scope, fixed price band, milestone billing
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-muted">
            These are indicative starting points. After the discovery call you receive a written scope with a fixed
            price band — so the number in the quote is the number you pay unless you change the scope.
          </p>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="grid gap-4 lg:grid-cols-3">
          {pricingPlans.map((plan) => (
            <Card
              key={plan.name}
              className={cn(
                'flex h-full flex-col',
                plan.highlighted && 'border-brand/40 shadow-glow ring-1 ring-brand/20',
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">{plan.name}</h2>
                {plan.highlighted ? <Badge tone="brand">Most chosen</Badge> : null}
              </div>
              <div className="mt-4">
                <p className="text-3xl font-semibold text-ink">{plan.price}</p>
                <p className="text-[11.5px] text-muted">{plan.priceNote}</p>
              </div>
              <p className="mt-3 text-[13px] leading-6 text-muted">{plan.description}</p>
              <ul className="mt-5 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[12.5px] leading-5 text-ink">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-6">
                <ButtonLink
                  to={plan.href}
                  variant={plan.highlighted ? 'primary' : 'secondary'}
                  fullWidth
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {plan.cta}
                </ButtonLink>
              </div>
            </Card>
          ))}
        </div>

        <Card className="mt-8">
          <h2 className="text-sm font-semibold text-ink">How billing works</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: '30% to start',
                body: 'Reserves your slot and covers discovery, architecture and design.',
              },
              {
                title: 'Milestones',
                body: 'Payments are tied to delivered milestones, visible in your client dashboard.',
              },
              {
                title: 'Balance at handover',
                body: 'Final payment on launch, before repository and infrastructure handover.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-bg/50 p-3.5">
                <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-[12px] leading-5 text-muted">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] leading-6 text-muted">
            GST is charged where applicable. Invoices can be paid online where the payment gateway is enabled, or by
            bank transfer. Every invoice appears in your dashboard with its payment status.
          </p>
        </Card>

        <div className="mt-12">
          <h2 className="text-lg font-semibold text-ink">Pricing questions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {faqs.slice(0, 6).map((faq) => (
              <div key={faq.question} className="card p-4">
                <p className="flex items-start gap-2 text-[13.5px] font-semibold text-ink">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                  {faq.question}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-6 text-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
          <Link to="/faq" className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-brand">
            All questions <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}

/* ---------- from pages/faq/FAQPage.tsx ---------- */
export function FAQPage() {
  useDocumentMeta('FAQ', 'Answers about timelines, ownership, payments, support and working with Abhishek Tech Solutions.');

  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-3xl">
        <Badge tone="brand">FAQ</Badge>
        <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">Questions clients actually ask</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          If your question is not here, email {site.email} — you get an answer from the engineer who would do the work,
          not a sales script.
        </p>

        <div className="mt-8 space-y-2">
          {faqs.map((faq) => (
            <details key={faq.question} className="group card overflow-hidden p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[14px] font-medium text-ink">
                {faq.question}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" aria-hidden />
              </summary>
              <div className="border-t border-line px-4 py-3.5 text-[13px] leading-6 text-muted">{faq.answer}</div>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-line bg-surface p-6 text-center">
          <h2 className="text-base font-semibold text-ink">Still deciding?</h2>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-6 text-muted">
            Send the brief. You will get a written estimate or an honest “not a fit” within two working days.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <ButtonLink to="/quote">Get a free quote</ButtonLink>
            <ButtonLink to="/contact" variant="secondary">
              Contact us
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}

