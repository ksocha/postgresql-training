// Shows the outcome of running SQL: result tables, statement summaries, notices and errors.
import { CircleCheck, Info } from 'lucide-react'
import type { ResultSet, RunOutcome } from '../types'
import { cx } from './ui'

const MAX_ROWS = 200

export function ResultTable({ rs }: { rs: ResultSet }) {
  const shown = rs.rows.slice(0, MAX_ROWS)
  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-800">
      <div className="max-h-[26rem] overflow-auto">
        <table className="w-full border-collapse text-left font-mono text-[12.5px]">
          <thead className="sticky top-0 z-[1] bg-zinc-50 dark:bg-zinc-900">
            <tr>
              {rs.columns.map((c, i) => (
                <th key={i} className="border-b border-zinc-200 px-3 py-2 font-sans text-xs font-semibold whitespace-nowrap text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-zinc-950">
            {shown.map((r, i) => (
              <tr key={i} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/70 dark:border-zinc-800/60 dark:hover:bg-zinc-900/60">
                {r.map((v, j) => (
                  <td key={j} className={cx('px-3 py-1.5 align-top whitespace-pre', v === null ? 'text-zinc-400 italic dark:text-zinc-600' : 'text-zinc-800 dark:text-zinc-200')}>
                    {v === null ? 'NULL' : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        {rs.rows.length} row{rs.rows.length === 1 ? '' : 's'}
        {rs.rows.length > MAX_ROWS && ` · showing the first ${MAX_ROWS}`}
      </div>
    </div>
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

export function ResultView({ outcome, sql }: { outcome: RunOutcome; sql: string }) {
  if (!outcome.ok) {
    const e = outcome.error
    const loc = e.position ? locate(sql, e.position) : undefined
    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm ring-1 ring-rose-200 dark:bg-rose-500/10 dark:ring-rose-500/25">
          <div className="font-mono text-[13px] text-rose-800 dark:text-rose-200">
            <span className="font-semibold">ERROR:</span> {e.message}
          </div>
          {loc && (
            <pre className="mt-2 overflow-x-auto font-mono text-[12.5px] leading-snug text-rose-900/80 dark:text-rose-200/80">
              {`line ${loc.line}:\n${loc.excerpt}`}
            </pre>
          )}
          {(e.detail || e.hint) && (
            <div className="mt-2 space-y-1 text-[13px] text-rose-900 dark:text-rose-100">
              {e.detail && (
                <div>
                  <span className="font-medium">Detail:</span> {e.detail}
                </div>
              )}
              {e.hint && (
                <div>
                  <span className="font-medium">Hint:</span> {e.hint}
                </div>
              )}
            </div>
          )}
          {e.code && e.code.length === 5 && <div className="mt-2 text-xs text-rose-700/70 dark:text-rose-300/60">SQLSTATE {e.code}</div>}
        </div>
        <Notices notices={outcome.notices} />
      </div>
    )
  }

  const rowSets = outcome.results.filter((r) => r.columns.length > 0)
  const others = outcome.results.filter((r) => r.columns.length === 0)
  const affected = others.reduce((a, r) => a + r.affectedRows, 0)
  return (
    <div className="space-y-3">
      {others.length > 0 && (
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <CircleCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
          {others.length} statement{others.length === 1 ? '' : 's'} executed
          {affected > 0 && ` · ${affected} row${affected === 1 ? '' : 's'} affected`}
        </div>
      )}
      {/* the last result tables are usually the interesting ones */}
      {rowSets.slice(-4).map((rs, i) => (
        <ResultTable key={i} rs={rs} />
      ))}
      {outcome.results.length === 0 && <div className="text-sm text-zinc-500">Nothing to run.</div>}
      <Notices notices={outcome.notices} />
    </div>
  )
}

function Notices({ notices }: { notices: string[] }) {
  if (!notices.length) return null
  return (
    <div className="flex gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-[13px] text-zinc-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-zinc-800">
      <Info className="mt-0.5 size-4 shrink-0" />
      <div className="space-y-0.5 font-mono text-[12.5px]">
        {notices.map((n, i) => (
          <div key={i}>{n}</div>
        ))}
      </div>
    </div>
  )
}
