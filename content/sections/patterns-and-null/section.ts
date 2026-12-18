import type { SectionDef } from '../../../src/types'

export default {
  title: 'Patterns and NULL',
  summary: 'LIKE / ILIKE wildcards, the meaning of NULL, IS NULL and COALESCE.',
  quiz: [
    {
      id: 'null-q1',
      question: 'What does `SELECT NULL = NULL;` return?',
      code: 'SELECT NULL = NULL AS result;',
      runCode: true,
      verify: { value: null },
      options: [
        { text: '`true`', why: 'Two unknown values are not *known* to be equal, so the answer is unknown.' },
        { text: '`false`', why: 'They are not known to be different either. The answer is "unknown".' },
        { text: '`NULL`', correct: true, why: 'Correct. Comparisons with NULL yield NULL. That’s why you use `IS NULL` instead.' },
      ],
    },
    {
      id: 'null-q2',
      question: "Which pattern matches `'Emma'` but **not** `'Emmanuel'`?",
      options: [
        { text: "`LIKE 'Emm%'`", why: '`%` matches any sequence, so `Emmanuel` matches too.' },
        { text: "`LIKE 'E___'`", correct: true, why: 'Yes: `E` followed by exactly three characters (`_` = one character each). `Emmanuel` is longer.' },
        { text: "`LIKE '%mm%'`", why: 'Both names contain `mm`.' },
      ],
    },
    {
      id: 'null-q3',
      question: 'A table has 10 rows; in 3 of them `discount` is NULL, in 2 it is `5`. How many rows does `WHERE discount <> 5` return?',
      options: [
        { text: '8', why: 'That would treat NULL as "different from 5". But `NULL <> 5` is NULL, so those rows are dropped.' },
        { text: '5', correct: true, why: 'Right: 10 − 2 (equal to 5) − 3 (NULL → condition unknown) = 5.' },
        { text: '7', why: 'The 3 NULL rows are not returned: their condition evaluates to NULL, not true.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'like-the',
      title: 'Titles starting with "The"',
      prompt: 'List the titles of books whose title **starts with** `The `.',
      hints: ["`LIKE 'The%'`", 'Only the `title` column is needed.'],
      solution: "SELECT title FROM books WHERE title LIKE 'The%';",
      wrong: ["SELECT title FROM books WHERE title LIKE '%The%';", "SELECT title FROM books WHERE title = 'The';"],
      check: { kind: 'result' },
    },
    {
      id: 'ilike-murder',
      title: 'Case-insensitive search',
      prompt: 'A customer searches for **"murder"**. Return the `title` of every book that contains this word anywhere, regardless of letter case.',
      hints: ['`ILIKE` ignores case.', "Put `%` on both sides: `'%murder%'`."],
      solution: "SELECT title FROM books WHERE title ILIKE '%murder%';",
      wrong: ["SELECT title FROM books WHERE title LIKE '%murder%';", "SELECT title FROM books WHERE title ILIKE 'murder%';"],
      check: { kind: 'result' },
    },
    {
      id: 'regex-uppercase-email',
      title: 'Emails that need cleaning',
      prompt:
        'Some customers typed their email with **capital letters**. List the `first_name` and `email` of every customer whose email contains **at least one uppercase letter**.',
      hints: ['A regular expression can describe "one uppercase letter": `[A-Z]`.', '`WHERE email ~ \'[A-Z]\'` (the `~` operator is case-sensitive).'],
      solution: "SELECT first_name, email\nFROM customers\nWHERE email ~ '[A-Z]';",
      wrong: ["SELECT first_name, email FROM customers WHERE email ~* '[A-Z]';", "SELECT first_name, email FROM customers WHERE email LIKE '%A%';"],
      check: { kind: 'result' },
      explanation: "`~*` would ignore case and match every email. Another correct answer: `WHERE email <> lower(email)`.",
    },
    {
      id: 'null-no-phone',
      title: 'Missing phone numbers',
      prompt: 'Which customers have **no phone number**? Show `first_name`, `last_name` and `email`.',
      hints: ['Missing values are NULL.', '`WHERE phone IS NULL`'],
      solution: 'SELECT first_name, last_name, email FROM customers WHERE phone IS NULL;',
      wrong: ["SELECT first_name, last_name, email FROM customers WHERE phone = '';"],
      check: { kind: 'result' },
    },
    {
      id: 'null-coalesce-city',
      title: 'A default for unknown values',
      prompt:
        'Show every customer’s `first_name`, `last_name`, and their city in a column named **`city`** — but where the city is unknown, show the text `Unknown` instead.',
      hints: ['`COALESCE(value, fallback)`', "`COALESCE(city, 'Unknown') AS city`"],
      solution: "SELECT first_name, last_name, COALESCE(city, 'Unknown') AS city FROM customers;",
      wrong: ['SELECT first_name, last_name, city FROM customers;', "SELECT first_name, last_name, COALESCE(city, 'unknown') AS city FROM customers;"],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'null-fix-not-classics',
      title: 'Where did the book go?',
      variant: 'fix',
      prompt:
        'The shop wants every book that is **not** in the Classics genre (`genre_id = 1`) — including books that don’t have a genre yet. This query misses one book. Fix it.',
      starter: 'SELECT book_id, title FROM books WHERE genre_id <> 1;',
      hints: ['Which book has a NULL `genre_id`? What is `NULL <> 1`?', 'Add `OR genre_id IS NULL`, or use `IS DISTINCT FROM 1`.'],
      solution: 'SELECT book_id, title FROM books WHERE genre_id IS DISTINCT FROM 1;',
      check: { kind: 'result' },
    },
    {
      id: 'null-fix-equals-null',
      title: 'Authors with unknown birth year',
      variant: 'fix',
      prompt: 'This query should find authors whose birth year is unknown, but it returns nothing. Fix it.',
      starter: 'SELECT first_name, last_name FROM authors WHERE birth_year = NULL;',
      hints: ['`= NULL` is never true.'],
      solution: 'SELECT first_name, last_name FROM authors WHERE birth_year IS NULL;',
      check: { kind: 'result' },
    },
  ],
} satisfies SectionDef
