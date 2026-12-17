import type { SectionDef } from '../../../src/types'

export default {
  title: 'Subqueries',
  summary: 'Queries inside queries: scalar subqueries, IN, EXISTS, correlated subqueries and derived tables.',
  quiz: [
    {
      id: 'sub-q1',
      question: 'Why does this return **no rows**, even though the Poetry genre has no books?',
      code: 'SELECT name FROM genres\nWHERE genre_id NOT IN (SELECT genre_id FROM books);',
      runCode: true,
      verify: { rows: 0 },
      options: [
        { text: 'Because every genre has at least one book.', why: 'Poetry has none — try the NOT EXISTS version in the intro.' },
        { text: 'Because the subquery returns a NULL (a book without a genre), so `NOT IN` is never true.', correct: true, why: 'Exactly — `x <> NULL` is unknown, which makes the whole `NOT IN` unknown. Use `NOT EXISTS`.' },
        { text: 'Because NOT IN can’t be used with subqueries.', why: 'It can — it’s just NULL-unsafe.' },
      ],
    },
    {
      id: 'sub-q2',
      question: 'What makes a subquery **correlated**?',
      options: [
        { text: 'It returns more than one column.', why: 'The number of columns has nothing to do with correlation.' },
        { text: 'It references a column of the outer query.', correct: true, why: 'Right — e.g. `WHERE r.customer_id = c.customer_id`, where `c` belongs to the outer query.' },
        { text: 'It appears in the FROM clause.', why: 'That’s a derived table; correlation is about referencing the outer query.' },
      ],
    },
    {
      id: 'sub-q3',
      question: 'Which subquery may be used in `WHERE price > ( … )`?',
      options: [
        { text: '`SELECT price FROM books`', why: 'That returns many rows; a comparison needs exactly one value — it would be an error.' },
        { text: '`SELECT max(price) FROM books WHERE genre_id = 2`', correct: true, why: 'Yes — an aggregate without GROUP BY returns exactly one row and one column.' },
        { text: '`SELECT title, price FROM books LIMIT 1`', why: 'Two columns — a scalar subquery must return exactly one column.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'sub-above-avg-pages',
      title: 'Longer than average',
      prompt: 'List `title` and `pages` of books with **more pages than the average** book, longest first.',
      hints: ['`WHERE pages > (SELECT avg(pages) FROM books)`'],
      solution: 'SELECT title, pages FROM books WHERE pages > (SELECT avg(pages) FROM books) ORDER BY pages DESC;',
      wrong: ['SELECT title, pages FROM books WHERE pages > 300 ORDER BY pages DESC;', 'SELECT title, pages FROM books WHERE pages < (SELECT avg(pages) FROM books) ORDER BY pages DESC;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'sub-in-reviewed',
      title: 'Reviewed books',
      prompt: 'List the `title` of every book that has at least one **5-star** review. Use `IN` with a subquery.',
      hints: ['`WHERE book_id IN (SELECT book_id FROM reviews WHERE rating = 5)`'],
      solution: 'SELECT title FROM books WHERE book_id IN (SELECT book_id FROM reviews WHERE rating = 5);',
      wrong: ['SELECT title FROM books WHERE book_id IN (SELECT book_id FROM reviews);', 'SELECT b.title FROM books b JOIN reviews r ON r.book_id = b.book_id WHERE r.rating = 5;'],
      requires: [{ pattern: '\\bIN\\s*\\(\\s*SELECT', message: 'Use `IN (SELECT …)` for this exercise.' }],
      check: { kind: 'result' },
      explanation: 'Note that a JOIN would list a book twice if it had two 5-star reviews — `IN` just checks membership, so each book appears once.',
    },
    {
      id: 'sub-not-exists-authors',
      title: 'Authors without books',
      prompt: 'Which authors have **no books** in the shop? Show `first_name` and `last_name`. Use `NOT EXISTS`.',
      hints: ['`WHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.author_id)`'],
      solution: 'SELECT a.first_name, a.last_name\nFROM authors a\nWHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.author_id);',
      wrong: ['SELECT a.first_name, a.last_name FROM authors a WHERE EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.author_id);'],
      requires: [{ pattern: 'NOT\\s+EXISTS', message: 'Use `NOT EXISTS` for this exercise.' }],
      check: { kind: 'result' },
    },
    {
      id: 'sub-correlated-review-count',
      title: 'Review counts',
      prompt:
        'For every book show `title` and its number of reviews as **`reviews`** (0 if none), using a **correlated subquery in the select list**. Sort by `reviews` descending, then by title.',
      hints: ['`(SELECT count(*) FROM reviews r WHERE r.book_id = b.book_id) AS reviews`'],
      solution:
        'SELECT b.title,\n       (SELECT count(*) FROM reviews r WHERE r.book_id = b.book_id) AS reviews\nFROM books b\nORDER BY reviews DESC, b.title;',
      wrong: ['SELECT b.title, count(*) AS reviews FROM books b JOIN reviews r ON r.book_id = b.book_id GROUP BY b.title ORDER BY reviews DESC, b.title;'],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'sub-derived-avg-order',
      title: 'Average order value',
      prompt:
        'What is the **average value of an order** (sum of its items’ `quantity * unit_price`)? Consider all orders in `order_items`. Return one column **`avg_order_value`** rounded to 2 decimals.',
      hints: [
        'First compute the total per order in a subquery in FROM (`GROUP BY order_id`).',
        'Then `SELECT round(avg(total), 2) AS avg_order_value FROM (...) AS t`.',
      ],
      solution:
        'SELECT round(avg(total), 2) AS avg_order_value\nFROM (\n  SELECT order_id, sum(quantity * unit_price) AS total\n  FROM order_items\n  GROUP BY order_id\n) AS t;',
      wrong: ['SELECT round(avg(quantity * unit_price), 2) AS avg_order_value FROM order_items;'],
      check: { kind: 'result', matchColumnNames: true },
      explanation: '`avg(quantity * unit_price)` would average *items*, not *orders* — the two-step query is essential here.',
    },
    {
      id: 'sub-fix-not-in',
      title: 'The missing genre',
      variant: 'fix',
      prompt: 'This query should return the genres that have no books, but returns nothing. Fix it.',
      starter: 'SELECT name FROM genres\nWHERE genre_id NOT IN (SELECT genre_id FROM books);',
      hints: ['The subquery returns a NULL.', 'Rewrite with `NOT EXISTS`, or exclude NULLs inside the subquery (`WHERE genre_id IS NOT NULL`).'],
      solution: 'SELECT g.name FROM genres g\nWHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.genre_id = g.genre_id);',
      check: { kind: 'result' },
    },
  ],
} satisfies SectionDef
