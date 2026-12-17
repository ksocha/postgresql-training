import type { SectionDef } from '../../../src/types'

export default {
  title: 'Inserting data',
  summary: 'INSERT single and multiple rows, defaults, RETURNING and INSERT … SELECT.',
  quiz: [
    {
      id: 'ins-q1',
      question: 'One multi-row `INSERT` adds 3 rows, and the 2nd row violates a CHECK constraint. What ends up in the table?',
      options: [
        { text: 'Rows 1 and 3.', why: 'A single statement is atomic — it either fully succeeds or has no effect.' },
        { text: 'Row 1 only.', why: 'Even rows before the failing one are not kept.' },
        { text: 'None of the three rows.', correct: true, why: 'Correct — the whole statement fails, and nothing is inserted.' },
      ],
    },
    {
      id: 'ins-q2',
      question: 'What does `RETURNING` do in an `INSERT`?',
      options: [
        { text: 'Undoes the insert if a condition fails.', why: 'That’s what ROLLBACK is for.' },
        { text: 'Returns the inserted rows (e.g. the generated id) as a result.', correct: true, why: 'Yes — it saves a separate SELECT to find out what was generated.' },
        { text: 'Returns the number of rows inserted.', why: 'That count is always reported; RETURNING gives you actual column values.' },
      ],
    },
    {
      id: 'ins-q3',
      question: 'In `INSERT INTO t (a, b) SELECT x, y FROM s;` how are columns matched?',
      options: [
        { text: 'By name — `x` must be called `a`.', why: 'Names don’t matter; only positions do.' },
        { text: 'By position — `x` goes into `a`, `y` into `b`.', correct: true, why: 'Correct.' },
        { text: 'By data type.', why: 'Types must be compatible, but matching is positional.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'ins-genre',
      title: 'A new genre',
      prompt: 'Add a genre called **`Biography`** to the `genres` table (let Postgres generate the id).',
      hints: ["`INSERT INTO genres (name) VALUES ('Biography');`"],
      solution: "INSERT INTO genres (name) VALUES ('Biography');",
      wrong: ["INSERT INTO genres (name) VALUES ('biography');"],
      check: { kind: 'state', queries: [{ label: 'the genres table', sql: 'SELECT genre_id, name FROM genres ORDER BY genre_id', ordered: true }] },
    },
    {
      id: 'ins-author-and-books',
      title: 'A new author with two books',
      prompt:
        'Add the author **Andy Weir** (born **1972**, **United States**). Then add two of his books — both Science Fiction (`genre_id = 2`):\n\n| title | year | price | pages | in stock |\n|---|---|---|---|---|\n| The Martian | 2011 | 14.99 | 369 | 10 |\n| Project Hail Mary | 2021 | 18.99 | 476 | 7 |\n\nTip: the new author will get `author_id` 16.',
      hints: [
        "`INSERT INTO authors (first_name, last_name, birth_year, country) VALUES ('Andy', 'Weir', 1972, 'United States');`",
        'One INSERT into books with two rows: `INSERT INTO books (title, author_id, genre_id, published_year, price, pages, in_stock) VALUES (...), (...);`',
        'Bonus: instead of hard-coding 16, you could use `(SELECT author_id FROM authors WHERE last_name = \'Weir\')` as the value.',
      ],
      solution:
        "INSERT INTO authors (first_name, last_name, birth_year, country)\nVALUES ('Andy', 'Weir', 1972, 'United States');\n\nINSERT INTO books (title, author_id, genre_id, published_year, price, pages, in_stock)\nVALUES ('The Martian', 16, 2, 2011, 14.99, 369, 10),\n       ('Project Hail Mary', 16, 2, 2021, 18.99, 476, 7);",
      wrong: [
        "INSERT INTO authors (first_name, last_name, birth_year, country) VALUES ('Andy', 'Weir', 1972, 'United States');\nINSERT INTO books (title, author_id, genre_id, published_year, price, pages, in_stock) VALUES ('The Martian', 16, 2, 2011, 14.99, 369, 10);",
      ],
      check: {
        kind: 'state',
        queries: [
          { label: 'the authors table', sql: 'SELECT * FROM authors ORDER BY author_id', ordered: true },
          { label: 'the books table', sql: 'SELECT book_id, title, author_id, genre_id, published_year, price, pages, in_stock FROM books ORDER BY book_id', ordered: true },
        ],
      },
    },
    {
      id: 'ins-returning',
      title: 'Get the new id back',
      prompt:
        'Customer **19** places an order today. Insert a row into `orders` with `customer_id = 19`, `order_date = \'2025-05-02\'` and status `pending`, and make the statement **return the new `order_id`** (just that column).',
      hints: ['Add `RETURNING order_id` at the end of the INSERT.'],
      solution: "INSERT INTO orders (customer_id, order_date, status)\nVALUES (19, '2025-05-02', 'pending')\nRETURNING order_id;",
      wrong: ["INSERT INTO orders (customer_id, order_date, status) VALUES (19, '2025-05-02', 'pending') RETURNING *;"],
      check: { kind: 'result' },
    },
    {
      id: 'ins-select-archive',
      title: 'Archive cancelled orders',
      setup: 'CREATE TABLE cancelled_orders (order_id integer PRIMARY KEY, customer_id integer NOT NULL, order_date date NOT NULL);',
      prompt:
        'A table `cancelled_orders (order_id, customer_id, order_date)` already exists (empty). Copy every order with status `cancelled` into it, using **one** `INSERT … SELECT`.',
      hints: ["`INSERT INTO cancelled_orders (order_id, customer_id, order_date) SELECT order_id, customer_id, order_date FROM orders WHERE status = 'cancelled';`"],
      solution:
        "INSERT INTO cancelled_orders (order_id, customer_id, order_date)\nSELECT order_id, customer_id, order_date\nFROM orders\nWHERE status = 'cancelled';",
      wrong: ["INSERT INTO cancelled_orders (order_id, customer_id, order_date) SELECT order_id, customer_id, order_date FROM orders WHERE status <> 'delivered';"],
      check: { kind: 'state', queries: [{ label: 'cancelled_orders', sql: 'SELECT * FROM cancelled_orders ORDER BY order_id', ordered: true }] },
    },
    {
      id: 'ins-fix-columns',
      title: 'Values in the wrong places',
      variant: 'fix',
      prompt:
        'This should add the customer **Kasia Wójcik**, email `kasia.w@example.com`, from **Lublin, Poland**. It fails. Fix it by listing the columns.',
      starter: "INSERT INTO customers\nVALUES ('Kasia', 'Wójcik', 'kasia.w@example.com', 'Lublin', 'Poland');",
      hints: [
        'Without a column list, values are assigned to columns in table order — starting with `customer_id`.',
        '`INSERT INTO customers (first_name, last_name, email, city, country) VALUES (...)`',
      ],
      solution: "INSERT INTO customers (first_name, last_name, email, city, country)\nVALUES ('Kasia', 'Wójcik', 'kasia.w@example.com', 'Lublin', 'Poland');",
      check: {
        kind: 'state',
        queries: [{ label: 'the new customer', sql: 'SELECT customer_id, first_name, last_name, email, city, country, phone FROM customers WHERE customer_id > 20', ordered: true }],
      },
    },
  ],
} satisfies SectionDef
