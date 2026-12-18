import type { SectionDef } from '../../../src/types'

const SETUP = `CREATE TABLE gift_cards (
  card_id integer PRIMARY KEY,
  owner text NOT NULL,
  balance numeric(8,2) NOT NULL CHECK (balance >= 0)
);
INSERT INTO gift_cards VALUES (1, 'Anna', 100.00), (2, 'James', 50.00), (3, 'Marta', 0.00);

CREATE TABLE card_log (
  log_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  card_id integer NOT NULL REFERENCES gift_cards,
  change numeric(8,2) NOT NULL,
  note text
);`

const cards = { label: 'gift_cards', sql: 'SELECT * FROM gift_cards ORDER BY card_id', ordered: true }
const log = { label: 'card_log', sql: 'SELECT card_id, change, note FROM card_log ORDER BY log_id', ordered: true }

export default {
  title: 'Transactions',
  summary: 'All-or-nothing changes with BEGIN, COMMIT, ROLLBACK and SAVEPOINT; the ACID guarantees.',
  setup: SETUP,
  quiz: [
    {
      id: 'tx-q1',
      question: 'Inside `BEGIN; … COMMIT;`, the second of three UPDATEs fails. What is saved?',
      options: [
        { text: 'The first UPDATE.', why: 'An error aborts the whole transaction — nothing is saved.' },
        { text: 'The first and third UPDATE.', why: 'After an error, further statements are ignored, and COMMIT turns into ROLLBACK.' },
        { text: 'Nothing.', correct: true, why: 'Correct — that’s atomicity.' },
      ],
    },
    {
      id: 'tx-q2',
      question: 'What does the **I** in ACID stand for?',
      options: [
        { text: 'Integrity — data always matches its constraints.', why: 'That’s closer to Consistency.' },
        { text: 'Isolation — concurrent transactions don’t see each other’s unfinished changes.', correct: true, why: 'Right.' },
        { text: 'Indexing — transactions use indexes.', why: 'Indexes are unrelated to ACID.' },
      ],
    },
    {
      id: 'tx-q-lost-update',
      question: 'Two apps read a gift card’s balance (100) at the same moment. One writes `SET balance = 70`, the other `SET balance = 50`. What is the final balance?',
      options: [
        { text: '20 — Postgres combines both changes.', why: 'Postgres only sees two statements that each set a fixed value; it can’t know they were meant as subtractions.' },
        { text: '50 or 70, whichever runs last — the other change is lost.', correct: true, why: 'Right — this is the *lost update*. `SET balance = balance - 30` (or `SELECT … FOR UPDATE`) prevents it.' },
        { text: 'The second statement fails with an error.', why: 'In the default Read Committed level, the second UPDATE waits for the first to commit and then simply overwrites the value.' },
      ],
    },
    {
      id: 'tx-q3',
      question: 'You run `BEGIN; DELETE FROM gift_cards;` and close the connection without COMMIT. What happens?',
      options: [
        { text: 'The rows are deleted.', why: 'Changes are only permanent after COMMIT.' },
        { text: 'The open transaction is rolled back; the rows are still there.', correct: true, why: 'Correct — an uncommitted transaction never becomes permanent.' },
        { text: 'The table is locked until you reconnect.', why: 'Postgres cleans up the session and rolls the transaction back.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'tx-atomic-redeem',
      title: 'Redeem safely',
      prompt:
        'Customers want to spend **30.00** from gift cards **1** and **3**. Write a **single `UPDATE`** that takes 30.00 from each of these cards **that has enough balance**, and leaves the others unchanged — without an error. Compute the new balance in SQL (`balance - 30`), so that concurrent redemptions can’t overwrite each other.',
      hints: ['`SET balance = balance - 30` does the arithmetic inside the database.', 'Put the rule in `WHERE`: `WHERE card_id IN (1, 3) AND balance >= 30`.'],
      solution: 'UPDATE gift_cards\nSET balance = balance - 30\nWHERE card_id IN (1, 3) AND balance >= 30;',
      wrong: ['UPDATE gift_cards SET balance = balance - 30 WHERE card_id IN (1, 3);', 'UPDATE gift_cards SET balance = 70 WHERE card_id = 1;'],
      requires: [{ pattern: 'balance\\s*-\\s*30', message: 'Compute the new balance from the current one: `SET balance = balance - 30`.' }],
      check: { kind: 'state', queries: [cards, log] },
      explanation: 'Card 3 has a balance of 0, so the `WHERE` skips it — the statement updates 1 row instead of failing on the CHECK constraint. In an application, the row count (or `RETURNING`) tells you which cards were charged.',
    },
    {
      id: 'tx-transfer',
      title: 'Transfer between cards',
      prompt:
        'In **one transaction**, move **30.00** from Anna’s card (1) to Marta’s card (3), and write two rows to `card_log (card_id, change, note)`: `(1, -30, \'transfer\')` and `(3, 30, \'transfer\')`.',
      hints: ['Start with `BEGIN;` and end with `COMMIT;`.', 'Two UPDATEs and one INSERT with two rows in between.'],
      solution:
        "BEGIN;\nUPDATE gift_cards SET balance = balance - 30 WHERE card_id = 1;\nUPDATE gift_cards SET balance = balance + 30 WHERE card_id = 3;\nINSERT INTO card_log (card_id, change, note) VALUES (1, -30, 'transfer'), (3, 30, 'transfer');\nCOMMIT;",
      wrong: [
        "BEGIN;\nUPDATE gift_cards SET balance = balance - 30 WHERE card_id = 1;\nUPDATE gift_cards SET balance = balance + 30 WHERE card_id = 3;\nINSERT INTO card_log (card_id, change, note) VALUES (1, -30, 'transfer'), (3, 30, 'transfer');",
        "BEGIN;\nUPDATE gift_cards SET balance = balance - 30 WHERE card_id = 1;\nUPDATE gift_cards SET balance = balance + 30 WHERE card_id = 3;\nCOMMIT;",
      ],
      requires: [
        { pattern: '\\bBEGIN\\b|START\\s+TRANSACTION', message: 'Wrap the statements in an explicit transaction: start with `BEGIN;`.' },
        { pattern: '\\bCOMMIT\\b', message: 'End the transaction with `COMMIT;`.' },
      ],
      check: { kind: 'state', queries: [cards, log] },
    },
    {
      id: 'tx-rollback',
      title: 'Try it, then undo it',
      prompt:
        'Practise the safety net: start a transaction, set **every** card’s balance to **0**, look at the result with a `SELECT`, then **roll it back**. Afterwards the balances must be unchanged.',
      hints: ['`BEGIN; UPDATE gift_cards SET balance = 0; SELECT * FROM gift_cards; ROLLBACK;`'],
      solution: 'BEGIN;\nUPDATE gift_cards SET balance = 0;\nSELECT * FROM gift_cards;\nROLLBACK;',
      wrong: ['UPDATE gift_cards SET balance = 0;\nSELECT * FROM gift_cards;'],
      requires: [
        { pattern: 'UPDATE', message: 'Change the balances inside the transaction first.' },
        { pattern: '\\bROLLBACK\\b', message: 'End with `ROLLBACK;` to undo the change.' },
      ],
      check: { kind: 'state', queries: [cards] },
    },
    {
      id: 'tx-savepoint',
      title: 'Partial undo with a savepoint',
      prompt:
        'In one transaction:\n\n1. add **25.00** to James’s card (2),\n2. create a savepoint named **`before_fee`**,\n3. subtract **5.00** from card 2 (a fee — which turns out to be a mistake),\n4. roll back **to the savepoint**,\n5. log the top-up in `card_log`: `(2, 25, \'top-up\')`,\n6. commit.\n\nThe result: card 2 has 75.00 and one log row.',
      hints: ['`SAVEPOINT before_fee;` … `ROLLBACK TO SAVEPOINT before_fee;`'],
      solution:
        "BEGIN;\nUPDATE gift_cards SET balance = balance + 25 WHERE card_id = 2;\nSAVEPOINT before_fee;\nUPDATE gift_cards SET balance = balance - 5 WHERE card_id = 2;\nROLLBACK TO SAVEPOINT before_fee;\nINSERT INTO card_log (card_id, change, note) VALUES (2, 25, 'top-up');\nCOMMIT;",
      wrong: [
        "BEGIN;\nUPDATE gift_cards SET balance = balance + 25 WHERE card_id = 2;\nSAVEPOINT before_fee;\nUPDATE gift_cards SET balance = balance - 5 WHERE card_id = 2;\nINSERT INTO card_log (card_id, change, note) VALUES (2, 25, 'top-up');\nCOMMIT;",
      ],
      requires: [{ pattern: 'SAVEPOINT\\s+before_fee', message: 'Use a savepoint named `before_fee`.' }],
      check: { kind: 'state', queries: [cards, log] },
    },
    {
      id: 'tx-fix-commit',
      title: 'The changes that never happened',
      variant: 'fix',
      prompt:
        'A colleague ran this to give Marta (card 3) a **10.00** welcome bonus, but later the balance was still 0. What went wrong? Fix it.',
      starter: "BEGIN;\nUPDATE gift_cards SET balance = balance + 10 WHERE card_id = 3;\nINSERT INTO card_log (card_id, change, note) VALUES (3, 10, 'welcome bonus');",
      hints: ['How does a transaction become permanent?'],
      solution: "BEGIN;\nUPDATE gift_cards SET balance = balance + 10 WHERE card_id = 3;\nINSERT INTO card_log (card_id, change, note) VALUES (3, 10, 'welcome bonus');\nCOMMIT;",
      check: { kind: 'state', queries: [cards, log] },
    },
    {
      id: 'tx-fix-overdraw',
      title: 'An impossible transfer',
      variant: 'fix',
      prompt:
        'This transfer tries to move **80.00** from James (card 2, balance 50) to Anna (card 1) and fails — the CHECK constraint protects James’s balance from going negative. Change the amount so the transfer moves **everything James has (50.00)** and succeeds, logging nothing.',
      starter: 'BEGIN;\nUPDATE gift_cards SET balance = balance + 80 WHERE card_id = 1;\nUPDATE gift_cards SET balance = balance - 80 WHERE card_id = 2;\nCOMMIT;',
      hints: ['Notice that Anna’s card was credited first — but thanks to atomicity, that credit was undone too when the transaction failed.', 'Use 50 instead of 80 in both statements.'],
      solution: 'BEGIN;\nUPDATE gift_cards SET balance = balance + 50 WHERE card_id = 1;\nUPDATE gift_cards SET balance = balance - 50 WHERE card_id = 2;\nCOMMIT;',
      check: { kind: 'state', queries: [cards, log] },
    },
  ],
} satisfies SectionDef
