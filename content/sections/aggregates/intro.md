Until now every query returned rows *from* the table. Often, though, you want a **summary**: *How many customers do we have? What's the average book price? What's our total revenue?* That's the job of **aggregate functions** — they take many rows and collapse them into a single value.

## The five classics

| Function | Returns |
|---|---|
| `count(*)` | the number of rows |
| `count(expr)` | the number of rows where `expr` is **not NULL** |
| `sum(expr)` | the total |
| `avg(expr)` | the average (arithmetic mean) |
| `min(expr)` / `max(expr)` | the smallest / largest value |

```sql
SELECT count(*)      AS books,
       sum(in_stock) AS copies_in_stock,
       avg(price)    AS average_price,
       min(price)    AS cheapest,
       max(price)    AS most_expensive
FROM books;
```

The result is **one row** — the whole table was summarised. `min` and `max` also work on text (alphabetical) and dates (earliest / latest):

```sql
SELECT min(order_date) AS first_order, max(order_date) AS last_order FROM orders;
```

That average price has a lot of decimals. Combine aggregates with other functions freely:

```sql
SELECT round(avg(price), 2) AS average_price FROM books;
```

## Aggregates and WHERE

`WHERE` filters rows **before** they're aggregated. So this counts only the Polish customers:

```sql
SELECT count(*) AS polish_customers
FROM customers
WHERE country = 'Poland';
```

## Aggregates ignore NULLs

This is important. Every aggregate except `count(*)` **skips NULL values**:

```sql
SELECT count(*)    AS all_customers,
       count(phone) AS with_phone,
       count(city)  AS with_city
FROM customers;
```

`count(*)` counts rows; `count(phone)` counts only the rows that have a phone. The same goes for `avg`: the average birth year of our authors is computed over the 14 authors with a known year — the unknown one is simply left out, not treated as 0.

## Counting distinct values

`count(DISTINCT expr)` counts different values:

```sql
SELECT count(country) AS customers_with_country,
       count(DISTINCT country) AS different_countries
FROM customers;
```

## Computing inside an aggregate

The argument of an aggregate can be any expression. The total value of all ordered items is the sum of *quantity × unit price* over every row of `order_items`:

```sql
SELECT sum(quantity * unit_price) AS total_revenue FROM order_items;
```

## FILTER: conditional aggregates

PostgreSQL lets you aggregate only some rows with a `FILTER` clause — great for computing several counts in one go:

```sql
SELECT count(*) AS all_orders,
       count(*) FILTER (WHERE status = 'delivered') AS delivered,
       count(*) FILTER (WHERE status = 'cancelled') AS cancelled
FROM orders;
```

## Two rules that trip people up

**1. You can't mix aggregates and plain columns** (yet). Which `title` should Postgres show next to the single overall `max(price)`? It refuses to guess:

```sql
-- fails on purpose: column "books.title" must appear in the GROUP BY clause…
SELECT title, max(price) FROM books;
```

The next section (`GROUP BY`) is the proper solution. To find *which* book is the most expensive, sort instead: `ORDER BY price DESC LIMIT 1`.

**2. You can't use aggregates in WHERE.** `WHERE` is evaluated row by row, before any aggregation happens:

```sql
-- fails on purpose: aggregate functions are not allowed in WHERE
SELECT title FROM books WHERE price > avg(price);
```

(You'll solve "books more expensive than the average" with a subquery in Module 3.)

## Aggregating nothing

If no rows match, `count` returns `0`, but `sum`, `avg`, `min` and `max` return **NULL** — there's nothing to add up. Use `COALESCE(sum(x), 0)` when you want a zero:

```sql
SELECT count(*) AS n, sum(price) AS total, COALESCE(sum(price), 0) AS total_or_zero
FROM books
WHERE price > 100;
```

## Key takeaways

- Aggregates collapse many rows into one value: `count`, `sum`, `avg`, `min`, `max`.
- `WHERE` filters rows **before** aggregation.
- `count(*)` counts rows; `count(col)` counts non-NULL values; all aggregates except `count(*)` ignore NULLs.
- `count(DISTINCT col)` counts different values.
- `agg(...) FILTER (WHERE …)` aggregates only matching rows.
- Without `GROUP BY` you can't mix aggregates with plain columns, and aggregates are never allowed in `WHERE`.
- On zero rows, `count` gives 0 but `sum`/`avg`/`min`/`max` give NULL.

## Read more

- [Tutorial: Aggregate Functions](https://www.postgresql.org/docs/current/tutorial-agg.html)
- [Aggregate expressions (DISTINCT, FILTER)](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES)
- [List of aggregate functions](https://www.postgresql.org/docs/current/functions-aggregate.html)
