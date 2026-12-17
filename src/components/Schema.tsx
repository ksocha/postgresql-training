// Entity-relationship diagram of the bookstore database, with live sample rows.
import { KeyRound, Link2, MousePointerClick } from 'lucide-react'
import { useState } from 'react'
import { BOOKSTORE_SCHEMA } from '../schema-info'
import { useFreshRun } from './Markdown'
import { ResultView } from './ResultView'
import { SqlCode } from './SqlEditor'
import { cx, Spinner } from './ui'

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
const HEAD = 30
const ROW = 20

const rowY = (table: string, col: string) => {
  const i = BOOKSTORE_SCHEMA[table].findIndex((c) => c.name === col)
  return POS[table][1] + HEAD + i * ROW + ROW / 2 + 2
}

function fkPath(table: string, col: string, target: string) {
  const [tt, tc] = target.split('.')
  const [x] = POS[table]
  const y1 = rowY(table, col)
  const y2 = rowY(tt, tc)
  if (tt === table) return `M${x + W},${y1} C${x + W + 40},${y1} ${x + W + 40},${y2} ${x + W},${y2}`
  const [tx] = POS[tt]
  const fromRight = tx > x
  const x1 = fromRight ? x + W : x
  const x2 = fromRight ? tx : tx + W
  const mid = (x1 + x2) / 2
  return `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`
}

export function SchemaDiagram({ selected, onPick }: { selected?: string; onPick?: (table: string) => void }) {
  const [hover, setHover] = useState<string | null>(null)
  const focus = hover ?? selected
  return (
    <svg viewBox="0 0 1290 450" className="h-auto w-full min-w-[760px] font-sans select-none" role="img" aria-label="Bookstore database diagram">
      <g fill="none" strokeWidth={1.5}>
        {Object.entries(BOOKSTORE_SCHEMA).flatMap(([table, cols]) =>
          cols
            .filter((c) => c.fk)
            .map((c) => {
              const lit = focus && (focus === table || c.fk!.startsWith(focus + '.'))
              return (
                <path
                  key={table + c.name}
                  d={fkPath(table, c.name, c.fk!)}
                  className={cx('transition-colors', lit ? 'stroke-blue-500' : 'stroke-zinc-300 dark:stroke-zinc-700')}
                />
              )
            }),
        )}
      </g>
      {Object.entries(BOOKSTORE_SCHEMA).map(([table, cols]) => {
        const [x, y] = POS[table]
        const active = table === selected
        return (
          <g
            key={table}
            tabIndex={0}
            role="button"
            aria-label={`Show sample rows of ${table}`}
            className="cursor-pointer outline-none"
            onClick={() => onPick?.(table)}
            onKeyDown={(e) => e.key === 'Enter' && onPick?.(table)}
            onMouseEnter={() => setHover(table)}
            onMouseLeave={() => setHover(null)}
          >
            <rect
              x={x}
              y={y}
              width={W}
              height={HEAD + cols.length * ROW + 6}
              rx={10}
              className={cx(
                'fill-white transition-colors dark:fill-zinc-900',
                active ? 'stroke-blue-500' : focus === table ? 'stroke-zinc-400 dark:stroke-zinc-500' : 'stroke-zinc-200 dark:stroke-zinc-800',
              )}
              strokeWidth={active ? 2 : 1}
            />
            <path
              d={`M${x},${y + HEAD} V${y + 10} Q${x},${y} ${x + 10},${y} H${x + W - 10} Q${x + W},${y} ${x + W},${y + 10} V${y + HEAD} Z`}
              className={active ? 'fill-blue-50 dark:fill-blue-500/15' : 'fill-zinc-50 dark:fill-zinc-800/60'}
            />
            <text x={x + 12} y={y + 20} className="fill-zinc-900 text-[13px] font-semibold dark:fill-zinc-100">
              {table}
            </text>
            {cols.map((c, i) => {
              const cy = y + HEAD + i * ROW + 16
              return (
                <g key={c.name}>
                  {c.pk && <KeyRound x={x + 10} y={cy - 10} width={12} height={12} className="text-amber-500" />}
                  {c.fk && <Link2 x={x + (c.pk ? 24 : 10)} y={cy - 10} width={12} height={12} className="text-blue-500" />}
                  <text
                    x={x + 10 + (c.pk ? 14 : 0) + (c.fk ? 14 : 0) + (c.pk || c.fk ? 2 : 0)}
                    y={cy}
                    className={cx('text-[12px]', c.pk ? 'fill-zinc-900 font-semibold dark:fill-zinc-100' : 'fill-zinc-700 dark:fill-zinc-300')}
                  >
                    {c.name}
                  </text>
                  <text x={x + W - 12} y={cy} textAnchor="end" className="fill-zinc-400 font-mono text-[11px] dark:fill-zinc-500">
                    {c.type + (c.nullable ? '?' : '')}
                  </text>
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

export function SchemaExplorer() {
  const [table, setTable] = useState<string | undefined>()
  const { result, running, run } = useFreshRun({ dataset: 'bookstore' })
  const pick = (t: string) => {
    setTable(t)
    run(`SELECT count(*) AS total_rows FROM ${t};\nSELECT * FROM ${t} LIMIT 10;`)
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-zinc-500 dark:text-zinc-400">
        <span className="flex items-center gap-1.5">
          <KeyRound className="size-3.5 text-amber-500" /> primary key
        </span>
        <span className="flex items-center gap-1.5">
          <Link2 className="size-3.5 text-blue-500" /> foreign key (the line shows the table it points to)
        </span>
        <span>
          <code className="font-mono text-xs">type?</code> column may be NULL
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-zinc-50/60 p-3 ring-1 ring-zinc-200 dark:bg-zinc-900/30 dark:ring-zinc-800">
        <SchemaDiagram selected={table} onPick={pick} />
      </div>
      {!table && (
        <p className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <MousePointerClick className="size-4" /> Click a table to see its first rows.
        </p>
      )}
      {table && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{table}</h3>
          <SqlCode code={`SELECT * FROM ${table} LIMIT 10;`} />
          {running && <Spinner label={`Loading ${table}…`} />}
          {result && <ResultView outcome={result.outcome} sql={result.sql} />}
        </div>
      )}
    </div>
  )
}
