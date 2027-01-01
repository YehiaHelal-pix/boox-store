import { Pool, type PoolClient } from 'pg';

// Neon (Postgres) connection pool. Lazy creation keeps next build independent
// from runtime environment configuration.
let pool: Pool | null = null;

export function getPool(): Pool {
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

/**
 * Executes one tenant-scoped transaction.
 *
 * The shop id must be resolved by trusted server-side configuration/session
 * code, never copied from a request body. SET LOCAL is implemented using
 * set_config(..., true), so the value cannot leak through the pooled client
 * after COMMIT/ROLLBACK.
 *
 * This endpoint-level adapter deliberately fails closed when DATABASE_URL
 * does not authenticate as boox_app or when that role bypasses RLS.
 */
export async function withTenantTransaction<T>(
  shopId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(shopId)) {
    throw new Error('Invalid server-resolved shop context');
  }

  const client = await getPool().connect();
  let transactionOpen = false;

  try {
    await client.query('BEGIN');
    transactionOpen = true;

    const role = await client.query<{ role_name: string; bypass_rls: boolean }>(
      `SELECT current_user AS role_name,
              COALESCE((SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user), true) AS bypass_rls`,
    );
    const activeRole = role.rows[0];
    if (!activeRole || activeRole.role_name !== 'boox_app' || activeRole.bypass_rls) {
      throw new Error('Database connection must use the non-BYPASSRLS boox_app role');
    }

    await client.query(
      `SELECT set_config('app.shop_id', $1, true)`,
      [shopId],
    );

    const result = await work(client);
    await client.query('COMMIT');
    transactionOpen = false;
    return result;
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Preserve the original application/database error.
      }
    }
    throw error;
  } finally {
    client.release();
  }
}
