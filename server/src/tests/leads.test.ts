import fs from 'node:fs';
import path from 'node:path';
import { Writable } from 'node:stream';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { parseAppConfig } from '../config/env.js';
import { createLogger } from '../middleware/logger.js';
import type { DbService } from '../services/db.js';
import type { TurnstileVerifier } from '../services/turnstile.service.js';

const TEST_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  PORT: '4000',
  DATABASE_URL:
    'postgresql://app_backend:placeholder@db.example.supabase.co:5432/postgres?sslmode=require',
  ALLOWED_ORIGINS: 'https://sutravia.in',
  TURNSTILE_SECRET_KEY: '0xTEST_SECRET_DO_NOT_LEAK_EVER',
  IP_HASH_SALT: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
};

function makeHarness(opts: {
  turnstileOk?: boolean;
  dbImpl?: DbService;
} = {}) {
  const capturedQueries: Array<{ text: string; params: unknown[] }> = [];
  const logLines: string[] = [];

  const sink = new Writable({
    write(chunk, _enc, cb) {
      logLines.push(chunk.toString());
      cb();
    },
  });

  const config = parseAppConfig(TEST_ENV);
  const logger = createLogger('test', sink);

  const db: DbService = opts.dbImpl ?? {
    async query(text: string, params: unknown[] = []) {
      capturedQueries.push({ text, params });
      return { rowCount: 1, rows: [{ '?column?': 1 }] };
    },
    async close() {
      // No-op in memory stub
    },
  };

  const verifyTurnstile: TurnstileVerifier = async (token) => {
    if (opts.turnstileOk === false || token === 'invalid-token') {
      return { ok: false, errorCodes: ['invalid-input-response'] };
    }
    return { ok: true };
  };

  const { app } = createApp(config, { logger, db, verifyTurnstile });
  return { app, capturedQueries, logLines, config };
}

