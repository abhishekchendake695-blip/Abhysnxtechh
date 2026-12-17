import * as pub from './public.controllers';
import * as adm from './admin.controllers';

/* Express app: middleware order, every route, health check and the server start. */
import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import type { Request, Response } from 'express';
import * as clientController from './public.controllers';
import { createInquiry, lookupInquiry } from './public.controllers';
import { ApiError, apiLimiter, authLimiter, clientUpdateSchema, contactLimiter, contactSchema, conversationCreateSchema, corsMiddleware, errorHandler, inquiryAcceptSchema, inquiryLimiter, inquirySchema, inquiryUpdateSchema, invoiceCreateSchema, logger, manualPaymentSchema, messageSchema, milestoneCreateSchema, milestoneUpdateSchema, notFoundHandler, paymentLimiter, paymentOrderSchema, paymentVerifySchema, portfolioUpsertSchema, profileUpdateSchema, projectCreateSchema, projectUpdatePostSchema, projectUpdateSchema, quotationCreateSchema, registerSchema, requireAdmin, requireAuth, requireClient, securityHeaders, serviceUpsertSchema, slugSchema, testimonialUpsertSchema, upload, uuidSchema, validate } from './http';
import { emailEnabled, env, paymentsEnabled, supabaseAdmin, supabaseConfigured } from './config';
import { z } from 'zod';
import * as paymentController from './admin.controllers';

/* ---------- from routes/public.routes.ts ---------- */
export const publicRouter = Router();

publicRouter.get('/config', (_req, res) => {
  res.json({
    data: {
      paymentsEnabled,
      emailEnabled,
      currency: 'INR',
      paymentProvider: 'razorpay',
    },
  });
});

publicRouter.get('/services', pub.listServices);
publicRouter.get('/services/:slug', validate({ params: slugSchema }), pub.getService);

publicRouter.get('/portfolio', pub.listPortfolio);
publicRouter.get('/portfolio/:slug', validate({ params: slugSchema }), pub.getPortfolioProject);

publicRouter.get('/testimonials', pub.listTestimonials);
publicRouter.get('/stats', pub.publicStats);

publicRouter.post(
  '/contact',
  contactLimiter,
  validate({ body: contactSchema }),
  pub.submitContactMessage,
);

/* ---------- from routes/inquiry.routes.ts ---------- */
export const inquiryRouter = Router();

inquiryRouter.post(
  '/',
  inquiryLimiter,
  upload.array('attachments', 5),
  validate({ body: inquirySchema }),
  createInquiry,
);

inquiryRouter.post(
  '/lookup',
  inquiryLimiter,
  validate({
    body: z.object({
      reference: z.string().trim().min(4).max(40),
      email: z.string().trim().email(),
    }),
  }),
  lookupInquiry,
);

/* ---------- from routes/auth.routes.ts ---------- */
export const authRouter = Router();

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), pub.register);

authRouter.get('/me', requireAuth, pub.me);

authRouter.patch('/me', requireAuth, validate({ body: profileUpdateSchema }), pub.updateProfile);

authRouter.get('/preferences', requireAuth, pub.getPreferences);

authRouter.patch(
  '/preferences',
  requireAuth,
  validate({
    body: z.object({
      newInquiry: z.boolean().optional(),
      contactMessage: z.boolean().optional(),
      newMessage: z.boolean().optional(),
      payment: z.boolean().optional(),
    }),
  }),
  pub.updatePreferences,
);

authRouter.post(
  '/password',
  requireAuth,
  validate({
    body: z.object({
      password: z
        .string()
        .min(8, 'Use at least 8 characters')
        .max(72)
        .regex(/[a-zA-Z]/, 'Include at least one letter')
        .regex(/[0-9]/, 'Include at least one number'),
    }),
  }),
  pub.changePassword,
);

authRouter.post(
  '/forgot-password',
  authLimiter,
  validate({ body: z.object({ email: z.string().trim().email() }) }),
  pub.requestPasswordReset,
);

/* ---------- from routes/client.routes.ts ---------- */
export const clientRouter = Router();

// Every route below requires a signed-in user with a linked client record.
clientRouter.use(requireClient);

clientRouter.get('/dashboard', pub.dashboard);

clientRouter.get('/projects', pub.listProjects);
clientRouter.get('/projects/:id', validate({ params: uuidSchema }), pub.getProject);

clientRouter.get('/invoices', pub.listInvoices);
clientRouter.get('/quotations', pub.listQuotations);
clientRouter.get('/payments', pub.listPayments);

