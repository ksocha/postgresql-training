import type { SectionDef } from '../../../src/types'

export default {
  title: 'How this course works',
  summary: 'Live examples, quizzes, checked exercises and the sample database.',
  kind: 'guide',
  quiz: [
    {
      id: 'guide-q1',
      question: 'You ran `DROP TABLE books;` inside an exercise editor. What happens to the next exercise?',
      options: [
        { text: 'It fails, because the `books` table is gone.', why: 'No — each run and each check uses a fresh copy of the database.' },
        {
          text: 'Nothing special — it starts with a fresh copy of the database.',
          correct: true,
          why: 'Exactly. Exercises and examples are isolated, so you can experiment without fear.',
        },
        { text: 'The whole course resets.', why: 'Your progress is stored separately from the databases and is never affected by SQL you run.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'guide-hello',
      title: 'Say hello',
      prompt:
        'Write a query that returns the text **`Hello, PostgreSQL!`** (exactly like that) in a single column.\n\nThen press **✓ Check answer**.',
      starter: "SELECT 'type something here';",
      hints: ['Text values in SQL go between **single quotes**: `\'like this\'`.', "Try: `SELECT 'Hello, PostgreSQL!';`"],
      solution: "SELECT 'Hello, PostgreSQL!';",
      wrong: ["SELECT 'Hello';", "SELECT 'hello, postgresql!';"],
      check: { kind: 'result' },
      explanation: 'Well done — you just ran and verified your first SQL query. On to the real thing!',
    },
  ],
} satisfies SectionDef
