// Markdown helpers shared by the UI and the test suite (no DOM here).
import { Marked, type Tokens } from 'marked'

/** Code fence languages:
 *  ```sql        → runnable example (editable editor + Run button)
 *  ```sqlsyntax  → highlighted SQL that is not runnable (syntax templates, psql commands…)
 *  anything else → plain code block
 */
export const RUNNABLE = 'sql'
export const STATIC_SQL = 'sqlsyntax'

export interface CodeBlock {
  lang: string
  text: string
}

/** Renders markdown to HTML, replacing code blocks with placeholders `<div data-code="i">`. */
export function renderWithPlaceholders(md: string): { html: string; blocks: CodeBlock[] } {
  const blocks: CodeBlock[] = []
  const m = new Marked({ gfm: true })
  m.use({
    renderer: {
      code(token: Tokens.Code) {
        blocks.push({ lang: (token.lang ?? '').trim(), text: token.text.replace(/\n$/, '') })
        return `<div class="code-slot" data-code="${blocks.length - 1}"></div>`
      },
      link(token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens)
        const external = /^https?:/.test(token.href)
        return `<a href="${token.href}"${external ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`
      },
    },
  })
  return { html: m.parse(md, { async: false }) as string, blocks }
}

export function runnableExamples(md: string): string[] {
  return renderWithPlaceholders(md).blocks.filter((b) => b.lang === RUNNABLE).map((b) => b.text)
}

/** Inline markdown (for short strings like quiz options). */
export function inlineMd(s: string): string {
  return new Marked().parseInline(s, { async: false }) as string
}