clientRouter.get('/conversations', pub.listConversations);
clientRouter.post(
  '/conversations',
  validate({ body: conversationCreateSchema }),
  pub.createConversation,
);
clientRouter.get('/conversations/:id', validate({ params: uuidSchema }), pub.getConversation);
clientRouter.post(
  '/conversations/:id/messages',
  validate({ params: uuidSchema, body: messageSchema }),
  pub.sendMessage,
);

clientRouter.get('/notifications', pub.listNotifications);
clientRouter.patch(
  '/notifications/:id/read',
  validate({ params: uuidSchema }),
  pub.markNotificationRead,
);

clientRouter.post(
  '/support',
  validate({
    body: z.object({
      subject: z.string().trim().min(3).max(160),
      message: z.string().trim().min(10).max(4000),
    }),
  }),
  pub.requestSupport,
);

/* ---------- from routes/admin.routes.ts ---------- */
export const adminRouter = Router();

// Admin and staff only - verified server side on every request.
adminRouter.use(requireAdmin);

adminRouter.get('/stats', adm.stats);

/* Clients */
adminRouter.get('/clients', adm.listClients);
adminRouter.get('/clients/:id', validate({ params: uuidSchema }), adm.getClient);
adminRouter.patch('/clients/:id', validate({ params: uuidSchema, body: clientUpdateSchema }), adm.updateClient);

/* Inquiries */
adminRouter.get('/inquiries', adm.listInquiries);
adminRouter.get('/inquiries/:id', validate({ params: uuidSchema }), adm.getInquiry);
adminRouter.patch(
  '/inquiries/:id',
  validate({ params: uuidSchema, body: inquiryUpdateSchema }),
  adm.updateInquiry,
);
adminRouter.post(
  '/inquiries/:id/accept',
  validate({ params: uuidSchema, body: inquiryAcceptSchema }),
  adm.acceptInquiry,
);

/* Projects */
adminRouter.get('/projects', adm.listProjects);
adminRouter.post('/projects', validate({ body: projectCreateSchema }), adm.createProject);
adminRouter.get('/projects/:id', validate({ params: uuidSchema }), adm.getProject);
adminRouter.patch(
  '/projects/:id',
  validate({ params: uuidSchema, body: projectUpdateSchema }),
  adm.updateProject,
);

adminRouter.post(
  '/projects/:id/milestones',
  validate({ params: uuidSchema, body: milestoneCreateSchema }),
  adm.createMilestone,
);
adminRouter.patch(
  '/projects/:id/milestones/:milestoneId',
  validate({
    params: z.object({ id: z.string().uuid(), milestoneId: z.string().uuid() }),
    body: milestoneUpdateSchema,
  }),
  adm.updateMilestone,
);
adminRouter.delete(
  '/projects/:id/milestones/:milestoneId',
  validate({ params: z.object({ id: z.string().uuid(), milestoneId: z.string().uuid() }) }),
  adm.deleteMilestone,
);

adminRouter.post(
  '/projects/:id/updates',
  validate({ params: uuidSchema, body: projectUpdatePostSchema }),
  adm.createProjectUpdate,
);

adminRouter.post(
  '/projects/:id/files',
  validate({ params: uuidSchema }),
  upload.single('file'),
  adm.uploadProjectFile,
);

/* Conversations */
adminRouter.get('/conversations', adm.listConversations);
adminRouter.get('/conversations/:id', validate({ params: uuidSchema }), adm.getConversation);
adminRouter.post(
  '/conversations/:id/reply',
  validate({ params: uuidSchema, body: z.object({ body: z.string().trim().min(1).max(5000) }) }),
  adm.replyToConversation,
);

