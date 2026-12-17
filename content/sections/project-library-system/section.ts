import type { SectionDef } from '../../../src/types'
import { columnsOf, probe } from '../../checks'

const STEP1 = `CREATE TABLE members (
  member_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  joined_on date NOT NULL DEFAULT current_date
);
CREATE TABLE books (
  book_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  author text NOT NULL,
  isbn text UNIQUE,
  copies integer NOT NULL DEFAULT 1 CHECK (copies >= 0)
);`

const STEP2 = `CREATE TABLE loans (
  loan_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  book_id integer NOT NULL REFERENCES books,
  member_id integer NOT NULL REFERENCES members,
  loaned_on date NOT NULL,
  due_on date NOT NULL,
  returned_on date,
  CHECK (due_on > loaned_on),
  CHECK (returned_on >= loaned_on)
);`

const STEP3 = `INSERT INTO members (full_name, email, joined_on) VALUES
  ('Ola Kowalska', 'ola@example.com', '2025-01-10'),
  ('Ben Carter', 'ben@example.com', '2025-02-01'),
  ('Ida Lund', 'ida@example.com', '2025-03-15');
INSERT INTO books (title, author, isbn, copies) VALUES
  ('Solaris', 'Stanisław Lem', '978-0156837507', 2),
  ('Emma', 'Jane Austen', '978-0141439587', 1),
  ('The Hobbit', 'J.R.R. Tolkien', '978-0547928227', 3),
  ('Beloved', 'Toni Morrison', '978-1400033416', 1);`

const LOANS = `INSERT INTO loans (book_id, member_id, loaned_on, due_on, returned_on) VALUES
  (1, 1, '2025-04-01', '2025-04-22', '2025-04-20'),
  (2, 2, '2025-04-10', '2025-05-01', NULL),
  (3, 1, '2025-05-02', '2025-05-23', NULL),
  (4, 3, '2025-05-05', '2025-05-26', '2025-05-30'),
  (3, 3, '2025-05-20', '2025-06-10', NULL);
UPDATE books SET copies = copies - 1 WHERE book_id IN (2, 3);
UPDATE books SET copies = copies - 1 WHERE book_id = 3;`

/** Probe statement: creates a member and a book, then tries to insert a loan with the given dates.
 *  Ids are looked up with subqueries because identity sequences don't roll back between probes. */
const loanProbe = (
  dates: string,
  member = '(SELECT max(member_id) FROM members)',
  book = '(SELECT max(book_id) FROM books)',
) =>
  `INSERT INTO members (full_name, email) VALUES ('A', 'a@x.com'); INSERT INTO books (title, author) VALUES ('T', 'A'); ` +
  `INSERT INTO loans (book_id, member_id, loaned_on, due_on, returned_on) VALUES (${book}, ${member}, ${dates})`

const membersBooks = [
  { label: 'members', sql: 'SELECT member_id, full_name, email, joined_on FROM members ORDER BY member_id', ordered: true },
  { label: 'books', sql: 'SELECT * FROM books ORDER BY book_id', ordered: true },
]
const loansState = { label: 'loans', sql: 'SELECT * FROM loans ORDER BY loan_id', ordered: true }
const copiesState = { label: 'book copies', sql: 'SELECT book_id, copies FROM books ORDER BY book_id', ordered: true }

