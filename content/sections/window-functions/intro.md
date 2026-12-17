`GROUP BY` answers "what's the average price **per genre**?", but it collapses each group into one row, so you lose the individual books. What if you want **each book next to its genre's average**? Or a **rank**, a **running total**, or the **previous month's value**? That's what **window functions** do: they compute over a set of related rows (a *window*) and **keep every row**.

## OVER(): the window

Any aggregate becomes a window function when you add `OVER (…)`:

```sql
SELECT title, price,
       round(avg(price) OVER (), 2) AS avg_all_books
FROM books
ORDER BY price DESC
LIMIT 5;
```

`OVER ()` with nothing inside means "the window is the whole result". All 30 rows stay, and each one also gets the overall average.

## PARTITION BY: a window per group

`PARTITION BY` splits the rows into groups, similar to `GROUP BY`, but without collapsing them:

```sql
SELECT g.name AS genre, b.title, b.price,
       round(avg(b.price) OVER (PARTITION BY g.name), 2) AS genre_avg,
       count(*) OVER (PARTITION BY g.name) AS books_in_genre
FROM books b
JOIN genres g ON g.genre_id = b.genre_id
ORDER BY genre, b.price DESC;
```

Now it's easy to compare each book with its genre, e.g. `b.price - avg(b.price) OVER (PARTITION BY g.name)`.

## Ranking: ORDER BY inside OVER

With `ORDER BY` inside `OVER`, rows in each partition are processed in that order. The ranking functions use it:

| function | ties (two books at 9.99) | result |
|---|---|---|
| `row_number()` | ties get different numbers (in arbitrary order) | 1, 2, 3, 4 |
| `rank()` | ties share a rank, then a gap | 1, 2, 2, 4 |
| `dense_rank()` | ties share a rank, no gap | 1, 2, 2, 3 |

```sql
SELECT title, price,
       row_number() OVER (ORDER BY price DESC) AS row_num,
       rank()       OVER (ORDER BY price DESC) AS rnk,
       dense_rank() OVER (ORDER BY price DESC) AS dense
FROM books
ORDER BY price DESC
LIMIT 8;
```

Combined with `PARTITION BY`, the numbering restarts in each partition: "the most expensive book **in each genre**".

## Top-N per group

You can't use a window function in `WHERE`. Window functions are computed *after* `WHERE`, `GROUP BY` and `HAVING`. So compute the rank in a subquery or CTE, then filter:

```sql
WITH ranked AS (
  SELECT g.name AS genre, b.title, b.price,
         row_number() OVER (PARTITION BY g.name ORDER BY b.price DESC, b.title) AS rn
  FROM books b
  JOIN genres g ON g.genre_id = b.genre_id
)
SELECT genre, title, price
FROM ranked
WHERE rn = 1
ORDER BY genre;
```

This "most expensive book per genre", "latest order per customer" pattern is one of the most common uses of window functions.

## Running totals

An aggregate with `ORDER BY` in its window becomes **cumulative**: by default the window runs from the first row of the partition up to the current row.

```sql
WITH monthly AS (
  SELECT date_trunc('month', o.order_date)::date AS month,
         sum(oi.quantity * oi.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.order_date < '2024-07-01'
  GROUP BY 1
)
SELECT month, revenue,
       sum(revenue) OVER (ORDER BY month) AS running_total
FROM monthly
ORDER BY month;
```

Watch out for ties: the default window includes all rows with the **same** `ORDER BY` value as the current row (its "peers"). With unique values, such as one row per month, that doesn't matter.

You can also set the window **frame** explicitly, for example a 3-month moving average:

```sqlsyntax
avg(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
```

## LAG and LEAD: neighbouring rows

`lag(x)` returns `x` from the **previous** row in the window order, and `lead(x)` from the **next** one. That's perfect for "change since last month":

```sql
WITH monthly AS (
  SELECT date_trunc('month', order_date)::date AS month, count(*) AS orders
  FROM orders
  WHERE order_date < '2024-07-01'
  GROUP BY 1
)
SELECT month, orders,
       lag(orders) OVER (ORDER BY month) AS prev_month,
       orders - lag(orders) OVER (ORDER BY month) AS change
FROM monthly
ORDER BY month;
```

The first row has no previous row, so `lag` returns `NULL` (or a default you choose: `lag(orders, 1, 0)`).

Other handy window functions include `first_value(x)`, `last_value(x)`, `ntile(n)` (split into n buckets) and `percent_rank()`.

## Window functions and GROUP BY together

Window functions run **after** grouping, so they can work on aggregated values, such as each genre's share of all books:

```sql
SELECT g.name AS genre,
       count(*) AS books,
       round(100.0 * count(*) / sum(count(*)) OVER (), 1) AS pct_of_all
FROM books b
JOIN genres g ON g.genre_id = b.genre_id
GROUP BY g.name
ORDER BY books DESC;
```

`sum(count(*)) OVER ()` adds up the per-genre counts across all groups.

## Key takeaways

- `function(…) OVER (…)` computes across related rows **without collapsing them**.
- `PARTITION BY` splits rows into groups; `ORDER BY` inside `OVER` sets the order for ranks, running totals and lag/lead.
- `row_number()` is always unique; `rank()` leaves gaps after ties; `dense_rank()` doesn't.
- Window functions aren't allowed in `WHERE`. Filter on them in an outer query or CTE (top-N per group).
- `sum(x) OVER (ORDER BY …)` is a running total; `lag(x)` / `lead(x)` read the previous / next row.
- Window functions are evaluated after `GROUP BY`, so `sum(count(*)) OVER ()` works.

## Read more

- [Tutorial: Window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- [Window function calls (syntax, frames)](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS)
- [List of window functions](https://www.postgresql.org/docs/current/functions-window.html)
