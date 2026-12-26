import cors from 'cors';
import helmet from 'helmet';
import type { RequestHandler } from 'express';
import type { AppConfig } from '../config/env.js';

export class CorsOriginError extends Error {
  public readonly statusCode = 403;
  constructor() {
    super('CORS origin denied');
    this.name = 'CorsOriginError';
  }
}

export function createHelmetMiddleware(config: AppConfig): RequestHandler {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    strictTransportSecurity: config.isProduction
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
  });
}

export function createCorsMiddleware(config: AppConfig): RequestHandler {
  const allowSet = new Set(config.allowedOrigins);
  return cors({
    origin(origin, callback) {
      // Requests without an Origin header (e.g. curl/uptime health probes) pass; browser origins must match allowlist
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.trim().replace(/\/+$/, '');
      if (allowSet.has(normalized)) {
        callback(null, true);
        return;
      }
      callback(new CorsOriginError());
    },
    credentials: false,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  });
}
