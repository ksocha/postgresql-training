// CodeMirror SQL editor as a React component, plus static syntax-highlighted SQL.
import { PostgreSQL, sql } from '@codemirror/lang-sql'
import { syntaxHighlighting } from '@codemirror/language'
import { Prec } from '@codemirror/state'
import { keymap, placeholder as cmPlaceholder } from '@codemirror/view'
import { classHighlighter, highlightCode } from '@lezer/highlight'
import { basicSetup, EditorView } from 'codemirror'
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import { BOOKSTORE_SCHEMA } from '../schema-info'
import { cx } from './ui'

const schema = Object.fromEntries(Object.entries(BOOKSTORE_SCHEMA).map(([t, cols]) => [t, cols.map((c) => c.name)]))
const sqlLang = sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true })

export interface SqlEditorHandle {
  getValue(): string
  setValue(v: string): void
  focus(): void
}

interface Props {
  initialValue: string
  onRun?: () => void
  onCheck?: () => void
  onChange?: (value: string) => void
  minLines?: number
  placeholder?: string
  className?: string
  ref?: Ref<SqlEditorHandle>
}

export function SqlEditor({ initialValue, onRun, onCheck, onChange, minLines = 3, placeholder, className, ref }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  // keep the latest callbacks without re-creating the editor
  const cb = useRef({ onRun, onCheck, onChange })
  cb.current = { onRun, onCheck, onChange }

  useEffect(() => {
    const keys = Prec.highest(
      keymap.of([
        { key: 'Mod-Enter', run: () => (cb.current.onRun?.(), true) },
        { key: 'Shift-Mod-Enter', run: () => ((cb.current.onCheck ?? cb.current.onRun)?.(), true) },
      ]),
    )
    const minHeight = `${minLines * 1.625 + 1.5}em`
    const v = new EditorView({
      doc: initialValue,
      parent: host.current!,
      extensions: [
        keys,
        basicSetup,
        sqlLang,
        syntaxHighlighting(classHighlighter),
        EditorView.lineWrapping,
        placeholder ? cmPlaceholder(placeholder) : [],
        EditorView.theme({ '.cm-scroller': { minHeight } }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) cb.current.onChange?.(u.state.doc.toString())
        }),
      ],
    })
    view.current = v
    return () => v.destroy()
    // the editor is created once; later value changes go through the handle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useImperativeHandle(ref, () => ({
    getValue: () => view.current?.state.doc.toString() ?? '',
    setValue: (text: string) => {
      const v = view.current
      if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text } })
    },
    focus: () => view.current?.focus(),
  }))

  return <div ref={host} className={cx('min-w-0', className)} />
}

/** Highlighted, read-only SQL (for syntax templates, solutions, quiz code). */
export function SqlCode({ code, className }: { code: string; className?: string }) {
  const parts = useMemo(() => {
    const out: { text: string; cls: string }[] = []
    highlightCode(
      code,
      sqlLang.language.parser.parse(code),
      classHighlighter,
      (text, cls) => out.push({ text, cls }),
      () => out.push({ text: '\n', cls: '' }),
    )
    return out
  }, [code])
  return (
    <pre
      className={cx(
        'sql-code overflow-x-auto rounded-xl bg-zinc-50 px-4 py-3 font-mono text-[13px] leading-relaxed text-zinc-800 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800',
        className,
      )}
    >
      <code>
        {parts.map((p, i) =>
          p.cls ? (
            <span key={i} className={p.cls}>
              {p.text}
            </span>
          ) : (
            p.text
          ),
        )}
      </code>
    </pre>
  )
}

/** Plain code block for non-SQL snippets (shell commands etc.). */
export function PlainCode({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-zinc-900 px-4 py-3 font-mono text-[13px] leading-relaxed text-zinc-100 ring-1 ring-zinc-800 dark:bg-zinc-900">
      <code>{code}</code>
    </pre>
  )
}
