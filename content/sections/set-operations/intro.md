Joins combine tables **side by side** (more columns). **Set operations** combine query results **one below the other** (more rows), or compare them. There are three: `UNION`, `INTERSECT` and `EXCEPT`.

```sqlsyntax
query1
UNION | INTERSECT | EXCEPT
query2
```

## UNION: rows from both queries

`UNION` returns all rows that appear in the first **or** the second result. Say the shop wants one mailing list with both customers and employees:

```sql
SELECT first_name, last_name, 'customer' AS kind FROM customers
UNION
SELECT first_name, last_name, 'employee' FROM employees
ORDER BY last_name;
```

The rules:

- Both queries must return the **same number of columns**, with **compatible types**, in the same order.
- The column **names come from the first query** (that's why the second query doesn't need `AS kind`).
- `ORDER BY` at the end sorts the **combined** result.

## UNION removes duplicates — UNION ALL doesn't

Like `DISTINCT`, plain `UNION` removes duplicate rows. `UNION ALL` keeps everything:

```sql
SELECT country FROM customers
UNION
SELECT country FROM authors;
```

```sql
SELECT country FROM customers
UNION ALL
SELECT country FROM authors;
```

The first returns each country once; the second returns 35 rows (20 customers + 15 authors). Removing duplicates costs extra work, so when you know there can't be duplicates — or you want to keep them, e.g. to count — use `UNION ALL`.

## INTERSECT: rows in both

`INTERSECT` returns rows that appear in **both** results. Countries where we have both customers and authors:

```sql
SELECT country FROM customers
INTERSECT
SELECT country FROM authors
ORDER BY country;
```

## EXCEPT: rows in the first but not the second

`EXCEPT` returns rows from the first result that **don't** appear in the second. Countries where we have authors but no customers yet:

```sql
SELECT country FROM authors
EXCEPT
SELECT country FROM customers;
```

Order matters for `EXCEPT` (`A EXCEPT B` ≠ `B EXCEPT A`). Some other databases call it `MINUS`.

## Comparing whole rows

Set operations compare **complete rows** — all columns. That makes `EXCEPT` handy for comparing two query results ("what's different?"):

```sql
-- books that have been ordered, but never reviewed
SELECT book_id FROM order_items
EXCEPT
SELECT book_id FROM reviews
ORDER BY book_id;
```

Unlike `=`, set operations treat NULLs as equal to each other when comparing rows (just like `DISTINCT` does).

## Combining several

You can chain them; use parentheses to make the order clear (`INTERSECT` binds more tightly than `UNION` and `EXCEPT`):

```sql
(SELECT country FROM customers
 UNION
 SELECT country FROM authors)
EXCEPT
SELECT country FROM customers WHERE country = 'Poland'
ORDER BY country;
```

## A practical pattern: labelled summaries

`UNION ALL` is great for stacking different summaries into one small report:

```sql
SELECT 'books' AS what, count(*) AS how_many FROM books
UNION ALL
SELECT 'customers', count(*) FROM customers
UNION ALL
SELECT 'orders', count(*) FROM orders;
```

## Key takeaways

- `UNION` stacks results and removes duplicates; `UNION ALL` keeps duplicates (and is faster).
- `INTERSECT` = rows in both results; `EXCEPT` = rows in the first but not the second.
- Both queries need the same number of columns with compatible types; names come from the first query.
- A final `ORDER BY` sorts the combined result.
- Set operations compare whole rows, treating NULLs as equal.

## Read more

- [Combining queries: UNION, INTERSECT, EXCEPT](https://www.postgresql.org/docs/current/queries-union.html)
- [SELECT reference: UNION / INTERSECT / EXCEPT clauses](https://www.postgresql.org/docs/current/sql-select.html#SQL-UNION)
