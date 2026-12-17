// App shell: top bar, sidebar navigation, schema drawer and page routing.
import { ChevronDown, CircleCheck, Database, FileText, Menu, Moon, Network, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ConfirmProvider, useConfirm } from './components/ConfirmDialog'
import { SchemaExplorer } from './components/Schema'
import { cx, IconButton, ProgressRing } from './components/ui'
import { modules, sectionBySlug, sections } from './content'
import { sectionHref, useProgress, useRoute, useTheme, type Route } from './hooks'
import { CheatSheetPage } from './pages/CheatSheetPage'
import { HomePage } from './pages/HomePage'
import { SchemaPage } from './pages/SchemaPage'
import { SectionPage } from './pages/SectionPage'

export function App() {
  return (
    <ConfirmProvider>
      <Shell />
    </ConfirmProvider>
  )
}

function Shell() {
  const route = useRoute()
  const [navOpen, setNavOpen] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)
  const activeSlug = route.name === 'section' ? route.slug : undefined

  useEffect(() => {
    setNavOpen(false)
    setSchemaOpen(false)
    window.scrollTo(0, 0)
    document.title = titleFor(route)
  }, [route])

  return (
    <div className="min-h-screen">
      <TopBar onMenu={() => setNavOpen(true)} onSchema={() => setSchemaOpen(true)} />
      <div className="mx-auto flex max-w-[90rem]">
        {/* sidebar: static on large screens, a slide-over on small ones */}
        <div
          className={cx('fixed inset-0 z-30 bg-zinc-950/30 backdrop-blur-[1px] transition-opacity lg:hidden', navOpen ? 'opacity-100' : 'pointer-events-none opacity-0')}
          onClick={() => setNavOpen(false)}
        />
        <aside
          className={cx(
            'fixed inset-y-0 left-0 z-40 w-72 shrink-0 bg-white transition-transform lg:sticky lg:top-14 lg:z-0 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 lg:bg-transparent dark:bg-zinc-950 lg:dark:bg-transparent',
            navOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 lg:hidden dark:border-zinc-800">
            <Brand />
            <IconButton icon={X} label="Close menu" onClick={() => setNavOpen(false)} />
          </div>
          <Sidebar activeSlug={activeSlug} />
        </aside>

        <main className="min-w-0 flex-1 px-5 pt-8 pb-24 sm:px-8 lg:px-12 lg:pt-12">
          {route.name === 'section' ? (
            (() => {
              const s = sectionBySlug(route.slug)
              return s ? (
                <SectionPage key={s.slug} section={s} />
              ) : (
                <p className="text-zinc-500">
                  Section not found. <a className="text-blue-600 hover:underline" href="#/">Go to the overview</a>
                </p>
              )
            })()
          ) : route.name === 'schema' ? (
            <SchemaPage />
          ) : route.name === 'cheatsheet' ? (
            <CheatSheetPage />
          ) : (
            <HomePage />
          )}
        </main>
      </div>
      <SchemaDrawer open={schemaOpen} onClose={() => setSchemaOpen(false)} />
    </div>
  )
}

function titleFor(route: Route) {
  const app = 'PostgreSQL from scratch'
  if (route.name === 'section') {
    const s = sectionBySlug(route.slug)
    return s ? `${s.title} · ${app}` : app
  }
  if (route.name === 'schema') return `Schema · ${app}`
  if (route.name === 'cheatsheet') return `Cheat sheet · ${app}`
  return app
}

function Brand() {
  return (
    <a href="#/" className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
      <span className="flex size-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm dark:bg-blue-500">
        <Database className="size-4" strokeWidth={2.25} />
      </span>
      <span>PostgreSQL from scratch</span>
    </a>
  )
}

function TopBar({ onMenu, onSchema }: { onMenu: () => void; onSchema: () => void }) {
  const progress = useProgress()
  const { theme, toggle } = useTheme()
  const total = sections.reduce((a, s) => a + s.exercises.length, 0)
  const solved = sections.reduce((a, s) => a + progress.sectionStats(s).solved, 0)
  const pct = total ? (solved / total) * 100 : 0

  return (
    <header className="no-print sticky top-0 z-20 h-14 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-full max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <IconButton icon={Menu} label="Open menu" onClick={onMenu} className="lg:hidden" />
        <Brand />
        <div className="ml-6 hidden items-center gap-3 md:flex" title="Exercises solved">
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div className="h-full rounded-full bg-blue-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            {solved} / {total} exercises
          </span>
        </div>
        <span className="flex-1" />
        <nav className="flex items-center gap-1">
          <button
            type="button"
            onClick={onSchema}
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Network className="size-4" />
            <span className="hidden sm:inline">Schema</span>
          </button>
          <a
            href="#/cheatsheet"
            className="inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <FileText className="size-4" />
            <span className="hidden sm:inline">Cheat sheet</span>
          </a>
          <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} />
        </nav>
      </div>
    </header>
  )
}

