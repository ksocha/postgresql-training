// Shared types for course content and the SQL engine.

/** Which seed database an exercise starts from. */
export type Dataset = 'bookstore' | 'empty'

/** How a learner's answer is verified. */
export type Check =
  /** Compare the rows returned by the last row-returning statement with the reference solution. */
  | {
      kind: 'result'
      ordered?: boolean
      /** With `ordered`: only these result columns (0-based) must be in the same order — rows tied on them may come in any order. */
      orderKeys?: number[]
      matchColumnNames?: boolean
    }
  /** Run the learner's SQL, then run each query on both databases and compare (for DDL / DML). */
  | { kind: 'state'; queries: { sql: string; label: string; ordered?: boolean }[] }
  /** The learner's SQL must fail (e.g. to see a constraint in action). */
  | { kind: 'error'; sqlstate?: string }
  /**
   * Run the learner's SQL, then EXPLAIN `query` and inspect the plan text.
   * Without `query`, the learner's own (last) statement is EXPLAINed and its rows must also match the reference.
   */
  | { kind: 'plan'; query?: string; mustInclude?: string[]; mustNotInclude?: string[] }

export interface Exercise {
  id: string
  title: string
  /** Markdown task description. */
  prompt: string
  /** 'fix' = the starter contains a broken query the learner must repair. */
  variant?: 'fix'
  /** Defaults to the section's dataset. */
  dataset?: Dataset
  /** Extra SQL run after the dataset is loaded (defaults to the section's setup). */
  setup?: string
  starter?: string
  hints: string[]
  solution: string
  /** Known-wrong answers. The test suite asserts each of them fails the check. */
  wrong?: string[]
  check: Check
  /** Textual requirements on the learner's SQL, e.g. "must use a JOIN". */
  requires?: { pattern: string; flags?: string; message: string }[]
  /** Shown after the exercise is solved. */
  explanation?: string
}

export interface QuizOption {
  text: string
  correct?: boolean
  /** Explanation shown after choosing this option. */
  why: string
}

export interface QuizQuestion {
  id: string
  question: string
  /** Optional SQL shown with the question. */
  code?: string
  /** After answering, run `code` and show the real output ("predict the output"). */
  runCode?: boolean
  /** Test-suite cross-check for runCode questions: what running `code` must produce. */
  verify?: { rows?: number; value?: string | null }
  options: QuizOption[]
}

export interface SectionDef {
  title: string
  /** One-line summary for menus and the home page. */
  summary: string
  kind?: 'lesson' | 'project' | 'appendix' | 'guide'
  dataset?: Dataset
  setup?: string
  quiz: QuizQuestion[]
  exercises: Exercise[]
}

export interface Section extends SectionDef {
  slug: string
  /** Markdown intro (everything before "## Key takeaways"). */
  intro: string
  takeaways: string
  readMore: string
  moduleId: number
  /** Human-readable number, e.g. "3" or "P1". */
  number: string
}

export interface Module {
  id: number
  title: string
  description: string
  sections: Section[]
}

// ---- engine ----

export interface ResultSet {
  columns: string[]
  types: number[]
  rows: (string | null)[][]
  affectedRows: number
}

export interface SqlError {
  message: string
  code?: string
  position?: number
  detail?: string
  hint?: string
}

export type RunOutcome =
  | { ok: true; results: ResultSet[]; notices: string[] }
  | { ok: false; error: SqlError; notices: string[] }

export interface Engine {
  /** Opens a fresh database seeded with the dataset + setup. Returns a handle. */
  open(dataset: Dataset, setup?: string): Promise<number>
  run(handle: number, sql: string): Promise<RunOutcome>
  close(handle: number): Promise<void>
}
