import type { SectionDef } from '../../../src/types'
import { PAGE_VIEWS } from '../../page-views'

const REPORT = `SELECT b.title,
       count(*) AS views,
       round(avg(p.duration_s), 1) AS avg_seconds
FROM page_views p
JOIN books b ON b.book_id = p.book_id
WHERE p.viewed_at >= '2024-12-24' AND p.viewed_at < '2024-12-31'
GROUP BY b.title
ORDER BY views DESC, b.title
LIMIT 5`

const INDEX = 'CREATE INDEX page_views_viewed_at_idx ON page_views (viewed_at);'
const VIEW = `CREATE VIEW trending_books AS\n${REPORT};`
const MATVIEW = `CREATE MATERIALIZED VIEW book_stats AS
SELECT book_id,
       count(*) AS views,
       round(avg(duration_s), 1) AS avg_seconds,
       max(viewed_at) AS last_viewed
FROM page_views
GROUP BY book_id;
CREATE UNIQUE INDEX book_stats_book_id_idx ON book_stats (book_id);`
const NEW_VIEWS = `INSERT INTO page_views (visitor_id, book_id, viewed_at, device, duration_s) VALUES
  (101, 15, '2025-01-01 09:15+00', 'mobile', 48),
  (102, 15, '2025-01-01 09:20+00', 'desktop', 310),
  (103, 7, '2025-01-01 10:02+00', 'tablet', 95);`

const STEP2 = PAGE_VIEWS
const STEP3 = [PAGE_VIEWS, INDEX].join('\n')
const STEP4 = [STEP3, VIEW].join('\n')
const STEP5 = [STEP4, MATVIEW, NEW_VIEWS].join('\n')

const kindOf = (name: string) => ({
  label: `what kind of object "${name}" is`,
  sql: `SELECT CASE relkind WHEN 'v' THEN 'view' WHEN 'm' THEN 'materialized view' WHEN 'r' THEN 'table' ELSE relkind::text END AS kind
        FROM pg_class WHERE relname = '${name}' AND relnamespace = 'public'::regnamespace`,
})
const bookStatsRows = { label: 'the rows of book_stats', sql: 'SELECT * FROM book_stats ORDER BY book_id', ordered: true }

