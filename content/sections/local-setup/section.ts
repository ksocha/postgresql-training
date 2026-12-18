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
    {
      id: 'setup-q-injection',
      question: 'Your app looks up a customer by an email typed into a form. Which way of running the query is safe?',
      options: [
        { text: "Build the SQL with string concatenation, after replacing every `'` in the input with `''`.", why: 'Hand-made escaping is easy to get wrong and has been bypassed many times. Let the driver send the value separately instead.' },
        { text: '`pool.query("SELECT * FROM customers WHERE email = $1", [email])`', correct: true, why: 'Right — the value travels separately from the SQL text, so it can never change the query.' },
        { text: 'Concatenation is fine as long as the app connects as a superuser.', why: 'That makes it worse: an injected statement could then do anything, including dropping tables.' },
      ],
    },
  ],
  exercises: [],
} satisfies SectionDef
