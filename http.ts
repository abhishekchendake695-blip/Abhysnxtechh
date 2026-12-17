/* Request plumbing: errors, logger, helpers, auth, validation, rate limits,
   security headers, uploads, the error handler and every zod schema. */
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { allowedOrigins, env, isProduction, supabaseAdmin } from './config';
import { ZodError, type ZodTypeAny, z } from 'zod';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import helmet from 'helmet';
import multer, { MulterError } from 'multer';

/* ---------- from utils/http.ts ---------- */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, message: string, code = 'api_error', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(400, message, 'bad_request', details);
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, message, 'unauthorized');
  }

  static forbidden(message = 'You do not have access to this resource') {
    return new ApiError(403, message, 'forbidden');
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message, 'not_found');
  }

  static conflict(message: string, details?: unknown) {
    return new ApiError(409, message, 'conflict', details);
  }

  static tooMany(message = 'Too many requests, please slow down') {
    return new ApiError(429, message, 'rate_limited');
  }

  static internal(message = 'Something went wrong on our side') {
    return new ApiError(500, message, 'internal_error');
  }

  static notConfigured(message: string) {
    return new ApiError(503, message, 'not_configured');
  }
}

/** Wraps async handlers so rejected promises reach the error middleware. */
export const asyncHandler =
  <T extends RequestHandler>(handler: T): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };

/** Throws a 500 with context when a Supabase call fails. */
export function assertDb<T>(result: { data: T; error: { message: string } | null }, context: string): T {
  if (result.error) {
    throw new ApiError(500, `${context}: ${result.error.message}`, 'database_error');
  }
  return result.data;
}

export function getPagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const rawLimit = Number(query.limit) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  return { page, limit, from, to };
}

/* ---------- from utils/logger.ts ---------- */
type Level = 'info' | 'warn' | 'error' | 'debug';

const LEVEL_COLOURS: Record<Level, string> = {
  info: '\u001b[36m',
  warn: '\u001b[33m',
  error: '\u001b[31m',
  debug: '\u001b[90m',
};

function write(level: Level, message: string, meta?: unknown) {
  const stamp = new Date().toISOString();
  const colour = LEVEL_COLOURS[level];
  const line = `${colour}[${level.toUpperCase()}]\u001b[0m ${stamp} ${message}`;
  const sink = level === 'error' ? console.error : console.log;
  if (meta === undefined) {
    sink(line);
  } else {
    sink(line, meta);
  }
}

export const logger = {
  info: (message: string, meta?: unknown) => write('info', message, meta),
  warn: (message: string, meta?: unknown) => write('warn', message, meta),
  error: (message: string, meta?: unknown) => write('error', message, meta),
  debug: (message: string, meta?: unknown) => {
    if (process.env.NODE_ENV !== 'production') write('debug', message, meta);
  },
};

/* ---------- from utils/helpers.ts ---------- */
export function hashIp(ip: string | undefined): string | null {
  if (!ip) return null;
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(0, 12) ?? 'ats-static-salt';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export function sanitizeFileName(name: string): string {
  const base = name.replace(/[^\w.\-]+/g, '_').slice(-80);
  return `${Date.now().toString(36)}-${randomBytes(4).toString('hex')}-${base}`;
}

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Converts a numeric amount (rupees) to integer paise for Razorpay. */
export function toPaise(amount: number): number {
  return Math.round(amount * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/* ---------- from middleware/auth.ts ---------- */
export type UserRole = 'admin' | 'staff' | 'client';

export interface AuthProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string | null;
  company: string | null;
  avatar_url: string | null;
}

export interface AuthContext {
  userId: string;
  email: string;
  profile: AuthProfile;
  roles: UserRole[];
  clientId: string | null;
}

function readBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

/**
 * Verifies the Supabase access token, then loads the role and client record
 * from the database. Role claims coming from the browser are never trusted:
 * they are re-read here on every request.
 */
export const requireAuth: RequestHandler = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = readBearerToken(req);
    if (!token) throw ApiError.unauthorized('Missing bearer token');

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData.user) {
      throw ApiError.unauthorized('Your session has expired, please sign in again');
    }

    const user = userData.user;

    let { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, phone, country, company, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      logger.error('profile lookup failed', profileError.message);
      throw ApiError.internal('Could not load your profile');
    }

    if (!profile) {
      // The auth trigger should have created this row; repair if it is missing.
      const metadata = (user.user_metadata ?? {}) as Record<string, string | undefined>;
      const { data: created, error: createError } = await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: user.id,
            full_name: metadata.full_name ?? '',
            email: user.email ?? '',
            phone: metadata.phone ?? null,
            country: metadata.country ?? 'India',
            company: metadata.company ?? null,
          },
          { onConflict: 'id' },
        )
        .select('id, full_name, email, phone, country, company, avatar_url')
        .single();
      if (createError || !created) throw ApiError.internal('Could not create your profile');
      profile = created;
    }

    const { data: roleRows, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    if (roleError) throw ApiError.internal('Could not load your permissions');

    const roles = (roleRows ?? []).map((row) => row.role as UserRole);

    const { data: clientRow } = await supabaseAdmin
      .from('clients')
      .select('id')
      .eq('profile_id', user.id)
      .maybeSingle();

    req.auth = {
      userId: user.id,
      email: profile.email ?? user.email ?? '',
      profile: profile as AuthProfile,
      roles,
      clientId: clientRow?.id ?? null,
    };

    next();
  } catch (error) {
    next(error);
  }
};

