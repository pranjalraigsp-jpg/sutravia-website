import { Writable } from 'node:stream';
import { Router } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { parseAppConfig } from '../config/env.js';
import { createLogger } from '../middleware/logger.js';

const BASE_VALID_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  PORT: '4000',
  DATABASE_URL: 'postgresql://app_backend:placeholder@db.example.supabase.co:5432/postgres?sslmode=require',
  ALLOWED_ORIGINS: 'https://sutravia.in',
  TURNSTILE_SECRET_KEY: '0x0000000000000000000000000000000000',
  IP_HASH_SALT: '0123456789abcdef0123456789abcdef0123456789abcdef',
};

describe('Stage 1 — Backend Foundation', () => {
  it('refuses invalid startup environment configuration (wildcard CORS, missing DATABASE_URL, short salt)', () => {
    expect(() =>
      parseAppConfig({ ...BASE_VALID_ENV, ALLOWED_ORIGINS: '*' })
    ).toThrow(/wildcard/i);

    expect(() =>
      parseAppConfig({ ...BASE_VALID_ENV, DATABASE_URL: '' })
    ).toThrow(/DATABASE_URL/i);

    expect(() =>
      parseAppConfig({ ...BASE_VALID_ENV, IP_HASH_SALT: 'too-short' })
    ).toThrow(/IP_HASH_SALT/i);
  });

  it('enforces strict CORS allowlist, security headers, 10kb JSON limit, 404 JSON, generic 500 with requestId, and PII/secret log redaction', async () => {
    const logLines: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, cb) {
        logLines.push(chunk.toString());
        cb();
      },
    });

    const config = parseAppConfig(BASE_VALID_ENV);
    const logger = createLogger('test', sink);

    const extraRoutes = Router();
    extraRoutes.post('/_test/redact', (req, res) => {
      logger.info({
        requestId: req.requestId,
        email: 'visitor@secret-domain.com',
        phone: '+919876543210',
        password: 'super-secret-password',
        token: 'secret-token-value',
      }, 'Sanity log entry');
      res.status(200).json({ ok: true });
    });
    extraRoutes.get('/_test/boom', () => {
      throw new Error('FATAL POSTGRES PASSWORD secret_leak_xyz at /srv/app/db.ts');
    });

    const { app } = createApp(config, { logger, extraRoutes });

    // 1. Disallowed Origin blocked (403)
    const badOriginRes = await request(app)
      .get('/health')
      .set('Origin', 'https://evil.example');
    expect(badOriginRes.status).toBe(403);
    expect(badOriginRes.body.error).toBe('Origin not allowed.');
    expect(badOriginRes.body.requestId).toBeTruthy();

    // 2. Allowed Origin receives CORS + Helmet headers, no X-Powered-By
    const okHealth = await request(app)
      .get('/health')
      .set('Origin', 'https://sutravia.in');
    expect(okHealth.status).toBe(200);
    expect(okHealth.body).toEqual({ status: 'ok' });
    expect(okHealth.headers['access-control-allow-origin']).toBe('https://sutravia.in');
    expect(okHealth.headers['x-powered-by']).toBeUndefined();
    expect(okHealth.headers['x-content-type-options']).toBe('nosniff');
    expect(okHealth.headers['x-frame-options']).toBe('DENY');
    expect(okHealth.headers['x-request-id']).toBeTruthy();

    // 3. Unknown route returns JSON 404 with requestId
    const notFound = await request(app).get('/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(notFound.body.error).toBe('Not found.');
    expect(notFound.body.requestId).toBeTruthy();

    // 4. Oversized >10kb payload rejected (413)
    const oversized = await request(app)
      .post('/_test/redact')
      .set('Origin', 'https://sutravia.in')
      .send({ big: 'a'.repeat(15_000) });
    expect(oversized.status).toBe(413);

    // 5. Internal 500 error returns generic body + requestId (never stack/SQL/paths)
    const boom = await request(app).get('/_test/boom');
    expect(boom.status).toBe(500);
    expect(boom.body.error).toBe('An internal server error occurred.');
    expect(boom.body.requestId).toBeTruthy();
    expect(JSON.stringify(boom.body)).not.toContain('POSTGRES');
    expect(JSON.stringify(boom.body)).not.toContain('/srv/app');

    // 6. Logger redacts emails, phones, authorization headers, cookies, passwords, tokens
    await request(app)
      .post('/_test/redact')
      .set('Authorization', 'Bearer secret_bearer_jwt')
      .set('Cookie', 'session=secret_cookie_val')
      .send({ ok: true });

    const allLogs = logLines.join('\n');
    expect(allLogs).toContain('[REDACTED]');
    expect(allLogs).toContain(boom.body.requestId);
    expect(allLogs).not.toContain('visitor@secret-domain.com');
    expect(allLogs).not.toContain('+919876543210');
    expect(allLogs).not.toContain('secret_bearer_jwt');
    expect(allLogs).not.toContain('secret_cookie_val');
    expect(allLogs).not.toContain('super-secret-password');
    expect(allLogs).not.toContain('secret-token-value');
  });
});
