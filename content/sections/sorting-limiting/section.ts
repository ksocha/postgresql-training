import type { SectionDef } from '../../../src/types'

export default {
  title: 'Sorting, limiting and DISTINCT',
  summary: 'ORDER BY, NULLS FIRST/LAST, LIMIT/OFFSET for top-N and pagination, removing duplicates.',
  quiz: [
    {
      id: 'sort-q1',
      question: 'Which author comes **first** in this result?',
      code: 'SELECT last_name, birth_year\nFROM authors\nORDER BY birth_year DESC;',
      runCode: true,
      verify: { value: 'Ferrante' },
      options: [
        { text: 'Tokarczuk (born 1962, the youngest)', why: 'Close — but there is an author with an unknown (NULL) birth year, and NULLs come first in descending order.' },
        { text: 'Ferrante (birth year NULL)', correct: true, why: 'Right. PostgreSQL sorts NULLs as if they were larger than everything, so they come first with DESC. Add `NULLS LAST` to change that.' },
        { text: 'Austen (born 1775, the oldest)', why: 'DESC puts the *largest* values first, so the oldest author (smallest year) comes last.' },
      ],
    },
    {
      id: 'sort-q2',
      question: 'You run `SELECT title FROM books LIMIT 5;` (no ORDER BY). Which statement is true?',
      options: [
        { text: 'You get the 5 books with the lowest `book_id`.', why: 'Maybe — but nothing guarantees it. Without ORDER BY the row order is unspecified.' },
        { text: 'You get some 5 books; which ones is not guaranteed.', correct: true, why: 'Correct. LIMIT without ORDER BY is fine for a quick peek, but never for logic that matters.' },
        { text: 'It fails: LIMIT requires ORDER BY.', why: 'It runs fine — it just isn’t deterministic.' },
      ],
    },
    {
      id: 'sort-q3',
      question: 'Page 3 of a list with 10 items per page needs…',
      options: [
        { text: '`LIMIT 10 OFFSET 30`', why: 'That skips 30 rows — the first three pages — so it shows page 4.' },
        { text: '`LIMIT 10 OFFSET 20`', correct: true, why: 'Yes: skip pages 1 and 2 (20 rows), then take 10.' },
        { text: '`LIMIT 30 OFFSET 10`', why: 'That takes 30 rows starting after the first 10 — pages 2 to 4.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'sort-newest',
      title: 'Newest books first',
      prompt: 'List `title` and `published_year` of all books, **newest first**.',
      hints: ['`ORDER BY published_year DESC`'],
      solution: 'SELECT title, published_year FROM books ORDER BY published_year DESC;',
      wrong: ['SELECT title, published_year FROM books ORDER BY published_year;', 'SELECT title, published_year FROM books;'],
      check: { kind: 'result', ordered: true, orderKeys: [1] },
    },
    {
      id: 'sort-top3-stock',
      title: 'Top 3 by stock',
      prompt: 'Which **3 books** have the most copies in stock? Show `title` and `in_stock`, the largest first.',
      hints: ['Sort descending by `in_stock`, then `LIMIT 3`.'],
      solution: 'SELECT title, in_stock FROM books ORDER BY in_stock DESC LIMIT 3;',
      wrong: ['SELECT title, in_stock FROM books ORDER BY in_stock LIMIT 3;', 'SELECT title, in_stock FROM books ORDER BY in_stock DESC;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'sort-customers-page',
      title: 'Second page of customers',
      prompt:
        'The admin panel lists customers sorted by `last_name`, **5 per page**. Return **page 2**: columns `last_name` and `first_name`.',
      hints: ['Page 2 means skipping the first 5 rows.', '`ORDER BY last_name LIMIT 5 OFFSET 5`'],
      solution: 'SELECT last_name, first_name FROM customers ORDER BY last_name LIMIT 5 OFFSET 5;',
      wrong: ['SELECT last_name, first_name FROM customers ORDER BY last_name LIMIT 5;', 'SELECT last_name, first_name FROM customers ORDER BY last_name LIMIT 5 OFFSET 10;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'sort-distinct-countries',
      title: 'Where are our authors from?',
      prompt: 'List each **distinct** `country` of the authors once, sorted alphabetically.',
      hints: ['`SELECT DISTINCT country ...`', "Don't forget ORDER BY."],
      solution: 'SELECT DISTINCT country FROM authors ORDER BY country;',
      wrong: ['SELECT country FROM authors ORDER BY country;', 'SELECT DISTINCT country FROM authors ORDER BY country DESC;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'sort-multi-key',
      title: 'Two sort keys',
      prompt:
        'List `last_name`, `title` and `salary` of employees, sorted by `title` alphabetically, and within the same title by `salary` from **highest to lowest**.',
      hints: ['Two keys: `ORDER BY title, salary DESC`.'],
      solution: 'SELECT last_name, title, salary FROM employees ORDER BY title, salary DESC;',
      wrong: ['SELECT last_name, title, salary FROM employees ORDER BY title, salary;', 'SELECT last_name, title, salary FROM employees ORDER BY salary DESC, title;'],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'sort-fix-nulls',
      title: 'Youngest authors',
      variant: 'fix',
      prompt:
        'Marketing wants the **3 youngest authors** (most recent `birth_year`) with a *known* birth year. This query returns an author with no birth year. Fix it — keep sorting by `birth_year`.',
      starter: 'SELECT first_name, last_name, birth_year\nFROM authors\nORDER BY birth_year DESC\nLIMIT 3;',
      hints: ['In DESC order, NULLs come first.', 'Add `NULLS LAST` (or filter with `WHERE birth_year IS NOT NULL`).'],
      solution: 'SELECT first_name, last_name, birth_year\nFROM authors\nORDER BY birth_year DESC NULLS LAST\nLIMIT 3;',
      check: { kind: 'result', ordered: true },
    },
  ],
} satisfies SectionDef
