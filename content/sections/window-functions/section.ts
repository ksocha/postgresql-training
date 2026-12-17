import type { SectionDef } from '../../../src/types'

export default {
  title: 'Window functions',
  summary: 'Rankings, running totals and comparisons with neighbouring rows: OVER, PARTITION BY, ROW_NUMBER/RANK, LAG/LEAD.',
  quiz: [
    {
      id: 'win-q1',
      question: 'The `books` table has 30 rows. How many rows does this query return?',
      code: 'SELECT title, avg(price) OVER () AS avg_price\nFROM books;',
      runCode: true,
      verify: { rows: 30 },
      options: [
        { text: '1', why: 'That would be `SELECT avg(price) FROM books` without OVER. A window function keeps every row.' },
        { text: '30', correct: true, why: 'Right: one row per book, each with the overall average next to it.' },
        { text: 'An error: `title` must appear in GROUP BY.', why: 'There is no GROUP BY here. `avg(…) OVER ()` is a window function, not a plain aggregate.' },
      ],
    },
    {
      id: 'win-q2',
      question: 'Prices `20, 15, 15, 10` are ranked with `ORDER BY price DESC`. What does `rank()` return?',
      options: [
        { text: '1, 2, 3, 4', why: 'That’s `row_number()`, which ignores ties.' },
        { text: '1, 2, 2, 3', why: 'That’s `dense_rank()`, which leaves no gaps.' },
        { text: '1, 2, 2, 4', correct: true, why: 'Yes: the tied rows share rank 2, and the next rank skips to 4.' },
      ],
    },
    {
      id: 'win-q3',
      question: 'Why does `SELECT … FROM books WHERE row_number() OVER (ORDER BY price) <= 3` fail?',
      options: [
        { text: 'Window functions are computed after WHERE, so WHERE can’t use them.', correct: true, why: 'Correct. Compute the row number in a subquery or CTE, then filter in the outer query.' },
        { text: '`row_number()` needs PARTITION BY.', why: 'PARTITION BY is optional.' },
        { text: 'You must use LIMIT instead of `<=`.', why: 'LIMIT works for a simple top 3, but the real problem is the window function in WHERE.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'win-genre-avg',
      title: 'Compare with the genre average',
      prompt:
        'For every book that has a genre, show `title`, `genre_id`, `price` and `genre_avg`: the average price of all books in the same genre, rounded to 2 decimals. Keep one row per book.',
      hints: ['`avg(price) OVER (PARTITION BY genre_id)`', 'Filter `WHERE genre_id IS NOT NULL`, and wrap the window function in `round(…, 2)`.'],
      solution:
        'SELECT title, genre_id, price,\n       round(avg(price) OVER (PARTITION BY genre_id), 2) AS genre_avg\nFROM books\nWHERE genre_id IS NOT NULL;',
      wrong: [
        'SELECT title, genre_id, price, round(avg(price) OVER (), 2) AS genre_avg FROM books WHERE genre_id IS NOT NULL;',
        'SELECT title, genre_id, price, round(avg(price) OVER (PARTITION BY author_id), 2) AS genre_avg FROM books WHERE genre_id IS NOT NULL;',
      ],
      requires: [{ pattern: '\\bOVER\\s*\\(', message: 'Use a window function (`… OVER (PARTITION BY …)`).' }],
      check: { kind: 'result' },
    },
    {
      id: 'win-rank',
      title: 'Rank within the genre',
      prompt:
        'Rank the books by price **within each genre**, most expensive first. Show `genre` (the genre name), `title`, `price` and `price_rank`, using `rank()` so that books with the same price share a rank. Books without a genre can be left out.',
      hints: ['Join `genres` to get the name.', '`rank() OVER (PARTITION BY g.name ORDER BY b.price DESC) AS price_rank`'],
      solution:
        'SELECT g.name AS genre, b.title, b.price,\n       rank() OVER (PARTITION BY g.name ORDER BY b.price DESC) AS price_rank\nFROM books b\nJOIN genres g ON g.genre_id = b.genre_id;',
      wrong: [
        'SELECT g.name AS genre, b.title, b.price, rank() OVER (ORDER BY b.price DESC) AS price_rank FROM books b JOIN genres g ON g.genre_id = b.genre_id;',
        'SELECT g.name AS genre, b.title, b.price, rank() OVER (PARTITION BY g.name ORDER BY b.price) AS price_rank FROM books b JOIN genres g ON g.genre_id = b.genre_id;',
      ],
      check: { kind: 'result' },
    },
    {
      id: 'win-top2',
      title: 'Top 2 per genre',
      prompt:
        'List the **2 most expensive books of each genre**: `genre`, `title`, `price`. If two books have the same price, the one whose title comes first alphabetically wins. (Genres with only one book show just that one.)',
      hints: [
        'Number the books per genre with `row_number() OVER (PARTITION BY g.name ORDER BY b.price DESC, b.title)`.',
        'Do that in a CTE or subquery, then keep `WHERE rn <= 2` in the outer query.',
      ],
      solution:
        'WITH ranked AS (\n  SELECT g.name AS genre, b.title, b.price,\n         row_number() OVER (PARTITION BY g.name ORDER BY b.price DESC, b.title) AS rn\n  FROM books b\n  JOIN genres g ON g.genre_id = b.genre_id\n)\nSELECT genre, title, price\nFROM ranked\nWHERE rn <= 2;',
      wrong: [
        'WITH ranked AS (SELECT g.name AS genre, b.title, b.price, row_number() OVER (PARTITION BY g.name ORDER BY b.price, b.title) AS rn FROM books b JOIN genres g ON g.genre_id = b.genre_id) SELECT genre, title, price FROM ranked WHERE rn <= 2;',
        'SELECT g.name AS genre, b.title, b.price FROM books b JOIN genres g ON g.genre_id = b.genre_id ORDER BY b.price DESC LIMIT 2;',
      ],
      check: { kind: 'result' },
    },
    {
      id: 'win-running-total',
      title: 'Running revenue',
      prompt:
        'For each month of **2024**, show `month` (a date: the first day of the month), `revenue` (sum of `quantity * unit_price` of orders that are **not cancelled**) and `running_total` (revenue from January up to and including that month). Order by month.',
      hints: [
        'First compute monthly revenue in a CTE: `date_trunc(\'month\', o.order_date)::date AS month`, `GROUP BY 1`.',
        'Then `sum(revenue) OVER (ORDER BY month) AS running_total`.',
      ],
      solution:
        "WITH monthly AS (\n  SELECT date_trunc('month', o.order_date)::date AS month,\n         sum(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status <> 'cancelled'\n    AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'\n  GROUP BY 1\n)\nSELECT month, revenue,\n       sum(revenue) OVER (ORDER BY month) AS running_total\nFROM monthly\nORDER BY month;",
      wrong: [
        "WITH monthly AS (SELECT date_trunc('month', o.order_date)::date AS month, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' GROUP BY 1) SELECT month, revenue, sum(revenue) OVER () AS running_total FROM monthly ORDER BY month;",
        "WITH monthly AS (SELECT date_trunc('month', o.order_date)::date AS month, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' GROUP BY 1) SELECT month, revenue, sum(revenue) OVER (ORDER BY month) AS running_total FROM monthly ORDER BY month;",
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'win-lag',
      title: 'Month-over-month change',
      prompt:
        'For each month of **2024**, show `month` (first day of the month, as a date), `orders` (the number of orders placed that month) and `change`: the difference from the **previous** month (`NULL` for January). Order by month.',
      hints: ['Count orders per month in a CTE.', '`orders - lag(orders) OVER (ORDER BY month) AS change`'],
      solution:
        "WITH monthly AS (\n  SELECT date_trunc('month', order_date)::date AS month, count(*) AS orders\n  FROM orders\n  WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01'\n  GROUP BY 1\n)\nSELECT month, orders,\n       orders - lag(orders) OVER (ORDER BY month) AS change\nFROM monthly\nORDER BY month;",
      wrong: [
        "WITH monthly AS (SELECT date_trunc('month', order_date)::date AS month, count(*) AS orders FROM orders WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01' GROUP BY 1) SELECT month, orders, orders - lead(orders) OVER (ORDER BY month) AS change FROM monthly ORDER BY month;",
        "WITH monthly AS (SELECT date_trunc('month', order_date)::date AS month, count(*) AS orders FROM orders WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01' GROUP BY 1) SELECT month, orders, orders - lag(orders, 1, 0::bigint) OVER (ORDER BY month) AS change FROM monthly ORDER BY month;",
      ],
      requires: [{ pattern: '\\blag\\s*\\(', message: 'Use `lag(…)` to read the previous month’s value.' }],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'win-fix-where',
      title: 'The ten cheapest',
      variant: 'fix',
      prompt:
        'The query below should list the books whose price rank (cheapest = 1, ties share a rank) is **10 or better**: `title`, `price`, `price_rank`. It fails. Fix it while still using `rank()`.',
      starter:
        'SELECT title, price,\n       rank() OVER (ORDER BY price) AS price_rank\nFROM books\nWHERE rank() OVER (ORDER BY price) <= 10;',
      hints: ['Window functions can’t be used in WHERE.', 'Move the query into a subquery/CTE and filter `WHERE price_rank <= 10` outside.'],
      solution:
        'SELECT title, price, price_rank\nFROM (\n  SELECT title, price,\n         rank() OVER (ORDER BY price) AS price_rank\n  FROM books\n) AS ranked\nWHERE price_rank <= 10;',
      wrong: [
        'SELECT title, price, rank() OVER (ORDER BY price) AS price_rank FROM books ORDER BY price LIMIT 10;',
        'SELECT title, price, price_rank FROM (SELECT title, price, rank() OVER (ORDER BY price DESC) AS price_rank FROM books) AS ranked WHERE price_rank <= 10;',
      ],
      requires: [{ pattern: '\\brank\\s*\\(', message: 'Keep using `rank()`.' }],
      check: { kind: 'result' },
      explanation: 'Two books cost 11.99 and share rank 10, so the answer has 11 rows. `LIMIT 10` would cut one of them arbitrarily.',
    },
  ],
} satisfies SectionDef
