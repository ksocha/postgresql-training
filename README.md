# PostgreSQL from scratch: an interactive course

A beginner-to-intermediate PostgreSQL course that runs entirely in your browser. Every section explains a topic with runnable examples, then checks your understanding with quizzes and exercises. A real PostgreSQL engine ([PGlite](https://pglite.dev), PostgreSQL compiled to WebAssembly) runs each query and verifies the answer.

## Run it

Requirements: Node.js 22.12 or newer.

```bash
npm install
npm run dev        # open the printed URL (usually http://localhost:5173)
```

Progress (solved exercises, quiz answers, your drafts) is stored in the browser's `localStorage`. Nothing is sent anywhere.

Other commands:

```bash
npm test           # verifies all course content against a real PostgreSQL (takes ~1–2 min)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## What's inside

- **6 modules: 28 lessons and 6 projects**, from `SELECT` to window functions, JSONB and triggers, plus an optional appendix on installing PostgreSQL locally.
- Each section contains an **introduction** with runnable examples, a **quiz** (some questions ask you to predict a query's output and then run it), **exercises** with hints and automatic checking (including *fix-the-bug* tasks), **key takeaways**, links to the official docs, and a **sandbox**.
- Each module ends with a **project**: a multi-step scenario that combines its topics.
- A **schema diagram** of the sample bookstore database (`#/schema`, or the *Schema* button) and a printable **cheat sheet** (`#/cheatsheet`).

## How exercises are checked

Every check starts **two fresh databases**: one runs your SQL, the other the reference solution. Then the results are compared:

| check kind | used for | compares |
|---|---|---|
| `result` | queries | the rows of the last statement that returns rows (unordered unless the task asks for an order) |
| `state` | DDL / DML | the output of check queries run after your SQL, e.g. table contents, columns, constraints, or "probe" statements that test what a constraint accepts or rejects |
| `error` | constraint demos | that your SQL fails (optionally with a specific SQLSTATE) |
| `plan` | indexes / EXPLAIN | the text of `EXPLAIN` for a given query (or for your own query, whose rows must also match) |

Queries that run longer than 8 seconds are stopped, and the database engine restarts automatically.

## Project layout

```
content/
  course.ts                 module order (lists section slugs)
  sections/<slug>/intro.md  the lesson text
  sections/<slug>/section.ts  title, quiz and exercises
  checks.ts                 reusable state-check helpers (columnsOf, probe, …)
  page-views.ts             the generated 100k-row table for Module 5
datasets/bookstore.sql      the sample database (generated, see below)
scripts/gen-bookstore.mjs   deterministic generator for bookstore.sql
src/                        the app (Vite + React + Tailwind CSS, icons from Lucide)
  engine/                   PGlite in a Web Worker, with a timeout watchdog
  checker.ts, compare.ts    exercise verification (framework-free, also used by the tests)
  components/               editor, exercises, quiz, sandbox, schema diagram, UI primitives
  pages/                    home, section, schema and cheat sheet pages
  App.tsx                   layout: top bar, sidebar, schema drawer, routing
tests/content.test.ts       content verification
```

## Adding or editing a section

1. Create `content/sections/<slug>/intro.md` and `content/sections/<slug>/section.ts`. Copy an existing section as a template.
2. Add the slug to a module in `content/course.ts`.
3. In `intro.md`:
   - ```` ```sql ```` blocks become **runnable** examples. Each run uses a fresh database with the section's dataset and setup. If an example is meant to fail, put the words `fails on purpose` in a comment inside it.
   - ```` ```sqlsyntax ```` blocks are highlighted but not runnable (syntax templates, psql commands).
   - End with `## Key takeaways` (a bullet list, collected into the cheat sheet) and `## Read more`.
4. In `section.ts`, export a `SectionDef`: `quiz` questions with exactly one correct option and a `why` for every option; `exercises` with a `solution`, at least one hint, known-`wrong` answers, and a `check`. Use `variant: 'fix'` with a broken `starter` for fix-the-bug exercises.
5. Run `npm test`. It runs every example, checks every quiz's predicted output, and makes sure each solution passes and each wrong answer fails.

## Regenerating the sample database

```bash
node scripts/gen-bookstore.mjs   # rewrites datasets/bookstore.sql (deterministic)
npm test                         # exercises and quizzes depend on the exact data
```

`src/schema-info.ts` describes the schema for the diagram, and a test checks that it matches the SQL file.

## Sources

The explanations follow the official [PostgreSQL documentation](https://www.postgresql.org/docs/current/) (Tutorial, SQL Language, and the command references), cross-checked with well-known tutorials. All examples, data and exercises were written for this course.
