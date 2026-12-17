// Verifies a learner's answer to an exercise against the reference solution.
import { compareResultSets, lastRowResult } from './compare'
import type { Dataset, Engine, Exercise, ResultSet, RunOutcome } from './types'

export interface Feedback {
  ok: boolean
  title: string
  message?: string
  details?: string
  /** What the learner's SQL produced, for display. */
  outcome?: RunOutcome
}

export interface ExerciseContext {
  dataset: Dataset
  setup?: string
}

/** Strip comments so "-- SELECT ..." doesn't count as writing SQL. */
export function stripComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
}

/** The last statement of a script (naive split on ';' — good enough for a single query). */
export function lastStatement(sql: string): string {
  const parts = stripComments(sql).split(';').map((p) => p.trim()).filter(Boolean)
  return parts[parts.length - 1] ?? ''
}

async function withDb<T>(engine: Engine, ctx: ExerciseContext, fn: (h: number) => Promise<T>): Promise<T> {
  const h = await engine.open(ctx.dataset, ctx.setup)
  try {
    return await fn(h)
  } finally {
    await engine.close(h)
  }
}

interface RunPlus {
  outcome: RunOutcome
  /** Results of follow-up check queries (state / plan checks). */
  extra: RunOutcome[]
}

async function execute(engine: Engine, ex: Exercise, ctx: ExerciseContext, sql: string): Promise<RunPlus> {
  return withDb(engine, ctx, async (h) => {
    const outcome = await engine.run(h, sql)
    const extra: RunOutcome[] = []
    if (outcome.ok || ex.check.kind === 'error') {
      // a failed statement inside BEGIN leaves the transaction aborted; clear it before inspecting
      if (ex.check.kind === 'state') {
        await engine.run(h, 'ROLLBACK')
        for (const q of ex.check.queries) extra.push(await engine.run(h, q.sql))
      } else if (ex.check.kind === 'plan') {
        await engine.run(h, 'ROLLBACK')
        extra.push(await engine.run(h, 'EXPLAIN ' + (ex.check.query ?? lastStatement(sql))))
      }
    }
    return { outcome, extra }
  })
}

const referenceCache = new Map<string, Promise<RunPlus>>()

function reference(engine: Engine, ex: Exercise, ctx: ExerciseContext): Promise<RunPlus> {
  const key = ex.id + '\u0000' + ex.solution
  let p = referenceCache.get(key)
  if (!p) {
    p = execute(engine, ex, ctx, ex.solution)
    referenceCache.set(key, p)
    p.catch(() => referenceCache.delete(key))
  }
  return p
}

export function clearReferenceCache() {
  referenceCache.clear()
}

const errorText = (o: RunOutcome) => (o.ok ? '' : o.error.message)

export async function checkExercise(engine: Engine, ex: Exercise, ctx: ExerciseContext, userSql: string): Promise<Feedback> {
  if (!stripComments(userSql).trim()) {
    return { ok: false, title: 'Nothing to check yet', message: 'Write your SQL in the editor first.' }
  }

  const [user, ref] = await Promise.all([execute(engine, ex, ctx, userSql), reference(engine, ex, ctx)])
  const outcome = user.outcome
  const check = ex.check

  if (check.kind === 'error') {
    if (outcome.ok) {
      return { ok: false, title: 'No error yet', message: 'Your SQL ran successfully, but this task asks you to trigger an error.', outcome }
    }
    if (check.sqlstate && outcome.error.code !== check.sqlstate) {
      return {
        ok: false,
        title: 'A different error',
        message: `Your SQL failed, but with a different error than the one this task is about (SQLSTATE ${outcome.error.code ?? '?'}).`,
        outcome,
      }
    }
    return { ok: true, title: 'Correct!', message: `Postgres refused it: “${outcome.error.message}”`, outcome }
  }

  if (!outcome.ok) {
    return { ok: false, title: 'Your SQL produced an error', message: outcome.error.message, outcome }
  }

  // textual requirements (e.g. "use a JOIN")
  const plain = stripComments(userSql)
  for (const r of ex.requires ?? []) {
    if (!new RegExp(r.pattern, r.flags ?? 'i').test(plain)) {
      return { ok: false, title: 'Not quite', message: r.message, outcome }
    }
  }

  if (!ref.outcome.ok) {
    // content bug — tests should prevent this
    return { ok: false, title: 'Reference solution failed', message: errorText(ref.outcome), outcome }
  }

  if (check.kind === 'result') {
    const got = lastRowResult(outcome.results)
    const exp = lastRowResult(ref.outcome.results) as ResultSet
    if (!got) {
      return {
        ok: false,
        title: 'No rows returned',
        message: 'Your SQL ran, but it did not return a result table. This task expects a query (e.g. SELECT) that returns rows.',
        outcome,
      }
    }
    const v = compareResultSets(exp, got, check)
    return v.ok ? { ok: true, title: 'Correct!', outcome } : { ok: false, title: 'Not quite', message: v.message, details: v.details, outcome }
  }

  if (check.kind === 'state') {
    for (let i = 0; i < check.queries.length; i++) {
      const q = check.queries[i]
      const mine = user.extra[i]
      const theirs = ref.extra[i]
      if (!theirs?.ok) return { ok: false, title: 'Reference check failed', message: errorText(theirs), outcome }
      if (!mine?.ok) {
        return { ok: false, title: 'Not quite', message: `Checking ${q.label} failed: ${errorText(mine)}`, outcome }
      }
      const v = compareResultSets(lastRowResult(theirs.results)!, lastRowResult(mine.results)!, { ordered: q.ordered })
      if (!v.ok) {
        return { ok: false, title: 'Not quite', message: `Checking ${q.label}: ${v.message}`, details: v.details, outcome }
      }
    }
    return { ok: true, title: 'Correct!', outcome }
  }

  // plan
  if (!check.query) {
    const got = lastRowResult(outcome.results)
    if (!got) {
      return { ok: false, title: 'No rows returned', message: 'This task expects a query (SELECT) that returns rows.', outcome }
    }
    const v = compareResultSets(lastRowResult(ref.outcome.results) as ResultSet, got, {})
    if (!v.ok) return { ok: false, title: 'Not quite', message: v.message, details: v.details, outcome }
  }
  const plan = user.extra[0]
  if (!plan?.ok) return { ok: false, title: 'Not quite', message: `Could not EXPLAIN the query: ${errorText(plan)}`, outcome }
  const text = plan.results.flatMap((r) => r.rows.map((row) => row.join(' '))).join('\n')
  for (const s of check.mustInclude ?? []) {
    if (!text.includes(s)) {
      return { ok: false, title: 'Not quite', message: `The query plan does not contain “${s}” yet.`, details: text, outcome }
    }
  }
  for (const s of check.mustNotInclude ?? []) {
    if (text.includes(s)) {
      return { ok: false, title: 'Not quite', message: `The query plan still contains “${s}”.`, details: text, outcome }
    }
  }
  return { ok: true, title: 'Correct!', details: text, outcome }
}
