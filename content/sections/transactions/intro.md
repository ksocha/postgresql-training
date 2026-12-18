Imagine moving money between two gift cards: subtract 20 from card A, add 20 to card B. If the system crashes between the two `UPDATE`s, 20 dollars vanish. A **transaction** groups several statements into one unit that either **completely succeeds or completely fails** — never half-done.

## BEGIN … COMMIT

```sqlsyntax
BEGIN;
  statement 1;
  statement 2;
  ...
COMMIT;     -- make all changes permanent
```

Or end with `ROLLBACK;` to **undo** everything since `BEGIN`.

The examples here use a small `gift_cards` table that the section creates for you:

```sql
BEGIN;
UPDATE gift_cards SET balance = balance - 20 WHERE card_id = 1;
UPDATE gift_cards SET balance = balance + 20 WHERE card_id = 2;
COMMIT;

SELECT * FROM gift_cards ORDER BY card_id;
```

## ROLLBACK: changing your mind

Everything between `BEGIN` and `ROLLBACK` is undone, as if it never happened:

```sql
BEGIN;
DELETE FROM gift_cards;
SELECT count(*) AS cards_inside_transaction FROM gift_cards;   -- 0
ROLLBACK;

SELECT count(*) AS cards_after_rollback FROM gift_cards;       -- back to 3
```

This is your safety net for risky changes: `BEGIN`, run the `UPDATE`/`DELETE`, check the result with a `SELECT`, then `COMMIT` if it's right or `ROLLBACK` if it isn't.

## Errors abort the transaction

If any statement inside a transaction fails, the transaction is marked **aborted**. Postgres ignores every further statement (*"current transaction is aborted, commands ignored until end of transaction block"*) until you end it — and at that point, even `COMMIT` acts as a `ROLLBACK`. Nothing from the transaction is saved. That's exactly the all-or-nothing guarantee:

```sql
-- fails on purpose: the CHECK (balance >= 0) is violated, so neither update survives
BEGIN;
UPDATE gift_cards SET balance = balance + 500 WHERE card_id = 2;
UPDATE gift_cards SET balance = balance - 500 WHERE card_id = 1;
COMMIT;
```

## Autocommit — and how this course runs your SQL

Outside an explicit `BEGIN`, PostgreSQL runs every statement in its own little transaction that commits automatically (**autocommit**). That's what happens when you type statements one by one into `psql` or a GUI tool.

One detail specific to this course (and to any tool that sends several statements in one go): when you press **Run**, everything in the editor is sent to Postgres **as one batch**. A batch without explicit `BEGIN`/`COMMIT` is executed as **one implicit transaction** — so if the third statement fails, the first two are undone too. With explicit `BEGIN … COMMIT` blocks, each block is its own transaction.

And when a session ends while a transaction is still open, Postgres rolls it back. The exercise checker behaves the same way: **if you forget `COMMIT`, your changes are lost.**

## SAVEPOINT: partial rollback

Inside a transaction, a **savepoint** marks a point you can roll back to without abandoning the whole transaction:

```sql
BEGIN;
UPDATE gift_cards SET balance = balance - 10 WHERE card_id = 1;
SAVEPOINT before_bonus;
UPDATE gift_cards SET balance = balance + 1000 WHERE card_id = 3;   -- oops
ROLLBACK TO SAVEPOINT before_bonus;                                -- undo just the bonus
UPDATE gift_cards SET balance = balance + 10 WHERE card_id = 3;
COMMIT;

SELECT * FROM gift_cards ORDER BY card_id;
```

`ROLLBACK TO SAVEPOINT` also rescues a transaction after an error: the failed part is undone and you can continue.

## ACID

Transactions give four guarantees, known by the acronym **ACID**:

| | Guarantee | Meaning |
|---|---|---|
| **A** | Atomicity | all statements take effect, or none |
| **C** | Consistency | constraints hold before and after every transaction |
| **I** | Isolation | concurrent transactions don't see each other's unfinished work |
| **D** | Durability | once committed, changes survive a crash |

