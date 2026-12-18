import type { SectionDef } from '../../../src/types'

export default {
  title: 'Filtering rows with WHERE',
  summary: 'Comparison operators, AND / OR / NOT, BETWEEN and IN.',
  quiz: [
    {
      id: 'where-q1',
      question: 'Around this range, the book prices are `… 9.49, 9.99, 10.49, 10.99, 11.49 …` (one book at each price). How many rows does this query return?',
      code: 'SELECT title FROM books\nWHERE price BETWEEN 9.99 AND 10.99;',
      runCode: true,
      verify: { rows: 3 },
      options: [
        { text: '1', why: 'Only `10.49` is strictly between them — but BETWEEN includes both ends.' },
        { text: '3', correct: true, why: 'Right: 9.99 (Pride and Prejudice), 10.49 and 10.99 — the boundary values are included.' },
        { text: '4', why: 'Only three prices fall in the range 9.99–10.99 inclusive: 9.99, 10.49 and 10.99.' },
      ],
    },
    {
      id: 'where-q2',
      question: 'Which condition is equivalent to `WHERE a OR b AND c`?',
      options: [
        { text: '`WHERE (a OR b) AND c`', why: 'That would be the case if OR bound more tightly — but AND has higher precedence.' },
        { text: '`WHERE a OR (b AND c)`', correct: true, why: 'Correct — AND is evaluated before OR. Use parentheses to make your intent explicit.' },
        { text: 'It depends on the order of the rows.', why: 'Operator precedence is a fixed rule of the language.' },
      ],
    },
    {
      id: 'where-q3',
      question: 'Why does `WHERE country = \'poland\'` return no rows?',
      options: [
        { text: 'Because text comparison is case-sensitive and the data says `Poland`.', correct: true, why: 'Yes. `=` compares text exactly, including letter case.' },
        { text: 'Because `country` must be written in uppercase.', why: 'Column names are case-insensitive (when unquoted); the problem is the *value*.' },
        { text: 'Because text must be compared with `LIKE`, never `=`.', why: '`=` works fine for text; it just compares exactly.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'where-expensive',
      title: 'Expensive books',
      prompt: 'List the `title` and `price` of books that cost **more than 15**.',
      hints: ['Use `WHERE price > 15`.'],
      solution: 'SELECT title, price FROM books WHERE price > 15;',
      wrong: ['SELECT title, price FROM books WHERE price >= 14.99;', 'SELECT title, price FROM books;'],
      check: { kind: 'result' },
    },
    {
      id: 'where-out-of-stock',
      title: 'Out of stock',
      prompt: 'Which books are **out of stock** (`in_stock` is 0)? Show `book_id` and `title`.',
      hints: ['Equality is a single `=`.'],
      solution: 'SELECT book_id, title FROM books WHERE in_stock = 0;',
      wrong: ['SELECT book_id, title FROM books WHERE in_stock > 0;'],
      check: { kind: 'result' },
    },
    {
      id: 'where-uk-us',
      title: 'Customers in two countries',
      prompt:
        'Show `first_name`, `last_name` and `country` of customers from the **United Kingdom** or the **United States**. Use `IN`.',
      hints: ['Check the exact spelling of the countries in the data: `SELECT DISTINCT country FROM customers;`', "`WHERE country IN ('United Kingdom', 'United States')`"],
      solution: "SELECT first_name, last_name, country FROM customers WHERE country IN ('United Kingdom', 'United States');",
      wrong: ["SELECT first_name, last_name, country FROM customers WHERE country IN ('UK', 'USA');", "SELECT first_name, last_name, country FROM customers WHERE country = 'United Kingdom';"],
      requires: [{ pattern: '\\bIN\\s*\\(', message: 'The result is right, but this exercise asks you to practise `IN (...)`.' }],
      check: { kind: 'result' },
    },
    {
      id: 'where-60s-scifi',
      title: 'Sci-fi from the sixties',
      prompt:
        'Find **Science Fiction** books (`genre_id = 2`) published in the **1960s** (1960–1969, inclusive). Show `title` and `published_year`.',
      hints: ['You need two conditions joined with `AND`.', '`published_year BETWEEN 1960 AND 1969`'],
      solution: 'SELECT title, published_year FROM books WHERE genre_id = 2 AND published_year BETWEEN 1960 AND 1969;',
      wrong: [
        'SELECT title, published_year FROM books WHERE genre_id = 2 OR published_year BETWEEN 1960 AND 1969;',
        'SELECT title, published_year FROM books WHERE genre_id = 2 AND published_year > 1960 AND published_year < 1969;',
      ],
      check: { kind: 'result' },
    },
    {
      id: 'where-apostrophe',
      title: 'A title with an apostrophe',
      prompt: "Show the `title`, `price` and `in_stock` of the book **His Master's Voice**. Mind the apostrophe in the title.",
      hints: ['A single quote inside a text value is written twice.', "`WHERE title = 'His Master''s Voice'`"],
      solution: "SELECT title, price, in_stock\nFROM books\nWHERE title = 'His Master''s Voice';",
      wrong: ["SELECT title, price, in_stock FROM books WHERE title = 'His Masters Voice';", 'SELECT title, price, in_stock FROM books;'],
      check: { kind: 'result' },
      explanation: "`'His Master''s Voice'` is the standard way. `$$His Master's Voice$$` (dollar quoting) works too.",
    },
    {
      id: 'where-fix-precedence',
      title: 'The precedence trap',
      variant: 'fix',
      prompt:
        'The shop wants **Mystery (genre 4) or Fantasy (genre 3)** books that are **in stock** (`in_stock > 0`). This query returns an out-of-stock book too. Why? Fix it.',
      starter: 'SELECT title, genre_id, in_stock\nFROM books\nWHERE genre_id = 4 OR genre_id = 3 AND in_stock > 0;',
      hints: ['`AND` is evaluated before `OR`.', 'Wrap the `OR` part in parentheses.'],
      solution: 'SELECT title, genre_id, in_stock\nFROM books\nWHERE (genre_id = 4 OR genre_id = 3) AND in_stock > 0;',
      check: { kind: 'result' },
    },
    {
      id: 'where-fix-alias',
      title: 'Alias in WHERE',
      variant: 'fix',
      prompt:
        'This query should list books (`title` and `discounted` = price × 0.8) whose discounted price is **below 10**. It fails. Fix it while keeping the `discounted` column.',
      starter: 'SELECT title, price * 0.8 AS discounted\nFROM books\nWHERE discounted < 10;',
      hints: ['`WHERE` runs before the select list, so the alias doesn’t exist there yet.', 'Repeat the expression in WHERE: `WHERE price * 0.8 < 10`.'],
      solution: 'SELECT title, price * 0.8 AS discounted\nFROM books\nWHERE price * 0.8 < 10;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
