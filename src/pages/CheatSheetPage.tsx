// All "Key takeaways" in one printable page.
import { Printer } from 'lucide-react'
import { Markdown } from '../components/Markdown'
import { Button } from '../components/ui'
import { modules } from '../content'
import { sectionHref } from '../hooks'

export function CheatSheetPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">Cheat sheet</h1>
          <p className="mt-3 text-[17px] text-zinc-500 dark:text-zinc-400">The key takeaways from every lesson, in one place.</p>
        </div>
        <Button icon={Printer} onClick={() => window.print()} className="no-print">
          Print or save as PDF
        </Button>
      </div>

      <div className="mt-10 space-y-12">
        {modules.map((m) => {
          const withNotes = m.sections.filter((s) => s.takeaways)
          if (!withNotes.length) return null
          return (
            <section key={m.id}>
              <h2 className="mb-4 border-b border-zinc-200 pb-2 text-lg font-semibold text-zinc-900 dark:border-zinc-800 dark:text-zinc-50">
                {m.title.replace(/\s*[—-]\s*/, ': ')}
              </h2>
              <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                {withNotes.map((s) => (
                  <div key={s.slug} className="break-inside-avoid">
                    <h3 className="text-[14.5px] font-semibold">
                      <a href={sectionHref(s.slug)} className="text-zinc-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400">
                        <span className="mr-1.5 text-zinc-400 tabular-nums">{s.number}</span>
                        {s.title}
                      </a>
                    </h3>
                    <Markdown md={s.takeaways} className="text-[13.5px] prose-ul:mt-2 prose-li:my-0.5" />
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
