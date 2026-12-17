// Multiple-choice / predict-the-output concept checks.
import { engine } from '../engine/client'
import { inlineMd } from '../markdown'
import { progress } from '../progress'
import type { QuizQuestion } from '../types'
import { clear, h } from './dom'
import { highlightSql } from './editor'
import type { ExampleContext } from './markdown-view'
import { renderOutcome } from './results'

export function quizWidget(q: QuizQuestion, index: number, ctx: ExampleContext): HTMLElement {
  const box = h('div', { class: 'quiz-q' })
  const render = () => {
    clear(box)
    const chosen = progress.quizAnswer(q.id)
    const answered = chosen !== undefined
    box.append(h('div', { class: 'quiz-question' }, h('span', { class: 'qnum' }, `Q${index + 1}`), h('span', { html: inlineMd(q.question) })))
    if (q.code) box.append(highlightSql(q.code))
    const list = h('div', { class: 'quiz-options' })
    q.options.forEach((opt, i) => {
      const cls = ['quiz-opt']
      if (answered) {
        if (opt.correct) cls.push('correct')
        else if (i === chosen) cls.push('wrong')
        else cls.push('dim')
      }
      const btn = h(
        'button',
        { class: cls.join(' '), disabled: answered, onclick: () => (progress.setQuizAnswer(q.id, i), render()) },
        h('span', { class: 'opt-letter' }, String.fromCharCode(65 + i)),
        h('span', { html: inlineMd(opt.text) }),
      )
      list.append(btn)
      if (answered && (opt.correct || i === chosen)) {
        list.append(h('div', { class: 'quiz-why ' + (opt.correct ? 'correct' : 'wrong') }, h('span', { html: inlineMd(opt.why) })))
      }
    })
    box.append(list)
    if (answered) {
      const right = q.options[chosen!]?.correct
      const footer = h(
        'div',
        { class: 'quiz-footer' },
        h('span', { class: right ? 'good' : 'bad' }, right ? '✓ Correct' : '✗ Not this one — see the explanation above'),
        h('button', { class: 'link small', onclick: () => (progress.clearQuizAnswer(q.id), render()) }, 'try again'),
      )
      box.append(footer)
      if (q.runCode && q.code) {
        const out = h('div', { class: 'quiz-run' }, h('div', { class: 'label' }, 'What Postgres actually returns:'))
        box.append(out)
        ;(async () => {
          const e = engine()
          const hdl = await e.open(ctx.dataset, ctx.setup)
          const o = await e.run(hdl, q.code!)
          await e.close(hdl)
          out.append(renderOutcome(o, q.code!))
        })()
      }
    }
  }
  render()
  return box
}
