import type { SectionDef } from '../../../src/types'

export default {
  title: 'GROUP BY and HAVING',
  summary: 'Aggregates per group, and filtering groups with HAVING.',
  quiz: [
    {
      id: 'group-q1',
      question: 'The `orders` table has 64 orders; each has one of the statuses `pending`, `shipped`, `delivered` or `cancelled`. How many rows does this return?',
      code: 'SELECT status, count(*)\nFROM orders\nGROUP BY status;',
      runCode: true,
      verify: { rows: 4 },
      options: [
        { text: '1', why: 'Without GROUP BY you’d get one row. With it, you get one row per status.' },
        { text: '4', correct: true, why: 'Right — one row per distinct status: pending, shipped, delivered, cancelled.' },
        { text: '64 (one per order)', why: 'GROUP BY collapses all rows with the same status into a single row.' },
      ],
    },
    {
      id: 'group-q2',
      question: 'You want genres with **more than 3 books**. Where does the condition `count(*) > 3` go?',
      options: [
        { text: 'In `WHERE`', why: 'WHERE runs before grouping, so there’s no count to compare yet — aggregates aren’t allowed in WHERE.' },
        { text: 'In `HAVING`', correct: true, why: 'Yes — HAVING filters groups after the aggregates are computed.' },
        { text: 'In `ORDER BY`', why: 'ORDER BY sorts; it doesn’t remove any rows.' },
      ],
    },
    {
      id: 'group-q3',
      question: 'Which query is valid?',
      options: [
        { text: '`SELECT country, city, count(*) FROM customers GROUP BY country;`', why: '`city` is neither grouped nor aggregated.' },
        { text: '`SELECT country, count(*) FROM customers GROUP BY country, city;`', correct: true, why: 'Valid: you may group by columns you don’t display. You get one row per (country, city) combination.' },
        { text: '`SELECT country, count(*) FROM customers WHERE count(*) > 1 GROUP BY country;`', why: 'Aggregates are not allowed in WHERE — that condition belongs in HAVING.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'group-customers-country',
      title: 'Customers per country',
      prompt: 'Show each `country` with its number of customers as **`customers`**, the largest first (ties sorted by country name).',
      hints: ['`GROUP BY country`', '`ORDER BY customers DESC, country`'],
      solution: 'SELECT country, count(*) AS customers FROM customers GROUP BY country ORDER BY customers DESC, country;',
      wrong: ['SELECT country, count(*) AS customers FROM customers GROUP BY country ORDER BY country;', 'SELECT country, count(city) AS customers FROM customers GROUP BY country ORDER BY customers DESC, country;'],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'group-books-per-author',
      title: 'Books per author',
      prompt: 'For each `author_id` that has books, show the number of books (**`books`**) and the **average price** rounded to 2 decimals (**`avg_price`**).',
      hints: ['`GROUP BY author_id`', '`round(avg(price), 2) AS avg_price`'],
      solution: 'SELECT author_id, count(*) AS books, round(avg(price), 2) AS avg_price FROM books GROUP BY author_id;',
      wrong: ['SELECT author_id, count(*) AS books, round(avg(price), 2) AS avg_price FROM books GROUP BY author_id, genre_id;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'group-order-totals',
      title: 'Order totals',
      prompt:
        'For each `order_id` in `order_items`, compute the order’s total value — `quantity * unit_price` summed — as **`total`**. Show only orders with a total **above 50**, largest first.',
      hints: ['`sum(quantity * unit_price) AS total`', '`HAVING sum(quantity * unit_price) > 50`', '`ORDER BY total DESC`'],
      solution:
        'SELECT order_id, sum(quantity * unit_price) AS total\nFROM order_items\nGROUP BY order_id\nHAVING sum(quantity * unit_price) > 50\nORDER BY total DESC;',
      wrong: ['SELECT order_id, sum(quantity * unit_price) AS total FROM order_items GROUP BY order_id ORDER BY total DESC;'],
      check: { kind: 'result', ordered: true, orderKeys: [1], matchColumnNames: true },
    },
    {
      id: 'group-orders-per-year-month',
      title: 'Orders per month',
      prompt:
        'Count the orders per calendar month. Show **`month`** as text in the format `YYYY-MM` (e.g. `2024-03`) and **`orders`**, in chronological order.',
      hints: ["`to_char(order_date, 'YYYY-MM') AS month`", 'Group by the same expression (or by the alias `month`).'],
      solution: "SELECT to_char(order_date, 'YYYY-MM') AS month, count(*) AS orders\nFROM orders\nGROUP BY month\nORDER BY month;",
      wrong: ["SELECT to_char(order_date, 'MM') AS month, count(*) AS orders FROM orders GROUP BY month ORDER BY month;"],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'group-loyal-customers',
      title: 'Loyal customers',
      prompt:
        'Which customers have placed **at least 4 non-cancelled orders**? Show `customer_id` and the count as **`orders`**, sorted by `customer_id`.',
      hints: ["Exclude cancelled orders with WHERE: `status <> 'cancelled'`.", 'Then `GROUP BY customer_id HAVING count(*) >= 4`.'],
      solution:
        "SELECT customer_id, count(*) AS orders\nFROM orders\nWHERE status <> 'cancelled'\nGROUP BY customer_id\nHAVING count(*) >= 4\nORDER BY customer_id;",
      wrong: ['SELECT customer_id, count(*) AS orders FROM orders GROUP BY customer_id HAVING count(*) >= 4 ORDER BY customer_id;'],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'group-rollup-status',
      title: 'A total row',
      prompt:
        'Count orders per `status` (columns `status` and `orders`) and add a **total row** whose `status` reads **`All`**. Use a single query.',
      hints: ['`GROUP BY ROLLUP (status)` adds the total row; its `status` is NULL.', 'Replace that NULL with `COALESCE(status, \'All\')`.'],
      solution: "SELECT COALESCE(status, 'All') AS status, count(*) AS orders\nFROM orders\nGROUP BY ROLLUP (status);",
      wrong: [
        'SELECT status, count(*) AS orders FROM orders GROUP BY status;',
        'SELECT status, count(*) AS orders FROM orders GROUP BY ROLLUP (status);',
      ],
      check: { kind: 'result' },
      explanation: 'The total row is computed by the same query, so it always matches the groups above it. `UNION ALL` with a separate total query would also work, but scans the table twice.',
    },
    {
      id: 'group-fix-titles',
      title: 'Titles per author',
      variant: 'fix',
      prompt:
        'This query should show, for each `author_id`, **all their titles in one cell**, separated by `; ` and sorted alphabetically (column `titles`). It fails. Fix it.',
      starter: 'SELECT author_id, title AS titles\nFROM books\nGROUP BY author_id;',
      hints: ['`title` is neither grouped nor aggregated.', "`string_agg(title, '; ' ORDER BY title)`"],
      solution: "SELECT author_id, string_agg(title, '; ' ORDER BY title) AS titles\nFROM books\nGROUP BY author_id;",
      wrong: ["SELECT author_id, string_agg(title, '; ') AS titles FROM books GROUP BY author_id;"],
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