export function requireRole(...allowed: UserRole[]): RequestHandler[] {
  return [
    requireAuth,
    (req: Request, _res: Response, next: NextFunction) => {
      const roles = req.auth?.roles ?? [];
      if (!roles.some((role) => allowed.includes(role))) {
        next(ApiError.forbidden());
        return;
      }
      next();
    },
  ];
}

export const requireAdmin = requireRole('admin', 'staff');

export const requireClient: RequestHandler[] = [
  requireAuth,
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth?.clientId) {
      next(ApiError.forbidden('No client account is linked to this user'));
      return;
    }
    next();
  },
];

export function isAdminRole(roles: UserRole[]): boolean {
  return roles.includes('admin') || roles.includes('staff');
}

/* ---------- from middleware/validate.ts ---------- */
interface Schemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

/** Validates and replaces request parts with the parsed (typed) values. */
export function validate(schemas: Schemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) req.params = schemas.params.parse(req.params);
      if (schemas.query) req.query = schemas.query.parse(req.query) as Request['query'];
      if (schemas.body) req.body = schemas.body.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          ApiError.badRequest(
            'Some fields need attention',
            error.issues.map((issue) => ({
              field: issue.path.join('.') || 'form',
              message: issue.message,
            })),
          ),
        );
        return;
      }
      next(error);
    }
  };
}

/* ---------- from middleware/rateLimit.ts ---------- */
const windowMs = env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;

const jsonLimitHandler = (_req: unknown, _res: unknown, next: (error: unknown) => void) => {
  next(ApiError.tooMany());
};

/** Baseline limiter applied to every API route. */
export const apiLimiter = rateLimit({
  windowMs,
  limit: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

/** Inquiries are expensive (email + storage), so they get a tight budget. */
export const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.INQUIRY_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

/** Brute-force protection for sign-in and registration. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

/** Payment order creation. */
export const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonLimitHandler,
});

/* ---------- from middleware/security.ts ---------- */
export const securityHeaders: RequestHandler = helmet({
  contentSecurityPolicy: false, // API only returns JSON; the frontend ships its own CSP.
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: isProduction ? { maxAge: 15552000, includeSubDomains: true } : false,
});

export const corsMiddleware: RequestHandler = cors((req, callback) => {
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
  let sameOrigin = false;
  if (origin && host) {
    try {
      sameOrigin = new URL(origin).host === host;
    } catch {
      sameOrigin = false;
    }
  }
  // Same-origin (website served by this service), curl and listed origins are allowed.
  const allowed = !origin || sameOrigin || allowedOrigins.includes(origin) || allowedOrigins.includes('*');
  if (!allowed) {
    callback(new Error(`Origin ${origin} is not allowed by CORS`));
    return;
  }
  callback(null, {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    maxAge: 600,
  });
});

