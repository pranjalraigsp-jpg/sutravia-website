import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { AppConfig } from './config/env.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createHttpLoggerMiddleware, createLogger } from './middleware/logger.js';
import { createGlobalRateLimiter } from './middleware/rateLimit.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { createCorsMiddleware, createHelmetMiddleware } from './middleware/security.js';
import { createTimeoutMiddleware } from './middleware/timeout.js';
import { createRoutes } from './routes/index.js';
import { createDbService, type DbService } from './services/db.js';
import { createLeadService } from './services/leads.service.js';
import {
  createTurnstileVerifier,
  type TurnstileVerifier,
} from './services/turnstile.service.js';
import {
  createWhatsAppEnquiryService,
  type WhatsAppWebhookSender,
} from './services/whatsappWebhook.service.js';

export interface CreateAppOptions {
  logger?: Logger;
  db?: DbService;
  verifyTurnstile?: TurnstileVerifier;
  whatsappWebhookSender?: WhatsAppWebhookSender;
  extraRoutes?: express.Router;
}

export function createApp(
  config: AppConfig,
  options: CreateAppOptions = {}
): { app: Express; logger: Logger; db: DbService } {
  const app = express();
  const logger = options.logger ?? createLogger(config.nodeEnv);
  const db = options.db ?? createDbService(config);
  const verifyTurnstile =
    options.verifyTurnstile ??
    createTurnstileVerifier(config.turnstileSecretKey, fetch, config.isProduction);
  const leadService = createLeadService(db, config);
  const whatsappEnquiryService = createWhatsAppEnquiryService(
    config,
    options.whatsappWebhookSender
  );

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(createHttpLoggerMiddleware(logger));
  app.use(createTimeoutMiddleware(config.requestTimeoutMs));
  app.use(createHelmetMiddleware(config));
  app.use(createCorsMiddleware(config));
  app.use(createGlobalRateLimiter());
  app.use(express.json({ limit: config.jsonLimit }));

  app.use(
    createRoutes({
      db,
      leadService,
      whatsappEnquiryService,
      verifyTurnstile,
      logger,
    })
  );

  if (options.extraRoutes) {
    app.use(options.extraRoutes);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, logger, db };
}
