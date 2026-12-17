import type { SectionDef } from '../../../src/types'

const SETUP = `CREATE TABLE book_views (
  book_id integer PRIMARY KEY REFERENCES books,
  views integer NOT NULL
);
INSERT INTO book_views VALUES (1, 120), (4, 300), (6, 95);

CREATE TABLE price_feed (
  book_id integer PRIMARY KEY,
  price numeric(6,2) NOT NULL
);
INSERT INTO price_feed VALUES (1, 10.49), (2, 8.99), (3, 7.99), (27, 6.99);

CREATE TABLE current_prices (
  book_id integer PRIMARY KEY,
  price numeric(6,2) NOT NULL,
  changed boolean NOT NULL DEFAULT false
);
INSERT INTO current_prices (book_id, price) VALUES (1, 9.99), (2, 8.99), (5, 7.99);`

const viewsState = { label: 'book_views', sql: 'SELECT * FROM book_views ORDER BY book_id', ordered: true }

export default {
  title: 'Upserts: INSERT … ON CONFLICT',
  summary: 'Insert-or-update in one statement with ON CONFLICT, EXCLUDED, and an intro to MERGE.',
  setup: SETUP,
  quiz: [
    {
      id: 'ups-q1',
      question: 'In `ON CONFLICT (sku) DO UPDATE SET qty = stock.qty + EXCLUDED.qty`, what is `EXCLUDED.qty`?',
      options: [
        { text: 'The quantity currently stored in the table.', why: 'That’s `stock.qty`.' },
        { text: 'The quantity from the row you tried to insert.', correct: true, why: 'Right — EXCLUDED is the proposed row that was "excluded" because of the conflict.' },
        { text: 'The quantity of rows that were skipped.', why: 'EXCLUDED is a row, not a count.' },
      ],
    },
    {
      id: 'ups-q2',
      question: 'When does `ON CONFLICT` consider a row to be "in conflict"?',
      options: [
        { text: 'When any column has the same value as an existing row.', why: 'Only unique constraints and primary keys count.' },
        { text: 'When it would violate a unique constraint or primary key.', correct: true, why: 'Correct — so the table needs one on the columns you use as conflict target.' },
        { text: 'When it would violate any constraint, including CHECK.', why: 'CHECK and foreign-key violations still raise errors.' },
      ],
    },
    {
      id: 'ups-q3',
      question: '`book_views` has (1, 120). What is stored after this statement?',
      code: 'INSERT INTO book_views VALUES (1, 5)\nON CONFLICT (book_id) DO UPDATE\nSET views = book_views.views + EXCLUDED.views;\n\nSELECT views FROM book_views WHERE book_id = 1;',
      runCode: true,
      verify: { value: '125' },
      options: [
        { text: '`5`', why: 'That would be "latest value wins" (`SET views = EXCLUDED.views`).' },
        { text: '`120`', why: 'That’s what DO NOTHING would leave.' },
        { text: '`125`', correct: true, why: 'Yes — existing 120 + incoming 5.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'ups-do-nothing',
      title: 'Add missing genres',
      prompt:
        'Make sure the genres **Fantasy**, **Horror** and **Poetry** exist — insert those that are missing, without errors for those that already exist (`genres.name` is unique).',
      hints: ["`INSERT INTO genres (name) VALUES ('Fantasy'), ('Horror'), ('Poetry') ON CONFLICT DO NOTHING;`"],
      solution: "INSERT INTO genres (name)\nVALUES ('Fantasy'), ('Horror'), ('Poetry')\nON CONFLICT DO NOTHING;",
      wrong: ["INSERT INTO genres (name) VALUES ('Horror');"],
      requires: [{ pattern: 'ON\\s+CONFLICT', message: 'Use `ON CONFLICT` so that existing genres don’t cause an error.' }],
      check: { kind: 'state', queries: [{ label: 'the genre names', sql: 'SELECT name FROM genres ORDER BY name', ordered: true }] },
    },
    {
      id: 'ups-counter',
      title: 'Page view counter',
      prompt:
        'The table `book_views (book_id primary key, views)` counts page views. Today’s batch: book **1** got **10** views, book **6** got **3**, and book **13** (not in the table yet) got **7**. Record them with **one** upsert that **adds** the new views to the existing counts.',
      hints: [
        'Insert three rows: `(1, 10), (6, 3), (13, 7)`.',
        '`ON CONFLICT (book_id) DO UPDATE SET views = book_views.views + EXCLUDED.views`',
      ],
      solution:
        'INSERT INTO book_views (book_id, views)\nVALUES (1, 10), (6, 3), (13, 7)\nON CONFLICT (book_id) DO UPDATE\nSET views = book_views.views + EXCLUDED.views;',
      wrong: [
        'INSERT INTO book_views (book_id, views) VALUES (1, 10), (6, 3), (13, 7) ON CONFLICT (book_id) DO UPDATE SET views = EXCLUDED.views;',
        'INSERT INTO book_views (book_id, views) VALUES (1, 10), (6, 3), (13, 7) ON CONFLICT DO NOTHING;',
      ],
      check: { kind: 'state', queries: [viewsState] },
    },
    {
      id: 'ups-sync-prices',
      title: 'Sync prices from a feed',
      prompt:
        'A publisher sends prices in `price_feed (book_id, price)`. Copy them into `current_prices (book_id, price, changed)` with **one** `INSERT … SELECT … ON CONFLICT`:\n\n- books not yet in `current_prices` are inserted (with `changed` = its default, `false`),\n- for books already there, set the **new price** and `changed = true`.',
      hints: [
        '`INSERT INTO current_prices (book_id, price) SELECT book_id, price FROM price_feed`',
        '`ON CONFLICT (book_id) DO UPDATE SET price = EXCLUDED.price, changed = true`',
      ],
      solution:
        'INSERT INTO current_prices (book_id, price)\nSELECT book_id, price FROM price_feed\nON CONFLICT (book_id) DO UPDATE\nSET price = EXCLUDED.price, changed = true;',
      wrong: [
        'INSERT INTO current_prices (book_id, price) SELECT book_id, price FROM price_feed ON CONFLICT (book_id) DO UPDATE SET price = EXCLUDED.price;',
        'INSERT INTO current_prices (book_id, price) SELECT book_id, price FROM price_feed ON CONFLICT DO NOTHING;',
      ],
      check: { kind: 'state', queries: [{ label: 'current_prices', sql: 'SELECT * FROM current_prices ORDER BY book_id', ordered: true }] },
      explanation: 'Book 2 is marked `changed` even though its price is the same — add `WHERE current_prices.price <> EXCLUDED.price` to the DO UPDATE if you want to skip no-op updates.',
    },
    {
      id: 'ups-email-import',
      title: 'Import customers by email',
      prompt:
        'Import two customers. If a customer with the same **email** exists, update their `city` (and only the city) to the imported value; otherwise insert them:\n\n| first_name | last_name | email | city | country |\n|---|---|---|---|---|\n| James | Smith | james.smith@example.com | Bristol | United Kingdom |\n| Mia | Schulz | mia.schulz@example.de | Hamburg | Germany |',
      hints: [
        'Conflict target: `ON CONFLICT (email)`.',
        '`DO UPDATE SET city = EXCLUDED.city`',
      ],
      solution:
        "INSERT INTO customers (first_name, last_name, email, city, country)\nVALUES ('James', 'Smith', 'james.smith@example.com', 'Bristol', 'United Kingdom'),\n       ('Mia', 'Schulz', 'mia.schulz@example.de', 'Hamburg', 'Germany')\nON CONFLICT (email) DO UPDATE\nSET city = EXCLUDED.city;",
      wrong: [
        "INSERT INTO customers (first_name, last_name, email, city, country) VALUES ('James', 'Smith', 'james.smith@example.com', 'Bristol', 'United Kingdom'), ('Mia', 'Schulz', 'mia.schulz@example.de', 'Hamburg', 'Germany') ON CONFLICT (email) DO NOTHING;",
      ],
      check: {
        kind: 'state',
        queries: [{ label: 'the customers table', sql: 'SELECT customer_id, first_name, email, city, country FROM customers ORDER BY customer_id', ordered: true }],
      },
    },
    {
      id: 'ups-fix-target',
      title: 'No matching constraint',
      variant: 'fix',
      prompt:
        'This upsert should add 1 view to book 4 — or start counting at 1 if the book isn’t in `book_views` yet. It fails. Fix it.',
      starter: 'INSERT INTO book_views (book_id, views)\nVALUES (4, 1)\nON CONFLICT (views) DO UPDATE\nSET views = book_views.views + 1;',
      hints: ['The conflict target must be a column with a unique constraint or primary key.', 'In `book_views`, that’s `book_id`.'],
      solution: 'INSERT INTO book_views (book_id, views)\nVALUES (4, 1)\nON CONFLICT (book_id) DO UPDATE\nSET views = book_views.views + 1;',
      check: { kind: 'state', queries: [viewsState] },
    },
  ],
} satisfies SectionDef
