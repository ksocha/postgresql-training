import type { SectionDef } from '../../../src/types'

const JOIN = { pattern: '\\bJOIN\\b', message: 'The result looks right, but please practise the explicit `JOIN … ON` syntax here.' }

export default {
  title: 'Joins I: INNER JOIN',
  summary: 'Combine related tables with JOIN … ON, table aliases and multi-table joins.',
  quiz: [
    {
      id: 'join-q1',
      question: 'The shop has 30 books; one of them has a NULL `genre_id`. How many rows does this return?',
      code: 'SELECT b.title, g.name\nFROM books b\nJOIN genres g ON g.genre_id = b.genre_id;',
      runCode: true,
      verify: { rows: 29 },
      options: [
        { text: '30', why: 'The book with a NULL genre has no matching genre row, and an inner join drops it.' },
        { text: '29', correct: true, why: 'Correct — an INNER JOIN keeps only rows with a match.' },
        { text: '7 (one per genre)', why: 'A join doesn’t group anything; it produces one row per matching pair.' },
      ],
    },
    {
      id: 'join-q2',
      question: 'Order 5 has 3 items. After `orders JOIN order_items`, how many rows does order 5 produce?',
      code: 'SELECT o.order_id, o.order_date, oi.book_id\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.order_id\nWHERE o.order_id = 5;',
      runCode: true,
      verify: { rows: 3 },
      options: [
        { text: '1', why: 'Each item row matches the order, so the order appears once per item.' },
        { text: '3', correct: true, why: 'Right — joins can multiply rows. Keep that in mind when counting.' },
        { text: '4', why: 'There’s one combined row per matching pair: 1 order × 3 items = 3.' },
      ],
    },
    {
      id: 'join-q3',
      question: 'What causes the error *column reference "author_id" is ambiguous*?',
      options: [
        { text: 'Both joined tables have a column named `author_id`, and the query doesn’t say which one.', correct: true, why: 'Exactly — qualify it as `b.author_id` or `a.author_id` (or use `USING`).' },
        { text: '`author_id` contains duplicate values.', why: 'Duplicate values are fine. The problem is the *name*, which exists in two tables.' },
        { text: 'The tables are missing a primary key.', why: 'Ambiguity is about naming, not about keys.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'join-book-author',
      title: 'Books with their authors',
      prompt: 'List every book’s `title` together with the author’s `first_name` and `last_name`.',
      hints: ['`FROM books b JOIN authors a ON a.author_id = b.author_id`'],
      solution: 'SELECT b.title, a.first_name, a.last_name\nFROM books b\nJOIN authors a ON a.author_id = b.author_id;',
      wrong: ['SELECT b.title, a.first_name, a.last_name FROM books b, authors a;'],
      requires: [JOIN],
      check: { kind: 'result' },
    },
    {
      id: 'join-polish-authors-books',
      title: 'Polish literature',
      prompt: 'List the `title` and `published_year` of all books written by authors from **Poland**, oldest first.',
      hints: ["Join books with authors, then `WHERE a.country = 'Poland'`.", '`ORDER BY b.published_year`'],
      solution:
        "SELECT b.title, b.published_year\nFROM books b\nJOIN authors a ON a.author_id = b.author_id\nWHERE a.country = 'Poland'\nORDER BY b.published_year;",
      wrong: ["SELECT b.title, b.published_year FROM books b JOIN authors a ON a.author_id = b.author_id WHERE a.country = 'Poland' ORDER BY b.published_year DESC;"],
      requires: [JOIN],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'join-order-customer',
      title: 'Who placed which order?',
      prompt:
        'For every **pending** or **shipped** order, show `order_id`, `order_date`, `status` and the customer’s **`email`**.',
      hints: ["Join `orders` with `customers` on `customer_id`.", "`WHERE o.status IN ('pending', 'shipped')`"],
      solution:
        "SELECT o.order_id, o.order_date, o.status, c.email\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nWHERE o.status IN ('pending', 'shipped');",
      wrong: ["SELECT o.order_id, o.order_date, o.status, c.email FROM orders o JOIN customers c ON c.customer_id = o.order_id WHERE o.status IN ('pending', 'shipped');"],
      requires: [JOIN],
      check: { kind: 'result' },
    },
    {
      id: 'join-three-tables',
      title: 'Three tables',
      prompt: 'Show each book’s `title`, its author’s `last_name` (as **`author`**) and its genre `name` (as **`genre`**), sorted by title. (Books without a genre may be left out.)',
      hints: ['Two joins: books → authors, books → genres.', 'Alias the columns: `a.last_name AS author, g.name AS genre`.'],
      solution:
        'SELECT b.title, a.last_name AS author, g.name AS genre\nFROM books b\nJOIN authors a ON a.author_id = b.author_id\nJOIN genres g ON g.genre_id = b.genre_id\nORDER BY b.title;',
      wrong: ['SELECT b.title, a.last_name AS author, g.name AS genre FROM books b JOIN authors a ON a.author_id = b.author_id JOIN genres g ON g.genre_id = a.author_id ORDER BY b.title;'],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'join-copies-per-title',
      title: 'Best-selling books',
      prompt:
        'Which books sold the most copies? Show `title` and the total quantity ordered as **`copies_sold`**, top **5**, largest first (ties broken by title). Ignore cancelled orders.',
      hints: [
        'You need `order_items` (quantities), `books` (titles) and `orders` (status).',
        "`WHERE o.status <> 'cancelled'`, `GROUP BY b.title`, `sum(oi.quantity)`",
        '`ORDER BY copies_sold DESC, b.title LIMIT 5`',
      ],
      solution:
        "SELECT b.title, sum(oi.quantity) AS copies_sold\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN books b ON b.book_id = oi.book_id\nWHERE o.status <> 'cancelled'\nGROUP BY b.title\nORDER BY copies_sold DESC, b.title\nLIMIT 5;",
      wrong: [
        'SELECT b.title, sum(oi.quantity) AS copies_sold FROM order_items oi JOIN books b ON b.book_id = oi.book_id GROUP BY b.title ORDER BY copies_sold DESC, b.title LIMIT 5;',
        "SELECT b.title, count(*) AS copies_sold FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id WHERE o.status <> 'cancelled' GROUP BY b.title ORDER BY copies_sold DESC, b.title LIMIT 5;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'join-fix-ambiguous',
      title: 'Ambiguous column',
      variant: 'fix',
      prompt: 'This query should list each order with the customer’s last name. Fix the error.',
      starter: 'SELECT order_id, customer_id, last_name\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id;',
      hints: ['Which tables have a column called `customer_id`?', 'Qualify it: `o.customer_id`.'],
      solution: 'SELECT o.order_id, o.customer_id, c.last_name\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id;',
      check: { kind: 'result' },
    },
    {
      id: 'join-fix-explosion',
      title: 'Way too many rows',
      variant: 'fix',
      prompt:
        'The query should list every order item with the book title: `order_id`, `title`, `quantity`. It returns thousands of rows. Find the mistake.',
      starter: 'SELECT oi.order_id, b.title, oi.quantity\nFROM order_items oi\nJOIN books b ON b.book_id = b.book_id;',
      hints: ['Look at the ON condition: what does it compare?', 'It should connect the two tables: `b.book_id = oi.book_id`.'],
      solution: 'SELECT oi.order_id, b.title, oi.quantity\nFROM order_items oi\nJOIN books b ON b.book_id = oi.book_id;',
      check: { kind: 'result' },
      explanation: '`b.book_id = b.book_id` is true for every pair, so every item was combined with every book (145 × 30 rows).',
    },
  ],
} satisfies SectionDef
