// All "Key takeaways" in one printable page.
import { modules } from '../content'
import { h } from './dom'
import { renderMarkdown } from './markdown-view'

export function cheatsheetView(): HTMLElement {
  return h(
    'div',
    { class: 'cheatsheet' },
    h(
      'div',
      { class: 'cs-head' },
      h('h1', null, 'PostgreSQL cheat sheet'),
      h('button', { class: 'btn no-print', onclick: () => window.print() }, '🖨️ Print / save as PDF'),
    ),
    h('p', { class: 'lead' }, 'The key takeaways from every section, in one place.'),
    modules.map((m) => {
      const withNotes = m.sections.filter((s) => s.takeaways)
      if (!withNotes.length) return null
      return h(
        'section',
        { class: 'cs-module' },
        h('h2', null, m.title),
        withNotes.map((s) =>
          h(
            'div',
            { class: 'cs-section' },
            h('h3', null, h('a', { href: `#/s/${s.slug}` }, `${s.number}. ${s.title}`)),
            renderMarkdown(s.takeaways),
          ),
        ),
      )
    }),
  )
}
