Time to add data. `INSERT` adds new rows to a table. Together with `UPDATE` and `DELETE` (next section) it forms the **DML** — data manipulation language.

## The basic INSERT

```sqlsyntax
INSERT INTO table_name (column1, column2, ...)
VALUES (value1, value2, ...);
```

```sql
INSERT INTO genres (name) VALUES ('Horror');

SELECT * FROM genres ORDER BY genre_id;
```

We didn't give a `genre_id`: it's an identity column, so Postgres generated the next number. Columns you leave out get their **default** — or NULL if they have none.

**Always list the columns explicitly.** You *can* write `INSERT INTO genres VALUES (8, 'Horror')` and give values for all columns in table order, but that breaks as soon as someone adds or reorders a column, and it's hard to read.

## Several rows at once

One `INSERT` can add many rows — separate them with commas:

```sql
INSERT INTO authors (first_name, last_name, birth_year, country)
VALUES ('Terry', 'Pratchett', 1948, 'United Kingdom'),
       ('Octavia E.', 'Butler', 1947, 'United States'),
       ('Andrzej', 'Pilipiuk', 1974, 'Poland');

SELECT * FROM authors WHERE author_id > 15;
```

It's faster than separate inserts, and it's **all or nothing**: if one row violates a constraint, none of them is inserted.

## DEFAULT and NULL explicitly

You can write `DEFAULT` in place of a value to ask for the column's default, and `NULL` for no value:

```sql
INSERT INTO books (title, author_id, genre_id, published_year, price, pages, in_stock)
VALUES ('The Last Wish', 15, NULL, 1993, 13.99, DEFAULT, DEFAULT);

SELECT book_id, title, genre_id, pages, in_stock, tags FROM books WHERE book_id > 30;
```

(`pages` has no default, so `DEFAULT` gives NULL there; `in_stock` defaults to 0 and `tags` to an empty array.)

## RETURNING: get the generated values back

After inserting, you usually need the new row's id — for example, to insert the order items of an order you just created. `RETURNING` makes `INSERT` return the inserted rows, like a `SELECT`:

```sql
INSERT INTO orders (customer_id, order_date, status)
VALUES (20, '2025-05-01', 'pending')
RETURNING order_id, status;
```

`RETURNING *` returns all columns. It works with `UPDATE` and `DELETE` too.

## INSERT … SELECT: copying data

Instead of `VALUES`, an `INSERT` can take its rows from a query. Every row the `SELECT` returns gets inserted:

```sql
CREATE TABLE customer_archive (
  customer_id integer PRIMARY KEY,
  email text NOT NULL,
  archived_on date NOT NULL DEFAULT current_date
);

INSERT INTO customer_archive (customer_id, email)
SELECT customer_id, email
FROM customers
WHERE signup_date < '2023-06-01';

SELECT * FROM customer_archive;
```

The columns of the `SELECT` are matched **by position** to the column list of the `INSERT`.

## When an INSERT fails

Constraints are checked on every insert:

```sql
-- fails on purpose: insert or update on table "books" violates foreign key constraint
INSERT INTO books (title, author_id, price) VALUES ('Ghost Book', 999, 10);
```

The error message tells you which constraint failed — read it, it usually says exactly what's wrong.

## Key takeaways

- `INSERT INTO t (cols) VALUES (…), (…);` — always list the columns.
- Omitted columns get their DEFAULT (or NULL); write `DEFAULT` to request it explicitly.
- Identity columns fill themselves in — don't supply them.
- A multi-row `INSERT` is all-or-nothing.
- `RETURNING col, …` gives back the inserted rows (e.g. generated ids).
- `INSERT INTO t (cols) SELECT …` inserts the result of a query; columns match by position.

## Read more

- [Tutorial: Populating a Table With Rows](https://www.postgresql.org/docs/current/tutorial-populate.html)
- [Inserting data](https://www.postgresql.org/docs/current/dml-insert.html)
- [Returning data from modified rows](https://www.postgresql.org/docs/current/dml-returning.html)
- [INSERT reference](https://www.postgresql.org/docs/current/sql-insert.html)
