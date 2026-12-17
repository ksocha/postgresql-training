// Turns markdown into DOM, with runnable SQL example widgets.
import { engine } from '../engine/client'
import { RUNNABLE, STATIC_SQL, renderWithPlaceholders } from '../markdown'
import type { Dataset } from '../types'
import { clear, h } from './dom'
import { createEditor, highlightSql } from './editor'
import { renderOutcome } from './results'

export interface ExampleContext {
  dataset: Dataset
  setup?: string
}

export function renderMarkdown(md: string, ctx?: ExampleContext): HTMLElement {
  const { html, blocks } = renderWithPlaceholders(md)
  const root = h('div', { class: 'md' })
  root.innerHTML = html
  root.querySelectorAll<HTMLElement>('.code-slot').forEach((slot) => {
    const b = blocks[Number(slot.dataset.code)]
    let el: HTMLElement
    if (b.lang === RUNNABLE && ctx) el = exampleWidget(b.text, ctx)
    else if (b.lang === RUNNABLE || b.lang === STATIC_SQL) el = highlightSql(b.text)
    else el = h('pre', { class: 'code static' }, h('code', null, b.text))
    slot.replaceWith(el)
  })
  return root
}

/** Editable example: each run uses a fresh copy of the database, so examples never affect each other. */
export function exampleWidget(code: string, ctx: ExampleContext): HTMLElement {
  const out = h('div', { class: 'example-output' })
  const editorHost = h('div', { class: 'editor-host' })
  const run = async () => {
    runBtn.disabled = true
    clear(out)
    out.append(h('div', { class: 'running' }, 'Running…'))
    const e = engine()
    const hdl = await e.open(ctx.dataset, ctx.setup)
    const sql = ed.value
    const outcome = await e.run(hdl, sql)
    await e.close(hdl)
    clear(out)
    out.append(renderOutcome(outcome, sql), h('button', { class: 'link small', onclick: () => clear(out) }, 'hide result'))
    runBtn.disabled = false
  }
  const runBtn = h('button', { class: 'btn primary small', onclick: run, title: 'Ctrl/Cmd + Enter' }, '▶ Run')
  const resetBtn = h('button', { class: 'btn small', onclick: () => ((ed.value = code), clear(out)), title: 'Restore the original example' }, 'Reset')
  const ed = createEditor(editorHost, { doc: code, onRun: run, minHeight: '0' })
  return h(
    'div',
    { class: 'example' },
    h('div', { class: 'example-bar' }, h('span', { class: 'label' }, 'Example — try editing it'), h('span', { class: 'spacer' }), resetBtn, runBtn),
    editorHost,
    out,
  )
}