export default {
  title: 'Project: Design a library system',
  summary: 'Design, constrain, load and operate a small library database from scratch.',
  kind: 'project',
  dataset: 'empty',
  quiz: [],
  exercises: [
    {
      id: 'p4-members-books',
      title: '1. Members and books',
      prompt:
        'Create the two core tables.\n\n**`members`**: `member_id` (integer, identity generated always, primary key), `full_name` (text, required), `email` (text, required, unique), `joined_on` (date, required, default `current_date`).\n\n**`books`**: `book_id` (integer, identity generated always, primary key), `title` (text, required), `author` (text, required), `isbn` (text, unique, optional), `copies` (integer, required, default 1, never negative).',
      hints: ['Two `CREATE TABLE` statements.', '`copies integer NOT NULL DEFAULT 1 CHECK (copies >= 0)`'],
      solution: STEP1,
      wrong: [STEP1.replace('CHECK (copies >= 0)', ''), STEP1.replace('email text NOT NULL UNIQUE', 'email text NOT NULL')],
      check: {
        kind: 'state',
        queries: [
          columnsOf('members'),
          columnsOf('books'),
          probe('the rules', [
            "INSERT INTO members (full_name, email) VALUES ('A', 'a@x.com'), ('B', 'a@x.com')",
            "INSERT INTO members (full_name, email) VALUES (NULL, 'b@x.com')",
            "INSERT INTO books (title, author, copies) VALUES ('T', 'A', -1)",
            "INSERT INTO books (title, author, isbn) VALUES ('T', 'A', '1'), ('U', 'B', '1')",
            "INSERT INTO books (title, author) VALUES ('T', 'A'), ('U', 'B')",
          ]),
        ],
      },
    },
    {
      id: 'p4-loans',
      title: '2. Loans',
      setup: STEP1,
      prompt:
        'Create **`loans`**:\n\n| column | rules |\n|---|---|\n| `loan_id` | integer, identity generated always, primary key |\n| `book_id` | required, references `books` |\n| `member_id` | required, references `members` |\n| `loaned_on` | date, required |\n| `due_on` | date, required, **must be after `loaned_on`** |\n| `returned_on` | date, optional (NULL = still borrowed), **can’t be before `loaned_on`** |',
      hints: [
        'Rules that compare two columns are table constraints: `CHECK (due_on > loaned_on)`.',
        'For `returned_on`: `CHECK (returned_on >= loaned_on)` — remember a CHECK passes when the condition is NULL, so open loans are fine.',
      ],
      solution: STEP2,
      wrong: [STEP2.replace('  CHECK (returned_on >= loaned_on)\n', '').replace('CHECK (due_on > loaned_on),', 'CHECK (due_on > loaned_on)'), STEP2.replace('REFERENCES members', '')],
      check: {
        kind: 'state',
        queries: [
          columnsOf('loans'),
          probe('the rules', [
            loanProbe("'2025-01-01', '2025-01-15', NULL"),
            loanProbe("'2025-01-15', '2025-01-01', NULL"),
            loanProbe("'2025-01-10', '2025-01-20', '2025-01-05'"),
            loanProbe("'2025-01-10', '2025-01-20', '2025-01-12'"),
            loanProbe("'2025-01-10', '2025-01-20', NULL", '(SELECT max(member_id) + 1 FROM members)'),
            loanProbe("'2025-01-10', '2025-01-20', NULL", undefined, '(SELECT max(book_id) + 1 FROM books)'),
          ]),
        ],
      },
    },
    {
      id: 'p4-load',
      title: '3. Load the catalogue',
      setup: STEP1 + '\n' + STEP2,
      prompt:
        'Insert the library’s members and books (let the ids be generated):\n\n**members**\n\n| full_name | email | joined_on |\n|---|---|---|\n| Ola Kowalska | ola@example.com | 2025-01-10 |\n| Ben Carter | ben@example.com | 2025-02-01 |\n| Ida Lund | ida@example.com | 2025-03-15 |\n\n**books**\n\n| title | author | isbn | copies |\n|---|---|---|---|\n| Solaris | Stanisław Lem | 978-0156837507 | 2 |\n| Emma | Jane Austen | 978-0141439587 | 1 |\n| The Hobbit | J.R.R. Tolkien | 978-0547928227 | 3 |\n| Beloved | Toni Morrison | 978-1400033416 | 1 |\n\nInsert them **in this order**, so they get ids 1, 2, 3 (and 4).',
      hints: ['One multi-row INSERT per table, listing the columns.'],
      solution: STEP3,
      wrong: [STEP3.replace("('Beloved', 'Toni Morrison', '978-1400033416', 1)", "('Beloved', 'Toni Morrison', '978-1400033416', 2)")],
      check: { kind: 'state', queries: membersBooks },
    },
    {
      id: 'p4-lend',
      title: '4. Lend a book',
      setup: [STEP1, STEP2, STEP3].join('\n'),
      prompt:
        '**Ben Carter** (member 2) borrows **Solaris** (book 1) on **2025-05-10**; it’s due 21 days later. In **one transaction**: record the loan (`due_on` = `loaned_on` + 21 days) and **decrease** the book’s `copies` by 1.',
      hints: ["`INSERT INTO loans (book_id, member_id, loaned_on, due_on) VALUES (1, 2, '2025-05-10', DATE '2025-05-10' + 21);`", '`UPDATE books SET copies = copies - 1 WHERE book_id = 1;`', 'Wrap both in `BEGIN; … COMMIT;`'],
      solution:
        "BEGIN;\nINSERT INTO loans (book_id, member_id, loaned_on, due_on)\nVALUES (1, 2, '2025-05-10', DATE '2025-05-10' + 21);\nUPDATE books SET copies = copies - 1 WHERE book_id = 1;\nCOMMIT;",
      wrong: [
        "BEGIN;\nINSERT INTO loans (book_id, member_id, loaned_on, due_on) VALUES (1, 2, '2025-05-10', DATE '2025-05-10' + 21);\nUPDATE books SET copies = copies - 1 WHERE book_id = 1;",
        "BEGIN;\nINSERT INTO loans (book_id, member_id, loaned_on, due_on) VALUES (1, 2, '2025-05-10', DATE '2025-05-10' + 21);\nCOMMIT;",
      ],
      requires: [{ pattern: '\\bBEGIN\\b|START\\s+TRANSACTION', message: 'Do both changes inside an explicit transaction (`BEGIN; … COMMIT;`).' }],
      check: { kind: 'state', queries: [loansState, copiesState] },
    },
    {
      id: 'p4-overdue',
      title: '5. Overdue report',
      setup: [STEP1, STEP2, STEP3, LOANS].join('\n'),
      prompt:
        'Some loans have been recorded. On **2025-06-01**, which loans are **overdue** — not returned yet, and the due date has passed? Show **`member`** (full name), **`title`**, `due_on` and **`days_overdue`** (days between the due date and 2025-06-01). Most overdue first.',
      hints: [
        'Join loans with members and books.',
        "`WHERE l.returned_on IS NULL AND l.due_on < '2025-06-01'`",
        "`DATE '2025-06-01' - l.due_on AS days_overdue`",
      ],
      solution:
        "SELECT m.full_name AS member, b.title, l.due_on, DATE '2025-06-01' - l.due_on AS days_overdue\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nJOIN books b ON b.book_id = l.book_id\nWHERE l.returned_on IS NULL AND l.due_on < '2025-06-01'\nORDER BY days_overdue DESC;",
      wrong: [
        "SELECT m.full_name AS member, b.title, l.due_on, DATE '2025-06-01' - l.due_on AS days_overdue FROM loans l JOIN members m ON m.member_id = l.member_id JOIN books b ON b.book_id = l.book_id WHERE l.due_on < '2025-06-01' ORDER BY days_overdue DESC;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p4-fix-return',
      title: '6. The broken return',
      variant: 'fix',
      setup: [STEP1, STEP2, STEP3, LOANS].join('\n'),
      prompt:
        'Ben returns **Emma** today, **2025-06-01** — that’s loan **2**. The script below records the return, but puts a copy back on the shelf of **every** book. Fix it so only the borrowed book’s `copies` goes up by one.',
      starter:
        "BEGIN;\nUPDATE loans SET returned_on = '2025-06-01' WHERE loan_id = 2;\nUPDATE books SET copies = copies + 1;\nCOMMIT;",
      hints: ['The second UPDATE has no WHERE.', 'Find the book of loan 2 with a subquery: `WHERE book_id = (SELECT book_id FROM loans WHERE loan_id = 2)`.'],
      solution:
        "BEGIN;\nUPDATE loans SET returned_on = '2025-06-01' WHERE loan_id = 2;\nUPDATE books SET copies = copies + 1\nWHERE book_id = (SELECT book_id FROM loans WHERE loan_id = 2);\nCOMMIT;",
      check: { kind: 'state', queries: [loansState, copiesState] },
    },
  ],
} satisfies SectionDef