export default {
  title: 'Project: Speed up the slow report',
  summary: 'Write a "trending books" report, index it, wrap it in a view and a materialized view, and fix a slow query.',
  kind: 'project',
  setup: PAGE_VIEWS,
  quiz: [],
  exercises: [
    {
      id: 'p5-report',
      title: '1. The trending report',
      setup: STEP2,
      prompt:
        'Write the report: the **5 most viewed books** in the week of **December 24–30, 2024** (inclusive). Columns: `title`, `views` (number of page views) and `avg_seconds` (the average `duration_s`, rounded to 1 decimal). Most views first; on a tie, order by title A→Z.',
      hints: [
        "Join `page_views p` with `books b`, filter `p.viewed_at >= '2024-12-24' AND p.viewed_at < '2024-12-31'`.",
        '`GROUP BY b.title`, then `ORDER BY views DESC, b.title LIMIT 5`.',
      ],
      solution: REPORT + ';',
      wrong: [
        REPORT.replace("'2024-12-31'", "'2024-12-30'") + ';',
        REPORT.replace('ORDER BY views DESC, b.title', 'ORDER BY views, b.title') + ';',
        REPORT.replace('round(avg(p.duration_s), 1)', 'round(avg(p.duration_s))') + ';',
      ],
      check: { kind: 'result', ordered: true },
      explanation: '`< \'2024-12-31\'` includes the whole of December 30th; `BETWEEN \'2024-12-24\' AND \'2024-12-30\'` would stop at midnight at the start of the 30th.',
    },
    {
      id: 'p5-index',
      title: '2. Make it fast',
      setup: STEP2,
      prompt:
        'Run `EXPLAIN` on your report: `page_views` is read with a Seq Scan, all 100,000 rows for one week of data. Create an index so that the report no longer does a **`Seq Scan on page_views`**.',
      hints: ['Which column makes the report selective? The date range.', '`CREATE INDEX … ON page_views (viewed_at);`'],
      solution: INDEX,
      wrong: ['CREATE INDEX ON page_views (book_id);', 'CREATE INDEX ON page_views (visitor_id, viewed_at);'],
      check: { kind: 'plan', query: REPORT, mustInclude: ['Index'], mustNotInclude: ['Seq Scan on page_views'] },
      explanation: 'The week is ~1,800 of 100,000 rows, so the planner switches to a Bitmap Index Scan on `viewed_at`. An index on `book_id` doesn’t help: every book has thousands of views.',
    },
    {
      id: 'p5-view',
      title: '3. One definition for every dashboard',
      setup: STEP3,
      prompt:
        'Three dashboards show the trending list. Save the report from task 1 as a **view** named **`trending_books`**, with the same columns, rows and order.',
      hints: ['`CREATE VIEW trending_books AS` followed by your query from task 1.'],
      solution: VIEW,
      wrong: [`CREATE TABLE trending_books AS\n${REPORT};`, VIEW.replace('LIMIT 5', 'LIMIT 10')],
      check: {
        kind: 'state',
        queries: [kindOf('trending_books'), { label: 'the rows of trending_books', sql: 'SELECT * FROM trending_books', ordered: true }],
      },
    },
    {
      id: 'p5-matview',
      title: '4. Pre-computed statistics',
      setup: STEP4,
      prompt:
        'Book pages show all-time statistics, and computing them over the whole table on every page load is wasteful. Create a **materialized view** `book_stats` with one row per book: `book_id`, `views` (count), `avg_seconds` (average `duration_s` rounded to 1 decimal) and `last_viewed` (the latest `viewed_at`).\n\nThen create a **unique index** on `book_stats (book_id)`: it speeds up lookups by book and is required for refreshing without blocking readers (next task).',
      hints: [
        '`CREATE MATERIALIZED VIEW book_stats AS SELECT book_id, count(*) AS views, … FROM page_views GROUP BY book_id;`',
        'Materialized views can have indexes: `CREATE UNIQUE INDEX ON book_stats (book_id);`',
      ],
      solution: MATVIEW,
      wrong: [
        MATVIEW.replace('CREATE UNIQUE INDEX book_stats_book_id_idx', 'CREATE INDEX book_stats_book_id_idx'),
        MATVIEW.replace('CREATE MATERIALIZED VIEW', 'CREATE VIEW').replace(/\nCREATE UNIQUE INDEX.*$/, ''),
        MATVIEW.replace('max(viewed_at)', 'min(viewed_at)'),
      ],
      check: {
        kind: 'state',
        queries: [
          kindOf('book_stats'),
          bookStatsRows,
          {
            label: 'the unique index on book_stats (book_id)',
            sql: "SELECT coalesce(bool_or(indexdef LIKE 'CREATE UNIQUE INDEX % (book_id)'), false) AS has_unique_index FROM pg_indexes WHERE tablename = 'book_stats'",
          },
        ],
      },
    },
    {
      id: 'p5-refresh',
      title: '5. Keep it fresh',
      setup: STEP5,
      prompt:
        'The new year has started and new page views are arriving, but `book_stats` still shows last year’s numbers. Refresh it **without blocking** the book pages that are reading it at the same time.\n\nTip: compare `SELECT * FROM book_stats WHERE book_id IN (7, 15);` before and after.',
      hints: ['A normal REFRESH locks out readers while it runs. There is a variant that doesn’t.', '`REFRESH MATERIALIZED VIEW CONCURRENTLY book_stats;`'],
      solution: 'REFRESH MATERIALIZED VIEW CONCURRENTLY book_stats;',
      wrong: ['SELECT * FROM book_stats;'],
      requires: [{ pattern: 'CONCURRENTLY', message: 'Use `REFRESH MATERIALIZED VIEW CONCURRENTLY` so that readers aren’t blocked.' }],
      check: { kind: 'state', queries: [bookStatsRows] },
      explanation: 'CONCURRENTLY computes the new result next to the old one and applies only the differences. That’s why it needs a unique index to match rows. It’s slower than a plain REFRESH, but readers never wait.',
    },
    {
      id: 'p5-fix-to-char',
      title: '6. One more slow query',
      variant: 'fix',
      setup: STEP3,
      prompt:
        'The app’s "Christmas Eve traffic by device" widget uses the query below. Even though `viewed_at` is indexed, it reads the whole table. Rewrite it so that it returns **the same result** and **uses the index**.',
      starter:
        "SELECT device, count(*) AS views\nFROM page_views\nWHERE to_char(viewed_at, 'YYYY-MM-DD') = '2024-12-24'\nGROUP BY device\nORDER BY device;",
      hints: [
        '`to_char(viewed_at, …)` has to be computed for every row, so the index on `viewed_at` can’t be used.',
        "Replace the condition with a range on the bare column: `viewed_at >= '2024-12-24' AND viewed_at < '2024-12-25'`.",
      ],
      solution:
        "SELECT device, count(*) AS views\nFROM page_views\nWHERE viewed_at >= '2024-12-24' AND viewed_at < '2024-12-25'\nGROUP BY device\nORDER BY device;",
      wrong: [
        "SELECT device, count(*) AS views FROM page_views WHERE viewed_at::date = '2024-12-24' GROUP BY device ORDER BY device;",
        "SELECT device, count(*) AS views FROM page_views WHERE viewed_at >= '2024-12-24' AND viewed_at < '2024-12-26' GROUP BY device ORDER BY device;",
      ],
      check: { kind: 'plan', mustInclude: ['Index'], mustNotInclude: ['Seq Scan'] },
    },
  ],
} satisfies SectionDef
