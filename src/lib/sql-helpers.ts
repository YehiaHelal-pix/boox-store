import { query, queryOne } from '@/lib/db';

// Parameterized INSERT / UPDATE builders over plain row objects.
//
// Only keys listed in `allowed` are ever used, and `undefined` values are
// skipped — request bodies must never reach SQL as raw column names.
// Identifiers are always quoted (some columns, e.g. site_settings."key",
// are reserved words). All values are bound as parameters ($1, $2, ...).
// pg stringifies plain objects for JSONB columns and maps JS string arrays
// to TEXT[] automatically.

export function buildInsert<T>(
  table: string,
  row: Record<string, unknown>,
  allowed: readonly string[],
) {
  const entries = allowed
    .filter((key) => row[key] !== undefined)
    .map((key) => [key, row[key]] as const)

  if (entries.length === 0) {
    throw new Error('لا توجد بيانات للإدراج')
  }

  const columns = entries.map(([key]) => `"${key}"`).join(', ')
  const placeholders = entries.map((_, i) => `$${i + 1}`).join(', ')
  const values = entries.map(([, value]) => value)

  return {
    text: `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`,
    values,
    run: () => queryOne<T>(`INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`, values),
  }
}

export function buildUpdateById<T>(
  table: string,
  row: Record<string, unknown>,
  allowed: readonly string[],
  id: string,
) {
  const entries = allowed
    .filter((key) => row[key] !== undefined)
    .map((key) => [key, row[key]] as const)

  if (entries.length === 0) {
    throw new Error('لا توجد بيانات للتحديث')
  }

  const sets = entries.map(([key], i) => `"${key}" = $${i + 1}`).join(', ')
  const values = [...entries.map(([, value]) => value), id]

  return {
    text: `UPDATE ${table} SET ${sets} WHERE "id" = $${entries.length + 1} RETURNING *`,
    values,
    run: () => queryOne<T>(
      `UPDATE ${table} SET ${sets} WHERE "id" = $${entries.length + 1} RETURNING *`,
      values,
    ),
  }
}

export async function insertRow<T>(
  table: string,
  row: Record<string, unknown>,
  allowed: readonly string[],
): Promise<T | null> {
  return buildInsert<T>(table, row, allowed).run()
}

export async function updateRowById<T>(
  table: string,
  row: Record<string, unknown>,
  allowed: readonly string[],
  id: string,
): Promise<T | null> {
  return buildUpdateById<T>(table, row, allowed, id).run()
}

export async function deleteRowById(table: string, id: string): Promise<void> {
  await query(`DELETE FROM ${table} WHERE "id" = $1`, [id])
}

export async function countRows(table: string, where: string, values: unknown[]): Promise<number> {
  const rows = await query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM ${table} WHERE ${where}`, values)
  return Number(rows[0]?.count ?? 0)
}

// Simple list select: optional WHERE fragment (with $n placeholders bound
// to `values`), ORDER BY and LIMIT. Table names come from code, never from
// user input. For filtered lists with several dynamic conditions, use
// ConditionBuilder below instead.
export async function selectRows<T>(
  table: string,
  opts: { where?: string; values?: unknown[]; orderBy?: string; limit?: number } = {},
): Promise<T[]> {
  const { where, values = [], orderBy, limit } = opts
  const whereSql = where ? ` WHERE ${where}` : ''
  const orderSql = orderBy ? ` ORDER BY ${orderBy}` : ''
  const limitSql = limit ? ` LIMIT ${limit}` : ''
  return query<T>(`SELECT * FROM ${table}${whereSql}${orderSql}${limitSql}`, values)
}

// Parameterized WHERE builder for list endpoints: each condition appends
// its value as the next $n parameter, so values are never interpolated
// into the SQL string. Column names come from code, never from user input.
export class ConditionBuilder {
  private conditions: string[] = []
  private params: unknown[] = []

  /** A static condition with no parameter, e.g. `is_available = true`. */
  raw(sql: string): this {
    this.conditions.push(sql)
    return this
  }

  eq(column: string, value: unknown): this {
    this.params.push(value)
    this.conditions.push(`"${column}" = $${this.params.length}`)
    return this
  }

  gte(column: string, value: unknown): this {
    this.params.push(value)
    this.conditions.push(`"${column}" >= $${this.params.length}`)
    return this
  }

  lte(column: string, value: unknown): this {
    this.params.push(value)
    this.conditions.push(`"${column}" <= $${this.params.length}`)
    return this
  }

  in(column: string, values: unknown[]): this {
    if (values.length === 0) return this
    const placeholders = values.map((value) => {
      this.params.push(value)
      return `$${this.params.length}`
    })
    this.conditions.push(`"${column}" IN (${placeholders.join(', ')})`)
    return this
  }

  build(): { where: string; params: unknown[] } {
    return {
      where: this.conditions.length > 0 ? `WHERE ${this.conditions.join(' AND ')}` : '',
      params: this.params,
    }
  }
}
