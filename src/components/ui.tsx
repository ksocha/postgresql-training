// Small, shared UI building blocks.
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** The platform's shortcut modifier key, for keyboard hints. */
export const MOD_KEY = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Typography for rendered markdown (lesson text, prompts, hints). */
export const PROSE = cx(
  'prose-course prose prose-zinc dark:prose-invert max-w-none',
  'prose-headings:font-semibold prose-headings:tracking-tight prose-h2:mt-12 prose-h2:text-[1.35rem] prose-h3:text-lg',
  'prose-a:font-normal prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline dark:prose-a:text-blue-400',
  'prose-table:text-sm prose-th:font-medium prose-li:my-1 prose-p:leading-7',
)

type Variant = 'primary' | 'secondary' | 'ghost' | 'subtle'
type Size = 'sm' | 'md'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-blue-600 text-white shadow-sm hover:bg-blue-500 active:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:bg-blue-600/50',
  secondary:
    'bg-white text-zinc-800 ring-1 ring-zinc-200 shadow-xs hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700 dark:hover:bg-zinc-800',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100',
  subtle: 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700',
}
const SIZES: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-[13px]',
  md: 'h-9 gap-2 px-3.5 text-sm',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  loading?: boolean
}

export function Button({ variant = 'secondary', size = 'md', icon: Icon, loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" strokeWidth={2} /> : null}
      {children}
    </button>
  )
}

/** Square icon-only button; `label` is used for the tooltip and screen readers. */
export function IconButton({ icon: Icon, label, className, active, ...rest }: Omit<ButtonProps, 'icon' | 'children'> & { icon: LucideIcon; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors',
        'hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100',
        'focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        active && 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100',
        className,
      )}
      {...rest}
    >
      <Icon className="size-4" />
    </button>
  )
}

type Tone = 'success' | 'error' | 'warning' | 'info'
const TONES: Record<Tone, { box: string; icon: LucideIcon; iconCls: string }> = {
  success: { box: 'bg-emerald-50 text-emerald-950 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-500/25', icon: CircleCheck, iconCls: 'text-emerald-600 dark:text-emerald-400' },
  error: { box: 'bg-rose-50 text-rose-950 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-100 dark:ring-rose-500/25', icon: CircleAlert, iconCls: 'text-rose-600 dark:text-rose-400' },
  warning: { box: 'bg-amber-50 text-amber-950 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-100 dark:ring-amber-500/25', icon: TriangleAlert, iconCls: 'text-amber-600 dark:text-amber-400' },
  info: { box: 'bg-zinc-50 text-zinc-800 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800', icon: Info, iconCls: 'text-blue-600 dark:text-blue-400' },
}

export function Callout({ tone, title, icon, children, className }: { tone: Tone; title?: ReactNode; icon?: LucideIcon; children?: ReactNode; className?: string }) {
  const t = TONES[tone]
  const Icon = icon ?? t.icon
  return (
    <div className={cx('flex gap-3 rounded-xl px-4 py-3 text-sm ring-1', t.box, className)}>
      <Icon className={cx('mt-0.5 size-[18px] shrink-0', t.iconCls)} />
      <div className="min-w-0 flex-1 space-y-1.5">
        {title && <div className="font-medium">{title}</div>}
        {children}
      </div>
    </div>
  )
}

export function Badge({ children, tone = 'neutral', icon: Icon }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'accent'; icon?: LucideIcon }) {
  const tones = {
    neutral: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
    warning: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    accent: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  }
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  )
}

/** A small circular progress indicator (0..1). */
export function ProgressRing({ value, size = 16 }: { value: number; size?: number }) {
  const r = (size - 3) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={2} className="stroke-zinc-200 dark:stroke-zinc-700" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
        className="stroke-blue-500 transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-2 text-sm text-zinc-500">
      <LoaderCircle className="size-4 animate-spin" />
      {label}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1 font-sans text-[11px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
      {children}
    </kbd>
  )
}

/** Section heading inside a page, with an optional icon and description. */
export function SectionHeading({ icon: Icon, title, description, id }: { icon?: LucideIcon; title: string; description?: ReactNode; id?: string }) {
  return (
    <div id={id} className="mb-6 scroll-mt-24">
      <h2 className="flex items-center gap-2.5 text-[1.35rem] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Icon className="size-[18px]" />
          </span>
        )}
        {title}
      </h2>
      {description && <p className="mt-2 text-[15px] text-zinc-500 dark:text-zinc-400">{description}</p>}
    </div>
  )
}
