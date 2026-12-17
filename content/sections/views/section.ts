import type { SectionDef } from '../../../src/types'

const ORDER_TOTALS = `CREATE VIEW order_totals AS
SELECT o.order_id, o.customer_id, o.order_date,
       sum(oi.quantity * oi.unit_price) AS total
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY o.order_id;`

const STOCK_SUMMARY = `CREATE MATERIALIZED VIEW stock_summary AS
SELECT g.name AS genre, sum(b.in_stock) AS copies
FROM books b
JOIN genres g ON g.genre_id = b.genre_id
GROUP BY g.name;
-- a delivery arrives after the snapshot was taken
UPDATE books SET in_stock = in_stock + 10 WHERE genre_id = 1;`

const kindOf = (name: string) => ({
  label: `what kind of object "${name}" is`,
  sql: `SELECT CASE relkind WHEN 'v' THEN 'view' WHEN 'm' THEN 'materialized view' WHEN 'r' THEN 'table' ELSE relkind::text END AS kind
        FROM pg_class WHERE relname = '${name}' AND relnamespace = 'public'::regnamespace`,
})

export default {
  title: 'Views and materialized views',
  summary: 'Name a query with CREATE VIEW; store its result with a materialized view and REFRESH it.',
  quiz: [
    {
      id: 'vw-q1',
      question: 'What does a (normal) view store?',
      options: [
        { text: 'A copy of the rows its query returned when it was created.', why: 'That’s a *materialized* view.' },
        { text: 'Only the query; the rows are computed each time you select from it.', correct: true, why: 'Right, which is why a view is always up to date.' },
        { text: 'An index that makes its query faster.', why: 'A view doesn’t speed anything up by itself; it runs the same query.' },
      ],
    },
    {
      id: 'vw-q2',
      question: 'There are 30 books. What does the last query return?',
      code: "CREATE VIEW v AS SELECT count(*) AS n FROM books;\nCREATE MATERIALIZED VIEW mv AS SELECT count(*) AS n FROM books;\n\nINSERT INTO books (title, author_id, price, in_stock)\nVALUES ('New book', 1, 10, 1);\n\nSELECT v.n AS view_n, mv.n AS matview_n FROM v, mv;",
      runCode: true,
      verify: { rows: 1 },
      options: [
        { text: '`31` and `31`', why: 'The materialized view still holds its snapshot from before the INSERT.' },
        { text: '`31` and `30`', correct: true, why: 'Yes. The view re-runs its query; the materialized view needs `REFRESH MATERIALIZED VIEW mv`.' },
        { text: '`30` and `30`', why: 'The normal view runs its query every time, so it sees the new book.' },
      ],
    },
    {
      id: 'vw-q3',
      question: 'View `v` returns columns `(book_id, title, price)`. Which `CREATE OR REPLACE VIEW v AS SELECT …` is allowed?',
      options: [
        { text: '`SELECT book_id, title FROM books`', why: 'Removing a column isn’t allowed; drop and recreate the view instead.' },
        { text: '`SELECT book_id, pages, title, price FROM books`', why: 'Inserting a column in the middle changes the existing columns 2 and 3.' },
        { text: '`SELECT book_id, title, price, pages FROM books`', correct: true, why: 'Correct: the existing columns stay the same and the new one is added at the end.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'vw-create',
      title: 'A catalog view',
      prompt:
        'Create a view **`book_catalog`** with three columns: `title`, `author` (the author’s first and last name separated by a space, e.g. `Agatha Christie`) and `price`, one row per book.',
      hints: [
        'Join `books` with `authors` on `author_id`.',
        "`CREATE VIEW book_catalog AS SELECT b.title, a.first_name || ' ' || a.last_name AS author, b.price FROM books b JOIN authors a ON …;`",
      ],
      solution:
        "CREATE VIEW book_catalog AS\nSELECT b.title,\n       a.first_name || ' ' || a.last_name AS author,\n       b.price\nFROM books b\nJOIN authors a ON a.author_id = b.author_id;",
      wrong: [
        "CREATE TABLE book_catalog AS SELECT b.title, a.first_name || ' ' || a.last_name AS author, b.price FROM books b JOIN authors a ON a.author_id = b.author_id;",
        'CREATE VIEW book_catalog AS SELECT b.title, a.last_name AS author, b.price FROM books b JOIN authors a ON a.author_id = b.author_id;',
      ],
      check: {
        kind: 'state',
        queries: [
          kindOf('book_catalog'),
          { label: 'the rows of book_catalog', sql: 'SELECT * FROM book_catalog ORDER BY title', ordered: true },
        ],
      },
      explanation: 'Creating a *table* with `CREATE TABLE … AS SELECT` would copy the data once. A view keeps showing the current titles and prices.',
    },
    {
      id: 'vw-use',
      title: 'Query through a view',
      setup: ORDER_TOTALS,
      prompt:
        'The view `order_totals (order_id, customer_id, order_date, total)` already exists. Use it to list the **3 customers who spent the most** in total: `customer_id` and `spent` (the sum of their order totals), highest first.',
      hints: ['`SELECT customer_id, sum(total) AS spent FROM order_totals GROUP BY …`', 'Finish with `ORDER BY spent DESC LIMIT 3`.'],
      solution: 'SELECT customer_id, sum(total) AS spent\nFROM order_totals\nGROUP BY customer_id\nORDER BY spent DESC\nLIMIT 3;',
      wrong: [
        'SELECT customer_id, max(total) AS spent FROM order_totals GROUP BY customer_id ORDER BY spent DESC LIMIT 3;',
        'SELECT customer_id, sum(total) AS spent FROM order_totals GROUP BY customer_id ORDER BY spent LIMIT 3;',
      ],
      requires: [{ pattern: '\\border_totals\\b', message: 'Use the `order_totals` view. That’s the point of having it!' }],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'vw-fix-replace',
      title: 'Add a column to a view',
      variant: 'fix',
      setup: ORDER_TOTALS,
      prompt:
        'We want `order_totals` to also show **`items`**, the number of books in the order (the sum of `quantity`). The statement below fails. Fix it so that the view gets the new column and keeps its existing columns unchanged.',
      starter:
        'CREATE OR REPLACE VIEW order_totals AS\nSELECT o.order_id, o.customer_id, sum(oi.quantity) AS items,\n       o.order_date, sum(oi.quantity * oi.unit_price) AS total\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.order_id;',
      hints: ['Read the error: you may only add columns at the **end** of a view.', 'Move `sum(oi.quantity) AS items` after `total`.'],
      solution:
        'CREATE OR REPLACE VIEW order_totals AS\nSELECT o.order_id, o.customer_id, o.order_date,\n       sum(oi.quantity * oi.unit_price) AS total,\n       sum(oi.quantity) AS items\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nGROUP BY o.order_id;',
      wrong: [
        'CREATE OR REPLACE VIEW order_totals AS SELECT o.order_id, o.customer_id, o.order_date, sum(oi.quantity * oi.unit_price) AS total, count(*) AS items FROM orders o JOIN order_items oi ON oi.order_id = o.order_id GROUP BY o.order_id;',
      ],
      check: { kind: 'state', queries: [{ label: 'the rows of order_totals', sql: 'SELECT * FROM order_totals ORDER BY order_id', ordered: true }] },
      explanation: '`count(*)` would count order *lines*. An order of 3 copies of one book has one line but 3 items.',
    },
    {
      id: 'vw-matview',
      title: 'A materialized summary',
      prompt:
        'Create a **materialized view** `genre_stats` with one row per genre that has books: `genre` (the genre name), `books` (the number of books) and `avg_price` (the average price rounded to 2 decimals).',
      hints: [
        '`CREATE MATERIALIZED VIEW genre_stats AS SELECT …`',
        'Join `books` and `genres`, `GROUP BY g.name`, and use `round(avg(b.price), 2)`.',
      ],
      solution:
        'CREATE MATERIALIZED VIEW genre_stats AS\nSELECT g.name AS genre,\n       count(*) AS books,\n       round(avg(b.price), 2) AS avg_price\nFROM books b\nJOIN genres g ON g.genre_id = b.genre_id\nGROUP BY g.name;',
      wrong: [
        'CREATE VIEW genre_stats AS SELECT g.name AS genre, count(*) AS books, round(avg(b.price), 2) AS avg_price FROM books b JOIN genres g ON g.genre_id = b.genre_id GROUP BY g.name;',
        'CREATE MATERIALIZED VIEW genre_stats AS SELECT g.name AS genre, count(*) AS books, round(avg(b.price), 2) AS avg_price FROM books b LEFT JOIN genres g ON g.genre_id = b.genre_id GROUP BY g.name;',
      ],
      check: {
        kind: 'state',
        queries: [kindOf('genre_stats'), { label: 'the rows of genre_stats', sql: 'SELECT * FROM genre_stats ORDER BY genre', ordered: true }],
      },
    },
    {
      id: 'vw-refresh',
      title: 'Stale numbers',
      setup: STOCK_SUMMARY,
      prompt:
        'The materialized view `stock_summary (genre, copies)` was created this morning. Since then a delivery has arrived and `books.in_stock` changed, but the summary still shows the old numbers. Bring `stock_summary` up to date.\n\nTip: compare `SELECT * FROM stock_summary` before and after.',
      hints: ['There is a single command for this.', '`REFRESH MATERIALIZED VIEW stock_summary;`'],
      solution: 'REFRESH MATERIALIZED VIEW stock_summary;',
      wrong: ['SELECT * FROM stock_summary;'],
      check: { kind: 'state', queries: [{ label: 'the rows of stock_summary', sql: 'SELECT * FROM stock_summary ORDER BY genre', ordered: true }] },
    },
  ],
} satisfies SectionDef
