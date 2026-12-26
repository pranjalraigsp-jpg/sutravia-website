import crypto from 'node:crypto';
import type { AppConfig } from '../config/env.js';
import type { ValidatedLeadInput } from '../schemas/lead.schema.js';
import type { DbService } from './db.js';

export interface DuplicateDetector {
  isDuplicate: (fingerprint: string) => boolean;
  record: (fingerprint: string) => void;
}

export function createInMemoryDuplicateDetector(
  ttlMs = 5 * 60 * 1000,
  maxEntries = 5000
): DuplicateDetector {
  const seen = new Map<string, number>();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, exp] of seen.entries()) {
      if (exp <= now) seen.delete(k);
    }
  }, 60_000);
  sweep.unref();

  return {
    isDuplicate(fingerprint: string) {
      const exp = seen.get(fingerprint);
      if (!exp) return false;
      if (Date.now() > exp) {
        seen.delete(fingerprint);
        return false;
      }
      return true;
    },
    record(fingerprint: string) {
      if (seen.size >= maxEntries) {
        const oldestKey = seen.keys().next().value;
        if (oldestKey) seen.delete(oldestKey);
      }
      seen.set(fingerprint, Date.now() + ttlMs);
    },
  };
}

export function computeSaltedIpHash(ip: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(ip.trim()).digest('hex');
}

export function computeLeadFingerprint(input: ValidatedLeadInput): string {
  const raw = `${input.email}|${input.source}|${input.message.slice(0, 200)}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export class DuplicateLeadError extends Error {
  public readonly statusCode = 409;
  constructor() {
    super('Duplicate lead submission');
    this.name = 'DuplicateLeadError';
  }
}

export function createLeadService(
  db: DbService,
  config: AppConfig,
  duplicates: DuplicateDetector = createInMemoryDuplicateDetector()
) {
  return {
    async createLead(input: ValidatedLeadInput, clientIp: string): Promise<void> {
      const fingerprint = computeLeadFingerprint(input);
      if (duplicates.isDuplicate(fingerprint)) {
        throw new DuplicateLeadError();
      }

      const ipHash = computeSaltedIpHash(clientIp, config.ipHashSalt);

      // Parameterized INSERT only — app_backend role holds INSERT privilege exclusively (zero SELECT/UPDATE/DELETE)
      await db.query(
        `INSERT INTO public.leads (name, email, phone, message, source, ip_hash)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [input.name, input.email, input.phone, input.message, input.source, ipHash]
      );

      duplicates.record(fingerprint);
    },
  };
}

export type LeadService = ReturnType<typeof createLeadService>;
