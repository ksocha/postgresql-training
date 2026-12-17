The `books` table stores `author_id = 2`, not "George Orwell". To show the author's name next to the title, you need to combine rows from `books` and `authors`. Combining tables is called a **join**, and it's the heart of relational databases.

## The idea

For each book, find the author row whose `author_id` equals the book's `author_id`, and glue the two rows together:

| books.title | books.author_id | | authors.author_id | authors.last_name |
|---|---|---|---|---|
| Animal Farm | 2 | ↔ | 2 | Orwell |
| The Hobbit | 3 | ↔ | 3 | Tolkien |

## INNER JOIN … ON

```sqlsyntax
SELECT ...
FROM table_a
JOIN table_b ON <join condition>;
```

```sql
SELECT books.title, authors.first_name, authors.last_name
FROM books
JOIN authors ON books.author_id = authors.author_id;
```

`JOIN` is short for `INNER JOIN` — both spellings mean the same. The `ON` condition says which rows belong together. Almost always, it's "foreign key = primary key".

Conceptually, a join considers **every pair** of rows (one from each table) and keeps the pairs where the `ON` condition is true. Postgres is much smarter than that internally, but that's the mental model.

## Table aliases

Writing full table names gets tiresome. Give tables short **aliases** in `FROM`:

```sql
SELECT b.title, a.last_name, b.price
FROM books AS b
JOIN authors AS a ON b.author_id = a.author_id
ORDER BY a.last_name, b.title;
```

As with column aliases, `AS` is optional: `FROM books b JOIN authors a ON ...` is the most common style.

## Qualifying column names

When both tables have a column with the same name, you **must** say which one you mean — otherwise Postgres complains:

```sql
-- fails on purpose: column reference "author_id" is ambiguous
SELECT title, author_id, last_name
FROM books b
JOIN authors a ON b.author_id = a.author_id;
```

Writing `b.author_id` fixes it. Many people qualify *every* column in a join query (`b.title`, `a.last_name`) — it makes queries easier to read.

## USING: when the columns have the same name

If the join columns have the same name in both tables, `USING (column)` is a shorthand. The column then appears only once and needs no qualification:

```sql
SELECT title, author_id, last_name
FROM books
JOIN authors USING (author_id);
```

## Joining more than two tables

Just keep adding joins. Each `JOIN` adds one table, connected to the ones before it:

```sql
SELECT b.title, a.last_name AS author, g.name AS genre
FROM books b
JOIN authors a ON a.author_id = b.author_id
JOIN genres g ON g.genre_id = b.genre_id;
```

The orders data is spread over three tables. Which books were in order 5, and who ordered them?

```sql
SELECT o.order_id, o.order_date, c.first_name, c.last_name, b.title, oi.quantity
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN books b ON b.book_id = oi.book_id
WHERE o.order_id = 5;
```

## Joins + WHERE + GROUP BY

Everything you've learned works on top of joins. The join produces a combined set of rows, and then `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY` operate on it:

```sql
-- revenue per genre
SELECT g.name AS genre, sum(oi.quantity * oi.unit_price) AS revenue
FROM order_items oi
JOIN books b ON b.book_id = oi.book_id
JOIN genres g ON g.genre_id = b.genre_id
GROUP BY g.name
ORDER BY revenue DESC;
```

## What INNER drops

An inner join keeps only rows that **have a match**. Notice anything missing from the books-with-genres query above? The shop has 30 books, but:

```sql
SELECT count(*) AS books_with_genre
FROM books b
JOIN genres g ON g.genre_id = b.genre_id;
```

Book 28 has no genre (NULL), so no genre row matches it, and it silently disappears. Similarly, the author Andrzej Sapkowski (no books) never appears in a books–authors join. Sometimes that's what you want; when it isn't, you need an **outer join** — the topic of the next section.

## Watch out for row multiplication

A join can also **multiply** rows: an order with 3 items appears 3 times after joining `order_items`. That's correct — but if you then `count(*)`, you count items, not orders. Use `count(DISTINCT o.order_id)` when you mean orders.

## The old comma syntax

You may see joins written like this in older code:

```sqlsyntax
SELECT b.title, a.last_name
FROM books b, authors a
WHERE b.author_id = a.author_id;
```

It gives the same result, but mixes join conditions with filters, and forgetting the condition silently produces every combination of rows. Prefer explicit `JOIN … ON`.

## Key takeaways

- `JOIN` (= `INNER JOIN`) combines rows from two tables where the `ON` condition is true — usually *foreign key = primary key*.
- Use table aliases (`FROM books b`) and qualify columns (`b.title`); ambiguous names are an error.
- `JOIN … USING (col)` when the join column has the same name in both tables.
- Chain several `JOIN`s to combine many tables; `WHERE`, `GROUP BY`, etc. apply to the joined result.
- Inner joins **drop rows without a match** (e.g. a NULL foreign key).
- Joins can multiply rows; use `count(DISTINCT …)` when counting the "one" side.

## Read more

- [Tutorial: Joins Between Tables](https://www.postgresql.org/docs/current/tutorial-join.html)
- [Joined tables (JOIN syntax, ON, USING)](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN)
- [Table and column aliases](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-TABLE-ALIASES)
