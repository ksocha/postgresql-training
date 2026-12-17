// CodeMirror-based SQL editor + static syntax highlighting.
import { basicSetup, EditorView } from 'codemirror'
import { PostgreSQL, sql } from '@codemirror/lang-sql'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { classHighlighter, highlightCode } from '@lezer/highlight'
import { syntaxHighlighting } from '@codemirror/language'
import { BOOKSTORE_SCHEMA } from '../schema-info'
import { h } from './dom'

const schema = Object.fromEntries(Object.entries(BOOKSTORE_SCHEMA).map(([t, cols]) => [t, cols.map((c) => c.name)]))
const sqlLang = sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true })

export interface EditorOptions {
  doc: string
  onRun?: () => void
  onCheck?: () => void
  onChange?: (doc: string) => void
  minHeight?: string
  readOnly?: boolean
}

export interface SqlEditor {
  view: EditorView
  get value(): string
  set value(v: string)
  focus(): void
}

export function createEditor(parent: HTMLElement, opts: EditorOptions): SqlEditor {
  const keys = Prec.highest(
    keymap.of([
      { key: 'Mod-Enter', run: () => (opts.onRun?.(), true) },
      { key: 'Shift-Mod-Enter', run: () => (opts.onCheck ? opts.onCheck() : opts.onRun?.(), true) },
    ]),
  )
  const view = new EditorView({
    doc: opts.doc,
    parent,
    extensions: [
      keys,
      basicSetup,
      sqlLang,
      syntaxHighlighting(classHighlighter),
      EditorView.lineWrapping,
      EditorView.editable.of(!opts.readOnly),
      EditorView.theme({
        '&': { minHeight: opts.minHeight ?? '4.5em' },
        '.cm-scroller': { minHeight: opts.minHeight ?? '4.5em' },
      }),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) opts.onChange?.(u.state.doc.toString())
      }),
    ],
  })
  return {
    view,
    get value() {
      return view.state.doc.toString()
    },
    set value(v: string) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } })
    },
    focus: () => view.focus(),
  }
}

/** Highlighted, non-editable SQL. */
export function highlightSql(code: string): HTMLElement {
  const pre = h('pre', { class: 'code static' })
  const codeEl = h('code')
  pre.append(codeEl)
  const tree = sqlLang.language.parser.parse(code)
  highlightCode(
    code,
    tree,
    classHighlighter,
    (text, classes) => codeEl.append(classes ? h('span', { class: classes }, text) : document.createTextNode(text)),
    () => codeEl.append('\n'),
  )
  return pre
}
