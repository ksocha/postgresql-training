// Renders the outcome of running SQL: result tables, row counts, notices and errors.
import type { ResultSet, RunOutcome } from '../types'
import { h } from './dom'

const MAX_ROWS = 200

export function renderTable(rs: ResultSet): HTMLElement {
  const shown = rs.rows.slice(0, MAX_ROWS)
  return h(
    'div',
    { class: 'result' },
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        null,
        h('thead', null, h('tr', null, rs.columns.map((c) => h('th', null, c)))),
        h(
          'tbody',
          null,
          shown.map((r) =>
            h('tr', null, r.map((v) => (v === null ? h('td', { class: 'null' }, 'NULL') : h('td', null, v)))),
          ),
        ),
      ),
    ),
    h(
      'div',
      { class: 'result-meta' },
      `${rs.rows.length} row${rs.rows.length === 1 ? '' : 's'}`,
      rs.rows.length > MAX_ROWS ? ` (showing the first ${MAX_ROWS})` : '',
    ),
  )
}

/** Turn a 1-based character offset into "line X, column Y" + a caret excerpt. */
export function locate(sql: string, position: number) {
  const before = sql.slice(0, position - 1)
  const line = before.split('\n').length
  const col = position - 1 - before.lastIndexOf('\n')
  const text = sql.split('\n')[line - 1] ?? ''
  return { line, col, excerpt: text + '\n' + ' '.repeat(Math.max(0, col - 1)) + '^' }
}

export function renderOutcome(outcome: RunOutcome, sql: string): HTMLElement {
  const wrap = h('div', { class: 'outcome' })
  if (!outcome.ok) {
    const e = outcome.error
    const loc = e.position ? locate(sql, e.position) : undefined
    wrap.append(
      h(
        'div',
        { class: 'sql-error' },
        h('div', { class: 'err-title' }, 'ERROR: ', e.message),
        loc && h('pre', { class: 'err-excerpt' }, `line ${loc.line}:\n${loc.excerpt}`),
        e.detail && h('div', null, h('b', null, 'Detail: '), e.detail),
        e.hint && h('div', null, h('b', null, 'Hint: '), e.hint),
        e.code && e.code.length === 5 && h('div', { class: 'err-code' }, 'SQLSTATE ', e.code),
      ),
    )
  } else {
    const rowSets = outcome.results.filter((r) => r.columns.length > 0)
    const others = outcome.results.length - rowSets.length
    if (others > 0) {
      const affected = outcome.results.filter((r) => r.columns.length === 0).reduce((a, r) => a + r.affectedRows, 0)
      wrap.append(
        h(
          'div',
          { class: 'ok-line' },
          `✓ ${others} statement${others === 1 ? '' : 's'} executed`,
          affected ? ` · ${affected} row${affected === 1 ? '' : 's'} affected` : '',
        ),
      )
    }
    // show up to 4 result tables (the last ones are usually the interesting ones)
    rowSets.slice(-4).forEach((rs) => wrap.append(renderTable(rs)))
    if (outcome.results.length === 0) wrap.append(h('div', { class: 'ok-line' }, 'Nothing to run.'))
  }
  if (outcome.notices.length) {
    wrap.append(h('div', { class: 'notices' }, outcome.notices.map((n) => h('div', null, n))))
  }
  return wrap
}
