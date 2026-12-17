import type { SectionDef } from '../../../src/types'

export default {
  title: 'Appendix: PostgreSQL on your computer',
  summary: 'Optional: run a real server with Docker or a native install, use psql, load the bookstore database, connect a GUI.',
  kind: 'appendix',
  quiz: [
    {
      id: 'setup-q1',
      question: 'In `psql`, you typed `SELECT * FROM books` and pressed Enter, but nothing happened and the prompt changed to `bookstore-#`. Why?',
      options: [
        { text: 'The query is still running.', why: 'psql hasn’t sent anything yet: it’s waiting for the end of the statement.' },
        { text: 'The statement isn’t finished: it needs a `;`.', correct: true, why: 'Right. psql collects lines until a semicolon, so type `;` and press Enter.' },
        { text: 'The `books` table doesn’t exist.', why: 'That would produce an error message.' },
      ],
    },
    {
      id: 'setup-q2',
      question: 'Which psql command shows the columns, indexes and constraints of the `orders` table?',
      options: [
        { text: '`\\dt orders`', why: '`\\dt` only lists matching tables (name, owner…), not their structure.' },
        { text: '`\\d orders`', correct: true, why: 'Yes: `\\d name` describes a table, view, index or sequence.' },
        { text: '`DESCRIBE orders;`', why: 'That’s MySQL syntax; PostgreSQL uses the psql meta-command `\\d`.' },
      ],
    },
  ],
  exercises: [],
} satisfies SectionDef
