// Exercises: one at a time, with a step bar. Each card has an editor, Run / Check, hints and the solution.
import { ArrowLeft, ArrowRight, Bug, Check, CircleCheck, Copy, Eye, EyeOff, Lightbulb, Play, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { checkExercise, type Feedback } from '../checker'
import { exerciseContext } from '../content'
import { engine } from '../engine/client'
import { useProgress } from '../hooks'
import type { Exercise, RunOutcome, Section } from '../types'
import { useConfirm } from './ConfirmDialog'
import { Markdown } from './Markdown'
import { ResultView } from './ResultView'
import { SqlCode, SqlEditor, type SqlEditorHandle } from './SqlEditor'
import { Badge, Button, Callout, cx, IconButton, Kbd, MOD_KEY, Spinner } from './ui'

export function ExerciseSet({ section }: { section: Section }) {
  const progress = useProgress()
  const list = section.exercises
  const [active, setActive] = useState(() => Math.max(0, list.findIndex((e) => !progress.isSolved(e.id))))
  const solvedCount = list.filter((e) => progress.isSolved(e.id)).length
  const noun = section.kind === 'project' ? 'Task' : 'Exercise'

  return (
    <div>
      {/* step bar */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={`${noun}s`}>
          {list.map((ex, i) => {
            const solved = progress.isSolved(ex.id)
            const current = i === active
            return (
              <button
                key={ex.id}
                type="button"
                role="tab"
                aria-selected={current}
                title={`${noun} ${i + 1}: ${ex.title}${solved ? ' (solved)' : ''}`}
                onClick={() => setActive(i)}
                className={cx(
                  'flex size-8 cursor-pointer items-center justify-center rounded-full text-[13px] font-medium transition-all',
                  current && 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950',
                  solved
                    ? 'bg-emerald-500 text-white hover:bg-emerald-600 dark:bg-emerald-600'
                    : current
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700',
                )}
              >
                {solved ? <Check className="size-4" strokeWidth={2.75} /> : i + 1}
              </button>
            )
          })}
        </div>
        <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
          {solvedCount} of {list.length} solved
        </span>
      </div>

      {list.map((ex, i) => (
        <div key={ex.id} hidden={i !== active}>
          <ExerciseCard
            ex={ex}
            label={`${noun} ${i + 1} of ${list.length}`}
            section={section}
            onPrev={i > 0 ? () => setActive(i - 1) : undefined}
            onNext={i < list.length - 1 ? () => setActive(i + 1) : undefined}
          />
        </div>
      ))}
    </div>
  )
}

interface CardProps {
  ex: Exercise
  label: string
  section: Section
  onPrev?: () => void
  onNext?: () => void
}

function ExerciseCard({ ex, label, section, onPrev, onNext }: CardProps) {
  const progress = useProgress()
  const confirm = useConfirm()
  const ctx = exerciseContext(section, ex)
  const editor = useRef<SqlEditorHandle>(null)
  const [busy, setBusy] = useState<'run' | 'check' | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [output, setOutput] = useState<{ outcome: RunOutcome; sql: string } | null>(null)
  const [hints, setHints] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const solved = progress.isSolved(ex.id)
  const peeked = progress.wasPeeked(ex.id)

  const sqlNow = () => editor.current?.getValue() ?? ''

  const run = async () => {
    if (busy) return
    setBusy('run')
    setFeedback(null)
    setOutput(null)
    const sql = sqlNow()
    const e = engine()
    const h = await e.open(ctx.dataset, ctx.setup)
    try {
      setOutput({ outcome: await e.run(h, sql), sql })
    } finally {
      await e.close(h)
      setBusy(null)
    }
  }

  const check = async () => {
    if (busy) return
    setBusy('check')
    setFeedback(null)
    setOutput(null)
    const sql = sqlNow()
    try {
      const fb = await checkExercise(engine(), ex, ctx, sql)
      setFeedback(fb)
      if (fb.outcome) setOutput({ outcome: fb.outcome, sql })
      if (fb.ok) progress.markSolved(ex.id)
    } finally {
      setBusy(null)
    }
  }

  const toggleSolution = async () => {
    if (showSolution) return setShowSolution(false)
    if (!solved) {
      const ok = await confirm({
        title: 'Reveal the solution?',
        message: 'Try the hints first: working through a problem is how it sticks. You can still solve the exercise afterwards.',
        confirmLabel: 'Show solution',
      })
      if (!ok) return
      progress.markPeeked(ex.id)
    }
    setShowSolution(true)
  }

  const reset = async () => {
    const ok = await confirm({
      title: 'Reset the editor?',
      message: 'This restores the starting code. Your current SQL will be lost.',
      confirmLabel: 'Reset',
      danger: true,
    })
    if (!ok) return
    editor.current?.setValue(ex.starter ?? '')
    progress.clearDraft(ex.id)
    setFeedback(null)
    setOutput(null)
  }

  return (
    <article id={`ex-${ex.id}`} className="scroll-mt-24 rounded-2xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900/40 dark:ring-zinc-800">
      {/* task */}
      <div className="px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium tracking-wide text-zinc-400 dark:text-zinc-500">{label}</span>
          {ex.variant === 'fix' && (
            <Badge tone="warning" icon={Bug}>
              Fix the bug
            </Badge>
          )}
          {solved && (
            <Badge tone="success" icon={CircleCheck}>
              {peeked ? 'Solved with the solution' : 'Solved'}
            </Badge>
          )}
        </div>
        <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{ex.title}</h3>
        <Markdown md={ex.prompt} className="mt-2 text-[15px]" />
      </div>

      {/* editor + toolbar */}
      <div className="mx-5 mt-5 overflow-hidden rounded-xl bg-zinc-50/70 ring-1 ring-zinc-200 focus-within:ring-2 focus-within:ring-blue-500/60 sm:mx-6 dark:bg-zinc-950/60 dark:ring-zinc-800">
        <SqlEditor
          ref={editor}
          initialValue={progress.draft(ex.id) ?? ex.starter ?? ''}
          placeholder="Write your SQL here…"
          minLines={5}
          onRun={run}
          onCheck={check}
          onChange={(v) => progress.setDraft(ex.id, v)}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 bg-white px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/60">
          <Button variant="primary" size="sm" icon={Check} loading={busy === 'check'} disabled={!!busy} onClick={check} title="Check your answer (Ctrl/Cmd + Shift + Enter)">
            Check answer
          </Button>
          <Button variant="secondary" size="sm" icon={Play} loading={busy === 'run'} disabled={!!busy} onClick={run} title="Run without checking (Ctrl/Cmd + Enter)">
            Run
          </Button>
          <span className="hidden items-center gap-1 text-[11px] text-zinc-400 md:flex">
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>↵</Kbd> run
          </span>
          <span className="flex-1" />
          <Button
            variant="ghost"
            size="sm"
            icon={Lightbulb}
            disabled={hints >= ex.hints.length}
            onClick={() => setHints((n) => n + 1)}
            title="Show the next hint"
          >
            {hints >= ex.hints.length ? 'No more hints' : hints === 0 ? 'Get a hint' : 'Next hint'}
            {ex.hints.length > 0 && (
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {hints}/{ex.hints.length}
              </span>
            )}
          </Button>
          <IconButton icon={showSolution ? EyeOff : Eye} label={showSolution ? 'Hide solution' : 'Show solution'} active={showSolution} onClick={toggleSolution} />
          <IconButton icon={RotateCcw} label="Reset the editor" onClick={reset} />
        </div>
      </div>

      {/* feedback & helpers */}
      <div className="space-y-4 px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
        {busy === 'check' && <Spinner label="Checking your answer on a fresh database…" />}
        {busy === 'run' && <Spinner label="Running…" />}

        {feedback && (
          <Callout tone={feedback.ok ? 'success' : 'error'} title={feedback.title}>
            {feedback.message && <p className="leading-6">{feedback.message}</p>}
            {feedback.details && <pre className="mt-1 overflow-x-auto font-mono text-[12.5px] leading-snug whitespace-pre-wrap opacity-80">{feedback.details}</pre>}
          </Callout>
        )}

        {solved && ex.explanation && feedback?.ok && (
          <Callout tone="info" title="Good to know">
            <Markdown md={ex.explanation} className="text-sm" />
          </Callout>
        )}

        {hints > 0 && (
          <div className="space-y-2">
            {ex.hints.slice(0, hints).map((hint, i) => (
              <div key={i} className="flex gap-3 rounded-xl bg-amber-50/70 px-4 py-3 ring-1 ring-amber-200/70 dark:bg-amber-500/5 dark:ring-amber-500/20">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <Markdown md={hint} className="text-sm [&_p]:my-0" />
              </div>
            ))}
          </div>
        )}

        {showSolution && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">One possible solution</span>
              <Button variant="ghost" size="sm" icon={Copy} onClick={() => editor.current?.setValue(ex.solution)}>
                Copy into editor
              </Button>
            </div>
            <SqlCode code={ex.solution} />
          </div>
        )}

        {output && (
          <div>
            <div className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Your result</div>
            <ResultView outcome={output.outcome} sql={output.sql} />
          </div>
        )}

        {(onPrev || onNext) && (
          <div className="flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
            {onPrev ? (
              <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onPrev}>
                Previous
              </Button>
            ) : (
              <span />
            )}
            {onNext && (
              <Button variant={solved ? 'primary' : 'ghost'} size="sm" onClick={onNext}>
                {solved ? 'Next exercise' : 'Skip for now'}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
