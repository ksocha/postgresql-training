import type { SectionDef } from '../../../src/types'

const booksState = {
  label: 'the books table',
  sql: 'SELECT book_id, title, price, in_stock, genre_id FROM books ORDER BY book_id',
  ordered: true,
}

export default {
  title: 'UPDATE and DELETE',
  summary: 'Change and remove rows safely — WHERE, RETURNING, and data from other tables.',
  quiz: [
    {
      id: 'upd-q1',
      question: 'A table has columns `a = 1` and `b = 2`. After `UPDATE t SET a = b, b = a;` what are the values?',
      options: [
        { text: '`a = 2, b = 2`', why: 'That would be true if `b = a` saw the *new* `a`. But all SET expressions use the old values.' },
        { text: '`a = 2, b = 1`', correct: true, why: 'Correct — the values are swapped, because every expression in SET reads the row as it was before.' },
        { text: 'An error', why: 'It’s valid SQL.' },
      ],
    },
    {
      id: 'upd-q2',
      question: 'What does `DELETE FROM reviews;` do?',
      options: [
        { text: 'Fails, because a WHERE is required.', why: 'WHERE is optional — that’s exactly what makes DELETE dangerous.' },
        { text: 'Deletes all rows of `reviews`; the table itself remains.', correct: true, why: 'Yes. To remove the table itself, you’d use DROP TABLE.' },
        { text: 'Drops the `reviews` table.', why: 'DELETE removes rows; DROP TABLE removes the table.' },
      ],
    },
    {
      id: 'upd-q3',
      question: 'What is the safest way to prepare a big UPDATE?',
      options: [
        { text: 'Run it and look at the result afterwards.', why: 'Too late if the WHERE was wrong!' },
        { text: 'First run a SELECT with the same WHERE and check the rows (and their count).', correct: true, why: 'Right — and for extra safety, run it inside a transaction you can roll back.' },
        { text: 'Add LIMIT 1 to the UPDATE.', why: 'PostgreSQL’s UPDATE doesn’t even support LIMIT — and it wouldn’t verify correctness anyway.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'upd-restock',
      title: 'Restock',
      prompt: 'A delivery arrived: add **10 copies** to the stock of every book that is currently **out of stock** (`in_stock = 0`).',
      hints: ['`SET in_stock = in_stock + 10` — or simply `= 10`, since they’re at 0.', '`WHERE in_stock = 0`'],
      solution: 'UPDATE books SET in_stock = in_stock + 10 WHERE in_stock = 0;',
      wrong: ['UPDATE books SET in_stock = in_stock + 10;', 'UPDATE books SET in_stock = in_stock + 10 WHERE in_stock < 5;'],
      check: { kind: 'state', queries: [booksState] },
    },
    {
      id: 'upd-price-genre',
      title: 'Summer sale',
      prompt:
        '**Science Fiction** books (genre 2) get **15% off**: multiply their price by 0.85 and **round to 2 decimals**. Return the changed rows’ `title` and new `price`.',
      hints: ['`SET price = round(price * 0.85, 2)`', 'Add `RETURNING title, price`.'],
      solution: 'UPDATE books\nSET price = round(price * 0.85, 2)\nWHERE genre_id = 2\nRETURNING title, price;',
      wrong: ['UPDATE books SET price = round(price * 0.15, 2) WHERE genre_id = 2 RETURNING title, price;', 'UPDATE books SET price = round(price * 0.85, 2) WHERE genre_id = 3 RETURNING title, price;'],
      check: { kind: 'state', queries: [booksState] },
    },
    {
      id: 'upd-subquery',
      title: 'Restock Agatha Christie',
      prompt:
        'Set `in_stock` to **50** for every book written by an author whose last name is **Christie**. Don’t hard-code the author id — find it with a subquery.',
      hints: ["`WHERE author_id IN (SELECT author_id FROM authors WHERE last_name = 'Christie')` (or `=` since there’s only one)."],
      solution: "UPDATE books\nSET in_stock = 50\nWHERE author_id IN (SELECT author_id FROM authors WHERE last_name = 'Christie');",
      wrong: ['UPDATE books SET in_stock = 50 WHERE genre_id = 4;'],
      requires: [{ pattern: 'SELECT', message: 'Find the author with a subquery instead of hard-coding the id.' }],
      check: { kind: 'state', queries: [booksState] },
    },
    {
      id: 'upd-delete-reviews',
      title: 'Remove unverified reviews',
      prompt:
        'Delete all reviews **without a comment** (`comment` is NULL) that have a rating of **3 or lower**.',
      hints: ['`DELETE FROM reviews WHERE comment IS NULL AND rating <= 3;`'],
      solution: 'DELETE FROM reviews WHERE comment IS NULL AND rating <= 3;',
      wrong: ['DELETE FROM reviews WHERE comment IS NULL;', 'DELETE FROM reviews WHERE comment = NULL AND rating <= 3;'],
      check: { kind: 'state', queries: [{ label: 'the reviews table', sql: 'SELECT review_id FROM reviews ORDER BY review_id', ordered: true }] },
    },
    {
      id: 'upd-ship-orders',
      title: 'Ship the pending orders',
      prompt:
        'All **pending** orders were just shipped: set their `status` to `shipped` and `shipped_date` to **`2025-05-03`**. Return `order_id` and `status` of the changed orders.',
      hints: ["`SET status = 'shipped', shipped_date = '2025-05-03'`", "`WHERE status = 'pending'`"],
      solution: "UPDATE orders\nSET status = 'shipped', shipped_date = '2025-05-03'\nWHERE status = 'pending'\nRETURNING order_id, status;",
      wrong: ["UPDATE orders SET status = 'shipped' WHERE status = 'pending' RETURNING order_id, status;"],
      check: {
        kind: 'state',
        queries: [{ label: 'the orders table', sql: 'SELECT order_id, status, shipped_date FROM orders ORDER BY order_id', ordered: true }],
      },
    },
    {
      id: 'upd-fix-missing-where',
      title: 'Everybody moved to Kraków',
      variant: 'fix',
      prompt:
        'Customer **Anna Nowak** (`customer_id = 1`) moved to **Kraków**. The statement below would move *everyone*. Fix it.',
      starter: "UPDATE customers\nSET city = 'Kraków';",
      hints: ['Something is missing at the end…', '`WHERE customer_id = 1`'],
      solution: "UPDATE customers\nSET city = 'Kraków'\nWHERE customer_id = 1;",
      check: { kind: 'state', queries: [{ label: 'the customers table', sql: 'SELECT customer_id, city FROM customers ORDER BY customer_id', ordered: true }] },
    },
  ],
} satisfies SectionDef
