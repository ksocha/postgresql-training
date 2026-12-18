import type { SectionDef } from '../../../src/types'
import { columnsOf, probe } from '../../checks'

export default {
  title: 'Schema design basics',
  summary: 'Normalization, one-to-many and many-to-many relationships, and choosing keys.',
  quiz: [
    {
      id: 'design-q1',
      question: 'A `books` table has a column `author_names` containing values like `\'Terry Pratchett, Neil Gaiman\'`. Which rule does this break?',
      options: [
        { text: 'First normal form: one value per cell.', correct: true, why: 'Right — a list in one cell can’t be joined, constrained or searched reliably. Use a book–author junction table.' },
        { text: 'Third normal form.', why: '3NF is about columns depending on other non-key columns. Lists in cells violate 1NF already.' },
        { text: 'None — text columns can hold anything.', why: 'Technically yes, but it breaks the relational model and makes queries fragile.' },
      ],
    },
    {
      id: 'design-q-2nf',
      question: 'An `enrollments` table has the primary key `(student_id, course_id)` and the columns `enrolled_on` and `course_title`. Which normal form does `course_title` break?',
      options: [
        { text: 'First normal form.', why: 'Every cell holds a single value, so 1NF is fine.' },
        { text: 'Second normal form.', correct: true, why: 'Right — `course_title` depends only on `course_id`, which is just part of the composite key. It belongs in `courses`. (`enrolled_on` is fine: it describes the pair.)' },
        { text: 'Third normal form.', why: '3NF is about a column depending on another non-key column. Here `course_title` depends on part of the key, which is the 2NF rule.' },
      ],
    },
    {
      id: 'design-q2',
      question: 'Students can enroll in many courses, and courses have many students. How do you model this?',
      options: [
        { text: 'A `course_id` column in `students`.', why: 'That allows only one course per student (1:N).' },
        { text: 'A `student_ids` text column in `courses`.', why: 'That’s a list in a cell — a 1NF violation.' },
        { text: 'A junction table `enrollments (student_id, course_id)` with foreign keys to both.', correct: true, why: 'Correct — the standard way to model N:M.' },
      ],
    },
    {
      id: 'design-q3',
      question: '`order_items` stores `unit_price`, although `books` also has `price`. Is that redundant?',
      options: [
        { text: 'Yes — it should be removed and read from `books`.', why: 'The book price changes over time; the order must remember what the customer actually paid.' },
        { text: 'No — it records the price at the time of the order, which is a different fact.', correct: true, why: 'Exactly. Historical values are not redundancy.' },
        { text: 'Yes, but it’s needed for performance.', why: 'The reason is correctness, not speed.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'design-publishers',
      title: 'Add publishers (one-to-many)',
      prompt:
        'Each book is published by one publisher; a publisher publishes many books. In the bookstore:\n\n1. create **`publishers`**: `publisher_id` (integer, identity generated always, primary key), `name` (text, required, **unique**);\n2. add a column **`publisher_id`** (integer, optional) to `books` that **references** `publishers`.',
      hints: [
        '`CREATE TABLE publishers (publisher_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL UNIQUE);`',
        '`ALTER TABLE books ADD COLUMN publisher_id integer REFERENCES publishers;`',
      ],
      solution:
        'CREATE TABLE publishers (\n  publisher_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nALTER TABLE books ADD COLUMN publisher_id integer REFERENCES publishers;',
      wrong: [
        'CREATE TABLE publishers (publisher_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL UNIQUE);\nALTER TABLE books ADD COLUMN publisher_id integer;',
        'CREATE TABLE publishers (publisher_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL);\nALTER TABLE books ADD COLUMN publisher_id integer REFERENCES publishers;',
      ],
      check: {
        kind: 'state',
        queries: [
          columnsOf('publishers'),
          columnsOf('books'),
          probe('the rules', [
            "INSERT INTO publishers (name) VALUES ('Penguin')",
            "INSERT INTO publishers (name) VALUES ('Penguin'), ('Penguin')",
            'UPDATE books SET publisher_id = 99 WHERE book_id = 1',
            "INSERT INTO publishers (name) VALUES ('Penguin'); UPDATE books SET publisher_id = (SELECT max(publisher_id) FROM publishers) WHERE book_id = 1",
          ]),
        ],
      },
    },
    {
      id: 'design-junction',
      title: 'Books with several authors (many-to-many)',
      prompt:
        'Some books have co-authors, but `books.author_id` allows only one author. Create a junction table **`book_authors`**:\n\n- `book_id` → references `books`, required\n- `author_id` → references `authors`, required\n- `author_order` integer, required, default `1` (1 = first author)\n- primary key: the pair (`book_id`, `author_id`)\n\nThen fill it with **one row per book** from the existing `books.author_id` (with the default order).',
      hints: [
        '`CREATE TABLE book_authors (book_id integer NOT NULL REFERENCES books, author_id integer NOT NULL REFERENCES authors, author_order integer NOT NULL DEFAULT 1, PRIMARY KEY (book_id, author_id));`',
        '`INSERT INTO book_authors (book_id, author_id) SELECT book_id, author_id FROM books;`',
      ],
      solution:
        'CREATE TABLE book_authors (\n  book_id integer NOT NULL REFERENCES books,\n  author_id integer NOT NULL REFERENCES authors,\n  author_order integer NOT NULL DEFAULT 1,\n  PRIMARY KEY (book_id, author_id)\n);\nINSERT INTO book_authors (book_id, author_id)\nSELECT book_id, author_id FROM books;',
      wrong: [
        'CREATE TABLE book_authors (book_id integer NOT NULL REFERENCES books, author_id integer NOT NULL REFERENCES authors, author_order integer NOT NULL DEFAULT 1);\nINSERT INTO book_authors (book_id, author_id) SELECT book_id, author_id FROM books;',
        'CREATE TABLE book_authors (book_id integer NOT NULL REFERENCES books, author_id integer NOT NULL REFERENCES authors, author_order integer NOT NULL DEFAULT 1, PRIMARY KEY (book_id, author_id));',
      ],
      check: {
        kind: 'state',
        queries: [
          columnsOf('book_authors'),
          { label: 'the rows of book_authors', sql: 'SELECT * FROM book_authors ORDER BY book_id, author_id', ordered: true },
          probe('the rules', [
            'INSERT INTO book_authors (book_id, author_id) VALUES (1, 2)',
            'INSERT INTO book_authors (book_id, author_id) VALUES (1, 1)',
            'INSERT INTO book_authors (book_id, author_id) VALUES (1, 999)',
          ]),
        ],
      },
    },
    {
      id: 'design-tags',
      title: 'Normalize the tags',
      prompt:
        'The `books.tags` column stores lists like `{classic,romance}` — a list in a cell. Normalize it:\n\n1. create **`tags`** (`tag_id` integer identity generated always primary key, `name` text required unique),\n2. create **`book_tags`** (`book_id` → books, `tag_id` → tags, both required, primary key on the pair),\n3. fill `tags` with every distinct tag, and `book_tags` with one row per book and tag.\n\nThe function `unnest(tags)` turns an array into rows: `SELECT book_id, unnest(tags) AS tag FROM books`.',
      hints: [
        "`INSERT INTO tags (name) SELECT DISTINCT unnest(tags) FROM books;`",
        'Fill `book_tags` by joining the unnested tags with the new `tags` table on the name: `INSERT INTO book_tags SELECT bt.book_id, t.tag_id FROM (SELECT book_id, unnest(tags) AS tag FROM books) bt JOIN tags t ON t.name = bt.tag;`',
      ],
      solution:
        'CREATE TABLE tags (\n  tag_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);\nCREATE TABLE book_tags (\n  book_id integer NOT NULL REFERENCES books,\n  tag_id integer NOT NULL REFERENCES tags,\n  PRIMARY KEY (book_id, tag_id)\n);\nINSERT INTO tags (name)\nSELECT DISTINCT unnest(tags) FROM books;\nINSERT INTO book_tags (book_id, tag_id)\nSELECT bt.book_id, t.tag_id\nFROM (SELECT book_id, unnest(tags) AS tag FROM books) bt\nJOIN tags t ON t.name = bt.tag;',
      wrong: [
        'CREATE TABLE tags (tag_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL UNIQUE);\nCREATE TABLE book_tags (book_id integer NOT NULL REFERENCES books, tag_id integer NOT NULL REFERENCES tags, PRIMARY KEY (book_id, tag_id));\nINSERT INTO tags (name) SELECT DISTINCT unnest(tags) FROM books;',
      ],
      check: {
        kind: 'state',
        queries: [
          columnsOf('tags'),
          columnsOf('book_tags'),
          {
            label: 'which book has which tags',
            sql: 'SELECT bt.book_id, t.name FROM book_tags bt JOIN tags t ON t.tag_id = bt.tag_id ORDER BY 1, 2',
            ordered: true,
          },
        ],
      },
    },
    {
      id: 'design-fix-duplicates',
      title: 'Double enrollments',
      variant: 'fix',
      prompt:
        'The `memberships` junction table below lets the same customer join the same book club **twice**. Fix the `CREATE TABLE` so that each (customer, club) pair can exist only once — make it the primary key.',
      setup: 'CREATE TABLE book_clubs (club_id integer PRIMARY KEY, name text NOT NULL);\nINSERT INTO book_clubs VALUES (1, \'Sci-fi Saturdays\'), (2, \'Classics Circle\');',
      starter:
        'CREATE TABLE memberships (\n  customer_id integer NOT NULL REFERENCES customers,\n  club_id integer NOT NULL REFERENCES book_clubs,\n  joined_on date NOT NULL DEFAULT current_date\n);',
      hints: ['Add `PRIMARY KEY (customer_id, club_id)` after the columns.'],
      solution:
        'CREATE TABLE memberships (\n  customer_id integer NOT NULL REFERENCES customers,\n  club_id integer NOT NULL REFERENCES book_clubs,\n  joined_on date NOT NULL DEFAULT current_date,\n  PRIMARY KEY (customer_id, club_id)\n);',
      check: {
        kind: 'state',
        queries: [
          columnsOf('memberships'),
          probe('the rules', [
            'INSERT INTO memberships (customer_id, club_id) VALUES (1, 1)',
            'INSERT INTO memberships (customer_id, club_id) VALUES (1, 1), (1, 1)',
            'INSERT INTO memberships (customer_id, club_id) VALUES (1, 1), (1, 2), (2, 1)',
            'INSERT INTO memberships (customer_id, club_id) VALUES (1, 3)',
          ]),
        ],
      },
    },
  ],
} satisfies SectionDef
