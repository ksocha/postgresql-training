## The scenario

A small neighbourhood library has been tracking its books and loans in a spreadsheet — and it has become a mess. You'll build them a proper PostgreSQL database, step by step: design the tables, protect the data with constraints, load it, run the daily operations as transactions, and answer their questions.

This project starts from an **empty database**. Each task builds on the previous one: when you work on task 3, the database already contains the tables from tasks 1 and 2 — created exactly as the task descriptions specify. (So even if you peeked at a solution, the later tasks start from a correct state.)

## What the library needs

- **Members**: name, a unique email, the date they joined.
- **Books**: title, author, a unique ISBN, and how many **copies** are currently on the shelf (never negative).
- **Loans**: which member borrowed which book, when, when it's **due**, and when it was **returned** (empty while still borrowed). A due date must be after the loan date; a return can't happen before the loan.

## Tips

- Write constraints for every rule above — the database should refuse bad data, not the librarian.
- Lending a book is **two changes** (record the loan *and* take a copy off the shelf). Those belong in a transaction.
- Use fixed dates from the task descriptions instead of `current_date`, so the results are predictable.

```sqlsyntax
-- a reminder of the pieces you'll need
CREATE TABLE … (… GENERATED ALWAYS AS IDENTITY PRIMARY KEY, … REFERENCES …, CHECK (…), UNIQUE …);
INSERT INTO … (…) VALUES (…), (…);
BEGIN; … COMMIT;
```

## Key takeaways

- Translate every business rule into a constraint: `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys.
- Multi-column rules (`due_on > loaned_on`) are table-level `CHECK` constraints.
- An operation that changes several tables (lend / return) belongs in one transaction.
- "Still open" states are often modelled with a nullable column (`returned_on IS NULL`).
