import type { Request, Response } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

function sendRateLimitResponse(
  req: Request,
  res: Response,
  windowSeconds: number,
  message: string
): void {
  res.setHeader('Retry-After', String(windowSeconds));
  res.status(429).json({
    error: message,
    retryAfterSeconds: windowSeconds,
    requestId: req.requestId,
  });
}

function getNormalizedClientIp(req: Request): string {
  const raw = req.ip || req.socket.remoteAddress || '0.0.0.0';
  return ipKeyGenerator(raw);
}

export function createGlobalRateLimiter() {
  const windowMs = 15 * 60 * 1000;
  return rateLimit({
    windowMs,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => getNormalizedClientIp(req),
    handler: (req, res) =>
      sendRateLimitResponse(
        req,
        res,
        Math.ceil(windowMs / 1000),
        'Too many requests. Please slow down and try again shortly.'
      ),
  });
}

export function createHealthDbRateLimiter() {
  const windowMs = 5 * 60 * 1000;
  return rateLimit({
    windowMs,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => getNormalizedClientIp(req),
    handler: (req, res) =>
      sendRateLimitResponse(
        req,
        res,
        Math.ceil(windowMs / 1000),
        'Rate limit reached for health probe.'
      ),
  });
}

export function createLeadIpRateLimiter() {
  const windowMs = 15 * 60 * 1000;
  return rateLimit({
    windowMs,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => `ip:${getNormalizedClientIp(req)}`,
    handler: (req, res) =>
      sendRateLimitResponse(
        req,
        res,
        Math.ceil(windowMs / 1000),
        'Too many enquiries submitted from this address. Please wait 15 minutes and try again.'
      ),
  });
}

export function createLeadEmailRateLimiter() {
  const windowMs = 15 * 60 * 1000;
  return rateLimit({
    windowMs,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const body = req.body as Record<string, unknown> | undefined;
      const email =
        body && typeof body.email === 'string'
          ? body.email.trim().toLowerCase().slice(0, 254)
          : '';
      return email ? `email:${email}` : `fallback:${getNormalizedClientIp(req)}`;
    },
    handler: (req, res) =>
      sendRateLimitResponse(
        req,
        res,
        Math.ceil(windowMs / 1000),
        'Too many enquiries for this email. Please wait 15 minutes and try again.'
      ),
  });
}
