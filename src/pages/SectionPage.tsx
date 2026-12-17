// A section: intro → quiz → exercises → takeaways → read more → sandbox, with an "On this page" rail.
import { ArrowLeft, ArrowRight, BookOpen, Brain, ChevronRight, FlaskConical, Hammer, Library, PenLine, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ExerciseSet } from '../components/Exercises'
import { Markdown } from '../components/Markdown'
import { Quiz } from '../components/Quiz'
import { Sandbox } from '../components/Sandbox'
import { cx, SectionHeading } from '../components/ui'
import { exerciseContext, modules, neighbours } from '../content'
import { sectionHref, useProgress } from '../hooks'
import type { Section } from '../types'

export function SectionPage({ section: s }: { section: Section }) {
  const progress = useProgress()
  useEffect(() => progress.setLastSection(s.slug), [progress, s.slug])

  const ctx = exerciseContext(s, {})
  const mod = modules[s.moduleId]
  const { prev, next } = neighbours(s.slug)
  const isProject = s.kind === 'project'
  const label = isProject ? 'Project' : s.kind === 'appendix' ? 'Appendix' : s.kind === 'guide' ? 'Start here' : `Lesson ${s.number}`
  const hasSandbox = s.kind !== 'appendix' && s.kind !== 'guide'

  const toc = useMemo(
    () =>
      [
    { id: 'learn', label: isProject ? 'Brief' : 'Learn' },
    s.quiz.length > 0 && { id: 'quiz', label: 'Quiz' },
    s.exercises.length > 0 && { id: 'practice', label: isProject ? 'Tasks' : 'Exercises' },
    s.takeaways && { id: 'takeaways', label: 'Key takeaways' },
    s.readMore && { id: 'read-more', label: 'Read more' },
        hasSandbox && { id: 'sandbox', label: 'Sandbox' },
      ].filter(Boolean) as { id: string; label: string }[],
    [s, isProject, hasSandbox],
  )

  return (
    <div className="flex gap-12">
      <article className="mx-auto w-full max-w-3xl min-w-0">
        {/* header */}
        <header className="mb-10">
          <div className="mb-3 flex items-center gap-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span>{mod.title.replace(/\s*[—-]\s*/, ': ')}</span>
            <ChevronRight className="size-3.5" />
            <span className="font-medium text-blue-600 dark:text-blue-400">{label}</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-[2.1rem] dark:text-zinc-50">{s.title}</h1>
          <p className="mt-3 text-[17px] leading-7 text-zinc-500 dark:text-zinc-400">{s.summary}</p>
          <SectionMeta section={s} />
        </header>

        <section id="learn" className="scroll-mt-24">
          <Markdown md={s.intro} ctx={ctx} className="text-[16px]" />
        </section>

        {s.quiz.length > 0 && (
          <section id="quiz" className="mt-16 scroll-mt-24">
            <SectionHeading icon={Brain} title="Check your understanding" description="Pick an answer. Each one comes with an explanation." />
            <Quiz questions={s.quiz} ctx={ctx} />
          </section>
        )}

        {s.exercises.length > 0 && (
          <section id="practice" className="mt-16 scroll-mt-24">
            <SectionHeading
              icon={isProject ? Hammer : PenLine}
              title={isProject ? 'Project tasks' : 'Practice'}
              description={
                <>
                  <b className="font-medium text-zinc-700 dark:text-zinc-300">Run</b> shows what your SQL returns.{' '}
                  <b className="font-medium text-zinc-700 dark:text-zinc-300">Check answer</b> compares it with the expected result on a fresh copy of the database.
                </>
              }
            />
            <ExerciseSet section={s} />
          </section>
        )}

        {s.takeaways && (
          <section id="takeaways" className="mt-16 scroll-mt-24">
            <div className="rounded-2xl bg-blue-50/60 p-6 ring-1 ring-blue-100 dark:bg-blue-500/5 dark:ring-blue-500/15">
              <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
                <Sparkles className="size-[18px] text-blue-600 dark:text-blue-400" />
                Key takeaways
              </h2>
              <Markdown md={s.takeaways} className="text-[15px] prose-li:marker:text-blue-400" />
            </div>
          </section>
        )}

        {s.readMore && (
          <section id="read-more" className="mt-12 scroll-mt-24">
            <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-zinc-900 dark:text-zinc-50">
              <Library className="size-[18px] text-zinc-400" />
              Read more
            </h2>
            <Markdown md={s.readMore} className="text-[15px]" />
          </section>
        )}

        {hasSandbox && (
          <section id="sandbox" className="mt-12 scroll-mt-24">
            <details className="group rounded-2xl ring-1 ring-zinc-200 open:bg-white dark:ring-zinc-800 dark:open:bg-zinc-900/40">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-900 [&::-webkit-details-marker]:hidden">
                <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  <FlaskConical className="size-[18px]" />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">Sandbox</span>
                  <span className="block text-[13px] text-zinc-500 dark:text-zinc-400">Experiment freely. Changes persist here until you reset.</span>
                </span>
                <ChevronRight className="size-4 text-zinc-400 transition-transform group-open:rotate-90" />
              </summary>
              <div className="px-5 pb-5">
                <Sandbox id={s.slug} ctx={ctx} />
              </div>
            </details>
          </section>
        )}

        {/* pager */}
        <nav className="mt-16 grid gap-3 border-t border-zinc-200 pt-8 sm:grid-cols-2 dark:border-zinc-800">
          {prev ? <PagerLink href={sectionHref(prev.slug)} dir="prev" title={prev.title} /> : <span />}
          {next ? (
            <PagerLink href={sectionHref(next.slug)} dir="next" title={next.title} />
          ) : (
            <PagerLink href="#/" dir="next" title="Back to the overview" />
          )}
        </nav>
      </article>

      <OnThisPage items={toc} />
    </div>
  )
}

