// The only place the app touches localStorage.
//
// Browsers may refuse storage: a sandboxed iframe, a privacy mode, a full quota, or no `window` at all
// (tests running in Node). Reads then return the fallback and writes are dropped, so the app keeps
// working and simply doesn't remember things between visits.

export interface KeyValueStore {
  get(key: string): string | null
  set(key: string, value: string): void
  /** Parses the stored JSON; returns `fallback` if the key is missing or holds invalid JSON. */
  getJSON<T>(key: string, fallback: T): T
  setJSON(key: string, value: unknown): void
}

function createStore(): KeyValueStore {
  // Resolved on every call: merely reading `window.localStorage` can throw (e.g. in a sandboxed frame).
  const storage = (): Storage | null => {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  const store: KeyValueStore = {
    get(key) {
      try {
        return storage()?.getItem(key) ?? null
      } catch {
        return null
      }
    },
    set(key, value) {
      try {
        storage()?.setItem(key, value)
      } catch {
        /* storage unavailable or full: the value lasts only for this visit */
      }
    },
    getJSON(key, fallback) {
      const raw = store.get(key)
      if (raw === null) return fallback
      try {
        return JSON.parse(raw)
      } catch {
        return fallback
      }
    },
    setJSON(key, value) {
      store.set(key, JSON.stringify(value))
    },
  }
  return store
}

/** Kept across visits. */
export const local = createStore()
