// Learner progress, persisted in localStorage.
import type { Section } from './types'

const KEY = 'pg-course.progress.v1'

interface State {
  solved: Record<string, true>
  /** Exercises where the solution was revealed before solving. */
  peeked: Record<string, true>
  quiz: Record<string, number>
  drafts: Record<string, string>
  lastSection?: string
}

let state: State = load()
const listeners = new Set<() => void>()
/** Bumped on every change, so UI frameworks can detect updates (e.g. useSyncExternalStore). */
let version = 0

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { solved: {}, peeked: {}, quiz: {}, drafts: {}, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return { solved: {}, peeked: {}, quiz: {}, drafts: {} }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state))
}

function changed() {
  version++
  save()
  listeners.forEach((l) => l())
}

export const progress = {
  onChange(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
  get version() {
    return version
  },
  isSolved: (id: string) => !!state.solved[id],
  markSolved(id: string) {
    if (!state.solved[id]) {
      state.solved[id] = true
      changed()
    }
  },
  wasPeeked: (id: string) => !!state.peeked[id],
  markPeeked(id: string) {
    state.peeked[id] = true
    changed()
  },
  quizAnswer: (id: string): number | undefined => state.quiz[id],
  setQuizAnswer(id: string, idx: number) {
    state.quiz[id] = idx
    changed()
  },
  clearQuizAnswer(id: string) {
    delete state.quiz[id]
    changed()
  },
  draft: (id: string): string | undefined => state.drafts[id],
  setDraft(id: string, sql: string) {
    state.drafts[id] = sql
    save() // no re-render on every keystroke
  },
  clearDraft(id: string) {
    delete state.drafts[id]
    save()
  },
  get lastSection() {
    return state.lastSection
  },
  setLastSection(slug: string) {
    state.lastSection = slug
    save()
  },
  sectionStats(s: Section) {
    const ex = s.exercises.length
    const solved = s.exercises.filter((e) => state.solved[e.id]).length
    const quiz = s.quiz.length
    const answered = s.quiz.filter((q) => state.quiz[q.id] !== undefined).length
    return { ex, solved, quiz, answered, done: ex + quiz > 0 && solved === ex && answered === quiz }
  },
  reset() {
    state = { solved: {}, peeked: {}, quiz: {}, drafts: {} }
    changed()
  },
}
