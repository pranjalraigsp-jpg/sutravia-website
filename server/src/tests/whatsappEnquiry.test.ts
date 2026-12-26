import crypto from 'node:crypto';
import { Writable } from 'node:stream';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { parseAppConfig } from '../config/env.js';
import { createLogger } from '../middleware/logger.js';
import type { WhatsAppWebhookDispatchInput } from '../services/whatsappWebhook.service.js';

const BASE_ENV_WITH_WEBHOOK: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  PORT: '4000',
  DATABASE_URL:
    'postgresql://app_backend:placeholder@db.example.supabase.co:5432/postgres?sslmode=require',
  ALLOWED_ORIGINS: 'https://sutravia.in',
  TURNSTILE_SECRET_KEY: '0x0000000000000000000000000000000000',
  IP_HASH_SALT: '0123456789abcdef0123456789abcdef0123456789abcdef',
  N8N_WEBHOOK_URL: 'https://n8n.sutravia.example/webhook/sutravia-whatsapp-enquiry',
  N8N_WEBHOOK_SECRET: 'super-strong-n8n-webhook-secret-value',
  WHATSAPP_RECIPIENT_NUMBER: '+919000000001',
};

const VALID_ENQUIRY = {
  name: 'Rohan Mehta',
  countryCode: '+91',
  phone: '+919876543210',
  email: 'rohan@gmail.com',
  selectedService: 'Website Development',
  selectedPackage: 'Standard',
  selectedPrice: '₹13,499 (Launch Offer Price)',
  projectRequirements: 'Need a 10-page SaaS marketing website with AI chatbot.',
  additionalMessage: 'Looking to launch within 3 weeks.',
  submittedDate: '25 Dec 2026',
  submittedTime: '12:45 am IST',
  website: '',
  captchaToken: 'valid-token-value',
};

