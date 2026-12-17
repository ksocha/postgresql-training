import type { SectionDef } from '../../../src/types'

export default {
  title: 'Set operations',
  summary: 'Stack and compare query results with UNION, INTERSECT and EXCEPT.',
  quiz: [
    {
      id: 'set-q1',
      question: 'How many rows does this return? (`customers` has 20 rows, `authors` 15.)',
      code: 'SELECT country FROM customers\nUNION ALL\nSELECT country FROM authors;',
      runCode: true,
      verify: { rows: 35 },
      options: [
        { text: '35', correct: true, why: 'Right — UNION ALL keeps every row: 20 + 15.' },
        { text: 'The number of distinct countries', why: 'That’s what UNION (without ALL) would return.' },
        { text: '5 (countries in both)', why: 'That would be INTERSECT.' },
      ],
    },
    {
      id: 'set-q2',
      question: 'Which query lists countries that have authors but **no** customers?',
      options: [
        { text: '`SELECT country FROM customers EXCEPT SELECT country FROM authors`', why: 'This is the reverse: countries with customers but no authors.' },
        { text: '`SELECT country FROM authors EXCEPT SELECT country FROM customers`', correct: true, why: 'Yes — rows of the first query that don’t appear in the second.' },
        { text: '`SELECT country FROM authors INTERSECT SELECT country FROM customers`', why: 'INTERSECT returns countries present in *both*.' },
      ],
    },
    {
      id: 'set-q3',
      question: 'Why does `SELECT first_name, last_name FROM customers UNION SELECT last_name FROM authors;` fail?',
      options: [
        { text: 'The column names differ.', why: 'Names don’t need to match — the first query’s names are used.' },
        { text: 'The queries return a different number of columns.', correct: true, why: 'Correct — each query in a set operation must return the same number of columns.' },
        { text: 'UNION can’t combine different tables.', why: 'Combining different tables is exactly what it’s for.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'set-people',
      title: 'Everyone we know',
      prompt:
        'Build one list of all **people** in the database: authors, customers and employees. Return `first_name` and `last_name`, without duplicates, sorted by `last_name`, then `first_name`.',
      hints: ['Three SELECTs joined with `UNION`.', 'Put a single ORDER BY at the very end.'],
      solution:
        'SELECT first_name, last_name FROM authors\nUNION\nSELECT first_name, last_name FROM customers\nUNION\nSELECT first_name, last_name FROM employees\nORDER BY last_name, first_name;',
      wrong: ['SELECT first_name, last_name FROM authors UNION SELECT first_name, last_name FROM customers ORDER BY last_name, first_name;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'set-intersect-countries',
      title: 'Shared countries',
      prompt: 'Which countries have **both** authors and customers? Return `country`, sorted alphabetically.',
      hints: ['`INTERSECT`'],
      solution: 'SELECT country FROM authors\nINTERSECT\nSELECT country FROM customers\nORDER BY country;',
      wrong: ['SELECT country FROM authors UNION SELECT country FROM customers ORDER BY country;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'set-except-unreviewed',
      title: 'Bought but never reviewed',
      prompt:
        'Which **customers** have placed at least one order but have **never written a review**? Return `customer_id`, sorted. Use `EXCEPT`.',
      hints: ['`SELECT customer_id FROM orders EXCEPT SELECT customer_id FROM reviews`'],
      solution: 'SELECT customer_id FROM orders\nEXCEPT\nSELECT customer_id FROM reviews\nORDER BY customer_id;',
      wrong: ['SELECT customer_id FROM reviews EXCEPT SELECT customer_id FROM orders ORDER BY customer_id;'],
      requires: [{ pattern: '\\bEXCEPT\\b', message: 'Use `EXCEPT` for this exercise.' }],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'set-labelled-summary',
      title: 'Stock summary',
      prompt:
        'Produce a small report with two columns, **`category`** and **`books`**:\n\n- `out of stock` — number of books with `in_stock = 0`\n- `low stock` — books with 1 to 5 in stock\n- `in stock` — books with more than 5',
      hints: [
        'Three queries with `UNION ALL`, each returning a label and a count.',
        "For example: `SELECT 'out of stock' AS category, count(*) AS books FROM books WHERE in_stock = 0`",
      ],
      solution:
        "SELECT 'out of stock' AS category, count(*) AS books FROM books WHERE in_stock = 0\nUNION ALL\nSELECT 'low stock', count(*) FROM books WHERE in_stock BETWEEN 1 AND 5\nUNION ALL\nSELECT 'in stock', count(*) FROM books WHERE in_stock > 5;",
      wrong: [
        "SELECT 'out of stock' AS category, count(*) AS books FROM books WHERE in_stock = 0 UNION ALL SELECT 'low stock', count(*) FROM books WHERE in_stock < 5 UNION ALL SELECT 'in stock', count(*) FROM books WHERE in_stock > 5;",
      ],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'set-fix-columns',
      title: 'Mismatched columns',
      variant: 'fix',
      prompt:
        'This query should produce a list of **cities** where we have customers, plus the cities of the bookstore’s two warehouses: `Warsaw` and `Leipzig` — each city once. Fix it.',
      starter: "SELECT city, country FROM customers\nUNION\nSELECT 'Warsaw'\nUNION\nSELECT 'Leipzig';",
      hints: ['All parts of a UNION need the same number of columns.', 'Select only `city` from customers. (What about the customer with an unknown city? NULL is a value too — keep it or filter it out: here, filter it out.)'],
      solution: "SELECT city FROM customers WHERE city IS NOT NULL\nUNION\nSELECT 'Warsaw'\nUNION\nSELECT 'Leipzig';",
      check: { kind: 'result' },
    },
  ],
} satisfies SectionDef