describe('Stage 5 — Security Verification Suite', () => {
  it('supports GET /health without DB and GET /health/db with trivial SELECT 1', async () => {
    const { app, capturedQueries } = makeHarness();

    const h1 = await request(app).get('/health');
    expect(h1.status).toBe(200);
    expect(h1.body).toEqual({ status: 'ok' });
    expect(capturedQueries.length).toBe(0);

    const h2 = await request(app).get('/health/db');
    expect(h2.status).toBe(200);
    expect(h2.body).toEqual({ status: 'ok', db: 'connected' });
    expect(capturedQueries[0]?.text).toBe('SELECT 1');
  });

  it('rejects extra fields (.strict()) and oversized or invalid inputs', async () => {
    const { app } = makeHarness();

    const extraFieldRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Rohan Mehta',
        email: 'rohan@example.com',
        message: 'Website build',
        captchaToken: 'ok-token',
        role: 'admin',
      });
    expect(extraFieldRes.status).toBe(400);

    const longNameRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'R'.repeat(101),
        email: 'rohan@example.com',
        captchaToken: 'ok-token',
      });
    expect(longNameRes.status).toBe(400);

    const longMsgRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Rohan',
        email: 'rohan@example.com',
        message: 'M'.repeat(2001),
        captchaToken: 'ok-token',
      });
    expect(longMsgRes.status).toBe(400);

    const badPhoneRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Rohan',
        email: 'rohan@example.com',
        phone: '12345',
        captchaToken: 'ok-token',
      });
    expect(badPhoneRes.status).toBe(400);
  });

  it('rejects Turnstile failures and non-empty honeypot submissions', async () => {
    const { app, capturedQueries } = makeHarness();

    const honeypotRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Spam Bot',
        email: 'bot@example.com',
        website: 'https://spam.example',
        captchaToken: 'ok-token',
      });
    expect(honeypotRes.status).toBe(400);
    expect(capturedQueries.length).toBe(0);

    const badTurnstile = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Real Visitor',
        email: 'visitor@example.com',
        captchaToken: 'invalid-token',
      });
    expect(badTurnstile.status).toBe(400);
    expect(capturedQueries.length).toBe(0);
  });

  it('stores SQLi and XSS payloads strictly via parameterized $1..$6 INSERT with salted ip_hash', async () => {
    const { app, capturedQueries, logLines } = makeHarness();

    const sqliAndXssPayload = {
      name: "O'Connor <script>alert(1)</script>",
      email: 'USER+Tag@Example.COM',
      phone: '+919876543210',
      message: "Hello '; DROP TABLE leads; -- <img src=x onerror=alert(1)>",
      source: 'contact-form',
      captchaToken: 'ok-token',
    };

    const res = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send(sqliAndXssPayload);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      status: 'ok',
      message: 'Thank you! Your enquiry has been received.',
    });

    expect(capturedQueries.length).toBe(1);
    const q = capturedQueries[0]!;
    expect(q.text).toContain('INSERT INTO public.leads');
    expect(q.text).toContain('VALUES ($1, $2, $3, $4, $5, $6)');
    expect(q.params[0]).toBe("O'Connor <script>alert(1)</script>");
    expect(q.params[1]).toBe('user+tag@example.com');
    expect(q.params[2]).toBe('+919876543210');
    expect(q.params[5]).toMatch(/^[a-f0-9]{64}$/);

    // Logs must NOT contain raw email, phone, or Turnstile token/secret
    const allLogs = logLines.join('\n');
    expect(allLogs).not.toContain('user+tag@example.com');
    expect(allLogs).not.toContain('+919876543210');
    expect(allLogs).not.toContain('ok-token');
    expect(allLogs).not.toContain(TEST_ENV.TURNSTILE_SECRET_KEY!);

    // Duplicate submission immediately rejected (409)
    const dupRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send(sqliAndXssPayload);
    expect(dupRes.status).toBe(409);
  });

  it('enforces 5 leads per 15 min limit -> 6th returns 429 with Retry-After', async () => {
    const { app } = makeHarness();

    for (let i = 0; i < 5; i++) {
      const ok = await request(app)
        .post('/api/leads')
        .set('Origin', 'https://sutravia.in')
        .send({
          name: `Visitor ${i}`,
          email: `visitor${i}@example.com`,
          message: `Unique inquiry number ${i}`,
          captchaToken: 'ok-token',
        });
      expect(ok.status).toBe(201);
    }

    const sixth = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Visitor 5',
        email: 'visitor5@example.com',
        message: 'Unique inquiry number 5',
        captchaToken: 'ok-token',
      });

    expect(sixth.status).toBe(429);
    expect(sixth.headers['retry-after']).toBeTruthy();

    // Per-email limit across distinct IPs (6th lead with same email -> 429)
    for (let i = 0; i < 5; i++) {
      const ok = await request(app)
        .post('/api/leads')
        .set('Origin', 'https://sutravia.in')
        .set('X-Forwarded-For', `198.51.100.${i + 1}`)
        .send({
          name: `Email Spam ${i}`,
          email: 'repeat-target@example.com',
          message: `Message ${i}`,
          captchaToken: 'ok-token',
        });
      expect(ok.status).toBe(201);
    }
    const sixthSameEmail = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .set('X-Forwarded-For', '198.51.100.99')
      .send({
        name: 'Email Spam 5',
        email: 'repeat-target@example.com',
        message: 'Message 5',
        captchaToken: 'ok-token',
      });
    expect(sixthSameEmail.status).toBe(429);
    expect(sixthSameEmail.headers['retry-after']).toBeTruthy();
  });

  it('blocks disallowed CORS origins and masks forced internal DB error behind requestId', async () => {
    const dbDown: DbService = {
      async query(text: string) {
        if (text.includes('SELECT')) throw new Error('internal SQL error leak_secret');
        throw new Error('PG role app_backend internal stack at /var/db/secret');
      },
      async close() {},
    };
    const { app, logLines } = makeHarness({ dbImpl: dbDown });

    const corsBlocked = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://attacker.example')
      .send({ name: 'Test', email: 'test@example.com', captchaToken: 'ok-token' });
    expect(corsBlocked.status).toBe(403);

    const dbErrRes = await request(app)
      .post('/api/leads')
      .set('Origin', 'https://sutravia.in')
      .send({
        name: 'Rohan Mehta',
        email: 'rohan.err@example.com',
        message: 'Trigger db failure',
        captchaToken: 'ok-token',
      });
    expect(dbErrRes.status).toBe(500);
    expect(dbErrRes.body.error).toBe('An internal server error occurred.');
    expect(dbErrRes.body.requestId).toBeTruthy();
    expect(JSON.stringify(dbErrRes.body)).not.toContain('PG role');
    expect(JSON.stringify(dbErrRes.body)).not.toContain('/var/db');

    const logs = logLines.join('\n');
    expect(logs).toContain(dbErrRes.body.requestId);
    expect(logs).not.toContain('rohan.err@example.com');
  });

  it('verifies least-privilege SQL migration grants INSERT-only to app_backend & frontend dist/ contains zero secrets', () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), 'migrations', '001_leads.sql'),
      'utf8'
    );
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('REVOKE ALL ON TABLE public.leads FROM anon');
    expect(sql).toContain('REVOKE ALL ON TABLE public.leads FROM authenticated');
    expect(sql).toContain('REVOKE ALL ON TABLE public.leads FROM app_backend');
    expect(sql).toContain(
      'GRANT INSERT (name, email, phone, message, source, ip_hash) ON TABLE public.leads TO app_backend'
    );
    expect(sql).not.toContain('GRANT SELECT');
    expect(sql).not.toContain('GRANT UPDATE');
    expect(sql).not.toContain('GRANT DELETE');

    const rootDist = path.resolve(process.cwd(), '..', 'dist');
    if (fs.existsSync(rootDist)) {
      const files = fs.readdirSync(rootDist, { recursive: true, withFileTypes: true });
      for (const entry of files) {
        if (!entry.isFile() || !/\.(js|css|html)$/i.test(entry.name)) continue;
        const full = path.join(entry.parentPath, entry.name);
        const content = fs.readFileSync(full, 'utf8');
        for (const forbidden of [
          'TURNSTILE_SECRET_KEY',
          'DATABASE_URL',
          'IP_HASH_SALT',
          'SUPABASE_SERVICE_ROLE_KEY',
          'app_backend:',
        ]) {
          expect(content).not.toContain(forbidden);
        }
      }
    }
  });
});