describe('Contact Form -> n8n -> WhatsApp Business Integration', () => {
  it('validates, formats Section 4 message, signs webhook payload, sends to n8n, skips DB/Supabase, and redacts PII in logs', async () => {
    const dbQuerySpy = vi.fn(async () => ({ rowCount: 1, rows: [] }));
    const capturedCalls: WhatsAppWebhookDispatchInput[] = [];
    const logLines: string[] = [];

    const sink = new Writable({
      write(chunk, _enc, cb) {
        logLines.push(chunk.toString());
        cb();
      },
    });

    const config = parseAppConfig(BASE_ENV_WITH_WEBHOOK);
    const { app } = createApp(config, {
      logger: createLogger('test', sink),
      db: { query: dbQuerySpy, close: async () => {} },
      verifyTurnstile: async () => ({ ok: true }),
      whatsappWebhookSender: async (input) => {
        capturedCalls.push(input);
        return { delivered: true, messageId: 'wamid.test.123' };
      },
    });

    const res = await request(app)
      .post('/api/enquiries/whatsapp')
      .set('Origin', 'https://sutravia.in')
      .send(VALID_ENQUIRY);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.delivered).toBe(true);

    // Strictly zero DB / Supabase writes for this workflow
    expect(dbQuerySpy).not.toHaveBeenCalled();

    expect(capturedCalls).toHaveLength(1);
    const sent = capturedCalls[0];
    expect(sent.recipientNumber).toBe('+919000000001');
    expect(sent.webhookSecret).toBe('super-strong-n8n-webhook-secret-value');
    expect(sent.formattedMessage).toContain('NEW CLIENT ENQUIRY – SUTRVIA');
    expect(sent.formattedMessage).toContain('Name: Rohan Mehta');
    expect(sent.formattedMessage).toContain('WhatsApp Number: +919876543210');
    expect(sent.formattedMessage).toContain('Email: rohan@gmail.com');
    expect(sent.formattedMessage).toContain('Selected Service: Website Development');
    expect(sent.formattedMessage).toContain('Selected Package: Standard');
    expect(sent.formattedMessage).toContain('Selected Price: ₹13,499 (Launch Offer Price)');
    expect(sent.formattedMessage).toContain('Date: 25 Dec 2026');
    expect(sent.formattedMessage).toContain('Time: 12:45 am IST');
    expect(sent.formattedMessage).toContain('Status: New Enquiry');

    // No customer PII or private recipient number leaked in logs
    const joinedLogs = logLines.join('\n');
    expect(joinedLogs).not.toContain('rohan@gmail.com');
    expect(joinedLogs).not.toContain('9876543210');
    expect(joinedLogs).not.toContain('9000000001');
    expect(joinedLogs).not.toContain('super-strong-n8n-webhook-secret-value');
  });

  it('fails closed with 503 when n8n webhook or recipient number is not configured (never fakes WhatsApp delivery)', async () => {
    const config = parseAppConfig({
      ...BASE_ENV_WITH_WEBHOOK,
      N8N_WEBHOOK_URL: '',
      N8N_WEBHOOK_SECRET: '',
      WHATSAPP_RECIPIENT_NUMBER: '',
    });

    const { app } = createApp(config, {
      db: { query: async () => ({ rowCount: 0, rows: [] }), close: async () => {} },
      verifyTurnstile: async () => ({ ok: true }),
    });

    const res = await request(app)
      .post('/api/enquiries/whatsapp')
      .set('Origin', 'https://sutravia.in')
      .send(VALID_ENQUIRY);

    expect(res.status).toBe(503);
    expect(res.body.delivered).toBeUndefined();
    expect(res.body.error).toMatch(/not configured/i);
  });

  it('returns 502 if n8n reports failed WhatsApp delivery (never falsely reports success)', async () => {
    const config = parseAppConfig(BASE_ENV_WITH_WEBHOOK);
    const { app } = createApp(config, {
      db: { query: async () => ({ rowCount: 0, rows: [] }), close: async () => {} },
      verifyTurnstile: async () => ({ ok: true }),
      whatsappWebhookSender: async () => ({ delivered: false }),
    });

    const res = await request(app)
      .post('/api/enquiries/whatsapp')
      .set('Origin', 'https://sutravia.in')
      .send(VALID_ENQUIRY);

    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/confirm WhatsApp delivery/i);
  });

  it('rejects duplicate submissions with 409', async () => {
    const config = parseAppConfig(BASE_ENV_WITH_WEBHOOK);
    const { app } = createApp(config, {
      db: { query: async () => ({ rowCount: 0, rows: [] }), close: async () => {} },
      verifyTurnstile: async () => ({ ok: true }),
      whatsappWebhookSender: async () => ({ delivered: true, messageId: 'wamid.ok' }),
    });

    const first = await request(app).post('/api/enquiries/whatsapp').send(VALID_ENQUIRY);
    expect(first.status).toBe(200);

    const dup = await request(app).post('/api/enquiries/whatsapp').send(VALID_ENQUIRY);
    expect(dup.status).toBe(409);
  });

  it('rejects invalid phones, extra fields, honeypot bots, Turnstile failures, and rate limits 6th attempt (429)', async () => {
    const config = parseAppConfig(BASE_ENV_WITH_WEBHOOK);
    const { app } = createApp(config, {
      db: { query: async () => ({ rowCount: 0, rows: [] }), close: async () => {} },
      verifyTurnstile: async (token) => ({ ok: token === 'valid-token-value' }),
      whatsappWebhookSender: async () => ({ delivered: true, messageId: 'wamid.ok' }),
    });

    // Extra field rejected by Zod .strict()
    const extraRes = await request(app)
      .post('/api/enquiries/whatsapp')
      .send({ ...VALID_ENQUIRY, unexpectedField: 'hack' });
    expect(extraRes.status).toBe(400);

    // Invalid phone rejected
    const badPhoneRes = await request(app)
      .post('/api/enquiries/whatsapp')
      .send({ ...VALID_ENQUIRY, phone: '12345' });
    expect(badPhoneRes.status).toBe(400);

    // Honeypot rejected
    const botRes = await request(app)
      .post('/api/enquiries/whatsapp')
      .send({ ...VALID_ENQUIRY, website: 'https://spam.example' });
    expect(botRes.status).toBe(400);

    // Turnstile failure rejected
    const captchaRes = await request(app)
      .post('/api/enquiries/whatsapp')
      .send({ ...VALID_ENQUIRY, captchaToken: 'bad-token' });
    expect(captchaRes.status).toBe(400);

    // Rate limit hits 429 on 6th request in window from same IP
    const suffix = crypto.randomBytes(3).toString('hex');
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await request(app)
        .post('/api/enquiries/whatsapp')
        .send({
          ...VALID_ENQUIRY,
          email: `lead${i}_${suffix}@gmail.com`,
          projectRequirements: `Unique project requirements iteration ${i} ${suffix}`,
        });
      statuses.push(r.status);
    }
    expect(statuses).toContain(429);
  });

  it('allocates a 20s request timeout budget (> Turnstile + n8n timeouts) and handles slow post-timeout completion without ERR_HTTP_HEADERS_SENT', async () => {
    const config = parseAppConfig(BASE_ENV_WITH_WEBHOOK);
    expect(config.requestTimeoutMs).toBe(20_000);

    const shortTimeoutConfig = { ...config, requestTimeoutMs: 40 };
    const { app } = createApp(shortTimeoutConfig, {
      db: { query: async () => ({ rowCount: 0, rows: [] }), close: async () => {} },
      verifyTurnstile: async () => ({ ok: true }),
      whatsappWebhookSender: async () => {
        await new Promise((resolve) => setTimeout(resolve, 120));
        return { delivered: true, messageId: 'wamid.late' };
      },
    });

    const res = await request(app).post('/api/enquiries/whatsapp').send(VALID_ENQUIRY);
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/timed out/i);

    // Wait past the async webhook resolution to ensure zero unhandled ERR_HTTP_HEADERS_SENT
    await new Promise((resolve) => setTimeout(resolve, 120));
  });
});
