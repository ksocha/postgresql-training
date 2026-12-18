A **subquery** is a `SELECT` inside another statement, written in parentheses. It lets you use the result of one query as input for another — and it answers questions that a single query can't, like *"which books cost more than the average?"*

## Scalar subqueries: one value

A subquery that returns exactly **one row with one column** can be used anywhere a single value is expected:

```sql
SELECT title, price
FROM books
WHERE price > (SELECT avg(price) FROM books)
ORDER BY price;
```

Postgres runs the inner query first (the average is about 14.14), then uses that number in the outer `WHERE`. Remember that `WHERE price > avg(price)` was not allowed — the subquery is the proper way.

Scalar subqueries also work in the select list:

```sql
SELECT title,
       price,
       round(price - (SELECT avg(price) FROM books), 2) AS diff_from_avg
FROM books
ORDER BY diff_from_avg DESC;
```

If a scalar subquery returns more than one row, it's an error:

```sql
-- fails on purpose: more than one row returned by a subquery used as an expression
SELECT title FROM books WHERE price = (SELECT price FROM books WHERE author_id = 1);
```

(If it returns no rows, the value is NULL.)

## IN (subquery): a list of values

`x IN (SELECT ...)` checks whether `x` is among the values returned by a one-column subquery:

```sql
-- books by Polish authors
SELECT title
FROM books
WHERE author_id IN (SELECT author_id FROM authors WHERE country = 'Poland');
```

Often the same thing can be written as a join. Subqueries can read more naturally: *"books whose author is one of these"*.

## EXISTS: is there at least one row?

`EXISTS (subquery)` is true if the subquery returns **at least one row** — what it selects doesn't matter, so people write `SELECT 1`:

```sql
-- customers who have written at least one review
SELECT c.first_name, c.last_name
FROM customers c
WHERE EXISTS (
  SELECT 1 FROM reviews r WHERE r.customer_id = c.customer_id
);
```

Look closely: the subquery refers to `c.customer_id` from the **outer** query. That makes it a **correlated subquery** — conceptually it runs once for each outer row, with that row's values.

`NOT EXISTS` finds rows **without** a match — the second way to write an anti-join (after LEFT JOIN … IS NULL):

```sql
-- books that have never been ordered
SELECT b.title
FROM books b
WHERE NOT EXISTS (
  SELECT 1 FROM order_items oi WHERE oi.book_id = b.book_id
);
```

## Correlated subqueries in the select list

A correlated subquery can compute a value per row:

```sql
SELECT a.last_name,
       (SELECT count(*) FROM books b WHERE b.author_id = a.author_id) AS books
FROM authors a
ORDER BY books DESC, a.last_name;
```

That's like a LEFT JOIN + GROUP BY, and it includes authors with 0 books automatically.

Correlated subqueries also answer "compare with my own group" questions — books more expensive than the average **of their own genre**:

```sql
SELECT b.title, b.genre_id, b.price
FROM books b
WHERE b.price > (
  SELECT avg(b2.price) FROM books b2 WHERE b2.genre_id = b.genre_id
)
ORDER BY b.genre_id, b.price;
```

## Subqueries in FROM (derived tables)

A subquery in `FROM` acts like a temporary table. It **must have an alias**:

```sql
-- the average number of items per order
SELECT round(avg(items), 2) AS avg_items_per_order
FROM (
  SELECT order_id, count(*) AS items
  FROM order_items
  GROUP BY order_id
) AS per_order;
```

That's the trick for "aggregate of an aggregate": first aggregate per order in the inner query, then aggregate those results in the outer query. (The next sections show a more readable way to write this with `WITH`.)

## The NOT IN + NULL trap, for real

Which genres have no books? A natural first attempt:

```sql
SELECT name FROM genres
WHERE genre_id NOT IN (SELECT genre_id FROM books);
```

It returns **nothing** — although Poetry has no books! Why? One book has `genre_id` NULL, so the list contains a NULL, and `x NOT IN (…, NULL)` is never true (as you saw in *Patterns and NULL*). `NOT EXISTS` doesn't have this problem:

```sql
SELECT g.name FROM genres g
WHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.genre_id = g.genre_id);
```

> **Rule of thumb:** prefer `NOT EXISTS` over `NOT IN (subquery)`. It's NULL-safe and usually just as fast.

## ANY and ALL: comparing with every value

`IN` checks for equality. To compare with `>`, `<` and friends against a whole list, add `ANY` (at least one value) or `ALL` (every value):

```sql
-- books more expensive than every Mystery book (genre 4)
SELECT title, price
FROM books
WHERE price > ALL (SELECT price FROM books WHERE genre_id = 4)
ORDER BY price;
```

| Expression | Means |
|---|---|
| `x = ANY (subquery)` | the same as `x IN (subquery)` |
| `x > ANY (subquery)` | greater than **at least one** value (i.e. than the smallest) |
| `x > ALL (subquery)` | greater than **every** value (i.e. than the largest) |
| `x <> ALL (subquery)` | the same as `x NOT IN (subquery)` — with the same NULL trap |

Two details: `x > ALL (…)` is **true** when the subquery returns no rows (there is nothing to be smaller than), and you'll meet `ANY` again with arrays: `'classic' = ANY (tags)`.

## LATERAL: a subquery for each row

A subquery in `FROM` normally can't see the other tables of the query. With **`LATERAL`**, it can refer to tables listed **before** it, and it is evaluated once for each of their rows. Think of it as a correlated subquery that may return **several rows and columns**. The classic use is "the top N of something for each row":

```sql
-- each customer's two most recent orders
SELECT c.first_name, c.last_name, recent.order_id, recent.order_date
FROM customers c
CROSS JOIN LATERAL (
  SELECT o.order_id, o.order_date
  FROM orders o
  WHERE o.customer_id = c.customer_id   -- refers to the outer table
  ORDER BY o.order_date DESC
  LIMIT 2
) AS recent
ORDER BY c.last_name, recent.order_date DESC;
```

`CROSS JOIN LATERAL` drops customers for whom the subquery returns nothing. To keep them (with NULLs), write `LEFT JOIN LATERAL (…) AS recent ON true`. In Module 6 you'll see window functions solve the same problem in another way.

## Key takeaways

- A subquery is a `SELECT` in parentheses inside another statement.
- Scalar subquery = one row, one column; usable anywhere a value is (`WHERE price > (SELECT avg(price) …)`). More than one row is an error.
- `IN (subquery)` tests membership in a one-column result.
- `EXISTS (subquery)` is true if the subquery returns any row; `NOT EXISTS` finds rows without a match.
- A **correlated** subquery references columns of the outer query and is evaluated per outer row.
- A subquery in `FROM` needs an alias — useful for aggregating aggregates.
- Avoid `NOT IN (subquery)` when the subquery can return NULL; use `NOT EXISTS`.
- `x > ALL (subquery)` compares with every value, `x > ANY (subquery)` with at least one; `= ANY` is `IN`, `<> ALL` is `NOT IN`.
- `LATERAL` lets a subquery in `FROM` refer to earlier tables and runs it per row — ideal for "top N per row" (`CROSS JOIN LATERAL (… LIMIT n)`).

## Read more

- [Subquery expressions: EXISTS, IN, ANY, ALL](https://www.postgresql.org/docs/current/functions-subquery.html)
- [Scalar subqueries](https://www.postgresql.org/docs/current/sql-expressions.html#SQL-SYNTAX-SCALAR-SUBQUERIES)
- [LATERAL subqueries](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-LATERAL)
- [Subqueries in FROM](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-SUBQUERIES)
