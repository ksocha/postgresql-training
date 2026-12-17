// A full section page: intro → quiz → exercises → takeaways → read more → sandbox.
import { exerciseContext, modules, neighbours } from '../content'
import { progress } from '../progress'
import type { Section } from '../types'
import { h } from './dom'
import { exerciseWidget } from './exercise'
import { renderMarkdown } from './markdown-view'
import { quizWidget } from './quiz'
import { sandboxWidget } from './sandbox'

export function sectionView(s: Section): HTMLElement {
  progress.setLastSection(s.slug)
  const ctx = exerciseContext(s, {})
  const mod = modules[s.moduleId]
  const { prev, next } = neighbours(s.slug)
  const label = s.kind === 'project' ? 'Project' : s.kind === 'appendix' ? 'Appendix' : s.kind === 'guide' ? 'Start here' : `Section ${s.number}`

  const page = h(
    'article',
    { class: 'section-page' },
    h('div', { class: 'crumbs' }, mod.title, ' · ', label),
    h('h1', null, s.title),
    h('p', { class: 'lead' }, s.summary),
    toc(s),
    h('section', { id: 'learn', class: 'block' }, renderMarkdown(s.intro, ctx)),
  )

  if (s.quiz.length) {
    page.append(
      h(
        'section',
        { id: 'quiz', class: 'block' },
        h('h2', null, '🧠 Check your understanding'),
        h('p', { class: 'muted' }, 'Answer before moving on — each answer comes with an explanation.'),
        s.quiz.map((q, i) => quizWidget(q, i, ctx)),
      ),
    )
  }

  if (s.exercises.length) {
    page.append(
      h(
        'section',
        { id: 'practice', class: 'block' },
        h('h2', null, s.kind === 'project' ? '🛠️ Project tasks' : '✍️ Practice'),
        h(
          'p',
          { class: 'muted' },
          'Write SQL in the editor. ',
          h('b', null, 'Run'),
          ' shows what your query returns; ',
          h('b', null, 'Check answer'),
          ' compares it with the expected result on a fresh copy of the database.',
        ),
        s.exercises.map((ex, i) => exerciseWidget(ex, i, exerciseContext(s, ex))),
      ),
    )
  }

  if (s.takeaways) {
    page.append(h('section', { id: 'takeaways', class: 'block takeaways' }, h('h2', null, '📌 Key takeaways'), renderMarkdown(s.takeaways)))
  }
  if (s.readMore) {
    page.append(h('section', { id: 'read-more', class: 'block' }, h('h2', null, '📚 Read more'), renderMarkdown(s.readMore)))
  }
  if (s.kind !== 'appendix' && s.kind !== 'guide') {
    page.append(
      h(
        'section',
        { id: 'sandbox', class: 'block' },
        h('details', null, h('summary', null, h('h2', null, '🧪 Sandbox — experiment freely')), sandboxWidget(ctx, { id: s.slug })),
      ),
    )
  }
  page.append(
    h(
      'nav',
      { class: 'pager' },
      prev ? h('a', { class: 'btn', href: `#/s/${prev.slug}` }, '← ', prev.title) : h('span'),
      next ? h('a', { class: 'btn primary', href: `#/s/${next.slug}` }, next.title, ' →') : h('a', { class: 'btn', href: '#/' }, 'Back to overview'),
    ),
  )
  return page
}

function toc(s: Section) {
  const items: [string, string][] = [['learn', 'Learn']]
  if (s.quiz.length) items.push(['quiz', `Quiz (${s.quiz.length})`])
  if (s.exercises.length) items.push(['practice', `${s.kind === 'project' ? 'Tasks' : 'Exercises'} (${s.exercises.length})`])
  if (s.takeaways) items.push(['takeaways', 'Takeaways'])
  return h(
    'div',
    { class: 'toc' },
    items.map(([id, text]) => h('button', { class: 'chip', onclick: () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }, text)),
  )
}
