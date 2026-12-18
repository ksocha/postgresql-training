// React hooks around the app's small stores (progress, URL hash, theme).
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { progress } from './progress'
import { local } from './storage'

/** Re-renders the component whenever learner progress changes; returns the progress store. */
export function useProgress() {
  useSyncExternalStore(progress.onChange, () => progress.version)
  return progress
}

export type Route =
  | { name: 'home' }
  | { name: 'section'; slug: string }
  | { name: 'schema' }
  | { name: 'cheatsheet' }

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  if (path.startsWith('/s/')) return { name: 'section', slug: decodeURIComponent(path.slice(3)) }
  if (path === '/schema') return { name: 'schema' }
  if (path === '/cheatsheet') return { name: 'cheatsheet' }
  return { name: 'home' }
}

const subscribeHash = (fn: () => void) => {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash)
  return useMemo(() => parseHash(hash), [hash])
}

export const sectionHref = (slug: string) => `#/s/${slug}`

// ---------- theme ----------
const THEME_KEY = 'pg-course.theme'
type Theme = 'light' | 'dark'

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'))
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      local.set(THEME_KEY, next)
      return next
    })
  }, [])
  return { theme, toggle }
}

/** Persists a string in localStorage (used for sandbox SQL). */
export function useStoredString(key: string, initial: string) {
  const [value, setValue] = useState(() => local.get(key) ?? initial)
  const update = useCallback(
    (v: string) => {
      setValue(v)
      local.set(key, v)
    },
    [key],
  )
  return [value, update] as const
}
