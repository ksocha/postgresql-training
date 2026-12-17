import type { SectionDef } from '../../../src/types'

export default {
  title: 'Databases, tables and SQL',
  summary: 'What a relational database is, what SQL is, and where PostgreSQL fits in.',
  quiz: [
    {
      id: 'intro-q1',
      question: 'The `books` table has a column `author_id`. What is it most likely?',
      options: [
        { text: 'The primary key of `books`.', why: 'The primary key of `books` is `book_id` — it identifies each book.' },
        {
          text: 'A foreign key that points to a row in `authors`.',
          correct: true,
          why: 'Right. It stores the id of the author row instead of repeating the author’s name in every book.',
        },
        { text: 'A comment column for notes about the author.', why: 'Column names ending in `_id` usually hold identifiers, and this one references `authors`.' },
      ],
    },
    {
      id: 'intro-q2',
      question: 'You run `SELECT * FROM books;` twice. Are the rows guaranteed to come back in the same order?',
      options: [
        { text: 'Yes, always in the order they were inserted.', why: 'This is a common misconception. Without `ORDER BY`, the order is whatever is cheapest for the database — it can change.' },
        { text: 'Yes, always sorted by the primary key.', why: 'Postgres does not sort unless you ask. Small tables often *look* sorted, but that is luck, not a guarantee.' },
        { text: 'No — without `ORDER BY` the order is not guaranteed.', correct: true, why: 'Correct. Rows in a table are an unordered set. Use `ORDER BY` when order matters.' },
      ],
    },
    {
      id: 'intro-q3',
      question: 'Which statement is true about SQL keywords?',
      options: [
        { text: 'They must be written in UPPERCASE.', why: 'UPPERCASE is only a convention that makes queries easier to read.' },
        { text: 'They are case-insensitive: `select` and `SELECT` are the same.', correct: true, why: 'Yes. The UPPERCASE style is just a readability convention.' },
        { text: 'Lowercase keywords only work in PostgreSQL.', why: 'All SQL databases treat keywords case-insensitively.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'intro-authors',
      title: 'Your first table',
      prompt: 'Show **all columns and all rows** of the `authors` table.',
      hints: ['`*` means "all columns".', 'The pattern is `SELECT * FROM table_name;`'],
      solution: 'SELECT * FROM authors;',
      wrong: ['SELECT * FROM books;', 'SELECT first_name FROM authors;'],
      check: { kind: 'result' },
    },
    {
      id: 'intro-two-statements',
      title: 'Two statements at once',
      prompt:
        'Write **two** statements in the editor: first one that shows all rows of `genres`, then one that shows all rows of `employees`.\n\nWhen there are several statements, the checker looks at the result of the **last** one.',
      hints: ['Separate the statements with a semicolon `;`.', 'Make sure the `employees` query comes last.'],
      solution: 'SELECT * FROM genres;\nSELECT * FROM employees;',
      wrong: ['SELECT * FROM employees;\nSELECT * FROM genres;'],
      requires: [{ pattern: 'genres', message: 'Include the query for `genres` too (as the first statement).' }],
      check: { kind: 'result' },
    },
    {
      id: 'intro-fix-typo',
      title: 'A typo',
      variant: 'fix',
      prompt: 'This query should list every customer, but Postgres rejects it. Read the error message, then fix the query.',
      starter: 'SELECT * FORM customers;',
      hints: ['Look closely at the word between `*` and `customers`.'],
      solution: 'SELECT * FROM customers;',
      check: { kind: 'result' },
      explanation:
        'Error messages point at the place where Postgres got confused (`at or near "FORM"`). Reading them carefully is one of the most useful SQL skills.',
    },
  ],
} satisfies SectionDef
