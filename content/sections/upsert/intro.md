A very common need: *"insert this row — but if it already exists, update it instead"* (or *"…just skip it"*). Doing it in two steps (first check with `SELECT`, then `INSERT` or `UPDATE`) is clumsy and breaks when two users do it at the same moment. PostgreSQL does it in one atomic statement: **`INSERT … ON CONFLICT`**, often called an **upsert** (update + insert).

## The conflict

A "conflict" means the new row would violate a **unique constraint or primary key**:

```sql
CREATE TABLE stock (
  sku      text PRIMARY KEY,
  quantity integer NOT NULL
);
INSERT INTO stock VALUES ('BOOK-1', 5);
-- fails on purpose: duplicate key value violates unique constraint "stock_pkey"
INSERT INTO stock VALUES ('BOOK-1', 3);
```

## ON CONFLICT DO NOTHING

Skip rows that would conflict, insert the rest:

```sql
CREATE TABLE stock (sku text PRIMARY KEY, quantity integer NOT NULL);
INSERT INTO stock VALUES ('BOOK-1', 5);

INSERT INTO stock VALUES ('BOOK-1', 3), ('BOOK-2', 8)
ON CONFLICT DO NOTHING;

SELECT * FROM stock;
```

`BOOK-1` keeps its quantity 5; `BOOK-2` was inserted. Perfect for "make sure this row exists" — e.g. importing data that may contain rows you already have.

## ON CONFLICT DO UPDATE

To update the existing row instead, name the **conflict target** — the unique column(s) — and say what to `SET`. The special table name **`EXCLUDED`** refers to the row you *tried* to insert:

```sql
CREATE TABLE stock (sku text PRIMARY KEY, quantity integer NOT NULL);
INSERT INTO stock VALUES ('BOOK-1', 5);

INSERT INTO stock (sku, quantity)
VALUES ('BOOK-1', 3), ('BOOK-2', 8)
ON CONFLICT (sku) DO UPDATE
SET quantity = stock.quantity + EXCLUDED.quantity;

SELECT * FROM stock;
```

Now `BOOK-1` has 5 + 3 = 8: `stock.quantity` is the **existing** value, `EXCLUDED.quantity` the **new** one. `BOOK-2` didn't conflict, so it was simply inserted.

Two classic patterns:

| Goal | SET clause |
|---|---|
| "latest value wins" (sync data) | `SET price = EXCLUDED.price` |
| "add up" (counters, stock) | `SET n = t.n + EXCLUDED.n` |

The conflict target must match a unique constraint or primary key exactly — `ON CONFLICT (sku)` works because `sku` is the primary key. For a multi-column constraint, list all its columns: `ON CONFLICT (customer_id, book_id)`.

### Conditional updates

A `WHERE` after the `SET` updates only when a condition holds — otherwise the row is left as it is:

```sql
CREATE TABLE prices (sku text PRIMARY KEY, price numeric(8,2), updated date);
INSERT INTO prices VALUES ('BOOK-1', 10.00, '2025-03-01');

-- apply the incoming price only if it is newer than what we have
INSERT INTO prices VALUES ('BOOK-1', 12.00, '2025-02-01')
ON CONFLICT (sku) DO UPDATE
SET price = EXCLUDED.price, updated = EXCLUDED.updated
WHERE EXCLUDED.updated > prices.updated;

SELECT * FROM prices;   -- still 10.00: the incoming data was older
```

## Upsert on the bookstore

Customers' emails are unique. A newsletter import either adds new customers or updates the phone number of known ones:

```sql
INSERT INTO customers (first_name, last_name, email, country, phone)
VALUES ('Anna', 'Nowak', 'anna.nowak@example.com', 'Poland', '+48 999 000 111'),
       ('Lena', 'Berg', 'lena.berg@example.se', 'Sweden', NULL)
ON CONFLICT (email) DO UPDATE
SET phone = COALESCE(EXCLUDED.phone, customers.phone)
RETURNING customer_id, email, phone;
```

## MERGE

PostgreSQL 15 added the SQL-standard **`MERGE`** statement. It compares a source with a target table and lets you specify what to do for matched and unmatched rows — including deletes:

```sql
CREATE TABLE stock (sku text PRIMARY KEY, quantity integer NOT NULL);
INSERT INTO stock VALUES ('BOOK-1', 5), ('BOOK-2', 1);

MERGE INTO stock s
USING (VALUES ('BOOK-1', 3), ('BOOK-2', -1), ('BOOK-3', 4)) AS d(sku, change)
ON s.sku = d.sku
WHEN MATCHED AND s.quantity + d.change = 0 THEN DELETE
WHEN MATCHED THEN UPDATE SET quantity = s.quantity + d.change
WHEN NOT MATCHED THEN INSERT (sku, quantity) VALUES (d.sku, d.change);

SELECT * FROM stock ORDER BY sku;
```

For the everyday "insert or update" case, `ON CONFLICT` is simpler and safer under concurrent use; reach for `MERGE` when you need its extra flexibility.

## Key takeaways

- An upsert inserts a row, or does something else if it conflicts with a unique constraint / primary key.
- `ON CONFLICT DO NOTHING` skips conflicting rows.
- `ON CONFLICT (cols) DO UPDATE SET …` updates the existing row; `EXCLUDED.col` is the value you tried to insert, `table.col` the existing one.
- The conflict target must match a unique constraint or primary key.
- Add `WHERE …` after `SET` to update only conditionally.
- `MERGE` (PG 15+) handles matched / not-matched cases with inserts, updates and deletes.

## Read more

- [INSERT … ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT)
- [MERGE reference](https://www.postgresql.org/docs/current/sql-merge.html)