About **isolation**: while your transaction is open, other sessions don't see your uncommitted changes, and by default (the *Read Committed* level) each of your statements sees data committed by others before it started. Stricter levels — `REPEATABLE READ` and `SERIALIZABLE` — exist for situations where that isn't enough. In this single-user browser setup you can't see two sessions at once, but on a real server you can try it by opening two `psql` windows.

## Two sessions at once: the lost update

On a real server, many sessions — say, two cashiers' apps — change data at the same time. Transactions alone don't protect you from every surprise. The classic one is the **lost update**: both apps read a value, compute a new one in application code, and write it back.

| Step | Cashier A | Cashier B |
|---|---|---|
| 1 | reads Anna's balance: **100** | |
| 2 | | reads Anna's balance: **100** |
| 3 | app computes 100 − 30, writes `SET balance = 70` | |
| 4 | | app computes 100 − 50, writes `SET balance = 50` |

The final balance is 50, although 80 was spent: A's change was silently overwritten. Two common fixes:

**1. Let the database do the arithmetic.** Compute the new value *in* the `UPDATE`, and put the business rule in `WHERE`:

```sql
UPDATE gift_cards
SET balance = balance - 30
WHERE card_id = 1 AND balance >= 30
RETURNING card_id, balance;
```

An `UPDATE` locks the rows it changes until the transaction ends. If B's `UPDATE` reaches the same row, it **waits** for A to finish and then re-reads the row's new value — so `balance - 50` is computed from 70, not 100. If the `WHERE` no longer matches (not enough balance), the update simply affects 0 rows, which the application can check.

**2. Lock the row when you read it.** When the logic really must happen in the application, read with `SELECT … FOR UPDATE` inside a transaction. Other sessions that try to update or lock that row wait until you `COMMIT`:

```sql
BEGIN;
SELECT balance FROM gift_cards WHERE card_id = 1 FOR UPDATE;  -- the row is now locked
-- … the application decides what to do …
UPDATE gift_cards SET balance = balance - 30 WHERE card_id = 1;
COMMIT;                                                       -- the lock is released
SELECT * FROM gift_cards ORDER BY card_id;
```

A third option is the `SERIALIZABLE` isolation level: Postgres detects conflicting transactions and aborts one of them with error `40001`, and the application retries it.

> **Deadlocks.** If transaction A locks row 1 and waits for row 2, while B holds row 2 and waits for row 1, neither can continue. Postgres detects this after about a second and aborts one of them (error `40P01`). Keep transactions **short**, and change rows in a consistent order (e.g. by id).

## Key takeaways

- A transaction is all-or-nothing: `BEGIN; … COMMIT;` saves everything, `ROLLBACK;` undoes everything.
- An error inside a transaction aborts it; nothing is saved (COMMIT then acts as ROLLBACK).
- Without `BEGIN`, each statement commits on its own (autocommit). In this course, one Run without `BEGIN` acts as one implicit transaction.
- An open transaction that's never committed is rolled back — don't forget `COMMIT`.
- `SAVEPOINT name` / `ROLLBACK TO SAVEPOINT name` undo part of a transaction.
- ACID: Atomicity, Consistency, Isolation, Durability.
- Avoid lost updates: compute in SQL (`SET balance = balance - 30 WHERE … AND balance >= 30`), or lock rows you read with `SELECT … FOR UPDATE` inside a transaction.
- Keep transactions short; concurrent transactions that lock rows in opposite order can deadlock.

## Read more

- [Tutorial: Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
- [BEGIN](https://www.postgresql.org/docs/current/sql-begin.html), [COMMIT](https://www.postgresql.org/docs/current/sql-commit.html), [ROLLBACK](https://www.postgresql.org/docs/current/sql-rollback.html), [SAVEPOINT](https://www.postgresql.org/docs/current/sql-savepoint.html)
- [Explicit locking: row-level locks and deadlocks](https://www.postgresql.org/docs/current/explicit-locking.html)
- [SELECT … FOR UPDATE](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE)
- [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
