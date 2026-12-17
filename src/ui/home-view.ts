// Course overview page.
import { modules, sectionBySlug, sections } from '../content'
import { progress } from '../progress'
import { h } from './dom'

export function homeView(): HTMLElement {
  const last = progress.lastSection ? sectionBySlug(progress.lastSection) : undefined
  const firstUndone = sections.find((s) => !progress.sectionStats(s).done)
  const target = last ?? firstUndone ?? sections[0]
  return h(
    'div',
    { class: 'home' },
    h(
      'section',
      { class: 'hero' },
      h('h1', null, 'Learn PostgreSQL from scratch'),
      h(
        'p',
        { class: 'lead' },
        'A hands-on course in short sections. Every query you write runs on a real PostgreSQL engine — right here in your browser — and gets checked automatically.',
      ),
      h('a', { class: 'btn primary big', href: `#/s/${target.slug}` }, last ? `Continue: ${target.title} →` : 'Start the course →'),
    ),
    h(
      'section',
      { class: 'how' },
      h('div', { class: 'how-item' }, h('b', null, '📖 Learn'), h('span', null, 'Short explanations with examples you can run and edit.')),
      h('div', { class: 'how-item' }, h('b', null, '🧠 Quiz'), h('span', null, 'Quick questions to check you really got the idea.')),
      h('div', { class: 'how-item' }, h('b', null, '✍️ Practice'), h('span', null, 'Write queries; they are verified against the expected result.')),
      h('div', { class: 'how-item' }, h('b', null, '🛠️ Projects'), h('span', null, 'Each module ends with a realistic multi-step project.')),
    ),
    modules.map((m) =>
      h(
        'section',
        { class: 'module-card' },
        h('h2', null, m.title),
        h('p', { class: 'muted' }, m.description),
        h(
          'ol',
          { class: 'module-list' },
          m.sections.map((s) => {
            const st = progress.sectionStats(s)
            return h(
              'li',
              { class: st.done ? 'done' : '' },
              h('a', { href: `#/s/${s.slug}` }, h('span', { class: 'num' }, s.number), h('span', { class: 'title' }, s.title)),
              h('span', { class: 'muted small' }, s.summary),
              st.ex > 0 && h('span', { class: 'pill' + (st.done ? ' good' : '') }, `${st.solved}/${st.ex}`),
            )
          }),
        ),
      ),
    ),
  )
}
