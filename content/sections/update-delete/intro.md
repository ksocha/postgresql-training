`UPDATE` changes values in existing rows; `DELETE` removes rows. They're simple to write — and the most dangerous statements in SQL, because one missing `WHERE` changes **every row** in the table. This section shows how to use them safely.

## UPDATE

```sqlsyntax
UPDATE table_name
SET column1 = value1, column2 = value2, ...
WHERE condition;
```

```sql
UPDATE books
SET price = 11.99
WHERE book_id = 13;

SELECT book_id, title, price FROM books WHERE book_id = 13;
```

The new value can be an **expression** that uses the **old** values of the row:

```sql
-- 10% price increase for all Mystery books, plus restock 5 copies each
UPDATE books
SET price = round(price * 1.10, 2),
    in_stock = in_stock + 5
WHERE genre_id = 4;

SELECT title, price, in_stock FROM books WHERE genre_id = 4;
```

All expressions in `SET` see the values **from before** the update — so `SET a = b, b = a` swaps two columns.

## The missing WHERE

```sql
UPDATE books SET price = 0;      -- no WHERE: every book is now free!
SELECT title, price FROM books LIMIT 5;
```

Postgres doesn't ask "are you sure?". Habits that protect you:

1. **Write the `SELECT` first.** Run `SELECT * FROM books WHERE genre_id = 4` and check that it returns exactly the rows you want to change. Then turn it into an `UPDATE` with the same `WHERE`.
2. Check the **row count** Postgres reports ("5 rows affected") — is it what you expected?
3. For risky changes, use a **transaction** so you can roll back (coming up in two sections).

## RETURNING

As with `INSERT`, `RETURNING` shows the rows that were changed — with their **new** values:

```sql
UPDATE books
SET in_stock = in_stock - 1
WHERE book_id = 6
RETURNING book_id, title, in_stock;
```

Since PostgreSQL 18 you can also return the values from *before* the change with `old.` and `new.`:

```sql
UPDATE books
SET price = price - 1
WHERE author_id = 2
RETURNING title, old.price AS old_price, new.price AS new_price;
```

## UPDATE with data from other tables

Often the new value or the condition depends on **another table**. A subquery in `WHERE` works:

```sql
-- tag all books by Polish authors
UPDATE books
SET tags = array_append(tags, 'polish-author')
WHERE author_id IN (SELECT author_id FROM authors WHERE country = 'Poland')
RETURNING title, tags;
```

PostgreSQL also has `UPDATE … FROM`, which joins other tables into the update. Put the join condition in `WHERE`:

```sql
-- set every order item's unit_price to the book's current list price, for pending orders only
UPDATE order_items oi
SET unit_price = b.price
FROM books b, orders o
WHERE b.book_id = oi.book_id
  AND o.order_id = oi.order_id
  AND o.status = 'pending'
RETURNING oi.order_id, oi.book_id, oi.unit_price;
```

## DELETE

```sqlsyntax
DELETE FROM table_name
WHERE condition;
```

```sql
DELETE FROM reviews
WHERE rating <= 2
RETURNING review_id, book_id, rating;
```

Without `WHERE`, `DELETE FROM reviews;` empties the table. The same habits apply: `SELECT` first, check the row count.

Foreign keys protect you from deleting rows that others depend on:

```sql
-- fails on purpose: customer 1 still has orders (and reviews)
DELETE FROM customers WHERE customer_id = 1;
```

Like `UPDATE … FROM`, `DELETE` can use other tables with `USING` (or a subquery):

```sql
-- delete the items of cancelled orders
DELETE FROM order_items oi
USING orders o
WHERE o.order_id = oi.order_id
  AND o.status = 'cancelled';
```

## TRUNCATE

`TRUNCATE table_name;` removes **all** rows from a table — much faster than `DELETE` on big tables. It can't have a `WHERE`, and it won't truncate a table that other tables reference with a foreign key (unless you add `CASCADE`, which empties those too).

## Key takeaways

- `UPDATE t SET col = expr, … WHERE …;` — expressions see the old values of the row.
- `DELETE FROM t WHERE …;`
- **No WHERE = every row.** Write and run the `SELECT` with the same `WHERE` first; check the affected-row count.
- `RETURNING` shows the changed/deleted rows; in PG 18+ `old.col` / `new.col` show before/after.
- Use other tables via a subquery, `UPDATE … FROM …` or `DELETE … USING …`, with the join condition in `WHERE`.
- Foreign keys block deleting referenced rows (unless `ON DELETE CASCADE`).
- `TRUNCATE` quickly removes all rows.

## Read more

- [Updating data](https://www.postgresql.org/docs/current/dml-update.html)
- [Deleting data](https://www.postgresql.org/docs/current/dml-delete.html)
- [Tutorial: Updates and Deletions](https://www.postgresql.org/docs/current/tutorial-update.html)
- [UPDATE reference (FROM, RETURNING)](https://www.postgresql.org/docs/current/sql-update.html)
- [DELETE reference (USING)](https://www.postgresql.org/docs/current/sql-delete.html)
