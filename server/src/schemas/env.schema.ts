import { z } from 'zod';

function parseAllowedOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z
      .string()
      .trim()
      .min(1, 'DATABASE_URL is required.')
      .refine((v) => /^postgres(ql)?:\/\//i.test(v), {
        message: 'DATABASE_URL must be a valid postgres:// or postgresql:// URI.',
      }),
    ALLOWED_ORIGINS: z
      .string()
      .trim()
      .min(1, 'ALLOWED_ORIGINS is required.')
      .transform(parseAllowedOrigins)
      .refine((origins) => origins.length > 0, {
        message: 'ALLOWED_ORIGINS must include at least one allowed origin.',
      })
      .refine((origins) => !origins.some((o) => o === '*'), {
        message: 'ALLOWED_ORIGINS must never contain wildcard (*).',
      })
      .refine(
        (origins) =>
          origins.every((o) => {
            try {
              const parsed = new URL(o);
              return parsed.protocol === 'https:' || parsed.protocol === 'http:';
            } catch {
              return false;
            }
          }),
        {
          message: 'Every entry in ALLOWED_ORIGINS must be a valid http(s) URL origin.',
        }
      ),
    TURNSTILE_SECRET_KEY: z
      .string()
      .trim()
      .min(10, 'TURNSTILE_SECRET_KEY must be set (min 10 characters).'),
    IP_HASH_SALT: z
      .string()
      .trim()
      .min(32, 'IP_HASH_SALT must be at least 32 characters for safe HMAC hashing.'),
    N8N_WEBHOOK_URL: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const u = new URL(val);
            return u.protocol === 'https:' || u.protocol === 'http:';
          } catch {
            return false;
          }
        },
        { message: 'N8N_WEBHOOK_URL must be a valid https:// (or local dev http://) URL.' }
      ),
    N8N_WEBHOOK_SECRET: z.string().trim().optional().default(''),
    WHATSAPP_RECIPIENT_NUMBER: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((val) => !val || /^\+[1-9]\d{7,14}$/.test(val), {
        message: 'WHATSAPP_RECIPIENT_NUMBER must be in E.164 format (e.g. +91XXXXXXXXXX).',
      }),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.N8N_WEBHOOK_URL) {
      const parsed = new URL(data.N8N_WEBHOOK_URL);
      if (parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: 'custom',
          path: ['N8N_WEBHOOK_URL'],
          message: 'N8N_WEBHOOK_URL must use HTTPS in production.',
        });
      }
    }
    if (data.N8N_WEBHOOK_URL && data.N8N_WEBHOOK_SECRET.length < 16) {
      ctx.addIssue({
        code: 'custom',
        path: ['N8N_WEBHOOK_SECRET'],
        message: 'N8N_WEBHOOK_SECRET must be at least 16 characters when N8N_WEBHOOK_URL is set.',
      });
    }
  });

export type ValidatedEnvInput = z.input<typeof envSchema>;
export type ValidatedEnv = z.output<typeof envSchema>;