function SectionMeta({ section: s }: { section: Section }) {
  const progress = useProgress()
  const st = progress.sectionStats(s)
  const items = [
    s.quiz.length > 0 && { icon: Brain, text: `${st.answered}/${s.quiz.length} questions` },
    s.exercises.length > 0 && { icon: PenLine, text: `${st.solved}/${s.exercises.length} ${s.kind === 'project' ? 'tasks' : 'exercises'}` },
  ].filter(Boolean) as { icon: typeof Brain; text: string }[]
  if (!items.length) return null
  return (
    <div className="mt-5 flex flex-wrap gap-4 text-[13px] text-zinc-500 dark:text-zinc-400">
      {items.map(({ icon: Icon, text }) => (
        <span key={text} className="flex items-center gap-1.5">
          <Icon className="size-4 text-zinc-400" />
          {text}
        </span>
      ))}
      {st.done && <span className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">Completed</span>}
    </div>
  )
}

function PagerLink({ href, dir, title }: { href: string; dir: 'prev' | 'next'; title: string }) {
  const next = dir === 'next'
  return (
    <a
      href={href}
      className={cx(
        'group flex flex-col gap-1 rounded-xl px-4 py-3 ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50 hover:ring-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-900 dark:hover:ring-zinc-700',
        next && 'items-end text-right sm:col-start-2',
      )}
    >
      <span className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
        {!next && <ArrowLeft className="size-3.5" />}
        {next ? 'Next' : 'Previous'}
        {next && <ArrowRight className="size-3.5" />}
      </span>
      <span className="text-[14.5px] font-medium text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400">{title}</span>
    </a>
  )
}

/** Sticky table of contents (wide screens) that highlights the part currently on screen. */
function OnThisPage({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id)
  useEffect(() => {
    const onScroll = () => {
      let current = items[0]?.id
      for (const { id } of items) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) current = id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [items])

  return (
    <aside className="sticky top-24 hidden h-fit w-48 shrink-0 xl:block">
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
        <BookOpen className="size-3.5" /> On this page
      </div>
      <ul className="space-y-0.5 border-l border-zinc-200 dark:border-zinc-800">
        {items.map(({ id, label }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
              className={cx(
                '-ml-px block w-full cursor-pointer border-l py-1 pl-3 text-left text-[13px] transition-colors',
                active === id
                  ? 'border-blue-500 font-medium text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100',
              )}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
