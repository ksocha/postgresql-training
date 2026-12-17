import type { SectionDef } from '../../../src/types'

export default {
  title: 'Joins II: outer, self and cross joins',
  summary: 'LEFT / RIGHT / FULL joins, finding missing matches, self-joins and CROSS JOIN.',
  quiz: [
    {
      id: 'outer-q1',
      question: 'The author Andrzej Sapkowski has no books. In `authors a LEFT JOIN books b ON b.author_id = a.author_id`, what does his row look like?',
      options: [
        { text: 'He doesn’t appear.', why: 'That’s what an inner join would do. LEFT JOIN keeps all rows of the left table (`authors`).' },
        { text: 'One row: his author columns, and NULL in every `books` column.', correct: true, why: 'Right — unmatched left rows are padded with NULLs.' },
        { text: 'One row per book in the shop.', why: 'That would be a cross join.' },
      ],
    },
    {
      id: 'outer-q2',
      question: 'What does this return for customer 20, who has no orders?',
      code: 'SELECT c.customer_id, count(*) AS a, count(o.order_id) AS b\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE c.customer_id = 20\nGROUP BY c.customer_id;',
      runCode: true,
      options: [
        { text: '`a = 0, b = 0`', why: 'The LEFT JOIN still produces one (NULL-padded) row for the customer, and `count(*)` counts it.' },
        { text: '`a = 1, b = 0`', correct: true, why: 'Exactly — `count(*)` counts the padded row; `count(o.order_id)` skips its NULL.' },
        { text: '`a = 1, b = 1`', why: '`count(column)` ignores NULLs, and `o.order_id` is NULL here.' },
      ],
    },
    {
      id: 'outer-q3',
      question: 'A query does `customers c LEFT JOIN orders o ON … WHERE o.status = \'pending\'`. What happens to customers without orders?',
      options: [
        { text: 'They are kept with NULL order columns.', why: 'They would be — but the WHERE condition on `o.status` is NULL for them, so WHERE removes them.' },
        { text: 'They are removed: the WHERE turns the LEFT JOIN into an inner join.', correct: true, why: 'Correct. Move the condition into ON to keep them.' },
        { text: 'The query fails.', why: 'It runs fine — it just doesn’t do what was intended.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'outer-orders-per-customer',
      title: 'Orders per customer, zeros included',
      prompt: 'For **every** customer show `customer_id`, `last_name` and the number of orders as **`orders`** (0 for customers who never ordered). Sort by `customer_id`.',
      hints: ['`customers c LEFT JOIN orders o ON o.customer_id = c.customer_id`', 'Use `count(o.order_id)`.', 'GROUP BY both `c.customer_id` and `c.last_name`.'],
      solution:
        'SELECT c.customer_id, c.last_name, count(o.order_id) AS orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.last_name\nORDER BY c.customer_id;',
      wrong: [
        'SELECT c.customer_id, c.last_name, count(*) AS orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, c.last_name ORDER BY c.customer_id;',
        'SELECT c.customer_id, c.last_name, count(o.order_id) AS orders FROM customers c JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, c.last_name ORDER BY c.customer_id;',
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'outer-never-ordered',
      title: 'Customers who never ordered',
      prompt: 'Find the customers who have **never placed an order**. Show `first_name`, `last_name`, `email`.',
      hints: ['LEFT JOIN orders, then keep only rows where the order side is NULL.', '`WHERE o.order_id IS NULL`'],
      solution:
        'SELECT c.first_name, c.last_name, c.email\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.order_id IS NULL;',
      wrong: ['SELECT c.first_name, c.last_name, c.email FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NOT NULL;'],
      check: { kind: 'result' },
    },
    {
      id: 'outer-books-per-genre',
      title: 'Books in every genre',
      prompt:
        'Show **every** genre `name` with its number of books as **`books`** — including genres without any books (0). Sort by `name`.',
      hints: ['Start from `genres` and LEFT JOIN `books`.', 'Count a column from `books`, e.g. `count(b.book_id)`.'],
      solution: 'SELECT g.name, count(b.book_id) AS books\nFROM genres g\nLEFT JOIN books b ON b.genre_id = g.genre_id\nGROUP BY g.name\nORDER BY g.name;',
      wrong: ['SELECT g.name, count(b.book_id) AS books FROM genres g JOIN books b ON b.genre_id = g.genre_id GROUP BY g.name ORDER BY g.name;'],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'outer-employee-manager',
      title: 'Who reports to whom',
      prompt:
        'List every employee’s `last_name` as **`employee`** and their manager’s `last_name` as **`manager`** (NULL for the CEO). Sort by employee last name.',
      hints: ['Self-join: `employees e LEFT JOIN employees m ON m.employee_id = e.manager_id`.'],
      solution:
        'SELECT e.last_name AS employee, m.last_name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.employee_id = e.manager_id\nORDER BY e.last_name;',
      wrong: [
        'SELECT e.last_name AS employee, m.last_name AS manager FROM employees e JOIN employees m ON m.employee_id = e.manager_id ORDER BY e.last_name;',
        'SELECT e.last_name AS employee, m.last_name AS manager FROM employees e LEFT JOIN employees m ON m.manager_id = e.employee_id ORDER BY e.last_name;',
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'outer-fix-where-trap',
      title: 'The vanishing customers',
      variant: 'fix',
      prompt:
        'Marketing wants **all** customers with the number of their **cancelled** orders (`cancelled`), 0 if none. The query only returns customers who have cancelled something. Fix it.',
      starter:
        "SELECT c.customer_id, count(o.order_id) AS cancelled\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'cancelled'\nGROUP BY c.customer_id;",
      hints: ['The WHERE condition on `o.status` removes the NULL-padded rows.', "Move it into the ON clause: `ON o.customer_id = c.customer_id AND o.status = 'cancelled'`."],
      solution:
        "SELECT c.customer_id, count(o.order_id) AS cancelled\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'cancelled'\nGROUP BY c.customer_id;",
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
