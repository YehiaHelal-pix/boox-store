import { isStorePreview } from '@/lib/store-preview';
import { Pool } from 'pg';

// Neon (Postgres) connection pool.
//
// The pool is created lazily on first use, never at import time, so the
// build passes with no env vars set (same rule as the old Supabase client:
// never create a client during render/prerender). A query without
// DATABASE_URL fails at request time, not at build time.
//
// Use the POOLED Neon connection string for DATABASE_URL
// (ep-...-pooler...neon.tech) — it keeps connections cheap under
// serverless, and the pool here stays small on top of it.
let pool: Pool | null = null;

export function getPool(): Pool {
  if (isStorePreview()) throw new Error('Database access disabled in storefront preview');
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return pool;
}

export async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const { rows } = await getPool().query(text, params);
  return rows as T[];
}

export async function queryOne<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
