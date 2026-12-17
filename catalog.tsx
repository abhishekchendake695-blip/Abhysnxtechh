/* Pages: catalog */
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Github, Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { cn, formatCurrency, useAsyncData, useDocumentMeta } from './core';
import { publicApi } from './api';
import { processSteps } from './content';
import { Badge, ButtonLink, Card, DataState, EmptyState, Reveal, SectionHeading, ServiceIcon, SkeletonCard } from './ui';
import { useMemo, useState } from 'react';

/* ---------- from pages/services/ServicesPage.tsx ---------- */
export function ServicesPage() {
  useDocumentMeta(
    'Services',
    'Website development, AI and machine learning, Android apps, business software, education software and e-commerce builds.',
  );

  const services = useAsyncData(() => publicApi.services(), []);

  return (
    <div>
      <section className="border-b border-line bg-surface/40">
        <div className="container-page py-14 sm:py-16">
          <Badge tone="brand">Services</Badge>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Engineering services with a written scope and a fixed price band
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted">
            Each service below is delivered by the same small team, with the same standards: typed code, migrations,
            server-side authorization and a handover you can maintain.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/quote" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Request a quote
            </ButtonLink>
            <ButtonLink to="/pricing" variant="secondary">
              See pricing
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <DataState
          loading={services.loading}
          error={services.error}
          onRetry={services.reload}
          skeleton={
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          }
        >
          {(services.data ?? []).length === 0 ? (
            <EmptyState
              title="No services published"
              description="Services are managed from the admin dashboard under Website content."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(services.data ?? []).map((service, index) => (
                <Reveal key={service.id} delay={index * 0.04}>
                  <Card className="card-hover flex h-full flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="inline-flex rounded-xl bg-brand/10 p-2.5 text-brand">
                        <ServiceIcon name={service.icon} className="h-5 w-5" />
                      </div>
                      <Badge>{service.starting_price ? `From ${formatCurrency(service.starting_price, service.currency)}` : 'Custom scope'}</Badge>
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-ink">{service.title}</h2>
                    <p className="mt-1.5 text-[13px] leading-6 text-muted">{service.tagline}</p>
                    <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                      {service.features.slice(0, 6).map((feature) => (
                        <li key={feature} className="flex items-start gap-1.5 text-[12px] leading-5 text-muted">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" aria-hidden />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-5">
                      <Link
                        to={`/services/${service.slug}`}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:gap-2.5 transition-all"
                      >
                        Explore {service.title.toLowerCase()} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          )}
        </DataState>
      </section>

      <section className="border-t border-line bg-surface/40 py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Delivery"
            title="What happens after you say yes"
            description="The same process runs on every project, from a five-page site to a multi-module platform."
          />
          <ol className="mt-8 grid gap-3 md:grid-cols-3">
            {processSteps.slice(0, 6).map((step, index) => (
              <li key={step.title} className="card p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted">0{index + 1}</span>
                  <Badge>{step.duration}</Badge>
                </div>
                <h3 className="mt-2 text-[14px] font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-[12.5px] leading-6 text-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}

/* ---------- from pages/services/ServiceDetailPage.tsx ---------- */
const CATEGORY_MAP: Record<string, string> = {
  'website-development': 'website',
  'ai-machine-learning': 'ai_ml',
  'android-development': 'android',
  'business-software': 'business_software',
  'education-software': 'education_software',
  'ecommerce-development': 'website',
};

export function ServiceDetailPage() {
  const { slug = '' } = useParams();
  const service = useAsyncData(() => publicApi.service(slug), [slug]);
  const related = useAsyncData(() => publicApi.portfolio(CATEGORY_MAP[slug] ?? 'all'), [slug]);

  useDocumentMeta(
    service.data?.title ?? 'Service',
    service.data?.tagline ?? 'Software development service from Abhishek Tech Solutions.',
  );

  return (
    <div className="container-page py-10 sm:py-14">
      <Link to="/services" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-brand">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All services
      </Link>

      <DataState loading={service.loading} error={service.error} onRetry={service.reload}>
        {service.data ? (
          <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <div className="inline-flex rounded-xl bg-brand/10 p-2.5 text-brand">
                  <ServiceIcon name={service.data.icon} className="h-5 w-5" />
                </div>
                <Badge tone="brand">{service.data.category}</Badge>
              </div>
              <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">{service.data.title}</h1>
              <p className="mt-3 text-[15px] leading-7 text-muted">{service.data.tagline}</p>

              <div className="prose-copy mt-8 max-w-2xl">
                {service.data.description.split('\n').filter(Boolean).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-10">
                <h2 className="text-lg font-semibold text-ink">What is included</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {service.data.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[13px] leading-6 text-ink">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              {service.data.deliverables.length > 0 ? (
                <div className="mt-10">
                  <h2 className="text-lg font-semibold text-ink">Deliverables</h2>
                  <ul className="mt-3 space-y-2">
                    {service.data.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[13px] leading-6 text-muted">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {service.data.process.length > 0 ? (
                <div className="mt-10">
                  <h2 className="text-lg font-semibold text-ink">Development process</h2>
                  <ol className="mt-4 space-y-3">
                    {service.data.process.map((step, index) => (
                      <li key={index} className="flex gap-3">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/10 font-mono text-[11px] font-semibold text-brand">
                          {index + 1}
                        </span>
                        <p className="text-[13px] leading-6 text-muted">{step}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </div>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <Card>
                <p className="text-[11px] uppercase tracking-wider text-muted">Starting price</p>
                <p className="mt-1 text-2xl font-semibold text-ink">
                  {service.data.starting_price
                    ? formatCurrency(service.data.starting_price, service.data.currency)
                    : 'Scoped per project'}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  {service.data.starting_price
                    ? 'Final quote depends on scope, integrations and timeline.'
                    : 'Send the brief and we will return a fixed price band.'}
                </p>
                <div className="mt-4 space-y-2">
                  <ButtonLink
                    to={`/quote?category=${CATEGORY_MAP[slug] ?? 'other'}`}
                    fullWidth
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Request this service
                  </ButtonLink>
                  <ButtonLink to="/contact" variant="secondary" fullWidth>
                    Ask a question
                  </ButtonLink>
                </div>
              </Card>

              {related.data && related.data.length > 0 ? (
                <Card>
                  <p className="text-[11px] uppercase tracking-wider text-muted">Related work</p>
                  <ul className="mt-3 space-y-3">
                    {related.data.slice(0, 3).map((project) => (
                      <li key={project.id}>
                        <Link to={`/portfolio/${project.slug}`} className="group block">
                          <p className="text-[13px] font-semibold text-ink group-hover:text-brand">{project.title}</p>
                          <p className="line-clamp-2 text-[12px] leading-5 text-muted">{project.summary}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : null}
            </aside>
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState title="Service not found" description="That service may have been retired." action={<ButtonLink to="/services" variant="secondary">Browse all services</ButtonLink>} />
          </div>
        )}
      </DataState>

      <section className="mt-16">
        <SectionHeading eyebrow="Next step" title="Not sure which service fits?" description="Send the brief anyway. We will tell you which route makes sense — including when the answer is 'you do not need this yet'." />
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink to="/quote">Start a project brief</ButtonLink>
          <ButtonLink to="/contact" variant="secondary">
            Talk to us first
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}

/* ---------- from pages/portfolio/PortfolioPage.tsx ---------- */
export function PortfolioPage() {
  useDocumentMeta(
    'Portfolio',
    'Case studies from Abhishek Tech Solutions: business systems, AI features, Android apps and e-commerce platforms.',
  );

  const [category, setCategory] = useState('all');
  const { data, loading, error, reload } = useAsyncData(() => publicApi.portfolio('all'), []);

  const categories = useMemo(() => {
    const unique = new Set((data ?? []).map((project) => project.category));
    return ['all', ...Array.from(unique)];
  }, [data]);

  const visible = useMemo(
    () => (data ?? []).filter((project) => category === 'all' || project.category === category),
    [data, category],
  );

  return (
    <div>
      <section className="border-b border-line bg-surface/40">
        <div className="container-page py-14 sm:py-16">
          <Badge tone="brand">Portfolio</Badge>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Case studies, not screenshots
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted">
            Each project below includes the problem, the build decisions and the outcome. Where a client agreed, we
            link the live product and the repository.
          </p>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition',
                category === item
                  ? 'border-brand bg-brand/10 text-brand'
                  : 'border-line bg-surface text-muted hover:text-ink',
              )}
            >
              {item === 'all' ? 'All work' : item}
            </button>
          ))}
        </div>

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          skeleton={
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          }
        >
          {visible.length === 0 ? (
            <EmptyState
              title="Nothing in this category yet"
              description="Try another filter, or ask us for private examples from a similar project."
              action={<ButtonLink to="/contact" variant="secondary">Ask for examples</ButtonLink>}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((project, index) => (
                <Reveal key={project.id} delay={index * 0.04}>
                  <Link to={`/portfolio/${project.slug}`} className="block h-full">
                    <Card className="card-hover flex h-full flex-col overflow-hidden p-0">
                      <div className="relative h-40 overflow-hidden bg-gradient-to-br from-brand/25 via-brand/10 to-accent/20">
                        {project.cover_image_url ? (
                          <img src={project.cover_image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full place-items-center">
                            <Layers className="h-8 w-8 text-brand/60" aria-hidden />
                          </div>
                        )}
                        {project.year ? (
                          <span className="absolute right-3 top-3 rounded-full bg-surface/90 px-2 py-0.5 font-mono text-[10.5px] text-muted">
                            {project.year}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <Badge tone="brand">{project.category}</Badge>
                        <h2 className="mt-2 text-[15px] font-semibold text-ink">{project.title}</h2>
                        <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-6 text-muted">{project.summary}</p>
                        <div className="mt-auto flex items-center justify-between pt-4">
                          <div className="flex flex-wrap gap-1">
                            {project.tech_stack.slice(0, 3).map((tech) => (
                              <span key={tech} className="rounded bg-bg px-1.5 py-0.5 font-mono text-[10px] text-muted">
                                {tech}
                              </span>
                            ))}
                          </div>
                          <ArrowRight className="h-4 w-4 text-brand" aria-hidden />
                        </div>
                      </div>
                    </Card>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </DataState>
      </section>
    </div>
  );
}

/* ---------- from pages/portfolio/ProjectDetailPage.tsx ---------- */
interface DetailResponse {
  data: {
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
    tech_stack: string[];
    github_url: string | null;
    live_url: string | null;
    year: number | null;
    duration_weeks: number | null;
  };
  related: Array<{ id: string; slug: string; title: string; category: string; summary: string }>;
}

export function ProjectDetailPage() {
  const { slug = '' } = useParams();

  const { data, loading, error, reload } = useAsyncData<DetailResponse>(async () => {
    const response = await publicApi.portfolioProject(slug);
    // The API returns { data, related }; keep a tolerant shape for both cases.
    if (response && typeof response === 'object' && 'data' in response) {
      return response as DetailResponse;
    }
    return { data: response as DetailResponse['data'], related: [] };
  }, [slug]);

  useDocumentMeta(data?.data.title ?? 'Case study', data?.data.summary);

  const project = data?.data;

  return (
    <div className="container-page py-10 sm:py-14">
      <Link to="/portfolio" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-brand">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All work
      </Link>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<SkeletonCard />}>
        {project ? (
          <article className="mt-6">
            <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="brand">{project.category}</Badge>
                  {project.year ? <Badge>{project.year}</Badge> : null}
                  {project.duration_weeks ? <Badge>{project.duration_weeks} weeks</Badge> : null}
                </div>
                <h1 className="mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">{project.title}</h1>
                <p className="mt-3 text-[15px] leading-7 text-muted">{project.summary}</p>

                <div className="prose-copy mt-8 max-w-2xl">
                  {project.description
                    ? project.description.split('\n').filter(Boolean).map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))
                    : null}
                </div>

                {[
                  { title: 'The challenge', body: project.challenge },
                  { title: 'What we built', body: project.solution },
                  { title: 'The outcome', body: project.outcome },
                ]
                  .filter((section) => Boolean(section.body))
                  .map((section) => (
                    <div key={section.title} className="mt-8">
                      <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
                      <p className="mt-2 text-[14px] leading-7 text-muted">{section.body}</p>
                    </div>
                  ))}
              </div>

              <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
                <Card>
                  <h2 className="text-sm font-semibold text-ink">Project facts</h2>
                  <dl className="mt-3 space-y-2.5 text-[13px]">
                    {project.client_name ? (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted">Client</dt>
                        <dd className="text-right font-medium text-ink">{project.client_name}</dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Category</dt>
                      <dd className="text-right font-medium text-ink">{project.category}</dd>
                    </div>
                    {project.year ? (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted">Year</dt>
                        <dd className="text-right font-medium text-ink">{project.year}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.tech_stack.map((tech) => (
                      <span key={tech} className="rounded-md bg-bg px-2 py-1 font-mono text-[11px] text-muted">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 space-y-2">
                    {project.live_url ? (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-elevated px-4 py-2.5 text-[13px] font-semibold text-ink hover:border-brand/40"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden /> View live project
                      </a>
                    ) : null}
                    {project.github_url ? (
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-elevated px-4 py-2.5 text-[13px] font-semibold text-ink hover:border-brand/40"
                      >
                        <Github className="h-4 w-4" aria-hidden /> Source code
                      </a>
                    ) : null}
                    <ButtonLink to="/quote" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Build something similar
                    </ButtonLink>
                  </div>
                </Card>

                {data?.related && data.related.length > 0 ? (
                  <Card>
                    <h2 className="text-sm font-semibold text-ink">Related work</h2>
                    <ul className="mt-3 space-y-3">
                      {data.related.map((item) => (
                        <li key={item.id}>
                          <Link to={`/portfolio/${item.slug}`} className="group block">
                            <p className="text-[13px] font-semibold text-ink group-hover:text-brand">{item.title}</p>
                            <p className="line-clamp-2 text-[12px] leading-5 text-muted">{item.summary}</p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Card>
                ) : null}
              </aside>
            </div>
          </article>
        ) : (
          <EmptyState
            title="Case study not found"
            description="It may have been unpublished."
            action={<ButtonLink to="/portfolio" variant="secondary">Back to portfolio</ButtonLink>}
          />
        )}
      </DataState>
    </div>
  );
}

