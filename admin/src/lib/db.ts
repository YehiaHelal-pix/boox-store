import { Pool, type QueryResultRow } from 'pg';
let pool: Pool | undefined;
let checkedPool: Pool | undefined;
let roleCheck: Promise<void> | undefined;
/** Runtime checks below block use until DATABASE_URL connects as boox_app. */
function assertApplicationRole(): Promise<void> {
  roleCheck ??= pool!.query<{ current_user: string }>('SELECT current_user')
    .then(({ rows }) => {
      if (rows[0]?.current_user !== 'boox_app') throw new Error('Database must connect as boox_app.');
    });
  return roleCheck;
}
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) throw new Error('Database is not configured.');
    pool = new Pool({
      connectionString,
      max: 8,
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
  return (await getPool().query<T>(text, [...values])).rows;
}
export async function queryOne<T extends QueryResultRow>(
  text: string,
  values: readonly unknown[] = [],
): Promise<T | null> {
  return (await query<T>(text, values))[0] ?? null;
}
