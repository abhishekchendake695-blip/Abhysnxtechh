/* Environment validation and the Supabase clients (service role + anon). */
import 'dotenv/config';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

/* ---------- from config/env.ts ---------- */
const boolFromString = z
  .string()
  .optional()
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default(process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5173'),

  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
  SUPABASE_ANON_KEY: z.string().min(20, 'SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  SUPABASE_STORAGE_BUCKET: z.string().default('project-files'),

  EMAIL_PROVIDER: z.enum(['resend', 'disabled']).default('disabled'),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('Abhishek Tech Solutions <no-reply@abhishektechsolutions.com>'),
  ADMIN_EMAIL: z.string().email().default('abhishekchendake23@gmail.com'),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(300),
  INQUIRY_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
  ENABLE_SWAGGER: boolFromString,
});

/* Accept common alternative names and clean stray spaces/quotes pasted into Render. */
const clean = (value: string | undefined) => value?.trim().replace(/^["']+|["']+$/g, '').trim() || undefined;
const pick = (...names: string[]) => {
  for (const name of names) {
    const value = clean(process.env[name]);
    if (value) return value;
  }
  return undefined;
};
const rawEnv: Record<string, string | undefined> = { ...process.env };
rawEnv.SUPABASE_URL = pick('SUPABASE_URL', 'VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL');
rawEnv.SUPABASE_ANON_KEY = pick('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_KEY');
rawEnv.SUPABASE_SERVICE_ROLE_KEY = pick(
  'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_KEY', 'SUPABASE_SECRET_KEY', 'SERVICE_ROLE_KEY',
);

/* Without Supabase keys the server still starts so the website opens; database features stay off. */
export const supabaseConfigured = Boolean(
  rawEnv.SUPABASE_URL && rawEnv.SUPABASE_ANON_KEY && rawEnv.SUPABASE_SERVICE_ROLE_KEY,
);
if (!supabaseConfigured) {
  console.warn(
    '[config] Supabase keys are not set. The website will open, but sign-in, forms and admin need SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.',
  );
  rawEnv.SUPABASE_URL ??= 'http://localhost:54321';
  rawEnv.SUPABASE_ANON_KEY ??= 'supabase-anon-key-not-configured';
  rawEnv.SUPABASE_SERVICE_ROLE_KEY ??= 'supabase-service-key-not-configured';
}

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  // Fail fast and loudly: a half-configured API must never start silently.
  console.error(`[config] Invalid environment configuration:\n${issues}\n`);
  const seen = Object.keys(process.env)
    .filter((name) => /supabase|service|role|anon|key/i.test(name))
    .map((name) => `${name} (length ${process.env[name]?.length ?? 0})`);
  console.error(`[config] Variables this service can see: ${seen.length ? seen.join(', ') : 'none of the Supabase ones'}`);
  console.error('Add the missing variables in Render > this service > Environment, then redeploy.');
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === 'production';

export const emailEnabled = env.EMAIL_PROVIDER !== 'disabled' && Boolean(env.EMAIL_API_KEY);

export const paymentsEnabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

export const allowedOrigins = env.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/* ---------- from config/supabase.ts ---------- */
type SupabaseClientOptions = Parameters<typeof createClient>[2];

/**
 * Supabase Realtime needs a WebSocket implementation and Node 20 has none
 * built in, so `ws` is supplied explicitly. This API does not subscribe to
 * realtime channels, but the client still builds the transport on init.
 */
function clientOptions(): SupabaseClientOptions {
  return {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: WebSocket },
  } as unknown as SupabaseClientOptions;
}

/**
 * Admin client - service_role key. Bypasses RLS, therefore it is used only on
 * the server and never returned to the browser. All authorization decisions
 * are made in middleware before this client is used.
 */
export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  clientOptions(),
);

/**
 * Anonymous client - used for auth operations that must behave like a normal
 * sign-in (password grant, password reset email).
 */
export const supabasePublic = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, clientOptions());

