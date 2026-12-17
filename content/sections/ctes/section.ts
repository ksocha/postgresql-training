import type { SectionDef } from '../../../src/types'

const WITH = { pattern: '^\\s*WITH\\b', flags: 'i', message: 'The result is right, but please write this one with a `WITH` (CTE).' }

export default {
  title: 'Common table expressions (WITH)',
  summary: 'Name query steps with WITH, and walk hierarchies with recursive CTEs.',
  quiz: [
    {
      id: 'cte-q1',
      question: 'How many rows does this return?',
      code: 'WITH RECURSIVE t AS (\n  SELECT 10 AS n\n  UNION ALL\n  SELECT n - 2 FROM t WHERE n > 2\n)\nSELECT n FROM t;',
      runCode: true,
      verify: { rows: 5 },
      options: [
        { text: '4', why: 'Trace it: 10 (anchor), then 8, 6, 4, 2. When n = 2 the condition `n > 2` fails and recursion stops.' },
        { text: '5', correct: true, why: 'Right: 10, 8, 6, 4, 2. The row with n = 2 is produced (from n = 4), but generates no further row.' },
        { text: 'It never stops.', why: 'The `WHERE n > 2` condition stops it once n reaches 2.' },
      ],
    },
    {
      id: 'cte-q2',
      question: 'How long does a CTE defined with `WITH` exist?',
      options: [
        { text: 'Until the end of the session, like a temporary table.', why: 'That’s a temporary table. A CTE belongs to a single statement.' },
        { text: 'Only during the statement it’s defined in.', correct: true, why: 'Correct — it’s part of that one query.' },
        { text: 'Forever, until you DROP it.', why: 'That would be a view (Module 5).' },
      ],
    },
    {
      id: 'cte-q3',
      question: 'In a recursive CTE, what does the CTE name mean *inside the recursive part*?',
      options: [
        { text: 'All rows produced so far.', why: 'Close, but it’s only the rows produced in the *previous* iteration — that’s what lets the recursion end.' },
        { text: 'The rows produced by the previous iteration.', correct: true, why: 'Yes — each step works on the rows found in the step before.' },
        { text: 'The final result of the whole query.', why: 'The final result is only known once the recursion has finished.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'cte-genre-revenue-share',
      title: 'Big orders',
      prompt:
        'Using a CTE that computes each order’s total (`order_id`, `total` = sum of `quantity * unit_price`), return the orders whose total is **at least twice the average order total**. Columns: `order_id`, `total`; largest first.',
      hints: [
        'CTE: `WITH order_totals AS (SELECT order_id, sum(quantity * unit_price) AS total FROM order_items GROUP BY order_id)`',
        'Main query: `WHERE total >= 2 * (SELECT avg(total) FROM order_totals)`',
      ],
      solution:
        'WITH order_totals AS (\n  SELECT order_id, sum(quantity * unit_price) AS total\n  FROM order_items\n  GROUP BY order_id\n)\nSELECT order_id, total\nFROM order_totals\nWHERE total >= 2 * (SELECT avg(total) FROM order_totals)\nORDER BY total DESC;',
      wrong: [
        'WITH order_totals AS (SELECT order_id, sum(quantity * unit_price) AS total FROM order_items GROUP BY order_id) SELECT order_id, total FROM order_totals WHERE total >= (SELECT avg(total) FROM order_totals) ORDER BY total DESC;',
      ],
      requires: [WITH],
      check: { kind: 'result', ordered: true, orderKeys: [1] },
    },
    {
      id: 'cte-best-month',
      title: 'Best month',
      prompt:
        'Find the **month with the highest revenue** (non-cancelled orders). Return **`month`** (`YYYY-MM`) and **`revenue`**. Use a CTE for revenue per month.',
      hints: [
        "CTE: revenue per `to_char(o.order_date, 'YYYY-MM')`.",
        'Then `ORDER BY revenue DESC LIMIT 1`.',
      ],
      solution:
        "WITH monthly AS (\n  SELECT to_char(o.order_date, 'YYYY-MM') AS month,\n         sum(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY month\n)\nSELECT month, revenue\nFROM monthly\nORDER BY revenue DESC\nLIMIT 1;",
      wrong: [
        "WITH monthly AS (SELECT to_char(o.order_date, 'YYYY-MM') AS month, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' GROUP BY month) SELECT month, revenue FROM monthly ORDER BY revenue LIMIT 1;",
      ],
      requires: [WITH],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'cte-countdown',
      title: 'Generate the first 10 even numbers',
      prompt: 'Use a **recursive CTE** to return a single column **`n`** with the values 2, 4, 6, …, 20.',
      hints: ['Anchor: `SELECT 2 AS n`.', 'Recursive part: `SELECT n + 2 FROM evens WHERE n < 20`.'],
      solution: 'WITH RECURSIVE evens AS (\n  SELECT 2 AS n\n  UNION ALL\n  SELECT n + 2 FROM evens WHERE n < 20\n)\nSELECT n FROM evens;',
      wrong: ['WITH RECURSIVE evens AS (SELECT 2 AS n UNION ALL SELECT n + 2 FROM evens WHERE n <= 20) SELECT n FROM evens;'],
      requires: [{ pattern: 'RECURSIVE', message: 'Use `WITH RECURSIVE` for this exercise.' }],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'cte-sales-team',
      title: 'The sales organisation',
      prompt:
        'List **everyone who reports to Tom Becker** (`employee_id = 2`) — directly or indirectly — but not Tom himself. Show `employee_id`, `first_name`, `last_name`.',
      hints: [
        'Anchor: the employees whose `manager_id = 2`.',
        'Recursive part: employees whose `manager_id` is an `employee_id` already in the CTE.',
      ],
      solution:
        'WITH RECURSIVE team AS (\n  SELECT employee_id, first_name, last_name\n  FROM employees\n  WHERE manager_id = 2\n  UNION ALL\n  SELECT e.employee_id, e.first_name, e.last_name\n  FROM employees e\n  JOIN team t ON e.manager_id = t.employee_id\n)\nSELECT * FROM team;',
      wrong: ['SELECT employee_id, first_name, last_name FROM employees WHERE manager_id = 2;'],
      check: { kind: 'result' },
    },
    {
      id: 'cte-fix-two-steps',
      title: 'A CTE that refers to the wrong step',
      variant: 'fix',
      prompt:
        'The goal: the **average number of books per author**, counting only authors who have books. Column **`avg_books`** rounded to 2 decimals. The query fails — fix it.',
      starter:
        'WITH per_author AS (\n  SELECT author_id, count(*) AS books\n  FROM books\n  GROUP BY author_id\n)\nSELECT round(avg(books), 2) AS avg_books\nFROM books;',
      hints: ['The final SELECT reads from the wrong table.', '`FROM per_author`'],
      solution:
        'WITH per_author AS (\n  SELECT author_id, count(*) AS books\n  FROM books\n  GROUP BY author_id\n)\nSELECT round(avg(books), 2) AS avg_books\nFROM per_author;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