function Sidebar({ activeSlug }: { activeSlug?: string }) {
  const progress = useProgress()
  const confirm = useConfirm()
  const activeModule = activeSlug ? sectionBySlug(activeSlug)?.moduleId : undefined
  const [open, setOpen] = useState<Set<number>>(() => new Set([activeModule ?? 1]))

  // reveal the module of the current section
  useEffect(() => {
    if (activeModule !== undefined) setOpen((o) => (o.has(activeModule) ? o : new Set(o).add(activeModule)))
  }, [activeModule])
  useEffect(() => {
    requestAnimationFrame(() => document.querySelector('aside nav a[aria-current="page"]')?.scrollIntoView({ block: 'nearest' }))
  }, [activeSlug])

  const toggle = (id: number) =>
    setOpen((o) => {
      const n = new Set(o)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <nav className="sidebar-scroll h-[calc(100%-3.5rem)] overflow-y-auto px-3 pt-4 pb-10 lg:h-full lg:pt-8">
      {modules.map((m) => {
        const isOpen = open.has(m.id)
        const done = m.sections.filter((s) => progress.sectionStats(s).done).length
        const [label, name] = splitModuleTitle(m.title)
        return (
          <div key={m.id} className="mb-1">
            <button
              type="button"
              onClick={() => toggle(m.id)}
              aria-expanded={isOpen}
              className="group flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <span className="min-w-0 flex-1">
                {label && <span className="block text-[11px] font-medium tracking-wide text-zinc-400 uppercase dark:text-zinc-500">{label}</span>}
                <span className="block text-[13.5px] leading-5 font-semibold text-zinc-800 dark:text-zinc-200">{name}</span>
              </span>
              {m.sections.length > 1 && (
                <span className="text-[11px] text-zinc-400 tabular-nums dark:text-zinc-500">
                  {done}/{m.sections.length}
                </span>
              )}
              <ChevronDown className={cx('size-4 text-zinc-400 transition-transform', !isOpen && '-rotate-90')} />
            </button>
            {isOpen && (
              <ul className="mt-0.5 mb-3 ml-3 border-l border-zinc-200 pl-2 dark:border-zinc-800">
                {m.sections.map((s) => {
                  const st = progress.sectionStats(s)
                  const active = s.slug === activeSlug
                  const total = st.ex + st.quiz
                  return (
                    <li key={s.slug}>
                      <a
                        href={sectionHref(s.slug)}
                        aria-current={active ? 'page' : undefined}
                        className={cx(
                          'flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] leading-5 transition-colors',
                          active
                            ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100',
                        )}
                      >
                        <span className="w-5 shrink-0 text-[12px] text-zinc-400 tabular-nums dark:text-zinc-500">{s.number}</span>
                        <span className="min-w-0 flex-1">{s.title}</span>
                        <span className="mt-0.5 shrink-0">
                          {st.done ? (
                            <CircleCheck className="size-4 text-emerald-500" />
                          ) : st.solved + st.answered > 0 ? (
                            <ProgressRing value={(st.solved + st.answered) / total} />
                          ) : null}
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
      <div className="mt-6 border-t border-zinc-200 px-2.5 pt-4 dark:border-zinc-800">
        <button
          type="button"
          className="cursor-pointer text-xs text-zinc-400 hover:text-rose-600 dark:text-zinc-500 dark:hover:text-rose-400"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset all progress?',
              message: 'This clears solved exercises, quiz answers and saved drafts. It cannot be undone.',
              confirmLabel: 'Reset everything',
              danger: true,
            })
            if (ok) progress.reset()
          }}
        >
          Reset progress
        </button>
      </div>
    </nav>
  )
}

/** "Module 2 — Summarising and combining data" → ["Module 2", "Summarising and combining data"] */
function splitModuleTitle(title: string): [string | null, string] {
  const m = title.match(/^(Module \d+)\s*[—-]\s*(.+)$/)
  return m ? [m[1], m[2]] : [null, title]
}

function SchemaDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (open) setMounted(true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      <div
        className={cx('fixed inset-0 z-40 bg-zinc-950/30 backdrop-blur-[1px] transition-opacity', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={onClose}
      />
      <aside
        aria-hidden={!open}
        className={cx(
          'fixed inset-y-0 right-0 z-50 flex w-[min(56rem,100vw)] flex-col bg-white transition-[translate,visibility] duration-300 dark:bg-zinc-950',
          open ? 'translate-x-0 shadow-2xl' : 'invisible translate-x-full',
        )}
      >
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200 px-5 dark:border-zinc-800">
          <Network className="size-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">Bookstore schema</h2>
          <span className="flex-1" />
          <a href="#/schema" onClick={onClose} className="text-[13px] text-blue-600 hover:underline dark:text-blue-400">
            Open as a page
          </a>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto p-5">{mounted && <SchemaExplorer />}</div>
      </aside>
    </>
  )
}
