import type { SectionDef } from '../../../src/types'
import { columnsOf, probe } from '../../checks'

export default {
  title: 'Constraints',
  summary: 'Let the database enforce the rules: NOT NULL, UNIQUE, PRIMARY KEY, CHECK and FOREIGN KEY.',
  dataset: 'empty',
  quiz: [
    {
      id: 'con-q1',
      question: 'A column has `CHECK (discount BETWEEN 0 AND 90)` and no NOT NULL. Is `INSERT … discount = NULL` accepted?',
      options: [
        { text: 'No — NULL is not between 0 and 90.', why: 'The check evaluates to NULL (unknown), and CHECK only rejects rows where the condition is **false**.' },
        { text: 'Yes — a CHECK passes when the condition is true or NULL.', correct: true, why: 'Correct. Add NOT NULL if the value is required.' },
        { text: 'It depends on the other columns.', why: 'Only this column’s condition matters here.' },
      ],
    },
    {
      id: 'con-q2',
      question: '`order_items.order_id` references `orders` with `ON DELETE CASCADE`. You delete an order. What happens?',
      options: [
        { text: 'The delete is refused because items reference it.', why: 'That’s the default behaviour (NO ACTION / RESTRICT), not CASCADE.' },
        { text: 'The order and all its items are deleted.', correct: true, why: 'Right — the delete cascades to the referencing rows.' },
        { text: 'The items stay, with `order_id` set to NULL.', why: 'That’s `ON DELETE SET NULL`.' },
      ],
    },
    {
      id: 'con-q3',
      question: 'Which statement about PRIMARY KEY is **false**?',
      options: [
        { text: 'It implies UNIQUE and NOT NULL.', why: 'This one is true.' },
        { text: 'A table may have several primary keys.', correct: true, why: 'Correct — this is false. A table has at most one primary key (which may span several columns).' },
        { text: 'It can consist of more than one column.', why: 'This is true, e.g. `PRIMARY KEY (order_id, book_id)`.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'con-coupons',
      title: 'Coupons with rules',
      prompt:
        'Create a table **`coupons`**:\n\n| column | type | rules |\n|---|---|---|\n| `code` | `text` | primary key |\n| `percent_off` | `integer` | required, must be between 1 and 50 |\n| `valid_until` | `date` | required |\n| `max_uses` | `integer` | optional, but if given, greater than 0 |',
      hints: ['`percent_off integer NOT NULL CHECK (percent_off BETWEEN 1 AND 50)`', '`max_uses integer CHECK (max_uses > 0)` — NULL is still allowed.'],
      solution:
        'CREATE TABLE coupons (\n  code text PRIMARY KEY,\n  percent_off integer NOT NULL CHECK (percent_off BETWEEN 1 AND 50),\n  valid_until date NOT NULL,\n  max_uses integer CHECK (max_uses > 0)\n);',
      wrong: [
        'CREATE TABLE coupons (\n  code text PRIMARY KEY,\n  percent_off integer NOT NULL CHECK (percent_off BETWEEN 0 AND 50),\n  valid_until date NOT NULL,\n  max_uses integer CHECK (max_uses > 0)\n);',
        'CREATE TABLE coupons (\n  code text PRIMARY KEY,\n  percent_off integer NOT NULL CHECK (percent_off BETWEEN 1 AND 50),\n  valid_until date NOT NULL,\n  max_uses integer NOT NULL CHECK (max_uses > 0)\n);',
      ],
      check: {
        kind: 'state',
        queries: [
          columnsOf('coupons'),
          probe('how coupons accepts or rejects rows', [
            "INSERT INTO coupons VALUES ('A', 10, '2030-01-01', 5)",
            "INSERT INTO coupons VALUES ('B', 0, '2030-01-01', 5)",
            "INSERT INTO coupons VALUES ('C', 1, '2030-01-01', NULL)",
            "INSERT INTO coupons VALUES ('D', 50, '2030-01-01', 1)",
            "INSERT INTO coupons VALUES ('E', 51, '2030-01-01', 1)",
            "INSERT INTO coupons VALUES ('F', 10, NULL, 1)",
            "INSERT INTO coupons VALUES ('G', 10, '2030-01-01', 0)",
            "INSERT INTO coupons VALUES (NULL, 10, '2030-01-01', 1)",
            "INSERT INTO coupons VALUES ('H', NULL, '2030-01-01', 1)",
          ]),
        ],
      },
    },
    {
      id: 'con-unique-pair',
      title: 'One review per customer and book',
      dataset: 'bookstore',
      prompt:
        'In the **bookstore** database, make sure a customer can review the same book **only once**: add a constraint named **`one_review_per_book`** to `reviews` that makes the combination of `customer_id` and `book_id` unique.',
      hints: ['`ALTER TABLE reviews ADD CONSTRAINT one_review_per_book UNIQUE (customer_id, book_id);`'],
      solution: 'ALTER TABLE reviews ADD CONSTRAINT one_review_per_book UNIQUE (customer_id, book_id);',
      wrong: ['ALTER TABLE reviews ADD CONSTRAINT one_review_per_book UNIQUE (customer_id);', 'ALTER TABLE reviews ADD CONSTRAINT one_review_per_book UNIQUE (book_id);'],
      check: {
        kind: 'state',
        queries: [
          { label: 'the constraint name', sql: "SELECT conname FROM pg_constraint WHERE conrelid = 'reviews'::regclass AND contype = 'u'" },
          probe('which new reviews are accepted', [
            "INSERT INTO reviews (book_id, customer_id, rating, review_date) SELECT book_id, customer_id, 5, '2025-06-01' FROM reviews WHERE review_id = 1",
            "INSERT INTO reviews (book_id, customer_id, rating, review_date) VALUES (30, 1, 5, '2025-06-01')",
            "INSERT INTO reviews (book_id, customer_id, rating, review_date) SELECT 29, customer_id, 4, '2025-06-01' FROM reviews WHERE review_id = 1",
            "INSERT INTO reviews (book_id, customer_id, rating, review_date) SELECT book_id, 20, 4, '2025-06-01' FROM reviews WHERE review_id = 1",
          ]),
        ],
      },
    },
    {
      id: 'con-wishlists',
      title: 'Wishlists with a foreign key',
      dataset: 'bookstore',
      prompt:
        'In the **bookstore** database, create **`wishlist_items`**:\n\n| column | type | rules |\n|---|---|---|\n| `customer_id` | `integer` | required, references `customers`; when the customer is deleted, delete their wishlist items too |\n| `book_id` | `integer` | required, references `books`; deleting a book that is on a wishlist must be **refused** |\n| `added_on` | `date` | required, default `current_date` |\n\nThe primary key is the pair (`customer_id`, `book_id`).',
      hints: [
        '`customer_id integer NOT NULL REFERENCES customers ON DELETE CASCADE`',
        '`book_id integer NOT NULL REFERENCES books` — the default behaviour already refuses the delete.',
        'Add `PRIMARY KEY (customer_id, book_id)` after the columns.',
      ],
      solution:
        'CREATE TABLE wishlist_items (\n  customer_id integer NOT NULL REFERENCES customers ON DELETE CASCADE,\n  book_id integer NOT NULL REFERENCES books,\n  added_on date NOT NULL DEFAULT current_date,\n  PRIMARY KEY (customer_id, book_id)\n);',
      wrong: [
        'CREATE TABLE wishlist_items (\n  customer_id integer NOT NULL REFERENCES customers,\n  book_id integer NOT NULL REFERENCES books,\n  added_on date NOT NULL DEFAULT current_date,\n  PRIMARY KEY (customer_id, book_id)\n);',
        'CREATE TABLE wishlist_items (\n  customer_id integer NOT NULL REFERENCES customers ON DELETE CASCADE,\n  book_id integer NOT NULL REFERENCES books ON DELETE CASCADE,\n  added_on date NOT NULL DEFAULT current_date,\n  PRIMARY KEY (customer_id, book_id)\n);',
      ],
      check: {
        kind: 'state',
        queries: [
          columnsOf('wishlist_items'),
          probe('how wishlist_items behaves', [
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (20, 1)',
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (99, 1)',
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (20, 99)',
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (20, 1), (20, 1)',
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (20, 15); DELETE FROM customers WHERE customer_id = 20',
            'INSERT INTO wishlist_items (customer_id, book_id) VALUES (20, 15); DELETE FROM books WHERE book_id = 15',
          ]),
        ],
      },
    },
    {
      id: 'con-trigger-unique',
      title: 'See a constraint in action',
      dataset: 'bookstore',
      prompt:
        'Every customer’s `email` is `UNIQUE`. Write an `INSERT` that tries to add a new customer **with an email that already exists** (e.g. `anna.nowak@example.com`) — and watch Postgres refuse it.\n\nThis exercise is solved when your statement fails with a **unique violation**.',
      hints: [
        'The required columns of `customers` are `first_name`, `last_name`, `email` and `country`.',
        "`INSERT INTO customers (first_name, last_name, email, country) VALUES ('Anna', 'Copy', 'anna.nowak@example.com', 'Poland');`",
      ],
      solution: "INSERT INTO customers (first_name, last_name, email, country)\nVALUES ('Anna', 'Copy', 'anna.nowak@example.com', 'Poland');",
      wrong: [
        "INSERT INTO customers (first_name, last_name, email, country) VALUES ('Anna', 'New', 'anna.new@example.com', 'Poland');",
        "INSERT INTO customers (first_name, last_name, email) VALUES ('Anna', 'Copy', 'anna.nowak@example.com');",
      ],
      check: { kind: 'error', sqlstate: '23505' },
      explanation: 'The error code `23505` (unique_violation) is what an application would catch to show "this email is already registered".',
    },
    {
      id: 'con-fix-rating',
      title: 'A check that’s too strict',
      variant: 'fix',
      prompt:
        'Ratings should be whole numbers **from 1 to 5, inclusive**, and required. The table below rejects valid ratings of 1 and 5. Fix the `CREATE TABLE`.',
      starter: 'CREATE TABLE ratings (\n  rating_id integer PRIMARY KEY,\n  rating integer NOT NULL CHECK (rating > 1 AND rating < 5)\n);',
      hints: ['`>` and `<` exclude the boundaries.', 'Use `>=` and `<=`, or `BETWEEN 1 AND 5`.'],
      solution: 'CREATE TABLE ratings (\n  rating_id integer PRIMARY KEY,\n  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5)\n);',
      check: {
        kind: 'state',
        queries: [
          columnsOf('ratings'),
          probe('which ratings are accepted', [
            'INSERT INTO ratings VALUES (1, 0)',
            'INSERT INTO ratings VALUES (1, 1)',
            'INSERT INTO ratings VALUES (1, 3)',
            'INSERT INTO ratings VALUES (1, 5)',
            'INSERT INTO ratings VALUES (1, 6)',
            'INSERT INTO ratings VALUES (1, NULL)',
          ]),
        ],
      },
    },
  ],
} satisfies SectionDef
