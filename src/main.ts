import './styles.css'
import { modules, sectionBySlug, sections } from './content'
import { engine } from './engine/client'
import { progress } from './progress'
import { cheatsheetView } from './ui/cheatsheet-view'
import { clear, h } from './ui/dom'
import { homeView } from './ui/home-view'
import { schemaPanel, schemaView } from './ui/schema-view'
import { sectionView } from './ui/section-view'

const app = document.getElementById('app')!

// ---------- layout ----------
const bar = h('div', { class: 'bar-fill' })
const barText = h('span', { class: 'bar-text' })
const nav = h('nav', { class: 'sidebar-nav' })
const view = h('main', { class: 'view', id: 'view' })
const drawerBody = h('div', { class: 'drawer-body' })
const drawer = h(
  'aside',
  { class: 'drawer', 'aria-hidden': 'true' },
  h(
    'div',
    { class: 'drawer-head' },
    h('b', null, 'Bookstore schema'),
    h('span', { class: 'spacer' }),
    h('a', { href: '#/schema', class: 'small', onclick: () => toggleDrawer(false) }, 'open full page'),
    h('button', { class: 'btn small', onclick: () => toggleDrawer(false) }, '✕'),
  ),
  drawerBody,
)

function toggleDrawer(open?: boolean) {
  const isOpen = open ?? !document.body.classList.contains('drawer-open')
  document.body.classList.toggle('drawer-open', isOpen)
  drawer.setAttribute('aria-hidden', String(!isOpen))
  if (isOpen && !drawerBody.childElementCount) drawerBody.append(schemaPanel(true))
}

app.append(
  h(
    'header',
    { class: 'topbar' },
    h('button', { class: 'btn ghost menu-toggle', onclick: () => document.body.classList.toggle('nav-open'), 'aria-label': 'Menu' }, '☰'),
    h('a', { class: 'brand', href: '#/' }, h('span', { class: 'logo' }, '🐘'), ' PostgreSQL from scratch'),
    h('div', { class: 'progress', title: 'Exercises solved' }, h('div', { class: 'bar' }, bar), barText),
    h('span', { class: 'spacer' }),
    h('button', { class: 'btn ghost', onclick: () => toggleDrawer() }, '🗺️ Schema'),
    h('a', { class: 'btn ghost', href: '#/cheatsheet' }, '📄 Cheat sheet'),
  ),
  h('aside', { class: 'sidebar' }, nav),
  view,
  drawer,
)

function renderNav(active?: string) {
  clear(nav)
  for (const m of modules) {
    nav.append(
      h('div', { class: 'nav-module' }, m.title),
      h(
        'ul',
        null,
        m.sections.map((s) => {
          const st = progress.sectionStats(s)
          return h(
            'li',
            null,
            h(
              'a',
              { href: `#/s/${s.slug}`, class: (s.slug === active ? 'active ' : '') + (st.done ? 'done' : '') },
              h('span', { class: 'num' }, s.number),
              h('span', { class: 'title' }, s.title),
              st.done ? h('span', { class: 'check' }, '✓') : st.solved > 0 ? h('span', { class: 'frac' }, `${st.solved}/${st.ex}`) : null,
            ),
          )
        }),
      ),
    )
  }
  nav.append(
    h(
      'div',
      { class: 'nav-footer' },
      h(
        'button',
        {
          class: 'link small',
          onclick: () => {
            if (confirm('Reset ALL progress (solved exercises, quiz answers and saved drafts)?')) {
              progress.reset()
              route()
            }
          },
        },
        'Reset progress',
      ),
    ),
  )
}

function renderProgress() {
  const total = sections.reduce((a, s) => a + s.exercises.length, 0)
  const solved = sections.reduce((a, s) => a + progress.sectionStats(s).solved, 0)
  const pct = total ? Math.round((solved / total) * 100) : 0
  bar.style.width = pct + '%'
  barText.textContent = `${solved}/${total} exercises`
}

// ---------- routing ----------
let currentSlug: string | undefined

function route() {
  const hash = location.hash.replace(/^#/, '') || '/'
  document.body.classList.remove('nav-open')
  clear(view)
  currentSlug = undefined
  if (hash.startsWith('/s/')) {
    const s = sectionBySlug(decodeURIComponent(hash.slice(3)))
    if (s) {
      currentSlug = s.slug
      view.append(sectionView(s))
      document.title = `${s.title} · PostgreSQL from scratch`
    } else view.append(h('p', null, 'Section not found. ', h('a', { href: '#/' }, 'Go home')))
  } else if (hash === '/schema') {
    view.append(schemaView())
    document.title = 'Schema · PostgreSQL from scratch'
  } else if (hash === '/cheatsheet') {
    view.append(cheatsheetView())
    document.title = 'Cheat sheet · PostgreSQL from scratch'
  } else {
    view.append(homeView())
    document.title = 'PostgreSQL from scratch'
  }
  renderNav(currentSlug)
  renderProgress()
  window.scrollTo(0, 0)
  nav.querySelector('a.active')?.scrollIntoView({ block: 'nearest' })
}

progress.onChange(() => {
  renderNav(currentSlug)
  renderProgress()
})
window.addEventListener('hashchange', route)
route()

// warm up the database engine in the background so the first "Run" is fast
engine().open('bookstore').then((hdl) => engine().close(hdl))
