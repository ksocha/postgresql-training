// Renders course markdown. Code blocks become React widgets: runnable examples, highlighted SQL, plain code.
import { Play, RotateCcw, X } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { engine } from '../engine/client'
import { inlineMd, RUNNABLE, renderWithPlaceholders, STATIC_SQL, type CodeBlock } from '../markdown'
import type { Dataset, RunOutcome } from '../types'
import { ResultView } from './ResultView'
import { PlainCode, SqlCode, SqlEditor, type SqlEditorHandle } from './SqlEditor'
import { Button, cx, IconButton, PROSE, Spinner } from './ui'

export interface DbContext {
  dataset: Dataset
  setup?: string
}

/** Runs SQL on a fresh copy of the database and keeps the latest outcome. */
export function useFreshRun(ctx: DbContext) {
  const [state, setState] = useState<{ outcome: RunOutcome; sql: string } | null>(null)
  const [running, setRunning] = useState(false)
  const run = async (sql: string) => {
    setRunning(true)
    setState(null)
    const e = engine()
    const h = await e.open(ctx.dataset, ctx.setup)
    try {
      setState({ outcome: await e.run(h, sql), sql })
    } finally {
      await e.close(h)
      setRunning(false)
    }
  }
  return { result: state, running, run, clear: () => setState(null) }
}

export function Markdown({ md, ctx, className }: { md: string; ctx?: DbContext; className?: string }) {
  const { html, blocks } = useMemo(() => renderWithPlaceholders(md), [md])
  const root = useRef<HTMLDivElement>(null)
  const [slots, setSlots] = useState<HTMLElement[]>([])

  useLayoutEffect(() => {
    setSlots(Array.from(root.current?.querySelectorAll<HTMLElement>('.code-slot') ?? []))
  }, [html])

  return (
    <>
      <div ref={root} className={cx(PROSE, className)} dangerouslySetInnerHTML={{ __html: html }} />
      {slots.map((slot) => {
        const b = blocks[Number(slot.dataset.code)]
        return b ? createPortal(<CodeBlockView block={b} ctx={ctx} />, slot, slot.dataset.code) : null
      })}
    </>
  )
}

function CodeBlockView({ block, ctx }: { block: CodeBlock; ctx?: DbContext }) {
  const node =
    block.lang === RUNNABLE && ctx ? (
      <Example code={block.text} ctx={ctx} />
    ) : block.lang === RUNNABLE || block.lang === STATIC_SQL ? (
      <SqlCode code={block.text} />
    ) : (
      <PlainCode code={block.text} />
    )
  // keep typography styles away from the widgets
  return <div className="not-prose my-6">{node}</div>
}

/** An editable example: every run uses a fresh copy of the database, so examples never affect each other. */
function Example({ code, ctx }: { code: string; ctx: DbContext }) {
  const editor = useRef<SqlEditorHandle>(null)
  const { result, running, run, clear } = useFreshRun(ctx)
  const go = () => run(editor.current?.getValue() ?? code)

  return (
    <div className="overflow-hidden rounded-xl bg-zinc-50/70 ring-1 ring-zinc-200 dark:bg-zinc-900/60 dark:ring-zinc-800">
      <div className="flex items-start">
        <SqlEditor ref={editor} initialValue={code} onRun={go} minLines={1} className="flex-1" />
        <div className="flex shrink-0 items-center gap-0.5 p-1.5">
          <IconButton
            icon={RotateCcw}
            label="Restore the original example"
            onClick={() => {
              editor.current?.setValue(code)
              clear()
            }}
          />
          <Button size="sm" variant="secondary" icon={Play} loading={running} onClick={go} title="Run (Ctrl/Cmd + Enter)">
            Run
          </Button>
        </div>
      </div>
      {(running || result) && (
        <div className="border-t border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
          {running ? (
            <Spinner label="Running…" />
          ) : (
            result && (
              <div className="relative">
                <IconButton icon={X} label="Hide result" onClick={clear} className="absolute -top-1 -right-1 z-[2] size-7" />
                <ResultView outcome={result.outcome} sql={result.sql} />
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}

/** Inline markdown, e.g. for quiz options. */
export function InlineMd({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => inlineMd(text), [text])
  return <span className={cx('prose-course', className)} dangerouslySetInnerHTML={{ __html: html }} />
}

