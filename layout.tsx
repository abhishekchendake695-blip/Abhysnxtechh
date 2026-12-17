/* App shell: navbar, footer, public layout, dashboard shell, route guards
   and the authentication screen frame. */
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BarChart3, Bell, Briefcase, ChevronRight, FileText, FolderKanban, Github, LayoutDashboard, LogOut, Mail, MapPin, Menu, MessageCircle, MessageSquare, Receipt, Settings, ShieldAlert, Users, Wallet, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { footerLinks, navigation, site } from './content';
import { useAuth } from './providers';
import { APP_VERSION, BUILD_TIME, cn, initials } from './core';
import { Button, ButtonLink, SkeletonCard, ThemeToggle } from './ui';

/* ---------- from components/layout/Navbar.tsx ---------- */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-soft">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <path d="M6 18 L12 5 L18 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 14 H15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
      {!compact ? (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-ink">Abhishek Tech</span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-muted">Solutions</span>
        </span>
      ) : null}
    </Link>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isAuthenticated, isAdmin, isClient, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const dashboardHref = isAdmin ? '/admin' : '/client';

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition duration-300',
        scrolled ? 'border-line/80 bg-bg/85 backdrop-blur-xl' : 'border-transparent bg-transparent',
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navigation.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-[13.5px] font-medium transition',
                  isActive ? 'bg-brand/10 text-brand' : 'text-muted hover:bg-bg hover:text-ink',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <ButtonLink to={dashboardHref} variant="secondary" size="sm" leftIcon={<LayoutDashboard className="h-4 w-4" />}>
                {isAdmin ? 'Admin' : 'Dashboard'}
              </ButtonLink>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm">
                Client login
              </ButtonLink>
              <ButtonLink
                to="/quote"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Get a free quote
              </ButtonLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg border border-line bg-surface p-2 text-ink"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-line bg-bg/95 backdrop-blur-xl lg:hidden"
          >
            <div className="container-page space-y-1 py-4">
              {navigation.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === '/'}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-brand/10 text-brand' : 'text-ink hover:bg-surface',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="grid gap-2 pt-2">
                {isAuthenticated ? (
                  <>
                    <ButtonLink to={dashboardHref} variant="secondary" fullWidth>
                      {isAdmin ? 'Admin dashboard' : isClient ? 'Client dashboard' : 'Dashboard'}
                    </ButtonLink>
                    <Button variant="ghost" fullWidth onClick={() => void signOut()}>
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <ButtonLink to="/login" variant="secondary" fullWidth>
                      Client login
                    </ButtonLink>
                    <ButtonLink to="/quote" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Get a free quote
                    </ButtonLink>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

/* ---------- from components/layout/Footer.tsx ---------- */
export function Footer() {
  const year = new Date().getFullYear();
  const whatsappHref = site.whatsapp
    ? `https://wa.me/${site.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        'Hi Abhishek Tech Solutions, I would like to discuss a project.',
      )}`
    : null;

  return (
    <footer className="mt-20 border-t border-line bg-surface/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[13px] leading-6 text-muted">{site.description}</p>
          <div className="mt-4 space-y-2 text-[13px] text-muted">
            <a href={`mailto:${site.email}`} className="flex items-center gap-2 hover:text-brand">
              <Mail className="h-4 w-4" aria-hidden />
              {site.email}
            </a>
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-2 hover:text-brand"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                WhatsApp us
              </a>
            ) : null}
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden />
              {site.location}
            </p>
            <a
              href={site.github}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-2 hover:text-brand"
            >
              <Github className="h-4 w-4" aria-hidden />
              GitHub
            </a>
          </div>
        </div>

        <nav aria-label="Company">
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Company</h3>
          <ul className="space-y-2 text-[13px]">
            {footerLinks.company.map((link) => (
              <li key={link.href}>
                <Link to={link.href} className="text-ink/80 transition hover:text-brand">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Services">
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Services</h3>
          <ul className="space-y-2 text-[13px]">
            {footerLinks.services.map((link) => (
              <li key={link.href}>
                <Link to={link.href} className="text-ink/80 transition hover:text-brand">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal and account">
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">More</h3>
          <ul className="space-y-2 text-[13px]">
            {footerLinks.legal.map((link) => (
              <li key={link.href}>
                <Link to={link.href} className="text-ink/80 transition hover:text-brand">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-[12px] text-muted sm:flex-row">
          <p>
            © {year} {site.name}. All rights reserved.
          </p>
          <p className="font-mono text-[11px] text-muted/80">
            v{APP_VERSION} · build {BUILD_TIME}
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- from components/layout/PublicLayout.tsx ---------- */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

/* ---------- from components/layout/DashboardLayout.tsx ---------- */
interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  badge?: number;
}

export function DashboardLayout({ variant }: { variant: 'client' | 'admin' }) {
  const { me, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const clientItems: NavItem[] = [
    { label: 'Overview', href: '/client', icon: LayoutDashboard, end: true },
    { label: 'My projects', href: '/client/projects', icon: FolderKanban },
    { label: 'Invoices', href: '/client/invoices', icon: Receipt },
    { label: 'Quotations', href: '/client/quotations', icon: FileText },
    { label: 'Messages', href: '/client/messages', icon: MessageSquare },
    { label: 'Settings', href: '/client/settings', icon: Settings },
  ];

  const adminItems: NavItem[] = [
    { label: 'Overview', href: '/admin', icon: BarChart3, end: true },
    { label: 'Inquiries', href: '/admin/inquiries', icon: Briefcase, badge: me?.unreadNotifications ? undefined : undefined },
    { label: 'Projects', href: '/admin/projects', icon: FolderKanban },
    { label: 'Clients', href: '/admin/clients', icon: Users },
    { label: 'Finance', href: '/admin/finance', icon: Wallet },
    { label: 'Messages', href: '/admin/messages', icon: MessageSquare },
    { label: 'Website content', href: '/admin/content', icon: FileText },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ];

  const items = variant === 'admin' ? adminItems : clientItems;
  const displayName = me?.profile.full_name || me?.profile.email || 'Account';

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-4">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg p-1.5 text-muted hover:bg-bg lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Dashboard">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition',
                  isActive ? 'bg-brand/12 text-brand' : 'text-muted hover:bg-bg hover:text-ink',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="flex-1">{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" aria-hidden />
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-bg px-3 py-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/15 text-[11px] font-bold text-brand">
            {initials(displayName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink">{displayName}</p>
            <p className="truncate text-[11px] text-muted">{variant === 'admin' ? 'Administrator' : 'Client account'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            navigate('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sign out
        </button>
        <p className="mt-2 px-3 font-mono text-[10px] text-muted/70">
          v{APP_VERSION} · {BUILD_TIME}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>

      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-surface lg:hidden"
            >
              {sidebar}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-lg border border-line bg-surface p-2 text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-[13px] font-semibold text-ink">
              {variant === 'admin' ? 'Admin workspace' : 'Client workspace'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <NavLink
              to={variant === 'admin' ? '/admin/messages' : '/client/messages'}
              className="relative rounded-lg border border-line bg-surface p-2 text-muted transition hover:text-ink"
              aria-label="Messages and notifications"
            >
              <Bell className="h-4 w-4" />
              {me?.unreadNotifications ? (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                  {me.unreadNotifications > 9 ? '9+' : me.unreadNotifications}
                </span>
              ) : null}
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/* ---------- from components/layout/ProtectedRoute.tsx ---------- */
export function ProtectedRoute({ requireAdmin = false }: { requireAdmin?: boolean }) {
  const { loading, session, me, configured } = useAuth();
  const location = useLocation();

  if (!configured) {
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-warning" aria-hidden />
          <h1 className="mt-3 text-lg font-semibold text-ink">Supabase is not configured</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Set <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[12px]">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[12px]">VITE_SUPABASE_ANON_KEY</code> in
            your environment, then restart the dev server. Sign-in cannot work without them.
          </p>
          <ButtonLink to="/" variant="secondary" className="mt-5">
            Back to home
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (loading || (session && !me)) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-md space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (!session) {
    const loginPath = requireAdmin ? '/admin/login' : '/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  if (requireAdmin && !me?.isAdmin) {
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-danger" aria-hidden />
          <h1 className="mt-3 text-lg font-semibold text-ink">Administrator access required</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            This account is signed in but has no admin role. Ask an existing administrator to grant your account
            the <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[12px]">admin</code> role in the{' '}
            <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[12px]">user_roles</code> table.
          </p>
          <ButtonLink to="/client" className="mt-5">
            Go to client dashboard
          </ButtonLink>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

/* ---------- from components/forms/AuthShell.tsx ---------- */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0 -z-10 surface-grid opacity-30" aria-hidden />
      <div
        className="pointer-events-none absolute -left-24 top-0 -z-10 h-72 w-72 rounded-full bg-brand/15 blur-[100px]"
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-medium text-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Home
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className={wide ? 'w-full max-w-2xl' : 'w-full max-w-md'}>
            <div className="card p-6 sm:p-8">
              <h1 className="text-2xl font-semibold text-ink">{title}</h1>
              {subtitle ? <p className="mt-1.5 text-[13px] leading-6 text-muted">{subtitle}</p> : null}
              <div className="mt-6">{children}</div>
            </div>
            {footer ? <div className="mt-4 text-center text-[12.5px] text-muted">{footer}</div> : null}
            <p className="mt-6 text-center text-[11.5px] text-muted/80">
              Need help?{' '}
              <a href={`mailto:${site.email}`} className="font-medium text-brand hover:underline">
                {site.email}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

