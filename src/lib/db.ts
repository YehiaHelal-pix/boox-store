import { Pool, type QueryResultRow } from 'pg';

let pool: Pool | undefined;
let checkedPool: Pool | undefined;
let roleCheck: Promise<void> | undefined;

// Runtime checks below block use until DATABASE_URL uses the boox_app least-privilege role; never deploy with the Neon owner/superuser URL.

function assertApplicationRole(): Promise<void> {
  roleCheck ??= pool!.query<{ current_user: string }>('SELECT current_user')
    .then(({ rows }) => {
      if (rows[0]?.current_user !== 'boox_app') throw new Error('Database must connect as boox_app.');
    });
  return roleCheck;
}

/** Create the Neon pool on first request, never while importing/prerendering. */
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error('DATABASE_URL is required for database access.');
    }
    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    checkedPool = new Proxy(pool, {
      get(target, property) {
        if (property === 'query') return async (...args: Parameters<Pool['query']>) => {
          await assertApplicationRole();
          return target.query(...args);
        };
        if (property === 'connect') return async (...args: Parameters<Pool['connect']>) => {
          await assertApplicationRole();
          return target.connect(...args);
        };
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? value.bind(target) : value;
      },
    }) as Pool;
  }
  return checkedPool!;
}

export async function query<T extends QueryResultRow>(
  text: string,
  values: readonly unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query<T>(text, [...values]);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow>(
  text: string,
  values: readonly unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(text, values);
  return rows[0] ?? null;
}
