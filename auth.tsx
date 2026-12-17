/* Pages: auth */
import { Eye, EyeOff, KeyRound, LogIn, MailCheck, ShieldCheck, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useToast } from './providers';
import { isValidEmail, passwordProblem, supabase, useDocumentMeta } from './core';
import { ApiError, authApi } from './api';
import { AuthShell } from './layout';
import { Button, Input } from './ui';

/* ---------- from pages/auth/LoginPage.tsx ---------- */
export function LoginPage() {
  useDocumentMeta('Client login', 'Sign in to your Abhishek Tech Solutions client dashboard.');
  const { signIn, configured, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    // Already signed in: send the user where they belong.
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : from ?? '/client', { replace: true });
    }
  }, [isAuthenticated, isAdmin, from, navigate]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn(email, password);
      toast.success('Signed in', 'Welcome back.');
      navigate(result.isAdmin ? '/admin' : from ?? '/client', { replace: true });
    } catch (cause) {
      const message =
        cause instanceof ApiError
          ? cause.message === 'Invalid login credentials'
            ? 'Email or password is incorrect.'
            : cause.message
          : 'Could not sign in. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Client login"
      subtitle="Track projects, milestones, quotations and invoices in one place."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {!configured ? (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-[12.5px] leading-6 text-ink">
          Supabase is not configured on this build. Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-2.5 top-[34px] rounded p-1 text-muted hover:text-ink"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error ? (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between">
          <Link to="/forgot-password" className="text-[12.5px] font-medium text-brand hover:underline">
            Forgot password?
          </Link>
          <Link to="/admin/login" className="text-[12.5px] text-muted hover:text-ink">
            Admin sign-in
          </Link>
        </div>

        <Button type="submit" fullWidth loading={loading} leftIcon={<LogIn className="h-4 w-4" />} disabled={!configured}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}

/* ---------- from pages/auth/RegisterPage.tsx ---------- */
export function RegisterPage() {
  useDocumentMeta('Create an account', 'Create a client account to track projects, files, quotations and invoices.');

  const { register, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const prefillEmail = (location.state as { email?: string } | null)?.email ?? '';

  const [form, setForm] = useState({
    fullName: '',
    email: prefillEmail,
    password: '',
    confirmPassword: '',
    phone: '',
    country: 'India',
    company: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email';
    const problem = passwordProblem(form.password);
    if (problem) next.password = problem;
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match';
    if (form.phone.trim().length < 7) next.phone = 'Enter a reachable phone number';
    if (form.country.trim().length < 2) next.country = 'Enter your country';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        country: form.country.trim(),
        company: form.company.trim() || undefined,
      });
      toast.success('Account created', 'Welcome to your client dashboard.');
      navigate('/client', { replace: true });
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'Could not create your account.';
      setFormError(message);
      if (cause instanceof ApiError && cause.details?.length) {
        setErrors(Object.fromEntries(cause.details.map((detail) => [detail.field, detail.message])));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="One account for project progress, files, quotations and invoices."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {!configured ? (
        <div className="mb-4 rounded-xl border border-warning/40 bg-warning/10 p-3 text-[12.5px] leading-6 text-ink">
          Supabase is not configured on this build, so registration is disabled.
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Full name" required value={form.fullName} onChange={update('fullName')} error={errors.fullName} autoComplete="name" />
        <Input label="Email" type="email" required value={form.email} onChange={update('email')} error={errors.email} autoComplete="email" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            required
            value={form.password}
            onChange={update('password')}
            error={errors.password}
            autoComplete="new-password"
            hint="8+ characters, letters and numbers"
          />
          <Input
            label="Confirm password"
            type="password"
            required
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Mobile number" required value={form.phone} onChange={update('phone')} error={errors.phone} autoComplete="tel" />
          <Input label="Country" required value={form.country} onChange={update('country')} error={errors.country} autoComplete="country-name" />
        </div>
        <Input label="Company (optional)" value={form.company} onChange={update('company')} autoComplete="organization" />

        {formError ? (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" fullWidth loading={loading} leftIcon={<UserPlus className="h-4 w-4" />} disabled={!configured}>
          Create account
        </Button>

        <p className="text-center text-[11.5px] leading-5 text-muted">
          By creating an account you accept our{' '}
          <Link to="/terms" className="font-medium text-brand hover:underline">
            terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="font-medium text-brand hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}

/* ---------- from pages/auth/AdminLoginPage.tsx ---------- */
export function AdminLoginPage() {
  useDocumentMeta('Admin login', 'Restricted administrator sign-in for the Abhishek Tech Solutions dashboard.');

  const { signIn, signOut, configured } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn(email, password);
      if (!result.isAdmin) {
        await signOut();
        setError('This account does not have administrator access.');
        return;
      }
      toast.success('Admin signed in', 'Welcome back.');
      navigate('/admin', { replace: true });
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message === 'Invalid login credentials'
            ? 'Email or password is incorrect.'
            : cause.message
          : 'Could not sign in.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Administrator sign-in"
      subtitle="Restricted area. Access is checked against your assigned role on every request."
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline">
          Client login instead
        </Link>
      }
    >
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-line bg-bg/60 p-3 text-[12px] leading-5 text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
        Admin accounts are created in Supabase and given the <code className="font-mono">admin</code> role in the{' '}
        <code className="font-mono">user_roles</code> table. There is no self-service admin sign-up.
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input label="Admin email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />
        {error ? (
          <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" fullWidth loading={loading} disabled={!configured}>
          Sign in to admin
        </Button>
      </form>
    </AuthShell>
  );
}

/* ---------- from pages/auth/ForgotPasswordPage.tsx ---------- */
export function ForgotPasswordPage() {
  useDocumentMeta('Reset your password', 'Request a password reset link for your client account.');

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await authApi.forgotPassword(email.trim());
      setMessage(result.message);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not send the reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will email a secure link that expires in one hour."
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      }
    >
      {message ? (
        <div className="rounded-xl border border-success/30 bg-success/10 p-4">
          <MailCheck className="h-5 w-5 text-success" aria-hidden />
          <p className="mt-2 text-[13px] leading-6 text-ink">{message}</p>
          <p className="mt-1 text-[12px] text-muted">Check spam if it does not arrive within a few minutes.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Input
            label="Account email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
          {error ? (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">{error}</p>
          ) : null}
          <Button type="submit" fullWidth loading={loading}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

/* ---------- from pages/auth/ResetPasswordPage.tsx ---------- */
export function ResetPasswordPage() {
  useDocumentMeta('Set a new password', 'Choose a new password for your Abhishek Tech Solutions account.');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    // Supabase puts the recovery token in the URL hash and the SDK exchanges it
    // for a session automatically when detectSessionInUrl is enabled.
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setReady(true);
        return;
      }
      // Give the SDK a moment to process a fresh recovery link.
      window.setTimeout(async () => {
        const retry = await supabase.auth.getSession();
        setReady(Boolean(retry.data.session));
      }, 800);
    };
    void check();
  }, []);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Include at least one letter and one number.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    toast.success('Password updated', 'Sign in with your new password.');
    navigate('/login', { replace: true });
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle={ready ? 'Choose something you have not used before.' : 'Validating your reset link…'}
      footer={
        <Link to="/login" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      }
    >
      {!ready ? (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-[12.5px] leading-6 text-ink">
          This link is invalid or has expired. Request a new one from the{' '}
          <Link to="/forgot-password" className="font-semibold text-brand hover:underline">
            forgot password
          </Link>{' '}
          page.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Input
            label="New password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            hint="8+ characters, letters and numbers"
          />
          <Input
            label="Confirm new password"
            type="password"
            required
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoComplete="new-password"
          />
          {error ? (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12.5px] text-danger">{error}</p>
          ) : null}
          <Button type="submit" fullWidth loading={loading} leftIcon={<KeyRound className="h-4 w-4" />}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