/* Money */
adminRouter.get('/quotations', adm.listQuotations);
adminRouter.post('/quotations', validate({ body: quotationCreateSchema }), adm.createQuotation);
adminRouter.patch(
  '/quotations/:id/status',
  validate({
    params: uuidSchema,
    body: z.object({ status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired']) }),
  }),
  adm.updateQuotationStatus,
);

adminRouter.get('/invoices', adm.listInvoices);
adminRouter.post('/invoices', validate({ body: invoiceCreateSchema }), adm.createInvoice);
adminRouter.patch(
  '/invoices/:id',
  validate({
    params: uuidSchema,
    body: z.object({
      status: z.enum(['draft', 'sent', 'partially_paid', 'paid', 'overdue', 'void']).optional(),
      dueDate: z.string().optional(),
      notes: z.string().max(2000).optional(),
    }),
  }),
  adm.updateInvoice,
);

adminRouter.get('/payments', adm.listPayments);
adminRouter.post('/payments', validate({ body: manualPaymentSchema }), adm.recordManualPayment);

/* Website content */
adminRouter.get('/services', adm.listServices);
adminRouter.post('/services', validate({ body: serviceUpsertSchema }), adm.createService);
adminRouter.put('/services/:id', validate({ params: uuidSchema, body: serviceUpsertSchema }), adm.updateService);
adminRouter.delete('/services/:id', validate({ params: uuidSchema }), adm.deleteService);

adminRouter.get('/portfolio', adm.listPortfolio);
adminRouter.post('/portfolio', validate({ body: portfolioUpsertSchema }), adm.createPortfolioProject);
adminRouter.put(
  '/portfolio/:id',
  validate({ params: uuidSchema, body: portfolioUpsertSchema }),
  adm.updatePortfolioProject,
);
adminRouter.delete('/portfolio/:id', validate({ params: uuidSchema }), adm.deletePortfolioProject);

adminRouter.get('/testimonials', adm.listTestimonials);
adminRouter.post('/testimonials', validate({ body: testimonialUpsertSchema }), adm.createTestimonial);
adminRouter.put(
  '/testimonials/:id',
  validate({ params: uuidSchema, body: testimonialUpsertSchema }),
  adm.updateTestimonial,
);
adminRouter.delete('/testimonials/:id', validate({ params: uuidSchema }), adm.deleteTestimonial);

/* Messages and audit */
adminRouter.get('/contact-messages', adm.listContactMessages);
adminRouter.get('/audit-logs', adm.listAuditLogs);

/* ---------- from routes/payment.routes.ts ---------- */
export const paymentRouter = Router();

/** Razorpay needs the exact bytes it signed, so this route bypasses JSON parsing. */
paymentRouter.post(
  '/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  (req, _res, next) => {
    req.rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    next();
  },
  adm.webhook,
);

paymentRouter.get('/config', adm.config);

paymentRouter.post(
  '/order',
  paymentLimiter,
  requireAuth,
  (req, _res, next) => {
    if (!req.auth?.clientId) return next(ApiError.forbidden('Only clients can pay invoices'));
    next();
  },
  validate({ body: paymentOrderSchema }),
  adm.createPaymentOrder,
);

paymentRouter.post(
  '/verify',
  paymentLimiter,
  requireAuth,
  validate({ body: paymentVerifySchema }),
  adm.verifyPayment,
);

/* ---------- from routes/index.ts ---------- */
const apiRouter = Router();

apiRouter.use('/public', publicRouter);
apiRouter.use('/inquiries', inquiryRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/client', clientRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/payments', paymentRouter);

/* ---------- from app.ts ---------- */
export function createApp() {
  const app = express();

  // Behind Vercel/Render/Nginx the client IP arrives in X-Forwarded-For.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(securityHeaders);
  app.use(corsMiddleware);

  // Webhook needs raw bytes; mounted before the JSON parser.
  app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/api/health', async (_req: Request, res: Response) => {
    if (!supabaseConfigured) {
      res.status(200).json({
        status: 'running',
        database: 'not_configured',
        environment: env.NODE_ENV,
        time: new Date().toISOString(),
      });
      return;
    }
    const { error } = await supabaseAdmin.from('services').select('id', { head: true, count: 'exact' });
    res.status(error ? 503 : 200).json({
      status: error ? 'degraded' : 'ok',
      database: error ? 'unreachable' : 'connected',
      environment: env.NODE_ENV,
      time: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter, apiRouter);

  // Serve the built website (Vite output in ./dist) from the same service.
  const webDist = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(path.join(webDist, 'index.html'))) {
    app.use(express.static(webDist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api(\/|$)).*/, (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  logger.info(`API ready (${env.NODE_ENV})`);
  return app;
}

/* ---------- from index.ts ---------- */
const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`Abhishek Tech Solutions API listening on http://localhost:${env.PORT}`);
  logger.info(`Allowed origins: ${env.CLIENT_ORIGIN}`);
  logger.info(`Email provider: ${emailEnabled ? env.EMAIL_PROVIDER : 'disabled (messages are logged)'}`);
  logger.info(`Razorpay: ${paymentsEnabled ? 'configured' : 'not configured (online payments off)'}`);
});

function shutdown(signal: string) {
  logger.warn(`${signal} received, closing HTTP server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', reason);
});

