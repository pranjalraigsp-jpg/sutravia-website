import fs from 'node:fs';
import path from 'node:path';
import { envSchema, type ValidatedEnv } from '../schemas/env.schema.js';

export interface AppConfig {
  nodeEnv: ValidatedEnv['NODE_ENV'];
  isProduction: boolean;
  port: number;
  databaseUrl: string;
  allowedOrigins: string[];
  turnstileSecretKey: string;
  ipHashSalt: string;
  n8nWebhookUrl: string;
  n8nWebhookSecret: string;
  whatsappRecipientNumber: string;
  jsonLimit: string;
  requestTimeoutMs: number;
}

export function loadEnvFileIfPresent(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // Ignore malformed optional file; Zod validation below decides validity
      }
      break;
    }
  }
}

export function parseAppConfig(rawEnv: NodeJS.ProcessEnv): AppConfig {
  const parsed = envSchema.safeParse({
    NODE_ENV: rawEnv.NODE_ENV,
    PORT: rawEnv.PORT,
    DATABASE_URL: rawEnv.DATABASE_URL,
    ALLOWED_ORIGINS: rawEnv.ALLOWED_ORIGINS,
    TURNSTILE_SECRET_KEY: rawEnv.TURNSTILE_SECRET_KEY,
    IP_HASH_SALT: rawEnv.IP_HASH_SALT,
    N8N_WEBHOOK_URL: rawEnv.N8N_WEBHOOK_URL,
    N8N_WEBHOOK_SECRET: rawEnv.N8N_WEBHOOK_SECRET,
    WHATSAPP_RECIPIENT_NUMBER: rawEnv.WHATSAPP_RECIPIENT_NUMBER,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  return {
    nodeEnv: parsed.data.NODE_ENV,
    isProduction: parsed.data.NODE_ENV === 'production',
    port: parsed.data.PORT,
    databaseUrl: parsed.data.DATABASE_URL,
    allowedOrigins: parsed.data.ALLOWED_ORIGINS,
    turnstileSecretKey: parsed.data.TURNSTILE_SECRET_KEY,
    ipHashSalt: parsed.data.IP_HASH_SALT,
    n8nWebhookUrl: parsed.data.N8N_WEBHOOK_URL,
    n8nWebhookSecret: parsed.data.N8N_WEBHOOK_SECRET,
    whatsappRecipientNumber: parsed.data.WHATSAPP_RECIPIENT_NUMBER,
    jsonLimit: '10kb',
    requestTimeoutMs: 10_000,
  };
}
