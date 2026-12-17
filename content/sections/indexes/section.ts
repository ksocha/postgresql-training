import type { SectionDef } from '../../../src/types'
import { PAGE_VIEWS } from '../../page-views'
import { probe } from '../../checks'

export default {
  title: 'Indexes',
  summary: 'Make lookups fast with B-tree indexes: multicolumn, unique, expression and partial indexes, and when they don’t help.',
  setup: PAGE_VIEWS,
  quiz: [
    {
      id: 'idx-q1',
      question: 'There is an index on `page_views (visitor_id, viewed_at)`. Which condition can **not** use it efficiently?',
      options: [
        { text: '`WHERE visitor_id = 7`', why: 'The leading column alone works fine.' },
        { text: '`WHERE visitor_id = 7 AND viewed_at > now() - interval \'1 day\'`', why: 'Both columns, in index order: ideal.' },
        { text: '`WHERE viewed_at > now() - interval \'1 day\'`', correct: true, why: 'Right. Without the leading column the sorted order doesn’t help (leftmost-prefix rule).' },
      ],
    },
    {
      id: 'idx-q2',
      question: '`books` has 30 rows and `book_id` is its primary key. Why does `EXPLAIN SELECT * FROM books WHERE book_id = 3` show a Seq Scan?',
      options: [
        { text: 'Primary keys don’t have an index.', why: 'They do: every primary key gets a unique index automatically.' },
        { text: 'For such a small table, reading it directly is cheaper than using the index.', correct: true, why: 'Yes. The planner estimates costs and picks the cheapest plan; with ~30 rows that’s a sequential scan.' },
        { text: 'Indexes only work with `ORDER BY`.', why: 'Indexes help with `=`, ranges and sorting.' },
      ],
    },
    {
      id: 'idx-q3',
      question: 'There is an index on `customers (email)`. Which query can use it?',
      options: [
        { text: "`WHERE lower(email) = 'anna.nowak@example.com'`", why: 'The index stores `email`, not `lower(email)`. That needs an expression index on `lower(email)`.' },
        { text: "`WHERE email = 'anna.nowak@example.com'`", correct: true, why: 'Correct: the indexed column is compared directly.' },
        { text: "`WHERE email LIKE '%@example.com'`", why: 'A pattern starting with `%` can’t use a B-tree: the matches are spread all over the sorted order.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'idx-visitor',
      title: 'Speed up a lookup',
      prompt:
        'The shop often runs this query to show a visitor’s history:\n\n```sqlsyntax\nSELECT * FROM page_views WHERE visitor_id = 4242;\n```\n\nRight now it reads all 100,000 rows (a Seq Scan). Create an index so that it uses an index instead.\n\nTip: run `EXPLAIN SELECT * FROM page_views WHERE visitor_id = 4242;` before and after.',
      hints: ['Index the column in the `WHERE` clause.', '`CREATE INDEX ON page_views (visitor_id);`'],
      solution: 'CREATE INDEX page_views_visitor_idx ON page_views (visitor_id);',
      wrong: ['CREATE INDEX ON page_views (book_id);', 'EXPLAIN SELECT * FROM page_views WHERE visitor_id = 4242;'],
      check: { kind: 'plan', query: 'SELECT * FROM page_views WHERE visitor_id = 4242', mustInclude: ['Index'], mustNotInclude: ['Seq Scan'] },
    },
    {
      id: 'idx-range',
      title: 'Views in a time range',
      prompt:
        'A report looks at one day of traffic:\n\n```sqlsyntax\nSELECT * FROM page_views\nWHERE viewed_at >= \'2024-03-01\' AND viewed_at < \'2024-03-02\';\n```\n\nCreate an index that this query can use.',
      hints: [
        'Which column is filtered?',
        'A multicolumn index only helps if `viewed_at` is its **first** column. The simplest choice is `CREATE INDEX ON page_views (viewed_at);`',
      ],
      solution: 'CREATE INDEX page_views_viewed_at_idx ON page_views (viewed_at);',
      wrong: ['CREATE INDEX ON page_views (visitor_id, viewed_at);'],
      check: {
        kind: 'plan',
        query: "SELECT * FROM page_views WHERE viewed_at >= '2024-03-01' AND viewed_at < '2024-03-02'",
        mustInclude: ['Index'],
        mustNotInclude: ['Seq Scan'],
      },
      explanation: 'An index on `(visitor_id, viewed_at)` is sorted by visitor first, so it can’t help when the query doesn’t filter by visitor (the leftmost-prefix rule).',
    },
    {
      id: 'idx-email-unique',
      title: 'Case-insensitive unique emails',
      prompt:
        'Customer emails are already unique, but only case-sensitively: `anna.nowak@example.com` and `Anna.Nowak@example.com` could both be registered. Create a **unique index** that makes emails unique **ignoring upper/lower case**.',
      hints: ['Index an *expression*, not the bare column.', '`CREATE UNIQUE INDEX … ON customers (lower(email));`'],
      solution: 'CREATE UNIQUE INDEX customers_email_lower_idx ON customers (lower(email));',
      wrong: ['CREATE UNIQUE INDEX ON customers (email);', 'CREATE INDEX ON customers (lower(email));'],
      check: {
        kind: 'state',
        queries: [
          probe('what happens when new customers sign up', [
            "INSERT INTO customers (first_name, last_name, email, country) VALUES ('Anna', 'Nowak', 'Anna.Nowak@Example.com', 'Poland')",
            "INSERT INTO customers (first_name, last_name, email, country) VALUES ('Marta', 'W', 'marta.w@example.com', 'Poland')",
            "INSERT INTO customers (first_name, last_name, email, country) VALUES ('New', 'Person', 'new.person@example.com', 'Poland')",
          ]),
        ],
      },
    },
    {
      id: 'idx-partial',
      title: 'A partial index',
      prompt:
        'The "engaged readers" widget runs queries like:\n\n```sqlsyntax\nSELECT * FROM page_views WHERE book_id = 7 AND duration_s > 590;\n```\n\nOnly about 2% of views last longer than 590 seconds. Create a **partial** index on `book_id` that contains **only** the rows with `duration_s > 590`.',
      hints: ['A partial index ends with a `WHERE` clause.', '`CREATE INDEX … ON page_views (book_id) WHERE duration_s > 590;`'],
      solution: 'CREATE INDEX page_views_engaged_idx ON page_views (book_id)\nWHERE duration_s > 590;',
      wrong: ['CREATE INDEX ON page_views (duration_s);', 'CREATE INDEX ON page_views (book_id);'],
      requires: [{ pattern: '\\)\\s*WHERE\\b', message: 'Make it a *partial* index: add `WHERE duration_s > 590` after the column list.' }],
      check: {
        kind: 'plan',
        query: 'SELECT * FROM page_views WHERE book_id = 7 AND duration_s > 590',
        mustInclude: ['Index'],
        mustNotInclude: ['Seq Scan'],
      },
      explanation: 'The partial index holds ~2,300 entries instead of 100,000. The planner uses it only for queries whose `WHERE` implies `duration_s > 590`.',
    },
    {
      id: 'idx-fix-cast',
      title: 'The index that wasn’t used',
      variant: 'fix',
      setup: PAGE_VIEWS + '\nCREATE INDEX page_views_viewed_at_idx ON page_views (viewed_at);',
      prompt:
        'There **is** an index on `page_views (viewed_at)`, yet this query reads the whole table. Rewrite it so that it returns the same count **and** can use the index.',
      starter: "SELECT count(*)\nFROM page_views\nWHERE viewed_at::date = '2024-03-01';",
      hints: [
        'The cast `viewed_at::date` hides the column from the index. Keep `viewed_at` bare.',
        "One day = `viewed_at >= '2024-03-01' AND viewed_at < '2024-03-02'`",
      ],
      solution: "SELECT count(*)\nFROM page_views\nWHERE viewed_at >= '2024-03-01'\n  AND viewed_at < '2024-03-02';",
      wrong: [
        "SELECT count(*) FROM page_views WHERE date_trunc('day', viewed_at) = '2024-03-01';",
      ],
      check: { kind: 'plan', mustInclude: ['Index'], mustNotInclude: ['Seq Scan'] },
      explanation: 'Use a half-open range (`>=` start, `<` next day). `<= \'2024-03-02\'` would also include any view at exactly midnight on March 2nd.',
    },
  ],
} satisfies SectionDef
