import type { SectionDef } from '../../../src/types'

export default {
  title: 'Your first SELECT',
  summary: 'Choose columns, compute expressions and name result columns with aliases.',
  quiz: [
    {
      id: 'select-q1',
      question: 'What does this query return?',
      code: 'SELECT 10 / 4 AS result;',
      runCode: true,
      verify: { value: '2' },
      options: [
        { text: '`2.5`', why: 'Both 10 and 4 are integers, so the division is an integer division: the fraction is dropped.' },
        { text: '`2`', correct: true, why: 'Correct — integer divided by integer gives an integer (truncated). Use `10.0 / 4` to get 2.5.' },
        { text: '`3`', why: 'Postgres truncates integer division towards zero; it does not round.' },
      ],
    },
    {
      id: 'select-q2',
      question: 'Which alias is written correctly?',
      options: [
        { text: "`SELECT price AS 'Book price' FROM books;`", why: "Single quotes create a text *value*, not a name — this is a syntax error." },
        { text: '`SELECT price AS "Book price" FROM books;`', correct: true, why: 'Yes. Identifiers with spaces or uppercase letters need double quotes.' },
        { text: '`SELECT price AS Book price FROM books;`', why: 'Without quotes, the space ends the alias, and `price` would be read as an unexpected extra word.' },
      ],
    },
    {
      id: 'select-q3',
      question: 'What is the result of `SELECT \'Jane\' || \' \' || \'Austen\';`?',
      options: [
        { text: '`Jane Austen`', correct: true, why: 'Right — `||` concatenates the three text values, including the space in the middle.' },
        { text: '`JaneAusten`', why: 'The middle value `\' \'` is a space, so it ends up between the names.' },
        { text: 'An error — you can’t add text.', why: '`||` is not addition; it is the concatenation operator for text.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'select-title-year',
      title: 'Pick columns',
      prompt: 'List the **title** and the **published year** of every book (in that column order).',
      hints: ['Look at the `books` table in the **Schema** view (top bar). The year column is called `published_year`.', 'Separate the columns with a comma.'],
      solution: 'SELECT title, published_year FROM books;',
      wrong: ['SELECT published_year, title FROM books;', 'SELECT * FROM books;'],
      check: { kind: 'result' },
    },
    {
      id: 'select-stock-value',
      title: 'Compute a value',
      prompt:
        'For each book, show its `title` and the total value of its stock — `price` multiplied by `in_stock` — in a column named **`stock_value`**.',
      hints: ['Multiplication uses `*`.', 'Name the computed column with `AS stock_value`.'],
      solution: 'SELECT title, price * in_stock AS stock_value FROM books;',
      wrong: ['SELECT title, price * in_stock FROM books;', 'SELECT title, price + in_stock AS stock_value FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'select-full-name',
      title: 'Glue text together',
      prompt:
        'Show every customer’s full name as one column called **`full_name`** (first name, a space, last name — e.g. `Anna Nowak`), followed by their `email`.',
      hints: ['Concatenate with `||`.', "Don't forget the space: `first_name || ' ' || last_name`."],
      solution: "SELECT first_name || ' ' || last_name AS full_name, email FROM customers;",
      wrong: [
        'SELECT first_name || last_name AS full_name, email FROM customers;',
        "SELECT first_name || ' ' || last_name AS name, email FROM customers;",
      ],
      check: { kind: 'result', matchColumnNames: true },
    },
    {
      id: 'select-quoted-alias',
      title: 'Friendly column names',
      prompt:
        'Show each book’s `title` and its price **with 23% VAT added** (`price * 1.23`). Name the columns exactly **`Title`** and **`Price incl. VAT`** (with capital letters and spaces).',
      hints: ['Aliases with capitals or spaces need double quotes: `AS "Title"`.', 'The second expression is `price * 1.23`.'],
      solution: 'SELECT title AS "Title", price * 1.23 AS "Price incl. VAT" FROM books;',
      wrong: ['SELECT title AS Title, price * 1.23 AS "Price incl. VAT" FROM books;', 'SELECT title AS "Title", price AS "Price incl. VAT" FROM books;'],
      check: { kind: 'result', matchColumnNames: true },
      explanation: 'Without double quotes, `AS Title` would be lowercased to `title`.',
    },
    {
      id: 'select-fix-quotes',
      title: 'Quote confusion',
      variant: 'fix',
      prompt:
        'This query should show each author’s last name in a column called `Surname`, and their country. It fails. Fix it.',
      starter: "SELECT last_name AS 'Surname', country FROM authors;",
      hints: ['Single quotes are for values; what are names quoted with?'],
      solution: 'SELECT last_name AS "Surname", country FROM authors;',
      check: { kind: 'result', matchColumnNames: true },
    },
  ],
} satisfies SectionDef
