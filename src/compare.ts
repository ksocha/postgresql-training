// Comparing result sets in a forgiving-but-correct way, with beginner-friendly messages.
import type { ResultSet } from './types'

// int2, int4, int8, oid, float4, float8, numeric
const NUMERIC_TYPES = new Set([20, 21, 23, 26, 700, 701, 1700])

export interface Verdict {
  ok: boolean
  message?: string
  details?: string
}

function canon(v: string | null, type: number): string {
  if (v === null) return '\u0000NULL'
  if (NUMERIC_TYPES.has(type)) {
    const n = Number(v)
    if (Number.isFinite(n)) return 'n:' + String(Number(n.toPrecision(10)))
  }
  return 's:' + v
}

export const fmtValue = (v: string | null) => (v === null ? 'NULL' : v)
export const fmtRow = (r: (string | null)[]) => '(' + r.map(fmtValue).join(', ') + ')'
const fmtCols = (c: string[]) => c.join(', ')

function rowKeys(rs: ResultSet): string[] {
  return rs.rows.map((r) => r.map((v, i) => canon(v, rs.types[i])).join('\u0001'))
}

/** Last statement that returned columns (i.e. a SELECT / RETURNING / EXPLAIN …). */
export function lastRowResult(results: ResultSet[]): ResultSet | undefined {
  for (let i = results.length - 1; i >= 0; i--) if (results[i].columns.length > 0) return results[i]
  return undefined
}

export function compareResultSets(
  expected: ResultSet,
  got: ResultSet,
  opts: { ordered?: boolean; orderKeys?: number[]; matchColumnNames?: boolean } = {},
): Verdict {
  if (expected.columns.length !== got.columns.length) {
    return {
      ok: false,
      message: `Expected ${expected.columns.length} column(s), but your query returned ${got.columns.length}.`,
      details: `Expected columns: ${fmtCols(expected.columns)}\nYour columns:     ${fmtCols(got.columns)}`,
    }
  }
  if (opts.matchColumnNames) {
    const bad = expected.columns.some((c, i) => c !== got.columns[i])
    if (bad) {
      return {
        ok: false,
        message: 'The column names (or their order) are not what the task asks for. Use AS to name columns.',
        details: `Expected columns: ${fmtCols(expected.columns)}\nYour columns:     ${fmtCols(got.columns)}`,
      }
    }
  }
  const sortedNames = (c: string[]) => [...c].sort().join('\u0001')
  if (expected.columns.join('\u0001') !== got.columns.join('\u0001') && sortedNames(expected.columns) === sortedNames(got.columns)) {
    return {
      ok: false,
      message: 'You selected the right columns, but in a different order than the task asks for.',
      details: `Expected columns: ${fmtCols(expected.columns)}\nYour columns:     ${fmtCols(got.columns)}`,
    }
  }
  if (expected.rows.length !== got.rows.length) {
    const more = got.rows.length > expected.rows.length
    return {
      ok: false,
      message: `Expected ${expected.rows.length} row(s), but your query returned ${got.rows.length}.`,
      details: more
        ? 'Too many rows — is a filter, a join condition, DISTINCT or a LIMIT missing?'
        : 'Too few rows — is a filter too strict, or should a join keep unmatched rows?',
    }
  }
  const ek = rowKeys(expected)
  const gk = rowKeys(got)
  // multiset difference
  const counts = new Map<string, number>()
  ek.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1))
  let extraIdx = -1
  gk.forEach((k, i) => {
    const c = counts.get(k) ?? 0
    if (c > 0) counts.set(k, c - 1)
    else if (extraIdx < 0) extraIdx = i
  })
  if (extraIdx >= 0) {
    const missingKey = [...counts.entries()].find(([, c]) => c > 0)?.[0]
    const missingIdx = missingKey ? ek.indexOf(missingKey) : -1
    const lines = [`Unexpected row in your result: ${fmtRow(got.rows[extraIdx])}`]
    if (missingIdx >= 0) lines.push(`Expected but missing:          ${fmtRow(expected.rows[missingIdx])}`)
    if (!opts.matchColumnNames && expected.columns.join() !== got.columns.join()) {
      lines.push(`(Expected columns in this order: ${fmtCols(expected.columns)})`)
    }
    return { ok: false, message: 'Some values in your result are different from the expected ones.', details: lines.join('\n') }
  }
  if (opts.ordered) {
    const keyOf = (rs: ResultSet, r: (string | null)[]) =>
      opts.orderKeys ? opts.orderKeys.map((i) => canon(r[i], rs.types[i])).join('\u0001') : null
    const firstDiff = opts.orderKeys
      ? expected.rows.findIndex((r, i) => keyOf(expected, r) !== keyOf(got, got.rows[i]))
      : ek.findIndex((k, i) => k !== gk[i])
    if (firstDiff >= 0) {
      return {
        ok: false,
        message: 'You have the right rows, but in the wrong order. Check your ORDER BY.',
        details: `Row ${firstDiff + 1} should be ${fmtRow(expected.rows[firstDiff])}, yours is ${fmtRow(got.rows[firstDiff])}`,
      }
    }
  }
  return { ok: true }
}
