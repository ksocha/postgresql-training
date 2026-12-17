// Entity-relationship diagram of the bookstore database, with live sample rows.
import { engine } from '../engine/client'
import { BOOKSTORE_SCHEMA } from '../schema-info'
import { clear, h } from './dom'
import { renderOutcome } from './results'

const POS: Record<string, [number, number]> = {
  authors: [20, 20],
  genres: [20, 200],
  books: [270, 20],
  order_items: [520, 20],
  reviews: [520, 230],
  orders: [770, 20],
  customers: [1020, 20],
  employees: [1020, 250],
}
const W = 210
const HEAD = 28
const ROW = 20

const NS = 'http://www.w3.org/2000/svg'
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, text?: string) {
  const el = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
  if (text !== undefined) el.textContent = text
  return el
}

const rowY = (table: string, col: string) => {
  const i = BOOKSTORE_SCHEMA[table].findIndex((c) => c.name === col)
  return POS[table][1] + HEAD + i * ROW + ROW / 2
}

export function schemaDiagram(onPick?: (table: string) => void): SVGSVGElement {
  const svg = s('svg', { viewBox: '0 0 1250 440', class: 'schema-svg', role: 'img', 'aria-label': 'Bookstore database diagram' })
  const lines = s('g', { class: 'fk-lines' })
  svg.append(lines)
  for (const [table, cols] of Object.entries(BOOKSTORE_SCHEMA)) {
    const [x, y] = POS[table]
    const g = s('g', { class: 'tbl', tabindex: 0 })
    g.append(
      s('rect', { x, y, width: W, height: HEAD + cols.length * ROW, rx: 8, class: 'tbl-box' }),
      s('rect', { x, y, width: W, height: HEAD, rx: 8, class: 'tbl-head' }),
      s('text', { x: x + 10, y: y + 19, class: 'tbl-name' }, table),
    )
    cols.forEach((c, i) => {
      const cy = y + HEAD + i * ROW + 14
      const mark = c.pk && c.fk ? '🔑↗' : c.pk ? '🔑' : c.fk ? '↗' : ''
      g.append(
        s('text', { x: x + 10, y: cy, class: 'col-name' + (c.pk ? ' pk' : '') }, `${mark ? mark + ' ' : ''}${c.name}`),
        s('text', { x: x + W - 10, y: cy, class: 'col-type', 'text-anchor': 'end' }, c.type + (c.nullable ? '?' : '')),
      )
      if (c.fk) {
        const [tt, tc] = c.fk.split('.')
        const y1 = rowY(table, c.name)
        const y2 = rowY(tt, tc)
        let d: string
        if (tt === table) {
          // self reference: loop on the right side
          d = `M${x + W},${y1} C${x + W + 40},${y1} ${x + W + 40},${y2} ${x + W},${y2}`
        } else {
          const [tx] = POS[tt]
          const fromRight = tx > x
          const x1 = fromRight ? x + W : x
          const x2 = fromRight ? tx : tx + W
          const mid = (x1 + x2) / 2
          d = `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`
        }
        lines.append(s('path', { d, class: 'fk' }))
      }
    })
    g.addEventListener('click', () => onPick?.(table))
    g.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && onPick?.(table))
    svg.append(g)
  }
  return svg
}

export function schemaPanel(compact = false): HTMLElement {
  const sample = h('div', { class: 'schema-sample' }, h('p', { class: 'muted' }, 'Click a table to see its first rows.'))
  const pick = async (table: string) => {
    clear(sample)
    sample.append(h('div', { class: 'running' }, `Loading ${table}…`))
    const e = engine()
    const hdl = await e.open('bookstore')
    const sql = `SELECT count(*) AS total_rows FROM ${table};\nSELECT * FROM ${table} LIMIT 10;`
    const o = await e.run(hdl, sql)
    await e.close(hdl)
    clear(sample)
    sample.append(h('h3', null, table), h('pre', { class: 'code static small' }, `SELECT * FROM ${table} LIMIT 10;`), renderOutcome(o, sql))
  }
  return h(
    'div',
    { class: 'schema-panel' + (compact ? ' compact' : '') },
    h(
      'p',
      { class: 'muted small' },
      '🔑 primary key · ↗ foreign key (the line shows which table it points to) · ',
      h('code', null, 'type?'),
      ' = column may be NULL',
    ),
    h('div', { class: 'schema-scroll' }, schemaDiagram(pick)),
    sample,
  )
}

export function schemaView(): HTMLElement {
  return h(
    'div',
    { class: 'schema-page' },
    h('h1', null, 'The bookstore database'),
    h(
      'p',
      { class: 'lead' },
      'Most exercises use this sample database of an online bookstore: books and their authors and genres, customers and their orders, the employees who handle them, and book reviews.',
    ),
    schemaPanel(),
  )
}
