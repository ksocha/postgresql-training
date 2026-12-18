Aggregates over a whole table give one number. But the interesting questions are usually *per something*: books **per genre**, orders **per customer**, revenue **per month**. `GROUP BY` splits the rows into groups and computes the aggregates once for each group.

## GROUP BY

```sqlsyntax
SELECT grouping_columns, aggregate(...)
FROM table
GROUP BY grouping_columns;
```

```sql
SELECT genre_id, count(*) AS books
FROM books
GROUP BY genre_id;
```

What happens, step by step:

1. Postgres takes all rows of `books`.
2. It puts rows with the same `genre_id` into the same **group**.
3. For each group it outputs **one row**: the `genre_id`, and `count(*)` computed over that group only.

Notice that the books with `genre_id` NULL form a group of their own — for grouping, NULLs are treated as equal.

You can compute several aggregates per group:

```sql
SELECT genre_id,
       count(*) AS books,
       round(avg(price), 2) AS avg_price,
       sum(in_stock) AS copies
FROM books
GROUP BY genre_id
ORDER BY books DESC;
```

## The golden rule

> Every column in the select list must either be **in the GROUP BY** or be **inside an aggregate**.

The reason: each group becomes one output row. A grouped column has one value per group; an aggregate computes one value per group. But a plain column like `title` has *many* values per genre — which one should be shown?

```sql
-- fails on purpose: "books.title" must appear in the GROUP BY clause or be used in an aggregate function
SELECT genre_id, title, count(*)
FROM books
GROUP BY genre_id;
```

If you do want to see the titles per group, aggregate them! `string_agg` glues text values into one string:

```sql
SELECT genre_id, string_agg(title, ', ' ORDER BY title) AS titles
FROM books
GROUP BY genre_id;
```

## Grouping by several columns

With several grouping columns, a group is each distinct **combination**:

```sql
SELECT country, city, count(*) AS customers
FROM customers
GROUP BY country, city
ORDER BY country, city;
```

## Grouping by an expression

You can group by computed values — very common with dates:

```sql
SELECT extract(year from order_date) AS year, count(*) AS orders
FROM orders
GROUP BY extract(year from order_date)
ORDER BY year;
```

PostgreSQL also lets you refer to an output column's alias in `GROUP BY` (`GROUP BY year`) — convenient, though not every database allows it.

## HAVING: filtering groups

`WHERE` filters **rows** before grouping. To filter **groups** — based on an aggregate — use `HAVING`:

```sql
-- customers with at least 5 orders
SELECT customer_id, count(*) AS orders
FROM orders
GROUP BY customer_id
HAVING count(*) >= 5
ORDER BY orders DESC;
```

Both can be used together:

```sql
-- among delivered orders only: customers with at least 5 of them
SELECT customer_id, count(*) AS delivered_orders
FROM orders
WHERE status = 'delivered'
GROUP BY customer_id
HAVING count(*) >= 5;
```

## Subtotals and grand totals: ROLLUP

Reports often need a **total row** under the groups. Instead of running a second query, write `GROUP BY ROLLUP (…)`:

```sql
SELECT country, count(*) AS customers
FROM customers
GROUP BY ROLLUP (country)
ORDER BY country;
```

The last row has `country` = NULL and counts **all** customers. NULL is how a total row says *"all values of this column"*. Label it with `COALESCE`:

```sql
SELECT COALESCE(status, 'All statuses') AS status, count(*) AS orders
FROM orders
GROUP BY ROLLUP (status);
```

With several columns, `ROLLUP (a, b)` produces the normal groups, a **subtotal for each `a`**, and a grand total:

```sql
-- orders per year and status, with a subtotal per year and a grand total
SELECT extract(year FROM order_date) AS year, status, count(*) AS orders
FROM orders
GROUP BY ROLLUP (extract(year FROM order_date), status)
ORDER BY year, status;
```

Two relatives, for completeness:

- `GROUP BY CUBE (a, b)` gives subtotals for **every combination**: per `a`, per `b`, and the grand total.
- `GROUP BY GROUPING SETS ((a), (b), ())` lists exactly the groupings you want; `()` means "everything together".

> **Watch out:** if the grouped column can itself be NULL (like `books.genre_id`), a real "no genre" group and the total row both show NULL. The function `GROUPING(col)` tells them apart: it returns `1` on rows where `col` was rolled up into a total, and `0` otherwise.

## The logical order of a query

Now you know enough to see the full picture. A query is *written* in one order but *evaluated* in another:

| Step | Clause | What it does |
|---|---|---|
| 1 | `FROM` | pick the table(s) |
| 2 | `WHERE` | filter rows |
| 3 | `GROUP BY` | form groups |
| 4 | `HAVING` | filter groups |
| 5 | `SELECT` | compute output columns (aliases are born here) |
| 6 | `DISTINCT` | remove duplicates |
| 7 | `ORDER BY` | sort |
| 8 | `LIMIT` / `OFFSET` | cut |

This table explains a lot of the rules you've met: aliases can't be used in `WHERE` (step 2 happens before step 5), but can be used in `ORDER BY` (step 7); aggregates can't be in `WHERE` (groups don't exist yet at step 2), but can be in `HAVING`.

## Key takeaways

- `GROUP BY cols` makes one output row per distinct value (combination) of `cols`; aggregates are computed per group.
- Every selected column must be grouped or aggregated.
- `string_agg(col, ', ')` aggregates text values into one string.
- NULLs form one group together.
- `WHERE` filters rows before grouping; `HAVING` filters groups after aggregating.
- `GROUP BY ROLLUP (a, b)` adds subtotal rows per `a` and a grand-total row; rolled-up columns show NULL there (label them with `COALESCE`). `CUBE` and `GROUPING SETS` give other combinations.
- Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.

## Read more

- [Tutorial: Aggregate Functions (GROUP BY, HAVING)](https://www.postgresql.org/docs/current/tutorial-agg.html)
- [The GROUP BY and HAVING clauses](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP)
- [GROUPING SETS, CUBE and ROLLUP](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUPING-SETS)
- [string_agg and other aggregates](https://www.postgresql.org/docs/current/functions-aggregate.html)
