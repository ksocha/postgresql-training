Some queries you write again and again: "each order with its total", "books with their author's full name". Copy-pasting a 10-line join everywhere is tedious and error-prone. A **view** gives a query a name, so you can use it like a table.

## Creating a view

```sql
CREATE VIEW order_totals AS
SELECT o.order_id,
       o.customer_id,
       o.order_date,
       sum(oi.quantity * oi.unit_price) AS total
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY o.order_id;

SELECT * FROM order_totals ORDER BY total DESC LIMIT 5;
```

From now on, `order_totals` can be used anywhere a table can: in `FROM`, in joins, in subqueries, with `WHERE` and `GROUP BY`:

```sql
CREATE VIEW order_totals AS
SELECT o.order_id, o.customer_id, o.order_date,
       sum(oi.quantity * oi.unit_price) AS total
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY o.order_id;

-- the view joins like a table
SELECT c.first_name, c.last_name, round(avg(t.total), 2) AS avg_order
FROM order_totals t
JOIN customers c ON c.customer_id = t.customer_id
GROUP BY c.customer_id
ORDER BY avg_order DESC
LIMIT 3;
```

## A view stores the query, not the data

A view holds **no rows of its own**. Every time you select from it, PostgreSQL runs the underlying query (merged into your query, so the planner can still optimise the whole thing). So a view is **always up to date**:

```sql
CREATE VIEW cheap_books AS
SELECT book_id, title, price FROM books WHERE price < 10;

SELECT count(*) FROM cheap_books;   -- before

UPDATE books SET price = 9.50 WHERE book_id = 7;

SELECT count(*) FROM cheap_books;   -- one more
```

Why use views?

- **Simplicity**: hide a complex join behind a simple name.
- **One definition**: "what counts as revenue" is written once, and every report uses the same logic.
- **Security**: give a user access to a view that shows only some columns or rows of a table.

## Changing and dropping a view

`CREATE OR REPLACE VIEW` swaps the query of an existing view. There's a rule: the new query must return **the same columns, in the same order, with the same types**. You may only **add** new columns **at the end**:

```sql
CREATE VIEW cheap_books AS
SELECT book_id, title, price FROM books WHERE price < 10;

-- OK: same columns, one new column at the end
CREATE OR REPLACE VIEW cheap_books AS
SELECT book_id, title, price, in_stock FROM books WHERE price < 10;

SELECT * FROM cheap_books;
```

```sql
CREATE VIEW cheap_books AS
SELECT book_id, title, price FROM books WHERE price < 10;

-- fails on purpose: a new column in the middle "renames" the existing column 2
CREATE OR REPLACE VIEW cheap_books AS
SELECT book_id, in_stock, title, price FROM books WHERE price < 10;
```

For bigger changes, drop the view and create it again: `DROP VIEW cheap_books;` (or `DROP VIEW IF EXISTS cheap_books;`).

## Updatable views

A **simple** view (one table in `FROM`, with no `GROUP BY`, `DISTINCT`, aggregates, `LIMIT` or `UNION`) is automatically **updatable**. `INSERT`, `UPDATE` and `DELETE` on the view change the underlying table:

```sql
CREATE VIEW cheap_books AS
SELECT book_id, title, price FROM books WHERE price < 10;

UPDATE cheap_books SET price = price - 1 WHERE book_id = 1
RETURNING *;
```

A view with a join or `GROUP BY` (like `order_totals`) is read-only, which is usually what you want from a report anyway.

## Materialized views

Sometimes the underlying query is **slow**: it aggregates millions of rows, and the dashboard asks for it every second. A **materialized view** runs the query once and **stores the result**, like a table:

```sql
CREATE MATERIALIZED VIEW genre_summary AS
SELECT g.name AS genre, count(b.book_id) AS books
FROM genres g
LEFT JOIN books b ON b.genre_id = g.genre_id
GROUP BY g.name;

SELECT * FROM genre_summary ORDER BY books DESC;
```

The price: the stored data **goes stale**. It doesn't change when the tables change, until you **refresh** it:

```sql
CREATE MATERIALIZED VIEW book_count AS
SELECT count(*) AS n FROM books;

INSERT INTO books (title, author_id, price, in_stock)
VALUES ('The Last Wish', 15, 11.99, 4);

SELECT n AS before_refresh FROM book_count;   -- still the old number

REFRESH MATERIALIZED VIEW book_count;

SELECT n AS after_refresh FROM book_count;
```

`REFRESH` re-runs the whole query and replaces the stored rows. In production it is often scheduled (e.g. every hour). While a plain `REFRESH` runs, readers of the view have to wait. `REFRESH MATERIALIZED VIEW CONCURRENTLY` avoids that, but it requires a `UNIQUE` index on the materialized view.

Unlike a normal view, a materialized view can also have **indexes** of its own, because it really stores rows. You'll learn about indexes in the next section.

| | View | Materialized view |
|---|---|---|
| stores rows | no, runs the query each time | yes, a snapshot |
| up to date | always | only after `REFRESH` |
| speed | as fast as the underlying query | as fast as reading a table |
| typical use | simplify queries, one shared definition | expensive reports, dashboards |

## Key takeaways

- `CREATE VIEW name AS SELECT …` names a query; use the view like a table.
- A view stores no data. It runs its query every time, so it is always current.
- `CREATE OR REPLACE VIEW` may only add columns at the end; otherwise `DROP VIEW` and recreate it.
- Simple single-table views are updatable; views with joins or aggregates are read-only.
- `CREATE MATERIALIZED VIEW` stores the result; `REFRESH MATERIALIZED VIEW` updates it.
- Choose a materialized view when the query is expensive and slightly stale data is acceptable.

## Read more

- [Tutorial: Views](https://www.postgresql.org/docs/current/tutorial-views.html)
- [CREATE VIEW](https://www.postgresql.org/docs/current/sql-createview.html) (including updatable views)
- [Materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html)
- [REFRESH MATERIALIZED VIEW](https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html)
