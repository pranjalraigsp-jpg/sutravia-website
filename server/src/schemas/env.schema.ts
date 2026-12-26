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
  })
  .strict();

export type ValidatedEnvInput = z.input<typeof envSchema>;
export type ValidatedEnv = z.output<typeof envSchema>;
