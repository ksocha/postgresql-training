// Concept checks: multiple choice and "predict the output" questions.
import { Check, RotateCcw, X } from 'lucide-react'
import { useEffect } from 'react'
import { useProgress } from '../hooks'
import type { QuizQuestion } from '../types'
import { InlineMd, useFreshRun, type DbContext } from './Markdown'
import { ResultView } from './ResultView'
import { SqlCode } from './SqlEditor'
import { cx, Spinner } from './ui'

export function Quiz({ questions, ctx }: { questions: QuizQuestion[]; ctx: DbContext }) {
  return (
    <div className="space-y-5">
      {questions.map((q, i) => (
        <QuizCard key={q.id} q={q} index={i} total={questions.length} ctx={ctx} />
      ))}
    </div>
  )
}

function QuizCard({ q, index, total, ctx }: { q: QuizQuestion; index: number; total: number; ctx: DbContext }) {
  const progress = useProgress()
  const chosen = progress.quizAnswer(q.id)
  const answered = chosen !== undefined
  const right = answered && !!q.options[chosen]?.correct

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-zinc-200 sm:p-6 dark:bg-zinc-900/40 dark:ring-zinc-800">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-xs font-medium tracking-wide text-zinc-400 dark:text-zinc-500">
          Question {index + 1} of {total}
        </span>
        {answered && !right && (
          <button
            type="button"
            onClick={() => progress.clearQuizAnswer(q.id)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <RotateCcw className="size-3.5" /> Try again
          </button>
        )}
      </div>
      <div className="text-[15px] leading-7 font-medium text-zinc-900 dark:text-zinc-100">
        <InlineMd text={q.question} />
      </div>
      {q.code && <SqlCode code={q.code} className="mt-4" />}

      <div className="mt-4 space-y-2">
        {q.options.map((opt, i) => {
          const isChosen = i === chosen
          const state = !answered ? 'idle' : opt.correct ? 'correct' : isChosen ? 'wrong' : 'dim'
          return (
            <div key={i}>
              <button
                type="button"
                disabled={answered}
                onClick={() => progress.setQuizAnswer(q.id, i)}
                className={cx(
                  'flex w-full items-start gap-3 rounded-xl px-3.5 py-2.5 text-left text-[14.5px] leading-6 ring-1 transition-colors',
                  state === 'idle' && 'cursor-pointer ring-zinc-200 hover:bg-zinc-50 hover:ring-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-800/60 dark:hover:ring-zinc-700',
                  state === 'correct' && 'bg-emerald-50 ring-emerald-300 dark:bg-emerald-500/10 dark:ring-emerald-500/40',
                  state === 'wrong' && 'bg-rose-50 ring-rose-300 dark:bg-rose-500/10 dark:ring-rose-500/40',
                  state === 'dim' && 'opacity-50 ring-zinc-200 dark:ring-zinc-800',
                )}
              >
                <span
                  className={cx(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                    state === 'correct' ? 'bg-emerald-600 text-white' : state === 'wrong' ? 'bg-rose-600 text-white' : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
                  )}
                >
                  {state === 'correct' ? <Check className="size-3" strokeWidth={3} /> : state === 'wrong' ? <X className="size-3" strokeWidth={3} /> : String.fromCharCode(65 + i)}
                </span>
                <InlineMd text={opt.text} className="min-w-0 flex-1 text-zinc-800 dark:text-zinc-200" />
              </button>
              {answered && (opt.correct || isChosen) && (
                <p className={cx('mt-1.5 mb-1 ml-11 text-[13.5px] leading-6', opt.correct ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300')}>
                  <InlineMd text={opt.why} />
                </p>
              )}
            </div>
          )
        })}
      </div>

      {answered && !right && (
        <p className="mt-3 text-[13px] text-zinc-500 dark:text-zinc-400">Not quite. Read the explanations above, then try again.</p>
      )}
      {answered && q.runCode && q.code && <ActualOutput code={q.code} ctx={ctx} />}
    </div>
  )
}

/** For "predict the output" questions: run the code and show what PostgreSQL really returns. */
function ActualOutput({ code, ctx }: { code: string; ctx: DbContext }) {
  const { result, running, run } = useFreshRun(ctx)
  useEffect(() => {
    run(code)
    // run once when the answer is revealed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])
  return (
    <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
      <div className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">What PostgreSQL actually returns</div>
      {running && <Spinner label="Running…" />}
      {result && <ResultView outcome={result.outcome} sql={result.sql} />}
    </div>
  )
}
