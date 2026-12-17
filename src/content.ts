// Loads all sections from content/sections/* and assembles modules.
import { MODULES } from '../content/course'
import type { Module, Section, SectionDef } from './types'

const defs = import.meta.glob<SectionDef>('../content/sections/*/section.ts', { eager: true, import: 'default' })
const intros = import.meta.glob<string>('../content/sections/*/intro.md', { eager: true, query: '?raw', import: 'default' })

const slugOf = (path: string) => path.split('/').at(-2)!

/** Splits intro.md into the main intro, "## Key takeaways" and "## Read more" parts. */
export function splitIntro(md: string) {
  const parts = { intro: md, takeaways: '', readMore: '' }
  const t = md.search(/^## Key takeaways\s*$/m)
  const r = md.search(/^## Read more\s*$/m)
  const cut = [t, r].filter((i) => i >= 0)
  if (cut.length) parts.intro = md.slice(0, Math.min(...cut))
  if (t >= 0) parts.takeaways = md.slice(t, r > t ? r : undefined).replace(/^## Key takeaways\s*$/m, '').trim()
  if (r >= 0) parts.readMore = md.slice(r, t > r ? t : undefined).replace(/^## Read more\s*$/m, '').trim()
  return parts
}

function build(): { modules: Module[]; sections: Section[] } {
  const bySlug = new Map<string, { def: SectionDef; md: string }>()
  for (const [path, def] of Object.entries(defs)) {
    const slug = slugOf(path)
    const md = intros[path.replace('section.ts', 'intro.md')]
    if (!md) throw new Error(`Missing intro.md for section ${slug}`)
    bySlug.set(slug, { def, md })
  }
  const modules: Module[] = []
  const sections: Section[] = []
  let lessonNo = 0
  let projectNo = 0
  MODULES.forEach((spec, moduleId) => {
    const mod: Module = { id: moduleId, title: spec.title, description: spec.description, sections: [] }
    for (const slug of spec.sections) {
      const entry = bySlug.get(slug)
      if (!entry) continue // section not written yet
      const { def, md } = entry
      const kind = def.kind ?? 'lesson'
      const number =
        kind === 'project' ? `P${++projectNo}` : kind === 'guide' ? '0' : kind === 'appendix' ? 'A' : String(++lessonNo)
      const s: Section = { ...def, slug, moduleId, number, ...splitIntro(md) }
      mod.sections.push(s)
      sections.push(s)
    }
    modules.push(mod)
  })
  return { modules, sections }
}

export const { modules, sections } = build()

export const sectionBySlug = (slug: string) => sections.find((s) => s.slug === slug)

export function neighbours(slug: string) {
  const i = sections.findIndex((s) => s.slug === slug)
  return { prev: sections[i - 1], next: sections[i + 1] }
}

export const exerciseContext = (s: Section, ex: { dataset?: Section['dataset']; setup?: string }) => ({
  dataset: ex.dataset ?? s.dataset ?? 'bookstore',
  setup: ex.setup ?? s.setup,
})
