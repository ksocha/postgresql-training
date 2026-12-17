An inner join drops rows that have no partner. Often that's exactly wrong: *"List **all** customers with their number of orders"* must include customers who haven't ordered yet — with 0. That's what **outer joins** are for. This section also covers joining a table to itself, and the cross join.

## LEFT JOIN

`A LEFT JOIN B` keeps **every row of A** (the left table). Where a row of A has a match in B, you get the combined row as usual. Where it has **no match**, you still get the A row — with **NULLs** in all of B's columns.

```sql
SELECT c.customer_id, c.first_name, o.order_id, o.order_date
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
ORDER BY c.customer_id;
```

Scroll to the end: customers 18, 19 and 20 appear once each with NULL `order_id` — they have no orders. With a plain `JOIN` they would vanish.

`LEFT OUTER JOIN` is the full name; `OUTER` is optional.

### Counting with LEFT JOIN

Here's the classic use — orders per customer, *including zeros*:

```sql
SELECT c.customer_id, c.first_name, count(o.order_id) AS orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.first_name
ORDER BY orders, c.customer_id;
```

Note **`count(o.order_id)`**, not `count(*)`. A customer with no orders still produces one row (with NULLs), so `count(*)` would say 1. `count(o.order_id)` skips the NULL and correctly says 0.

## Finding rows *without* a match (anti-join)

LEFT JOIN + `IS NULL` on the right side finds rows that have **no** partner. Which books have never been ordered?

```sql
SELECT b.book_id, b.title
FROM books b
LEFT JOIN order_items oi ON oi.book_id = b.book_id
WHERE oi.book_id IS NULL;
```

This pattern is called an **anti-join**. (Module 3 shows another way to write it with `NOT EXISTS`.)

## The WHERE trap

This is one of the most common SQL bugs. We want all customers and their **delivered** orders:

```sql
SELECT c.first_name, o.order_id, o.status
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'delivered';
```

The customers without orders are gone again! Their `o.status` is NULL, `NULL = 'delivered'` isn't true, and `WHERE` removes them — the LEFT JOIN has effectively become an inner join.

The fix: put conditions on the **right-hand table** into the `ON` clause. Then they decide *which rows match*, instead of filtering the final result:

```sql
SELECT c.first_name, o.order_id, o.status
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';
```

Rule of thumb: with `LEFT JOIN`, conditions on the left table go in `WHERE`; conditions on the right table go in `ON`.

## RIGHT JOIN and FULL JOIN

- `A RIGHT JOIN B` keeps every row of **B**. It's a mirror image of LEFT JOIN — `A RIGHT JOIN B` is the same as `B LEFT JOIN A`. Most people just use LEFT JOIN and order the tables accordingly.
- `A FULL JOIN B` keeps every row of **both**: matched pairs, plus unmatched rows from each side padded with NULLs.

```sql
-- all books and all genres: the book without a genre AND the genre without books both appear
SELECT b.title, g.name AS genre
FROM books b
FULL JOIN genres g ON g.genre_id = b.genre_id
WHERE b.book_id IS NULL OR g.genre_id IS NULL;
```

## Self-join: a table joined to itself

The `employees` table has a `manager_id` that points to **another row of the same table**. To show each employee next to their manager's name, join the table to itself — using two different aliases, as if it were two tables:

```sql
SELECT e.first_name || ' ' || e.last_name AS employee,
       e.title,
       m.first_name || ' ' || m.last_name AS manager
FROM employees e
LEFT JOIN employees m ON m.employee_id = e.manager_id
ORDER BY e.employee_id;
```

`e` is "the employee", `m` is "the manager". The CEO has no manager, so we use `LEFT JOIN` to keep her (with a NULL manager).

## CROSS JOIN: every combination

`A CROSS JOIN B` pairs **every** row of A with **every** row of B — there's no condition. 7 genres × 3 formats = 21 rows:

```sql
SELECT g.name, f.format
FROM genres g
CROSS JOIN (VALUES ('paperback'), ('ebook'), ('audiobook')) AS f(format)
ORDER BY g.name, f.format;
```

(`VALUES` creates a small inline table — handy for experiments.) Cross joins are useful for generating combinations, but be careful: two tables with 10 000 rows each produce 100 million rows!

## Key takeaways

- `LEFT JOIN` keeps every row of the left table; unmatched rows get NULLs for the right table's columns.
- Count related rows with `count(right_table.column)`, not `count(*)`, to get 0 for no matches.
- Anti-join: `LEFT JOIN … WHERE right.key IS NULL` finds rows without a match.
- With LEFT JOIN, put conditions on the right table into `ON` — in `WHERE` they turn it into an inner join.
- `RIGHT JOIN` mirrors LEFT JOIN; `FULL JOIN` keeps unmatched rows from both sides.
- Self-join: the same table twice with different aliases (e.g. employee ↔ manager).
- `CROSS JOIN` produces every combination of rows.

## Read more

- [Tutorial: Joins Between Tables (outer and self joins)](https://www.postgresql.org/docs/current/tutorial-join.html)
- [Joined tables: LEFT/RIGHT/FULL/CROSS](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN)
- [VALUES lists](https://www.postgresql.org/docs/current/queries-values.html)
