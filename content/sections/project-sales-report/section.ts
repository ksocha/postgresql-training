import type { SectionDef } from '../../../src/types'

export default {
  title: 'Project: Monthly sales report',
  summary: 'Build a sales report: revenue by month, genre, customer, author and employee.',
  kind: 'project',
  quiz: [],
  exercises: [
    {
      id: 'p2-monthly',
      title: 'Revenue per month',
      prompt:
        'For each month (format `YYYY-MM`, column **`month`**) show the number of non-cancelled orders (**`orders`**) and the revenue (**`revenue`**). Chronological order.',
      hints: [
        "`to_char(o.order_date, 'YYYY-MM') AS month`",
        'Joining `order_items` repeats each order once per item — so count orders with `count(DISTINCT o.order_id)`.',
      ],
      solution:
        "SELECT to_char(o.order_date, 'YYYY-MM') AS month,\n       count(DISTINCT o.order_id) AS orders,\n       sum(oi.quantity * oi.unit_price) AS revenue\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> 'cancelled'\nGROUP BY month\nORDER BY month;",
      wrong: [
        "SELECT to_char(o.order_date, 'YYYY-MM') AS month, count(*) AS orders, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' GROUP BY month ORDER BY month;",
        "SELECT to_char(o.order_date, 'YYYY-MM') AS month, count(DISTINCT o.order_id) AS orders, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id GROUP BY month ORDER BY month;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p2-genre',
      title: 'Revenue per genre',
      prompt:
        'Show revenue per genre: **`genre`** (the genre name, or `Uncategorized` for books without a genre) and **`revenue`**, highest revenue first.',
      hints: [
        'Join order_items → orders → books, then **LEFT JOIN** genres (a book may have no genre).',
        "`COALESCE(g.name, 'Uncategorized') AS genre`",
      ],
      solution:
        "SELECT COALESCE(g.name, 'Uncategorized') AS genre,\n       sum(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN books b ON b.book_id = oi.book_id\nLEFT JOIN genres g ON g.genre_id = b.genre_id\nWHERE o.status <> 'cancelled'\nGROUP BY genre\nORDER BY revenue DESC;",
      wrong: [
        "SELECT g.name AS genre, sum(oi.quantity * oi.unit_price) AS revenue FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id JOIN genres g ON g.genre_id = b.genre_id WHERE o.status <> 'cancelled' GROUP BY genre ORDER BY revenue DESC;",
        "SELECT COALESCE(g.name, 'Uncategorized') AS genre, sum(oi.quantity * b.price) AS revenue FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id LEFT JOIN genres g ON g.genre_id = b.genre_id WHERE o.status <> 'cancelled' GROUP BY genre ORDER BY revenue DESC;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p2-top-customers',
      title: 'Top 5 customers',
      prompt:
        'Find the **5 customers who spent the most**. Show **`customer`** (first and last name separated by a space), **`orders`** (number of non-cancelled orders) and **`spent`** (their revenue). Highest `spent` first.',
      hints: [
        "`c.first_name || ' ' || c.last_name AS customer`",
        'Group by the customer id and the name columns (or by the `customer` alias).',
        '`ORDER BY spent DESC LIMIT 5`',
      ],
      solution:
        "SELECT c.first_name || ' ' || c.last_name AS customer,\n       count(DISTINCT o.order_id) AS orders,\n       sum(oi.quantity * oi.unit_price) AS spent\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> 'cancelled'\nGROUP BY c.customer_id, c.first_name, c.last_name\nORDER BY spent DESC\nLIMIT 5;",
      wrong: [
        "SELECT c.first_name || ' ' || c.last_name AS customer, count(*) AS orders, sum(oi.quantity * oi.unit_price) AS spent FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' GROUP BY c.customer_id, c.first_name, c.last_name ORDER BY spent DESC LIMIT 5;",
      ],
      check: { kind: 'result', ordered: true, orderKeys: [2], matchColumnNames: true },
    },
    {
      id: 'p2-authors',
      title: 'Author leaderboard',
      prompt:
        'For each author with revenue **above 150**, show **`author`** (first and last name), **`copies`** (total quantity sold) and **`revenue`**, highest revenue first.',
      hints: ['Join order_items → orders → books → authors.', 'Filter groups with `HAVING sum(oi.quantity * oi.unit_price) > 150`.'],
      solution:
        "SELECT a.first_name || ' ' || a.last_name AS author,\n       sum(oi.quantity) AS copies,\n       sum(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN books b ON b.book_id = oi.book_id\nJOIN authors a ON a.author_id = b.author_id\nWHERE o.status <> 'cancelled'\nGROUP BY a.author_id, a.first_name, a.last_name\nHAVING sum(oi.quantity * oi.unit_price) > 150\nORDER BY revenue DESC;",
      wrong: [
        "SELECT a.first_name || ' ' || a.last_name AS author, sum(oi.quantity) AS copies, sum(oi.quantity * oi.unit_price) AS revenue FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id JOIN authors a ON a.author_id = b.author_id WHERE o.status <> 'cancelled' GROUP BY a.author_id, a.first_name, a.last_name ORDER BY revenue DESC;",
      ],
      check: { kind: 'result', ordered: true, orderKeys: [2], matchColumnNames: true },
    },
    {
      id: 'p2-employees',
      title: 'Sales team performance',
      prompt:
        'For **every** employee whose title contains `Sales`, show `last_name`, **`orders`** (number of non-cancelled orders they handled) and **`revenue`** — use **0** (not NULL) when they handled nothing. Sort by `last_name`.',
      hints: [
        "`WHERE e.title LIKE '%Sales%'` — and LEFT JOIN orders so that employees with no orders stay.",
        "The cancelled condition must go into the **ON** clause of the LEFT JOIN, not into WHERE.",
        '`COALESCE(sum(oi.quantity * oi.unit_price), 0) AS revenue`',
      ],
      solution:
        "SELECT e.last_name,\n       count(DISTINCT o.order_id) AS orders,\n       COALESCE(sum(oi.quantity * oi.unit_price), 0) AS revenue\nFROM employees e\nLEFT JOIN orders o ON o.employee_id = e.employee_id AND o.status <> 'cancelled'\nLEFT JOIN order_items oi ON oi.order_id = o.order_id\nWHERE e.title LIKE '%Sales%'\nGROUP BY e.employee_id, e.last_name\nORDER BY e.last_name;",
      wrong: [
        "SELECT e.last_name, count(DISTINCT o.order_id) AS orders, sum(oi.quantity * oi.unit_price) AS revenue FROM employees e LEFT JOIN orders o ON o.employee_id = e.employee_id AND o.status <> 'cancelled' LEFT JOIN order_items oi ON oi.order_id = o.order_id WHERE e.title LIKE '%Sales%' GROUP BY e.employee_id, e.last_name ORDER BY e.last_name;",
        "SELECT e.last_name, count(DISTINCT o.order_id) AS orders, COALESCE(sum(oi.quantity * oi.unit_price), 0) AS revenue FROM employees e JOIN orders o ON o.employee_id = e.employee_id JOIN order_items oi ON oi.order_id = o.order_id WHERE e.title LIKE '%Sales%' AND o.status <> 'cancelled' GROUP BY e.employee_id, e.last_name ORDER BY e.last_name;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p2-cancelled-months',
      title: 'Cancellations, month by month',
      prompt:
        'The owner wants to see whether cancellations are a trend. For **every month of 2024**, show `month` (the first day of the month, as a `date`) and `cancelled` (the number of cancelled orders that month). Months without cancellations must appear with **0**. Order by month.',
      hints: [
        'Start from `generate_series(\'2024-01-01\'::date, \'2024-12-01\'::date, interval \'1 month\') AS m`.',
        '`LEFT JOIN orders o ON date_trunc(\'month\', o.order_date) = m AND o.status = \'cancelled\'` — the status filter belongs in `ON`.',
        'Count `o.order_id`, not `*`, and select `m::date AS month`.',
      ],
      solution:
        "SELECT m::date AS month, count(o.order_id) AS cancelled\nFROM generate_series('2024-01-01'::date, '2024-12-01'::date, interval '1 month') AS m\nLEFT JOIN orders o\n  ON date_trunc('month', o.order_date) = m\n AND o.status = 'cancelled'\nGROUP BY m\nORDER BY m;",
      wrong: [
        "SELECT m::date AS month, count(o.order_id) AS cancelled\nFROM generate_series('2024-01-01'::date, '2024-12-01'::date, interval '1 month') AS m\nLEFT JOIN orders o ON date_trunc('month', o.order_date) = m\nWHERE o.status = 'cancelled'\nGROUP BY m ORDER BY m;",
        "SELECT m::date AS month, count(*) AS cancelled\nFROM generate_series('2024-01-01'::date, '2024-12-01'::date, interval '1 month') AS m\nLEFT JOIN orders o ON date_trunc('month', o.order_date) = m AND o.status = 'cancelled'\nGROUP BY m ORDER BY m;",
        "SELECT date_trunc('month', order_date)::date AS month, count(*) AS cancelled\nFROM orders\nWHERE status = 'cancelled' AND order_date < '2025-01-01'\nGROUP BY 1 ORDER BY 1;",
      ],
      check: { kind: 'result', ordered: true },
      explanation: 'The generated months guarantee one row per month; the `LEFT JOIN` attaches the matching orders, if any.',
    },
    {
      id: 'p2-fix-country',
      title: 'Inflated order counts',
      variant: 'fix',
      prompt:
        'The "sales by country" query reports more orders than the shop ever received. Revenue is right, but `orders` is wrong. Fix it.',
      starter:
        "SELECT c.country,\n       count(*) AS orders,\n       sum(oi.quantity * oi.unit_price) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> 'cancelled'\nGROUP BY c.country;",
      hints: ['After joining `order_items`, there is one row per item.', 'Count distinct orders.'],
      solution:
        "SELECT c.country,\n       count(DISTINCT o.order_id) AS orders,\n       sum(oi.quantity * oi.unit_price) AS revenue\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status <> 'cancelled'\nGROUP BY c.country;",
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
