import { Pool, type PoolConfig } from 'pg';
import type { AppConfig } from '../config/env.js';

export interface DbService {
  query: (text: string, params?: unknown[]) => Promise<{ rowCount: number | null; rows: unknown[] }>;
  close: () => Promise<void>;
}

function buildSslOption(databaseUrl: string): PoolConfig['ssl'] {
  // Supabase Postgres requires TLS/SSL; allow non-TLS only on explicit local postgres containers
  try {
    const u = new URL(databaseUrl);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
      return u.searchParams.get('sslmode') === 'require'
        ? { rejectUnauthorized: false }
        : false;
    }
  } catch {
    // Validated by Zod at startup
  }
  return { rejectUnauthorized: true };
}

export function createDbService(config: AppConfig): DbService {
  const pool = new Pool({
    connectionString: config.databaseUrl,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 8_000,
    ssl: buildSslOption(config.databaseUrl),
  });

  return {
    async query(text: string, params: unknown[] = []) {
      const result = await pool.query(text, params);
      return {
        rowCount: result.rowCount,
        rows: result.rows,
      };
    },
    async close() {
      await pool.end();
    },
  };
}