/* ---------- from middleware/upload.ts ---------- */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_FILES_PER_REQUEST = 5;

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/zip',
]);

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: MAX_FILES_PER_REQUEST },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
      return;
    }
    callback(null, true);
  },
});

/* ---------- from middleware/errorHandler.ts ---------- */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`No API route matches ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details ?? null },
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Some fields need attention',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (error instanceof MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Each file must be 10 MB or smaller'
        : error.code === 'LIMIT_FILE_COUNT'
          ? 'You can attach at most 5 files'
          : `Upload failed: ${error.message}`;
    res.status(400).json({ error: { code: 'upload_error', message, details: null } });
    return;
  }

  if (error instanceof Error && error.message.includes('not allowed by CORS')) {
    res.status(403).json({ error: { code: 'cors_rejected', message: 'Origin not allowed' } });
    return;
  }

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, error);

  res.status(500).json({
    error: {
      code: 'internal_error',
      message: 'Something went wrong on our side. Please try again.',
      details: isProduction ? null : error instanceof Error ? error.message : String(error),
    },
  });
}

/* ---------- from validators/schemas.ts ---------- */
/** Multipart forms send empty strings; treat them as "not provided". */
const emptyToUndefined = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

const optionalNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().nonnegative().optional(),
);

const optionalDate = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
    .optional(),
);

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .max(500)
    .refine((value) => /^https?:\/\/.+\..+/.test(value), 'Enter a full URL starting with http(s)://')
    .optional(),
);

export const uuidSchema = z.object({ id: z.string().uuid('Invalid identifier') });

export const slugSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes'),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  status: z.string().trim().max(40).optional(),
});

export const inquiryCategoryEnum = z.enum([
  'website',
  'ai_ml',
  'android',
  'business_software',
  'education_software',
  'other',
]);

export const priorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

export const inquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a reachable phone number')
    .max(20)
    .regex(/^[+0-9()\-\s]+$/, 'Phone can contain digits, spaces, +, - and brackets'),
  country: z.string().trim().min(2).max(80),
  companyName: optionalText(160),
  category: inquiryCategoryEnum,
  title: z.string().trim().min(4, 'Give your project a short title').max(160),
  description: z
    .string()
    .trim()
    .min(30, 'Please describe the project in at least 30 characters')
    .max(6000),
  requiredFeatures: optionalText(3000),
  preferredTechnologies: optionalText(600),
  referenceUrl: optionalUrl,
  budgetMin: optionalNumber,
  budgetMax: optionalNumber,
  budgetCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED']).default('INR'),
  deadline: optionalDate,
  priority: priorityEnum.default('medium'),
  consent: z
    .union([z.boolean(), z.string()])
    .transform((value) => value === true || value === 'true')
    .refine((value) => value, 'Please accept the privacy policy to continue'),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0, 'Spam detected').optional(),
});

export type InquiryInput = z.infer<typeof inquirySchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: optionalText(20),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(20, 'Please write at least 20 characters').max(4000),
  website: z.string().max(0, 'Spam detected').optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .max(72, 'Use 72 characters or fewer')
    .regex(/[a-zA-Z]/, 'Include at least one letter')
    .regex(/[0-9]/, 'Include at least one number'),
  phone: z.string().trim().min(7).max(20),
  country: z.string().trim().min(2).max(80).default('India'),
  company: optionalText(160),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  country: z.string().trim().min(2).max(80).optional(),
  company: optionalText(160),
  billingAddress: optionalText(500),
  gstin: optionalText(20),
});

export const inquiryStatusEnum = z.enum(['new', 'reviewing', 'accepted', 'rejected', 'converted']);

export const inquiryUpdateSchema = z.object({
  status: inquiryStatusEnum.optional(),
  adminNotes: optionalText(4000),
});

export const inquiryAcceptSchema = z.object({
  projectTitle: z.string().trim().min(3).max(160).optional(),
  projectCode: optionalText(40),
  budget: optionalNumber,
  deadline: optionalDate,
  createClientAccount: z
    .union([z.boolean(), z.string()])
    .transform((value) => value === true || value === 'true')
    .default(true),
});

export const projectStatusEnum = z.enum([
  'planning',
  'in_progress',
  'review',
  'completed',
  'on_hold',
  'cancelled',
]);

export const projectCreateSchema = z.object({
  clientId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(4000).default(''),
  category: z.string().trim().min(2).max(80),
  status: projectStatusEnum.default('planning'),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  startDate: optionalDate,
  deadline: optionalDate,
  budget: optionalNumber,
  currency: z.string().trim().length(3).default('INR'),
  repositoryUrl: optionalUrl,
  stagingUrl: optionalUrl,
});

export const projectUpdateSchema = projectCreateSchema.partial().omit({ clientId: true });

export const milestoneCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: optionalText(1000),
  dueDate: optionalDate,
  status: z.enum(['pending', 'in_progress', 'completed']).default('pending'),
  amount: optionalNumber,
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const milestoneUpdateSchema = milestoneCreateSchema.partial();

export const projectUpdatePostSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(3).max(4000),
  progressSnapshot: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).max(100).optional(),
  ),
  isClientVisible: z
    .union([z.boolean(), z.string()])
    .transform((value) => value === true || value === 'true')
    .default(true),
});

const lineItemSchema = z.object({
  description: z.string().trim().min(2).max(300),
  quantity: z.coerce.number().positive().max(1000),
  unitPrice: z.coerce.number().nonnegative().max(100000000),
});

export const quotationCreateSchema = z.object({
  clientId: z.string().uuid(),
  inquiryId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(160),
  items: z.array(lineItemSchema).min(1, 'Add at least one line item'),
  taxRate: z.coerce.number().min(0).max(28).default(18),
  currency: z.string().trim().length(3).default('INR'),
  validUntil: optionalDate,
  notes: optionalText(2000),
  status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired']).default('draft'),
});

export const invoiceCreateSchema = z.object({
  clientId: z.string().uuid(),
  projectId: z.string().uuid().optional(),
  quotationId: z.string().uuid().optional(),
  items: z.array(lineItemSchema).min(1, 'Add at least one line item'),
  taxRate: z.coerce.number().min(0).max(28).default(18),
  currency: z.string().trim().length(3).default('INR'),
  dueDate: optionalDate,
  notes: optionalText(2000),
  status: z.enum(['draft', 'sent', 'paid', 'void']).default('sent'),
});

export const manualPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  method: z.string().trim().min(2).max(40).default('bank_transfer'),
  notes: optionalText(500),
});

export const paymentOrderSchema = z.object({
  invoiceId: z.string().uuid(),
});

export const paymentVerifySchema = z.object({
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(16),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, 'Write a message').max(5000),
});

export const conversationCreateSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  projectId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(5000),
});

export const serviceUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(240),
  description: z.string().trim().min(10).max(4000),
  icon: z.string().trim().max(40).default('Code2'),
  category: z.string().trim().max(60).default('development'),
  features: z.array(z.string().trim().min(1).max(200)).default([]),
  process: z.array(z.string().trim().min(1).max(400)).default([]),
  deliverables: z.array(z.string().trim().min(1).max(200)).default([]),
  startingPrice: optionalNumber,
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const portfolioUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(160),
  clientName: optionalText(160),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(10).max(400),
  description: z.string().trim().max(6000).default(''),
  challenge: optionalText(2000),
  solution: optionalText(2000),
  outcome: optionalText(2000),
  coverImageUrl: optionalUrl,
  gallery: z.array(z.string().url()).default([]),
  techStack: z.array(z.string().trim().min(1).max(40)).default([]),
  githubUrl: optionalUrl,
  liveUrl: optionalUrl,
  year: z.preprocess(emptyToUndefined, z.coerce.number().int().min(2000).max(2100).optional()),
  durationWeeks: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(520).optional()),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const testimonialUpsertSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  role: optionalText(120),
  company: optionalText(160),
  quote: z.string().trim().min(20).max(1000),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  isPublished: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const clientUpdateSchema = z.object({
  companyName: optionalText(160),
  billingAddress: optionalText(500),
  gstin: optionalText(20),
  country: z.string().trim().min(2).max(80).optional(),
  status: z.enum(['active', 'inactive', 'blocked']).optional(),
  notes: optionalText(2000),
});


/* ---------- Express request augmentation ---------- */
declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      rawBody?: Buffer;
    }
  }
}
