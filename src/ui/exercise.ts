// An exercise card: task, editor, run/check, hints, solution.
import { checkExercise } from '../checker'
import { engine } from '../engine/client'
import { progress } from '../progress'
import type { Exercise } from '../types'
import { clear, h } from './dom'
import { createEditor, highlightSql } from './editor'
import { renderMarkdown, type ExampleContext } from './markdown-view'
import { renderOutcome } from './results'

export function exerciseWidget(ex: Exercise, index: number, ctx: ExampleContext): HTMLElement {
  const initial = progress.draft(ex.id) ?? ex.starter ?? ''
  const status = h('span', { class: 'ex-status' })
  const feedback = h('div', { class: 'feedback' })
  const output = h('div', { class: 'ex-output' })
  const hintsBox = h('div', { class: 'hints' })
  const solutionBox = h('div', { class: 'solution' })
  const explanationBox = h('div', { class: 'explanation' })
  let hintsShown = 0

  const updateStatus = () => {
    const solved = progress.isSolved(ex.id)
    status.textContent = solved ? (progress.wasPeeked(ex.id) ? '✓ solved (with solution)' : '✓ solved') : ''
    card.classList.toggle('solved', solved)
    clear(explanationBox)
    if (solved && ex.explanation) explanationBox.append(h('div', { class: 'callout good' }, renderMarkdown(ex.explanation)))
  }

  const busy = (on: boolean) => [runBtn, checkBtn].forEach((b) => (b.disabled = on))

  const run = async () => {
    busy(true)
    clear(output)
    output.append(h('div', { class: 'running' }, 'Running…'))
    const e = engine()
    const hdl = await e.open(ctx.dataset, ctx.setup)
    const sql = ed.value
    const outcome = await e.run(hdl, sql)
    await e.close(hdl)
    clear(output)
    output.append(renderOutcome(outcome, sql))
    busy(false)
  }

  const check = async () => {
    busy(true)
    clear(feedback)
    clear(output)
    feedback.append(h('div', { class: 'running' }, 'Checking…'))
    const sql = ed.value
    const fb = await checkExercise(engine(), ex, ctx, sql)
    clear(feedback)
    feedback.append(
      h(
        'div',
        { class: 'callout ' + (fb.ok ? 'good' : 'bad') },
        h('div', { class: 'fb-title' }, fb.ok ? '✅ ' : '❌ ', fb.title),
        fb.message && h('div', null, fb.message),
        fb.details && h('pre', { class: 'fb-details' }, fb.details),
      ),
    )
    if (fb.outcome) output.append(renderOutcome(fb.outcome, sql))
    if (fb.ok) progress.markSolved(ex.id)
    updateStatus()
    busy(false)
  }

  const showHint = () => {
    if (hintsShown >= ex.hints.length) return
    hintsBox.append(h('div', { class: 'hint' }, h('b', null, `Hint ${hintsShown + 1}: `), renderMarkdown(ex.hints[hintsShown])))
    hintsShown++
    hintBtn.textContent = hintsShown >= ex.hints.length ? '💡 No more hints' : `💡 Hint (${hintsShown}/${ex.hints.length})`
    hintBtn.disabled = hintsShown >= ex.hints.length
  }

  const showSolution = () => {
    if (solutionBox.childElementCount) {
      clear(solutionBox)
      solBtn.textContent = 'Show solution'
      return
    }
    if (!progress.isSolved(ex.id) && !confirm('Reveal the solution? Try the hints first — struggling a bit is how you learn!')) return
    if (!progress.isSolved(ex.id)) progress.markPeeked(ex.id)
    solutionBox.append(
      h('div', { class: 'label' }, 'One possible solution:'),
      highlightSql(ex.solution),
      h('button', { class: 'btn small', onclick: () => (ed.value = ex.solution) }, 'Copy into editor'),
    )
    solBtn.textContent = 'Hide solution'
  }

  const reset = () => {
    if (!confirm('Reset the editor to the starting code? Your current SQL will be lost.')) return
    ed.value = ex.starter ?? ''
    progress.clearDraft(ex.id)
    clear(feedback)
    clear(output)
  }

  const runBtn = h('button', { class: 'btn', onclick: run, title: 'Run without checking (Ctrl/Cmd + Enter)' }, '▶ Run')
  const checkBtn = h('button', { class: 'btn primary', onclick: check, title: 'Check your answer (Ctrl/Cmd + Shift + Enter)' }, '✓ Check answer')
  const hintBtn = h('button', { class: 'btn ghost', onclick: showHint, disabled: ex.hints.length === 0 }, `💡 Hint (0/${ex.hints.length})`)
  const solBtn = h('button', { class: 'btn ghost', onclick: showSolution }, 'Show solution')
  const resetBtn = h('button', { class: 'btn ghost', onclick: reset }, 'Reset')

  const editorHost = h('div', { class: 'editor-host big' })
  const card = h(
    'div',
    { class: 'exercise', id: `ex-${ex.id}` },
    h(
      'div',
      { class: 'ex-head' },
      h('span', { class: 'ex-num' }, `Exercise ${index + 1}`),
      ex.variant === 'fix' && h('span', { class: 'badge fix' }, '🐞 Fix the bug'),
      h('span', { class: 'ex-title' }, ex.title),
      h('span', { class: 'spacer' }),
      status,
    ),
    renderMarkdown(ex.prompt),
    editorHost,
    h('div', { class: 'ex-actions' }, runBtn, checkBtn, h('span', { class: 'spacer' }), hintBtn, solBtn, resetBtn),
    feedback,
    hintsBox,
    solutionBox,
    explanationBox,
    output,
  )
  const ed = createEditor(editorHost, {
    doc: initial,
    onRun: run,
    onCheck: check,
    onChange: (v) => progress.setDraft(ex.id, v),
    minHeight: '6em',
  })
  updateStatus()
  return card
}
