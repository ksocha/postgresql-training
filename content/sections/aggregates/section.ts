import type { SectionDef } from '../../../src/types'

export default {
  title: 'Aggregate functions',
  summary: 'count, sum, avg, min, max — summarising many rows into one value.',
  quiz: [
    {
      id: 'agg-q1',
      question: 'The `customers` table has 20 rows; 3 customers have no phone (NULL). What does this return?',
      code: 'SELECT count(*), count(phone) FROM customers;',
      runCode: true,
      options: [
        { text: '`20, 20`', why: '`count(phone)` skips NULLs, so it can’t be 20.' },
        { text: '`20, 17`', correct: true, why: 'Right — `count(*)` counts rows, `count(phone)` counts non-NULL phones.' },
        { text: '`17, 17`', why: '`count(*)` counts every row regardless of NULLs.' },
      ],
    },
    {
      id: 'agg-q2',
      question: 'Values in a column are `10`, `20` and `NULL`. What is `avg()` of the column?',
      options: [
        { text: '`10`', why: 'That would treat NULL as 0: (10 + 20 + 0) / 3. Aggregates ignore NULLs instead.' },
        { text: '`15`', correct: true, why: 'Yes — the NULL is skipped: (10 + 20) / 2 = 15.' },
        { text: '`NULL`', why: 'Unlike `+`, aggregates don’t become NULL because of one NULL value; they skip it.' },
      ],
    },
    {
      id: 'agg-q3',
      question: 'Why does `SELECT title, max(price) FROM books;` fail?',
      options: [
        { text: '`max` doesn’t work on numeric columns.', why: 'It works on numbers, text and dates.' },
        {
          text: 'The query mixes a per-row column with an aggregate, without GROUP BY.',
          correct: true,
          why: 'Correct. The aggregate produces one value for all rows; Postgres can’t know which single `title` to show beside it.',
        },
        { text: 'Aggregates need a WHERE clause.', why: 'WHERE is optional; without it, all rows are aggregated.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'agg-count-books',
      title: 'How many books?',
      prompt: 'How many books does the shop have? Return a single number in a column called **`book_count`**.',
      hints: ['`count(*)`'],
      solution: 'SELECT count(*) AS book_count FROM books;',
      wrong: ['SELECT count(genre_id) AS book_count FROM books;', 'SELECT count(*) AS books FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'agg-price-stats',
      title: 'Price statistics',
      prompt:
        'Return three columns: **`cheapest`** (lowest price), **`most_expensive`** and **`average`** (average price **rounded to 2 decimals**).',
      hints: ['`min(price)`, `max(price)`, `round(avg(price), 2)`'],
      solution: 'SELECT min(price) AS cheapest, max(price) AS most_expensive, round(avg(price), 2) AS average FROM books;',
      wrong: ['SELECT min(price) AS cheapest, max(price) AS most_expensive, avg(price) AS average FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'agg-polish-cities',
      title: 'Polish cities',
      prompt:
        'In how many **different cities** do our **Polish** customers live? Return one column **`cities`**. (Customers with an unknown city don’t count.)',
      hints: ["Filter first: `WHERE country = 'Poland'`.", '`count(DISTINCT city)` — and it ignores NULLs automatically.'],
      solution: "SELECT count(DISTINCT city) AS cities FROM customers WHERE country = 'Poland';",
      wrong: ["SELECT count(city) AS cities FROM customers WHERE country = 'Poland';", "SELECT count(*) AS cities FROM customers WHERE country = 'Poland';"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'agg-units-sold',
      title: 'Units sold of one book',
      prompt: 'How many copies of **The Hobbit** (`book_id = 6`) have been ordered in total? Return one column **`copies`**.',
      hints: ['The data is in `order_items`.', 'Sum the `quantity` column for that book.'],
      solution: 'SELECT sum(quantity) AS copies FROM order_items WHERE book_id = 6;',
      wrong: ['SELECT count(*) AS copies FROM order_items WHERE book_id = 6;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'agg-filter-status',
      title: 'Order status overview',
      prompt:
        'In **one row**, return: **`total`** (all orders), **`delivered`** (orders with status `delivered`) and **`open`** (status `pending` or `shipped`). Use `FILTER`.',
      hints: ["`count(*) FILTER (WHERE status = 'delivered')`", "For open orders: `FILTER (WHERE status IN ('pending', 'shipped'))`"],
      solution:
        "SELECT count(*) AS total,\n       count(*) FILTER (WHERE status = 'delivered') AS delivered,\n       count(*) FILTER (WHERE status IN ('pending', 'shipped')) AS open\nFROM orders;",
      wrong: ["SELECT count(*) AS total, count(*) FILTER (WHERE status = 'delivered') AS delivered, count(*) FILTER (WHERE status = 'pending') AS open FROM orders;"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'agg-fix-where',
      title: 'Aggregate in the wrong place',
      variant: 'fix',
      prompt:
        'We want the **total value of the items in order 12** (`quantity * unit_price`, summed) as `order_total`. The query below fails. Fix it.',
      starter: 'SELECT order_id, sum(quantity * unit_price) AS order_total\nFROM order_items\nWHERE order_id = 12;',
      hints: ['Read the error: `order_id` is a plain column next to an aggregate.', 'You already know the order id — just drop that column from the select list.'],
      solution: 'SELECT sum(quantity * unit_price) AS order_total\nFROM order_items\nWHERE order_id = 12;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
