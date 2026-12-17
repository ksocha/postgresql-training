import type { SectionDef } from '../../../src/types'

export default {
  title: 'Project: Customer insights',
  summary: 'Answer marketing questions with subqueries, EXISTS, set operations and CTEs.',
  kind: 'project',
  quiz: [],
  exercises: [
    {
      id: 'p3-inactive',
      title: 'Drifting away',
      prompt:
        'Find customers who have **not ordered since 2025-01-01**: either their latest non-cancelled order is before that date, or they never ordered at all. Show `customer_id`, `email` and **`last_order`** (the date of their latest non-cancelled order, NULL if none). Sort by `customer_id`.',
      hints: [
        "LEFT JOIN orders with the condition `o.status <> 'cancelled'` in ON.",
        '`max(o.order_date) AS last_order`, grouped per customer.',
        "`HAVING max(o.order_date) < '2025-01-01' OR max(o.order_date) IS NULL`",
      ],
      solution:
        "SELECT c.customer_id, c.email, max(o.order_date) AS last_order\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status <> 'cancelled'\nGROUP BY c.customer_id, c.email\nHAVING max(o.order_date) < '2025-01-01' OR max(o.order_date) IS NULL\nORDER BY c.customer_id;",
      wrong: [
        "SELECT c.customer_id, c.email, max(o.order_date) AS last_order FROM customers c JOIN orders o ON o.customer_id = c.customer_id AND o.status <> 'cancelled' GROUP BY c.customer_id, c.email HAVING max(o.order_date) < '2025-01-01' ORDER BY c.customer_id;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p3-genre-explorers',
      title: 'Genre explorers',
      prompt:
        'Which customers bought books from **at least 4 different genres** (non-cancelled orders; books without a genre don’t count as a genre)? Show `first_name`, `last_name` and **`genres`** (the number of distinct genres). Most genres first, ties by last name.',
      hints: ['Join customers → orders → order_items → books.', '`count(DISTINCT b.genre_id)` ignores NULL genres automatically.', '`HAVING count(DISTINCT b.genre_id) >= 4`'],
      solution:
        "SELECT c.first_name, c.last_name, count(DISTINCT b.genre_id) AS genres\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nJOIN order_items oi ON oi.order_id = o.order_id\nJOIN books b ON b.book_id = oi.book_id\nWHERE o.status <> 'cancelled'\nGROUP BY c.customer_id, c.first_name, c.last_name\nHAVING count(DISTINCT b.genre_id) >= 4\nORDER BY genres DESC, c.last_name;",
      wrong: [
        "SELECT c.first_name, c.last_name, count(b.genre_id) AS genres FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id JOIN books b ON b.book_id = oi.book_id WHERE o.status <> 'cancelled' GROUP BY c.customer_id, c.first_name, c.last_name HAVING count(b.genre_id) >= 4 ORDER BY genres DESC, c.last_name;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p3-country-stars',
      title: 'Stars of their country',
      prompt:
        'Find customers who spent **more than the average spend of customers from their own country** (only customers who spent anything count towards the average). Show `customer_id`, `country`, **`spent`** and **`country_avg`** (rounded to 2 decimals). Sort by country, then `spent` descending.',
      hints: [
        'CTE 1 `spend`: customer_id, country, spent (non-cancelled orders).',
        'CTE 2 `country_avg`: `SELECT country, avg(spent) … FROM spend GROUP BY country`.',
        'Join the two CTEs on `country` and keep `spent > avg`.',
      ],
      solution:
        "WITH spend AS (\n  SELECT c.customer_id, c.country, sum(oi.quantity * oi.unit_price) AS spent\n  FROM customers c\n  JOIN orders o ON o.customer_id = c.customer_id\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY c.customer_id, c.country\n),\ncountry_avg AS (\n  SELECT country, avg(spent) AS avg_spent\n  FROM spend\n  GROUP BY country\n)\nSELECT s.customer_id, s.country, s.spent, round(ca.avg_spent, 2) AS country_avg\nFROM spend s\nJOIN country_avg ca ON ca.country = s.country\nWHERE s.spent > ca.avg_spent\nORDER BY s.country, s.spent DESC;",
      wrong: [
        "WITH spend AS (SELECT c.customer_id, c.country, sum(oi.quantity * oi.unit_price) AS spent FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' GROUP BY c.customer_id, c.country) SELECT s.customer_id, s.country, s.spent, round((SELECT avg(spent) FROM spend), 2) AS country_avg FROM spend s WHERE s.spent > (SELECT avg(spent) FROM spend) ORDER BY s.country, s.spent DESC;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p3-review-gap',
      title: 'Ask for a review',
      prompt:
        'Marketing wants to ask customers to review books they bought. List each (customer, book) pair where the customer received the book in a **delivered** order but has **not reviewed that book**. Show `customer_id` and `book_id`, each pair once, sorted by both.',
      hints: [
        "Delivered pairs: `SELECT o.customer_id, oi.book_id FROM orders o JOIN order_items oi … WHERE o.status = 'delivered'`",
        'Reviewed pairs: `SELECT customer_id, book_id FROM reviews`',
        '`EXCEPT` compares whole rows — exactly what you need. (NOT EXISTS works too.)',
      ],
      solution:
        "SELECT o.customer_id, oi.book_id\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.status = 'delivered'\nEXCEPT\nSELECT customer_id, book_id FROM reviews\nORDER BY customer_id, book_id;",
      wrong: [
        "SELECT o.customer_id, oi.book_id FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'delivered' ORDER BY customer_id, book_id;",
        "SELECT o.customer_id, oi.book_id FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'delivered' AND oi.book_id NOT IN (SELECT book_id FROM reviews) ORDER BY 1, 2;",
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p3-org-paths',
      title: 'Org chart paths',
      prompt:
        'HR wants every employee with their **full reporting path** from the CEO, e.g. `Kowalska > Becker > Zieliński > Nowicki`. Return `employee_id` and **`path`** (last names joined with ` > `), sorted by `path`.',
      hints: [
        'Anchor: the CEO (`manager_id IS NULL`) with `last_name AS path`.',
        "Recursive part: `p.path || ' > ' || e.last_name`, joining employees to the CTE on `e.manager_id = p.employee_id`.",
        'In a recursive CTE, the anchor column type must match the recursive one — cast if needed: `last_name::text AS path` (here both are text, so it works directly).',
      ],
      solution:
        "WITH RECURSIVE paths AS (\n  SELECT employee_id, last_name AS path\n  FROM employees\n  WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.employee_id, p.path || ' > ' || e.last_name\n  FROM employees e\n  JOIN paths p ON e.manager_id = p.employee_id\n)\nSELECT employee_id, path\nFROM paths\nORDER BY path;",
      wrong: [
        "SELECT e.employee_id, m.last_name || ' > ' || e.last_name AS path FROM employees e LEFT JOIN employees m ON m.employee_id = e.manager_id ORDER BY path;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p3-fix-occasional',
      title: 'Occasional buyers',
      variant: 'fix',
      prompt:
        'The list of "occasional buyers" — customers with **fewer than 2 orders**, including those with none — shows wrong counts: customers who never ordered appear with 1 order. Fix it (keep the column `orders`).',
      starter:
        'SELECT c.customer_id, count(*) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id\nHAVING count(*) < 2;',
      hints: ['`count(*)` counts the NULL-padded row of a LEFT JOIN.', 'Count `o.order_id` instead — in both places.'],
      solution:
        'SELECT c.customer_id, count(o.order_id) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id\nHAVING count(o.order_id) < 2;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
