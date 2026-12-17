// Verifies every piece of course content against a real PostgreSQL engine (PGlite):
//  - runnable examples execute (or fail, when marked "fails on purpose")
//  - quiz questions are well-formed and "predict the output" answers are true
//  - every exercise's reference solution passes its own check
//  - known-wrong answers (and the broken starter of fix-the-bug exercises) fail
import { afterAll, describe, expect, it } from 'vitest'
import { checkExercise } from '../src/checker'
import { exerciseContext, sections } from '../src/content'
import { lastRowResult } from '../src/compare'
import { LocalEngine } from '../src/engine/local'
import { runnableExamples } from '../src/markdown'
import { BOOKSTORE_SCHEMA } from '../src/schema-info'

const engine = new LocalEngine()
afterAll(() => engine.dispose())

const FAILS_ON_PURPOSE = /fails on purpose/i

it('schema-info matches the bookstore dataset', async () => {
  const h = await engine.open('bookstore')
  const r = await engine.run(
    h,
    `SELECT table_name, string_agg(column_name, ',' ORDER BY ordinal_position)
       FROM information_schema.columns WHERE table_schema = 'public'
      GROUP BY table_name ORDER BY table_name`,
  )
  await engine.close(h)
  if (!r.ok) throw new Error(r.error.message)
  const actual = Object.fromEntries(r.results[0].rows.map(([t, cols]) => [t, cols]))
  const expected = Object.fromEntries(
    Object.entries(BOOKSTORE_SCHEMA)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([t, cols]) => [t, cols.map((c) => c.name).join(',')]),
  )
  expect(actual).toEqual(expected)
})

it('ids are unique across the course', () => {
  const ids = sections.flatMap((s) => [...s.exercises.map((e) => e.id), ...s.quiz.map((q) => q.id)])
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
  expect(dupes).toEqual([])
})

for (const s of sections) {
  describe(`${s.number}. ${s.title} (${s.slug})`, () => {
    const ctx = exerciseContext(s, {})

    it('has an intro and takeaways', () => {
      expect(s.intro.trim().length).toBeGreaterThan(200)
      if (s.kind !== 'guide') expect(s.takeaways.trim().length).toBeGreaterThan(20)
    })

    const examples = [...runnableExamples(s.intro), ...runnableExamples(s.takeaways)]
    examples.forEach((sql, i) => {
      it(`example ${i + 1} runs`, async () => {
        const h = await engine.open(ctx.dataset, ctx.setup)
        const r = await engine.run(h, sql)
        await engine.close(h)
        if (FAILS_ON_PURPOSE.test(sql)) {
          expect(r.ok, `example should fail:\n${sql}`).toBe(false)
        } else {
          expect(r.ok ? 'ok' : `${r.error.message}\n---\n${sql}`).toBe('ok')
        }
      })
    })

    for (const q of s.quiz) {
      it(`quiz ${q.id} is well-formed`, async () => {
        expect(q.options.filter((o) => o.correct).length).toBe(1)
        expect(q.options.every((o) => o.why.length > 0)).toBe(true)
        if (q.runCode || q.verify) {
          expect(q.code).toBeTruthy()
          const h = await engine.open(ctx.dataset, ctx.setup)
          const r = await engine.run(h, q.code!)
          await engine.close(h)
          expect(r.ok ? 'ok' : r.error.message).toBe('ok')
          if (r.ok && q.verify) {
            const rs = lastRowResult(r.results)!
            if (q.verify.rows !== undefined) expect(rs.rows.length).toBe(q.verify.rows)
            if (q.verify.value !== undefined) expect(rs.rows[0]?.[0]).toBe(q.verify.value)
          }
        }
      })
    }

    for (const ex of s.exercises) {
      const exCtx = exerciseContext(s, ex)
      it(`exercise ${ex.id}: solution passes`, async () => {
        expect(ex.hints.length).toBeGreaterThan(0)
        const fb = await checkExercise(engine, ex, exCtx, ex.solution)
        expect(fb.ok ? 'ok' : `${fb.title}: ${fb.message}\n${fb.details ?? ''}`).toBe('ok')
      })
      const wrongs = [...(ex.wrong ?? []), ...(ex.variant === 'fix' && ex.starter ? [ex.starter] : [])]
      it(`exercise ${ex.id}: has at least one known-wrong answer`, () => {
        expect(wrongs.length).toBeGreaterThan(0)
      })
      wrongs.forEach((w, i) => {
        it(`exercise ${ex.id}: wrong answer ${i + 1} fails`, async () => {
          const fb = await checkExercise(engine, ex, exCtx, w)
          expect(fb.ok, `this wrong answer was accepted:\n${w}`).toBe(false)
        })
      })
    }
  })
}
