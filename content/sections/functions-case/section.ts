import type { SectionDef } from '../../../src/types'

export default {
  title: 'Built-in functions and CASE',
  summary: 'Text, math and date functions, and conditional values with CASE.',
  quiz: [
    {
      id: 'func-q1',
      question: 'This query puts a book priced `14.99` into a price band. Which band does it get?',
      code: "SELECT CASE\n         WHEN price > 10 THEN 'standard'\n         WHEN price > 14 THEN 'premium'\n         ELSE 'budget'\n       END AS band\nFROM (SELECT 14.99 AS price) AS book;",
      runCode: true,
      verify: { value: 'standard' },
      options: [
        { text: '`standard`', correct: true, why: 'Yes — CASE stops at the **first** true condition. `14.99 > 10` is true, so it never checks `> 14`. Because of the order, no book can ever be `premium`: the narrower condition has to come first.' },
        { text: '`premium`', why: '`14.99 > 14` is true, but CASE never gets there: the first WHEN (`> 10`) already matched.' },
        { text: 'Both `standard` and `premium`', why: 'CASE always returns exactly one value per row: the THEN of the first WHEN that is true.' },
      ],
    },
    {
      id: 'func-q2',
      question: "What does `SELECT 'Mr. ' || NULL;` return?",
      options: [
        { text: '`Mr. `', why: 'That’s what `concat(\'Mr. \', NULL)` would return. `||` follows the NULL rule.' },
        { text: '`NULL`', correct: true, why: 'Right — concatenating with NULL yields NULL. Use `concat()` or `COALESCE` to avoid that.' },
        { text: 'An error', why: 'It’s valid; the result is just NULL.' },
      ],
    },
    {
      id: 'func-q3',
      question: "What is `date_trunc('month', DATE '2025-03-17')`?",
      options: [
        { text: '`2025-03-01 00:00:00`', correct: true, why: 'Correct — it rounds down to the first moment of that month. Great for grouping by month.' },
        { text: '`3`', why: 'That’s what `extract(month from …)` returns.' },
        { text: '`2025-03-31`', why: 'date_trunc rounds *down*, to the start of the period.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'func-email-domain',
      title: 'Email domains',
      prompt: 'Show each customer’s `email` and the part after the `@`, **lowercased**, as **`domain`**.',
      hints: ["`split_part(email, '@', 2)` returns the part after `@`.", 'Wrap it in `lower(...)`.'],
      solution: "SELECT email, lower(split_part(email, '@', 2)) AS domain FROM customers;",
      wrong: ["SELECT email, split_part(email, '@', 2) AS domain FROM customers;", "SELECT email, lower(split_part(email, '@', 1)) AS domain FROM customers;"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'func-long-titles',
      title: 'Long titles',
      prompt: 'List `title` and its length as **`title_length`** for books whose title is **longer than 25 characters**, longest first.',
      hints: ['`length(title)` — you can use it in WHERE and ORDER BY too.', 'ORDER BY can use the alias: `ORDER BY title_length DESC`.'],
      solution: 'SELECT title, length(title) AS title_length FROM books WHERE length(title) > 25 ORDER BY title_length DESC;',
      wrong: ['SELECT title, length(title) AS title_length FROM books WHERE length(title) >= 25 ORDER BY title_length DESC;'],
      check: { kind: 'result', ordered: true, orderKeys: [1], matchColumnNames: true },
    },
    {
      id: 'func-order-month',
      title: 'Orders in 2024 by month',
      prompt:
        'For orders placed in **2024**, show `order_id`, `order_date` and the month number as **`month`** (1–12). Use `extract`.',
      hints: ['`extract(month from order_date) AS month`', 'Filter the year: `extract(year from order_date) = 2024` (or a date range).'],
      solution:
        'SELECT order_id, order_date, extract(month from order_date) AS month FROM orders WHERE extract(year from order_date) = 2024;',
      wrong: ['SELECT order_id, order_date, extract(month from order_date) AS month FROM orders;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'func-page-band',
      title: 'Short, medium or long',
      prompt:
        'Classify books by `pages` in a column **`size`**: `short` for under 250 pages, `medium` for 250–449, `long` for 450 or more. Show `title`, `pages`, `size`.',
      hints: ['Use `CASE WHEN pages < 250 THEN ... WHEN pages < 450 THEN ... ELSE ... END`.'],
      solution:
        "SELECT title, pages,\n  CASE WHEN pages < 250 THEN 'short' WHEN pages < 450 THEN 'medium' ELSE 'long' END AS size\nFROM books;",
      wrong: ["SELECT title, pages,\n  CASE WHEN pages < 450 THEN 'medium' WHEN pages < 250 THEN 'short' ELSE 'long' END AS size\nFROM books;"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'func-sale-price',
      title: 'Clearance sale',
      prompt:
        'Books with more than 20 copies in stock get **30% off**, others 10% off. Show `title`, `price` and **`sale_price`** rounded to **2 decimal places**.',
      hints: ['`price * CASE WHEN in_stock > 20 THEN 0.7 ELSE 0.9 END`', 'Wrap everything in `round(..., 2)`.'],
      solution: 'SELECT title, price, round(price * CASE WHEN in_stock > 20 THEN 0.7 ELSE 0.9 END, 2) AS sale_price FROM books;',
      wrong: ['SELECT title, price, price * CASE WHEN in_stock > 20 THEN 0.7 ELSE 0.9 END AS sale_price FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'func-shipping-fee',
      title: 'Clamped shipping fee',
      prompt:
        'Shipping costs **15% of the price**, but never less than **1.50** and never more than **2.50**. Show `title`, `price` and `shipping`, rounded to 2 decimals.',
      hints: ['`greatest(x, 1.50)` raises x to at least 1.50; `least(x, 2.50)` caps it at 2.50.', '`round(least(greatest(price * 0.15, 1.50), 2.50), 2)`'],
      solution: 'SELECT title, price, round(least(greatest(price * 0.15, 1.50), 2.50), 2) AS shipping\nFROM books;',
      wrong: [
        'SELECT title, price, round(greatest(price * 0.15, 1.50), 2) AS shipping FROM books;',
        'SELECT title, price, round(least(price * 0.15, 2.50), 2) AS shipping FROM books;',
      ],
      check: { kind: 'result' },
      explanation: 'A `CASE` with three branches gives the same result; `least(greatest(…))` is the compact idiom for clamping a value into a range.',
    },
    {
      id: 'func-fix-concat-null',
      title: 'Disappearing contact lines',
      variant: 'fix',
      prompt:
        'The shop prints a `contact` line for each customer: `email` and `phone` separated by ` | `. Customers without a phone get a NULL contact line. Fix it so they just get their email instead (keep the column name `contact`).',
      starter: "SELECT first_name, email || ' | ' || phone AS contact FROM customers;",
      hints: ['`|| NULL` makes the whole thing NULL.', "`concat_ws(' | ', email, phone)` skips NULL values."],
      solution: "SELECT first_name, concat_ws(' | ', email, phone) AS contact FROM customers;",
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
