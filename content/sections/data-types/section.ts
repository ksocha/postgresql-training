import type { SectionDef } from '../../../src/types'

export default {
  title: 'Data types and casting',
  summary: 'Numbers, text, booleans, dates and intervals — and converting between them.',
  quiz: [
    {
      id: 'types-q1',
      question: 'You are storing product prices. Which type is the **wrong** choice?',
      options: [
        { text: '`double precision`', correct: true, why: 'Right. Floating-point numbers are approximate (`0.1 + 0.2` isn’t exactly `0.3`), so rounding errors creep into totals. Never use them for money.' },
        { text: '`numeric(10, 2)`', why: 'This one is fine: `numeric` is exact, and `(10, 2)` allows up to 8 digits before and 2 after the decimal point.' },
        { text: '`bigint`, storing the price in cents', why: 'This one is fine too: integers are exact, and storing the smallest currency unit (1999 for 19.99) is a common design in payment systems.' },
      ],
    },
    {
      id: 'types-q-uuid',
      question: 'Why would a table use `uuid` primary keys instead of an identity `integer`?',
      options: [
        { text: 'UUIDs are smaller and faster to compare.', why: 'The opposite: a `uuid` takes 16 bytes, an `integer` 4. Identity integers are the more compact choice.' },
        { text: 'An application can generate a unique id itself, before talking to the database, and ids don’t reveal how many rows exist.', correct: true, why: 'Right — that’s the main reason. Identity integers are simpler and smaller; UUIDs shine when ids are created in many places or are visible to users.' },
        { text: 'UUIDs are always sorted by creation time.', why: 'Only time-based versions like `uuidv7()` are. `gen_random_uuid()` values are completely random.' },
      ],
    },
    {
      id: 'types-q2',
      question: 'What does this return?',
      code: "SELECT '2025-03-01'::date - '2025-02-01'::date AS diff;",
      runCode: true,
      verify: { value: '28' },
      options: [
        { text: '`28` (an integer number of days)', correct: true, why: 'Right — subtracting two dates gives the number of days between them. February 2025 has 28 days.' },
        { text: '`1 mon` (an interval)', why: 'Subtracting *timestamps* gives an interval; subtracting *dates* gives an integer number of days.' },
        { text: 'An error — you can’t subtract dates.', why: 'Date arithmetic is fully supported.' },
      ],
    },
    {
      id: 'types-q3',
      question: 'What is `9.6::integer`?',
      options: [
        { text: '`9`', why: 'A cast to integer rounds to the nearest whole number; it doesn’t truncate.' },
        { text: '`10`', correct: true, why: 'Correct — casting a decimal to integer rounds.' },
        { text: 'An error', why: 'Any number in range can be cast to integer.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'types-days-to-ship',
      title: 'Shipping time',
      prompt:
        'For every order that has been shipped (`shipped_date` is not NULL), show `order_id` and the number of days between ordering and shipping as **`days_to_ship`**.',
      hints: ['`date - date` gives a number of days.', '`shipped_date - order_date AS days_to_ship`, and filter with `IS NOT NULL`.'],
      solution: 'SELECT order_id, shipped_date - order_date AS days_to_ship FROM orders WHERE shipped_date IS NOT NULL;',
      wrong: [
        'SELECT order_id, shipped_date - order_date AS days_to_ship FROM orders;',
        'SELECT order_id, order_date - shipped_date AS days_to_ship FROM orders WHERE shipped_date IS NOT NULL;',
      ],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'types-average-page-price',
      title: 'Price per 100 pages',
      prompt:
        'For each book show `title` and **`price_per_100_pages`** = price divided by pages, multiplied by 100. The value must keep its decimals (don’t lose the fraction!).',
      hints: ['`price` is numeric, so `price / pages * 100` keeps decimals.', 'Watch out: `price / pages` is fine, but `100 / pages * price` would start with an integer division.'],
      solution: 'SELECT title, price / pages * 100 AS price_per_100_pages FROM books;',
      wrong: ['SELECT title, 100 / pages * price AS price_per_100_pages FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'types-cast-year',
      title: 'Years as text',
      prompt:
        'Produce a single column **`label`** for each book like `Emma (1815)`: the title, a space, and the published year in parentheses.\n\n*(In PostgreSQL `||` can glue text and numbers directly, but try an explicit cast: `published_year::text`.)*',
      hints: ["`title || ' (' || published_year::text || ')'`"],
      solution: "SELECT title || ' (' || published_year::text || ')' AS label FROM books;",
      wrong: ["SELECT title || ' ' || published_year::text AS label FROM books;"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'types-due-date',
      title: 'Payment due date',
      prompt: 'Show `order_id`, `order_date` and **`due_date`** = 14 days after the order date, for orders with status `pending`.',
      hints: ['`date + integer` adds days.', "`WHERE status = 'pending'`"],
      solution: "SELECT order_id, order_date, order_date + 14 AS due_date FROM orders WHERE status = 'pending';",
      wrong: ["SELECT order_id, order_date, order_date + 7 AS due_date FROM orders WHERE status = 'pending';"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'types-fix-ratio',
      title: 'The stock ratio is always zero',
      variant: 'fix',
      prompt:
        'Each book’s stock compared to 40 (the largest stock) should be a fraction like `0.625`. Instead, this query shows `0` for almost every book. Fix it with a cast, and keep the column name `stock_ratio`.',
      starter: 'SELECT title, in_stock / 40 AS stock_ratio FROM books;',
      hints: ['Both `in_stock` and `40` are integers.', 'Cast one side: `in_stock::numeric / 40`.'],
      solution: 'SELECT title, in_stock::numeric / 40 AS stock_ratio FROM books;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
