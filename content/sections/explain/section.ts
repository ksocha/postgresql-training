import type { SectionDef } from '../../../src/types'
import { PAGE_VIEWS } from '../../page-views'

export default {
  title: 'Reading EXPLAIN and EXPLAIN ANALYZE',
  summary: 'See how PostgreSQL runs a query: plan nodes, costs, estimated vs actual rows, and a tuning workflow.',
  setup: PAGE_VIEWS,
  quiz: [
    {
      id: 'exp-q1',
      question: 'What is the **top** node of this plan (the first line of the EXPLAIN output)?',
      code: 'EXPLAIN\nSELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 10;',
      runCode: true,
      verify: { rows: 4 },
      options: [
        { text: '`Seq Scan`', why: 'The scan is the innermost node: it runs first but sits at the bottom of the tree.' },
        { text: '`Sort`', why: 'Sort feeds its rows into the node above it.' },
        { text: '`Limit`', correct: true, why: 'Right. Limit produces the final result, so it is the root of the tree; read the plan from the inside out.' },
      ],
    },
    {
      id: 'exp-q2',
      question: 'You run `EXPLAIN ANALYZE DELETE FROM page_views WHERE device = \'tablet\';` (no BEGIN/ROLLBACK). What happens to the data?',
      options: [
        { text: 'Nothing: EXPLAIN never changes data.', why: 'Plain `EXPLAIN` doesn’t, but `ANALYZE` executes the statement.' },
        { text: 'The tablet views are deleted.', correct: true, why: 'Yes. EXPLAIN ANALYZE really runs the DELETE. Wrap it in `BEGIN; … ROLLBACK;` to measure safely.' },
        { text: 'PostgreSQL asks for confirmation first.', why: 'There is no confirmation in SQL.' },
      ],
    },
    {
      id: 'exp-q3',
      question: 'A node shows `rows=12` (estimated) but `actual … rows=48000.00`. What is the most likely first step?',
      options: [
        { text: 'Run `ANALYZE` on the table so the planner gets fresh statistics.', correct: true, why: 'Correct: a large gap between estimated and actual rows usually means stale or missing statistics, and bad estimates lead to bad plans.' },
        { text: 'Add more indexes to every column.', why: 'Indexes don’t fix wrong estimates, and each one slows down writes.' },
        { text: 'Nothing. Estimates are always that far off.', why: 'Estimates are usually in the right ballpark. A 4000× difference is a red flag.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'exp-topn',
      title: 'Avoid the big sort',
      prompt:
        'The homepage shows the 10 most recent page views:\n\n```sqlsyntax\nSELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 10;\n```\n\nIts plan sorts all 100,000 rows to return just 10. Create an index so the plan has **no `Sort`** and **no `Seq Scan`**.',
      hints: ['An index stores values in sorted order, and it can also be read backwards.', '`CREATE INDEX ON page_views (viewed_at);`'],
      solution: 'CREATE INDEX page_views_viewed_at_idx ON page_views (viewed_at);',
      wrong: ['CREATE INDEX ON page_views (view_id, viewed_at);', 'CREATE INDEX ON page_views (visitor_id);'],
      check: {
        kind: 'plan',
        query: 'SELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 10',
        mustInclude: ['Index'],
        mustNotInclude: ['Sort', 'Seq Scan'],
      },
      explanation: 'The plan becomes `Limit → Index Scan Backward`: read the 10 newest index entries and stop. An ascending index works for `DESC` too.',
    },
    {
      id: 'exp-analyze-safely',
      title: 'Measure a DELETE without deleting',
      prompt:
        'Before running a cleanup job, the team wants to know how long this would take:\n\n```sqlsyntax\nDELETE FROM page_views WHERE device = \'mobile\' AND duration_s < 10;\n```\n\nRun it with **`EXPLAIN ANALYZE`** so you see the real execution time, but make sure that **no rows are actually deleted**.',
      hints: [
        'EXPLAIN ANALYZE really executes the statement, so you need a transaction you can undo.',
        "`BEGIN;\nEXPLAIN ANALYZE DELETE …;\nROLLBACK;`",
      ],
      solution: "BEGIN;\nEXPLAIN ANALYZE\nDELETE FROM page_views WHERE device = 'mobile' AND duration_s < 10;\nROLLBACK;",
      wrong: [
        "EXPLAIN ANALYZE DELETE FROM page_views WHERE device = 'mobile' AND duration_s < 10;",
        "BEGIN; EXPLAIN DELETE FROM page_views WHERE device = 'mobile' AND duration_s < 10; ROLLBACK;",
      ],
      requires: [
        { pattern: 'EXPLAIN\\s*(\\(\\s*)?ANALY[SZ]E', message: 'Use `EXPLAIN ANALYZE` to get real timings.' },
        { pattern: '\\bDELETE\\b', message: 'Measure the `DELETE` statement from the task.' },
        { pattern: '\\bROLLBACK\\b', message: 'Undo the delete with `ROLLBACK` at the end.' },
      ],
      check: { kind: 'state', queries: [{ label: 'the number of page views', sql: 'SELECT count(*) FROM page_views' }] },
    },
    {
      id: 'exp-fix-text-compare',
      title: 'A sneaky cast',
      variant: 'fix',
      setup: PAGE_VIEWS + '\nCREATE INDEX page_views_visitor_idx ON page_views (visitor_id);',
      prompt:
        'A developer copied a visitor id from a URL (as text) and wrote this query. There is an index on `visitor_id`, but the plan is a Seq Scan. Fix the query so that it returns the same rows **and** uses the index.',
      starter: "SELECT view_id, book_id, viewed_at\nFROM page_views\nWHERE visitor_id::text = '4242';",
      hints: [
        'The cast is applied to the **column**, so every row has to be converted before comparing.',
        "Compare the integer column with an integer: `WHERE visitor_id = 4242`",
      ],
      solution: 'SELECT view_id, book_id, viewed_at\nFROM page_views\nWHERE visitor_id = 4242;',
      wrong: ["SELECT view_id, book_id, viewed_at FROM page_views WHERE visitor_id::text LIKE '4242';"],
      check: { kind: 'plan', mustInclude: ['Index'], mustNotInclude: ['Seq Scan'] },
      explanation: "`WHERE visitor_id = '4242'` would work too: there the *literal* is converted to an integer once, and the column stays bare.",
    },
    {
      id: 'exp-join',
      title: 'Index a join',
      prompt:
        'This query lists the latest views of one visitor together with the book titles:\n\n```sqlsyntax\nSELECT p.viewed_at, b.title\nFROM page_views p\nJOIN books b ON b.book_id = p.book_id\nWHERE p.visitor_id = 77\nORDER BY p.viewed_at DESC;\n```\n\nRun `EXPLAIN` on it: which table is read with a Seq Scan, and is that a problem? Create an index so that **`page_views` is no longer read with a Seq Scan**.',
      hints: [
        '`Seq Scan on books` is fine (30 rows). `Seq Scan on page_views` reads 100,000 rows to find a handful.',
        'Index the column `page_views` is filtered on: `CREATE INDEX ON page_views (visitor_id);`',
      ],
      solution: 'CREATE INDEX page_views_visitor_idx ON page_views (visitor_id);',
      wrong: ['CREATE INDEX ON page_views (book_id);', 'CREATE INDEX ON books (title);'],
      check: {
        kind: 'plan',
        query:
          'SELECT p.viewed_at, b.title FROM page_views p JOIN books b ON b.book_id = p.book_id WHERE p.visitor_id = 77 ORDER BY p.viewed_at DESC',
        mustInclude: ['Index'],
        mustNotInclude: ['Seq Scan on page_views'],
      },
      explanation: 'An index on the join column `page_views.book_id` wouldn’t help much: each book has ~3,300 views. What makes this query selective is `visitor_id = 77`.',
    },
  ],
} satisfies SectionDef
