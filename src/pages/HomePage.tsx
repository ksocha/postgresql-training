// Course overview.
import { ArrowRight, BookOpen, Brain, CircleCheck, Hammer, PenLine, type LucideIcon } from 'lucide-react'
import { ProgressRing } from '../components/ui'
import { modules, sectionBySlug, sections } from '../content'
import { sectionHref, useProgress } from '../hooks'

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: BookOpen, title: 'Learn', text: 'Short explanations with examples you can edit and run.' },
  { icon: Brain, title: 'Quiz', text: 'Quick questions to check that the idea really clicked.' },
  { icon: PenLine, title: 'Practice', text: 'Write queries and get them checked against the expected result.' },
  { icon: Hammer, title: 'Projects', text: 'Each module ends with a realistic, multi-step project.' },
]

export function HomePage() {
  const progress = useProgress()
  const last = progress.lastSection ? sectionBySlug(progress.lastSection) : undefined
  const target = last ?? sections.find((s) => !progress.sectionStats(s).done) ?? sections[0]

  return (
    <div className="mx-auto max-w-4xl">
      <section className="pt-4 pb-12">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20">
          Real PostgreSQL, running in your browser
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">Learn PostgreSQL from scratch</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          A hands-on course in short, digestible lessons. Every query you write runs on a real PostgreSQL engine and is checked automatically.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href={sectionHref(target.slug)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-[15px] font-medium text-white shadow-sm transition-colors hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {last ? `Continue: ${target.title}` : 'Start the course'}
            <ArrowRight className="size-4" />
          </a>
          <a href="#/schema" className="inline-flex h-11 items-center rounded-xl px-4 text-[15px] font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900">
            Explore the sample database
          </a>
        </div>
      </section>

      <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl p-5 ring-1 ring-zinc-200 dark:ring-zinc-800">
            <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Icon className="size-[18px]" />
            </span>
            <div className="mt-4 text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">{title}</div>
            <p className="mt-1 text-[13.5px] leading-6 text-zinc-500 dark:text-zinc-400">{text}</p>
          </div>
        ))}
      </section>

      <section className="space-y-10">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Course outline</h2>
        {modules.map((m) => {
          const done = m.sections.filter((s) => progress.sectionStats(s).done).length
          return (
            <div key={m.id}>
              <div className="mb-3 flex items-end justify-between gap-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">{m.title.replace(/\s*[—-]\s*/, ': ')}</h3>
                  <p className="mt-0.5 text-[13.5px] text-zinc-500 dark:text-zinc-400">{m.description}</p>
                </div>
                {m.sections.length > 1 && (
                  <span className="shrink-0 text-xs text-zinc-400 tabular-nums">
                    {done}/{m.sections.length} done
                  </span>
                )}
              </div>
              <ol className="divide-y divide-zinc-100 overflow-hidden rounded-2xl ring-1 ring-zinc-200 dark:divide-zinc-800/70 dark:ring-zinc-800">
                {m.sections.map((s) => {
                  const st = progress.sectionStats(s)
                  const total = st.ex + st.quiz
                  return (
                    <li key={s.slug}>
                      <a href={sectionHref(s.slug)} className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                        <span className="w-6 shrink-0 text-[13px] text-zinc-400 tabular-nums">{s.number}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14.5px] font-medium text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">
                            {s.title}
                          </span>
                          <span className="block truncate text-[13px] text-zinc-500 dark:text-zinc-400">{s.summary}</span>
                        </span>
                        {st.done ? (
                          <CircleCheck className="size-5 shrink-0 text-emerald-500" />
                        ) : total > 0 && st.solved + st.answered > 0 ? (
                          <ProgressRing value={(st.solved + st.answered) / total} size={20} />
                        ) : (
                          <ArrowRight className="size-4 shrink-0 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-500 dark:text-zinc-700" />
                        )}
                      </a>
                    </li>
                  )
                })}
              </ol>
            </div>
          )
        })}
      </section>
    </div>
  )
}
