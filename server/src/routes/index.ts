import { Router, type NextFunction, type Request, type Response } from 'express';
import type { Logger } from 'pino';
import {
  createHealthDbRateLimiter,
  createLeadEmailRateLimiter,
  createLeadIpRateLimiter,
} from '../middleware/rateLimit.js';
import { leadPayloadSchema } from '../schemas/lead.schema.js';
import { whatsappEnquirySchema } from '../schemas/whatsappEnquiry.schema.js';
import type { DbService } from '../services/db.js';
import type { LeadService } from '../services/leads.service.js';
import type { TurnstileVerifier } from '../services/turnstile.service.js';
import {
  WebhookConfigurationError,
  WebhookDeliveryError,
  type WhatsAppEnquiryService,
} from '../services/whatsappWebhook.service.js';

export interface RouteDependencies {
  db: DbService;
  leadService: LeadService;
  whatsappEnquiryService?: WhatsAppEnquiryService;
  verifyTurnstile: TurnstileVerifier;
  logger: Logger;
}

export function createRoutes(deps: RouteDependencies): Router {
  const router = Router();
  const healthDbLimiter = createHealthDbRateLimiter();
  const leadIpLimiter = createLeadIpRateLimiter();
  const leadEmailLimiter = createLeadEmailRateLimiter();

  // Lightweight wake probe (no DB call)
  router.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  // Supabase keep-alive health probe (trivial SELECT 1, lightly rate limited)
  router.get(
    '/health/db',
    healthDbLimiter,
    async (req: Request, res: Response) => {
      try {
        await deps.db.query('SELECT 1');
        res.status(200).json({ status: 'ok', db: 'connected' });
      } catch (err) {
        deps.logger.error(
          {
            requestId: req.requestId,
            errName: err instanceof Error ? err.name : 'DbError',
          },
          'Database health check failed'
        );
        res.status(503).json({
          error: 'Service unavailable.',
          requestId: req.requestId,
        });
      }
    }
  );

  // Public Lead Submission Endpoint (strict Zod + honeypot + Turnstile + IP/email rate limit + parameterized INSERT)
  router.post(
    '/api/leads',
    leadIpLimiter,
    leadEmailLimiter,
    (req: Request, res: Response, next: NextFunction) => {
      void (async () => {
        const parsed = leadPayloadSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Please check your input and try again.',
            requestId: req.requestId,
          });
          return;
        }

        const data = parsed.data;
        if (data.website.trim().length > 0) {
          deps.logger.warn(
            { requestId: req.requestId, event: 'honeypot_rejected' },
            'Rejected bot submission via honeypot'
          );
          res.status(400).json({
            error: 'Submission rejected.',
            requestId: req.requestId,
          });
          return;
        }

        const clientIp = req.ip || req.socket.remoteAddress || '0.0.0.0';
        const turnstile = await deps.verifyTurnstile(data.captchaToken, clientIp);
        if (res.headersSent) return;
        if (!turnstile.ok) {
          deps.logger.warn(
            { requestId: req.requestId, event: 'turnstile_rejected' },
            'Cloudflare Turnstile verification failed'
          );
          res.status(400).json({
            error: 'Security verification failed. Please complete the check and try again.',
            requestId: req.requestId,
          });
          return;
        }

        await deps.leadService.createLead(data, clientIp);
        if (res.headersSent) return;
        deps.logger.info(
          { requestId: req.requestId, event: 'lead_created', source: data.source },
          'Lead stored successfully'
        );

        res.status(201).json({
          status: 'ok',
          message: 'Thank you! Your enquiry has been received.',
        });
      })().catch(next);
    }
  );

  // Contact Form -> Self-Hosted n8n -> WhatsApp Business Cloud API (Zero Supabase / Zero DB storage)
  router.post(
    '/api/enquiries/whatsapp',
    leadIpLimiter,
    leadEmailLimiter,
    (req: Request, res: Response, next: NextFunction) => {
      void (async () => {
        const parsed = whatsappEnquirySchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error:
              parsed.error.issues[0]?.message ||
              'Please review your contact enquiry details and try again.',
            requestId: req.requestId,
          });
          return;
        }

        const data = parsed.data;
        if (data.website.trim().length > 0) {
          deps.logger.warn(
            { requestId: req.requestId, event: 'whatsapp_honeypot_rejected' },
            'Rejected bot submission via honeypot'
          );
          res.status(400).json({
            error: 'Submission rejected.',
            requestId: req.requestId,
          });
          return;
        }

        const clientIp = req.ip || req.socket.remoteAddress || '0.0.0.0';
        const turnstile = await deps.verifyTurnstile(data.captchaToken, clientIp);
        if (res.headersSent) return;
        if (!turnstile.ok) {
          deps.logger.warn(
            { requestId: req.requestId, event: 'whatsapp_turnstile_rejected' },
            'Cloudflare Turnstile verification failed'
          );
          res.status(400).json({
            error:
              'Security verification failed. Please complete the check and try again.',
            requestId: req.requestId,
          });
          return;
        }

        if (!deps.whatsappEnquiryService) {
          res.status(503).json({
            error: 'WhatsApp enquiry service is not configured yet.',
            requestId: req.requestId,
          });
          return;
        }

        try {
          await deps.whatsappEnquiryService.submitEnquiry(data, req.requestId);
          if (res.headersSent) return;
        } catch (err) {
          if (res.headersSent) return;
          if (err instanceof WebhookConfigurationError) {
            res.status(503).json({
              error:
                'WhatsApp notification delivery is not configured yet. Please email us directly while setup completes.',
              requestId: req.requestId,
            });
            return;
          }
          if (err instanceof WebhookDeliveryError) {
            deps.logger.error(
              { requestId: req.requestId, event: 'whatsapp_delivery_failed' },
              'n8n WhatsApp webhook failed delivery confirmation'
            );
            res.status(502).json({
              error:
                'Could not confirm WhatsApp delivery right now. Please try again in a minute or email us.',
              requestId: req.requestId,
            });
            return;
          }
          throw err;
        }

        if (res.headersSent) return;
        deps.logger.info(
          {
            requestId: req.requestId,
            event: 'whatsapp_enquiry_delivered',
            selectedService: data.selectedService,
            selectedPackage: data.selectedPackage,
          },
          'Contact enquiry forwarded and confirmed via n8n WhatsApp webhook'
        );

        res.status(200).json({
          status: 'ok',
          delivered: true,
          message:
            'Thank you! Your enquiry has been delivered. Pranjal will reach out on WhatsApp or email shortly.',
        });
      })().catch(next);
    }
  );

  return router;
}
