import type { SectionDef } from '../../../src/types'

export default {
  title: 'JSONB and arrays',
  summary: 'Store lists and documents in a column: array operators, unnest, JSONB -> / ->>, containment and JSON functions.',
  quiz: [
    {
      id: 'json-q1',
      question: 'What does this return?',
      code: "SELECT (ARRAY['red', 'green', 'blue'])[1];",
      runCode: true,
      verify: { value: 'red' },
      options: [
        { text: '`red`', correct: true, why: 'Right: PostgreSQL arrays start at index 1.' },
        { text: '`green`', why: 'That would be true for 0-based arrays (as in JavaScript or Python), but PostgreSQL arrays start at 1.' },
        { text: 'An error', why: 'Indexing an array works; the parentheses around the ARRAY constructor are needed for the syntax.' },
      ],
    },
    {
      id: 'json-q2',
      question: 'What is the difference between `details -> \'format\'` and `details ->> \'format\'`?',
      options: [
        { text: 'None, they are synonyms.', why: 'They return different types.' },
        { text: '`->` returns jsonb (e.g. `"ebook"` with quotes), `->>` returns text (`ebook`).', correct: true, why: 'Correct. Use `->>` when you compare with a string or want plain text output.' },
        { text: '`->>` reads nested keys, `->` only top-level ones.', why: 'Both read one level. For paths use `#>` / `#>>`, or chain the operators.' },
      ],
    },
    {
      id: 'json-q3',
      question: 'What does this return?',
      code: 'SELECT \'{"format": "ebook", "helpful_votes": 7}\'::jsonb @> \'{"format": "ebook"}\';',
      runCode: true,
      verify: { value: 't' },
      options: [
        { text: '`true`: the left document contains the right one.', correct: true, why: 'Yes. `@>` checks containment; extra keys on the left don’t matter.' },
        { text: '`false`: the documents are not equal.', why: '`@>` isn’t equality, it asks "does the left side contain the right side?".' },
        { text: 'An error: you can’t compare jsonb values.', why: 'jsonb supports comparison and containment operators.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'arr-bestsellers',
      title: 'Tagged as bestseller',
      prompt: 'List the `title` and `tags` of all books whose `tags` contain **`bestseller`**.',
      hints: ["`WHERE 'bestseller' = ANY (tags)`", "…or `WHERE tags @> ARRAY['bestseller']`"],
      solution: "SELECT title, tags\nFROM books\nWHERE 'bestseller' = ANY (tags);",
      wrong: ["SELECT title, tags FROM books WHERE tags[1] = 'bestseller';", "SELECT title, tags FROM books WHERE tags && ARRAY['bestseller', 'classic'];"],
      check: { kind: 'result' },
      explanation: '`tags[1]` only looks at the first element; `= ANY` and `@>` search the whole array.',
    },
    {
      id: 'arr-tag-counts',
      title: 'Books per tag',
      prompt: 'How many books carry each tag? Show `tag` and `books`, most common first, ties by tag A→Z.',
      hints: ['`FROM books, unnest(tags) AS tag`: one row per (book, tag).', '`GROUP BY tag ORDER BY books DESC, tag`'],
      solution: 'SELECT tag, count(*) AS books\nFROM books, unnest(tags) AS tag\nGROUP BY tag\nORDER BY books DESC, tag;',
      wrong: [
        'SELECT tags AS tag, count(*) AS books FROM books GROUP BY tags ORDER BY books DESC, tag;',
        'SELECT tag, count(*) AS books FROM books, unnest(tags) AS tag GROUP BY tag ORDER BY tag;',
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'json-helpful',
      title: 'Helpful verified reviews',
      prompt:
        'Find the reviews that are **verified purchases** and have **at least 15** helpful votes. Show `review_id`, `rating` and `votes` (the number of helpful votes, as an **integer**).',
      hints: [
        "`(details ->> 'helpful_votes')::integer` turns the value into a number.",
        "Verified: `details @> '{\"verified_purchase\": true}'` or `(details ->> 'verified_purchase')::boolean`.",
      ],
      solution:
        "SELECT review_id, rating,\n       (details ->> 'helpful_votes')::integer AS votes\nFROM reviews\nWHERE details @> '{\"verified_purchase\": true}'\n  AND (details ->> 'helpful_votes')::integer >= 15;",
      wrong: [
        "SELECT review_id, rating, (details ->> 'helpful_votes')::integer AS votes FROM reviews WHERE (details ->> 'helpful_votes')::integer >= 15;",
        "SELECT review_id, rating, details ->> 'helpful_votes' AS votes FROM reviews WHERE details @> '{\"verified_purchase\": true}' AND details ->> 'helpful_votes' >= '15';",
      ],
      check: { kind: 'result' },
      explanation: "Comparing text, `'9' >= '15'` is true (text compares character by character). Cast to a number before comparing.",
    },
    {
      id: 'json-by-format',
      title: 'Ratings by format',
      prompt:
        'For each book **format** mentioned in the reviews (`details ->> \'format\'`), show `format`, `reviews` (count) and `avg_rating` (rounded to 2 decimals). Skip reviews without a format.',
      hints: ["`GROUP BY details ->> 'format'`", "Filter `WHERE details ? 'format'` (or `… IS NOT NULL`)."],
      solution:
        "SELECT details ->> 'format' AS format,\n       count(*) AS reviews,\n       round(avg(rating), 2) AS avg_rating\nFROM reviews\nWHERE details ? 'format'\nGROUP BY 1;",
      wrong: [
        "SELECT details ->> 'format' AS format, count(*) AS reviews, round(avg(rating), 2) AS avg_rating FROM reviews GROUP BY 1;",
        "SELECT details -> 'format' AS format, count(*) AS reviews, round(avg(rating), 2) AS avg_rating FROM reviews WHERE details ? 'format' GROUP BY 1;",
      ],
      check: { kind: 'result' },
    },
    {
      id: 'json-fix-arrow',
      title: 'Find the ebooks',
      variant: 'fix',
      prompt: 'This query should list `review_id` and `rating` of reviews in **ebook** format. It fails. Fix it.',
      starter: "SELECT review_id, rating\nFROM reviews\nWHERE details -> 'format' = 'ebook';",
      hints: ["`->` returns jsonb, so `'ebook'` is read as JSON, and `ebook` without quotes isn’t valid JSON.", "Use `->>` to get text: `details ->> 'format' = 'ebook'`."],
      solution: "SELECT review_id, rating\nFROM reviews\nWHERE details ->> 'format' = 'ebook';",
      wrong: ["SELECT review_id, rating FROM reviews WHERE details ->> 'format' = 'audiobook';"],
      check: { kind: 'result' },
      explanation: "`details -> 'format' = '\"ebook\"'` (a JSON string, with double quotes) or `details @> '{\"format\": \"ebook\"}'` work too.",
    },
    {
      id: 'json-update',
      title: 'Update a document',
      prompt:
        'Review **5** turned out to be a verified purchase of the **paperback** edition. Update its `details` so that `verified_purchase` is `true` and `format` is `"paperback"`, keeping the other keys (`helpful_votes`) as they are.',
      hints: [
        'Merge new keys into the existing document with `||`.',
        "`UPDATE reviews SET details = details || '{\"verified_purchase\": true, \"format\": \"paperback\"}' WHERE review_id = 5;`",
      ],
      solution:
        "UPDATE reviews\nSET details = details || '{\"verified_purchase\": true, \"format\": \"paperback\"}'\nWHERE review_id = 5;",
      wrong: [
        "UPDATE reviews SET details = '{\"verified_purchase\": true, \"format\": \"paperback\"}' WHERE review_id = 5;",
        "UPDATE reviews SET details = details || '{\"verified_purchase\": true}' WHERE review_id = 5;",
      ],
      check: { kind: 'state', queries: [{ label: 'the details of all reviews', sql: 'SELECT review_id, details FROM reviews ORDER BY review_id', ordered: true }] },
      explanation: 'Assigning a new literal would replace the whole document and lose `helpful_votes`. `||` merges: keys on the right win.',
    },
  ],
} satisfies SectionDef
