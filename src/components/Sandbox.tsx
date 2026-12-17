// Free-form playground: one persistent database per section, resettable.
import { DatabaseZap, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { engine } from '../engine/client'
import { useStoredString } from '../hooks'
import type { RunOutcome } from '../types'
import type { DbContext } from './Markdown'
import { ResultView } from './ResultView'
import { SqlEditor, type SqlEditorHandle } from './SqlEditor'
import { Button, Callout, cx, Spinner } from './ui'

export function Sandbox({ id, ctx }: { id: string; ctx: DbContext }) {
  const [initial, store] = useStoredString(`pg-course.sandbox.${id}`, 'SELECT * FROM books LIMIT 5;')
  const editor = useRef<SqlEditorHandle>(null)
  const handle = useRef<Promise<number> | null>(null)
  const [running, setRunning] = useState(false)
  const [modified, setModified] = useState(false)
  const [result, setResult] = useState<{ outcome: RunOutcome; sql: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // close the database when leaving the page
  useEffect(
    () => () => {
      handle.current?.then((h) => engine().close(h)).catch(() => {})
    },
    [],
  )

  const db = async () => {
    const e = engine()
    if (handle.current) {
      const h = await handle.current
      if (e.isAlive(h)) return h
    }
    handle.current = e.open(ctx.dataset, ctx.setup)
    return handle.current
  }

  const run = async () => {
    if (running) return
    setRunning(true)
    setNotice(null)
    setResult(null)
    const sql = editor.current?.getValue() ?? ''
    try {
      const outcome = await engine().run(await db(), sql)
      setResult({ outcome, sql })
      if (outcome.ok && /\b(create|alter|drop|insert|update|delete|truncate)\b/i.test(sql)) setModified(true)
    } finally {
      setRunning(false)
    }
  }

  const reset = async () => {
    const old = handle.current
    handle.current = null
    if (old) engine().close(await old)
    setModified(false)
    setResult(null)
    setNotice('Database reset to its original state.')
  }

  const aborted = result && !result.outcome.ok && /transaction is aborted/.test(result.outcome.error.message)

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl bg-zinc-50/70 ring-1 ring-zinc-200 focus-within:ring-2 focus-within:ring-blue-500/60 dark:bg-zinc-950/60 dark:ring-zinc-800">
        <SqlEditor ref={editor} initialValue={initial} onChange={store} onRun={run} minLines={5} />
        <div className="flex items-center gap-2 border-t border-zinc-200 bg-white px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <Button variant="primary" size="sm" icon={Play} loading={running} onClick={run} title="Run (Ctrl/Cmd + Enter)">
            Run
          </Button>
          <span className={cx('flex items-center gap-1.5 text-xs', modified ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400')}>
            <DatabaseZap className="size-3.5" />
            {modified ? 'Modified: your changes persist until you reset' : 'Fresh database'}
          </span>
          <span className="flex-1" />
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
            Reset database
          </Button>
        </div>
      </div>
      {running && <Spinner label="Running…" />}
      {notice && <Callout tone="success">{notice}</Callout>}
      {result && <ResultView outcome={result.outcome} sql={result.sql} />}
      {aborted && (
        <Callout tone="warning" title="The transaction is aborted">
          An earlier statement in your transaction failed. Run <code className="font-mono">ROLLBACK;</code> to continue, or reset the database.
        </Callout>
      )}
    </div>
  )
}
