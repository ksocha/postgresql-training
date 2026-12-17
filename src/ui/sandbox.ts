// Free-form playground: one persistent database per sandbox, resettable.
import { engine } from '../engine/client'
import type { Dataset } from '../types'
import { clear, h } from './dom'
import { createEditor } from './editor'
import { renderOutcome } from './results'

export function sandboxWidget(ctx: { dataset: Dataset; setup?: string }, opts: { id: string; initial?: string }): HTMLElement {
  const key = 'pg-course.sandbox.' + opts.id
  const out = h('div', { class: 'example-output' })
  const statusEl = h('span', { class: 'muted small' }, 'fresh database')
  let handle: Promise<number> | undefined

  const db = () => (handle ??= engine().open(ctx.dataset, ctx.setup))

  const run = async () => {
    runBtn.disabled = true
    clear(out)
    out.append(h('div', { class: 'running' }, 'Running…'))
    const e = engine()
    let hdl = await db()
    if (!e.isAlive(hdl)) {
      handle = undefined
      hdl = await db()
    }
    const sql = ed.value
    const outcome = await e.run(hdl, sql)
    clear(out)
    out.append(renderOutcome(outcome, sql))
    if (!outcome.ok && /transaction is aborted/.test(outcome.error.message)) {
      out.append(h('div', { class: 'callout warn' }, 'Your transaction failed earlier. Run ', h('code', null, 'ROLLBACK;'), ' to continue (or press “Reset database”).'))
    }
    if (outcome.ok && /\b(create|alter|drop|insert|update|delete|truncate)\b/i.test(sql)) statusEl.textContent = 'modified — your changes persist until reset'
    runBtn.disabled = false
  }

  const reset = async () => {
    const old = handle
    handle = undefined
    if (old) engine().close(await old)
    statusEl.textContent = 'fresh database'
    clear(out)
    out.append(h('div', { class: 'ok-line' }, '✓ Database reset to its original state.'))
  }

  const runBtn = h('button', { class: 'btn primary small', onclick: run }, '▶ Run')
  const host = h('div', { class: 'editor-host big' })
  const ed = createEditor(host, {
    doc: localStorage.getItem(key) ?? opts.initial ?? 'SELECT * FROM books LIMIT 5;',
    onRun: run,
    onChange: (v) => localStorage.setItem(key, v),
    minHeight: '6em',
  })
  return h(
    'div',
    { class: 'sandbox' },
    h(
      'div',
      { class: 'example-bar' },
      statusEl,
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn small', onclick: reset }, '↺ Reset database'),
      runBtn,
    ),
    host,
    out,
  )
}
