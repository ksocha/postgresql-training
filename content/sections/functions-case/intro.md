PostgreSQL ships with hundreds of built-in **functions**. You call them like `function_name(arguments)` anywhere an expression is allowed — in the select list, in `WHERE`, in `ORDER BY`. This section covers the ones you'll use daily, plus `CASE`, SQL's if/else.

## Text functions

| Function | Result |
|---|---|
| `lower('Hello')` / `upper('Hello')` | `hello` / `HELLO` |
| `initcap('hello world')` | `Hello World` |
| `length('Emma')` | `4` |
| `left('PostgreSQL', 4)` / `right('PostgreSQL', 3)` | `Post` / `SQL` |
| `substring('PostgreSQL' from 5 for 3)` | `gre` |
| `replace('a-b-c', '-', '/')` | `a/b/c` |
| `trim('  hi  ')` | `hi` |
| `position('@' in 'a@b.com')` | `2` |
| `split_part('a@b.com', '@', 2)` | `b.com` |
| `concat_ws(', ', 'a', 'b', NULL, 'c')` | `a, b, c` (skips NULLs) |

```sql
SELECT email,
       lower(email) AS normalized,
       split_part(email, '@', 2) AS domain,
       length(email) AS chars
FROM customers;
```

Functions can be nested — the inner one runs first:

```sql
SELECT upper(left(first_name, 1)) || '. ' || last_name AS short_name
FROM authors;
```

> **`||` vs `concat()`:** `'a' || NULL` is NULL, while `concat('a', NULL)` is `'a'` — `concat` and `concat_ws` ignore NULLs.

## Math functions

| Function | Result |
|---|---|
| `round(12.345, 2)` | `12.35` |
| `round(12.5)` | `13` |
| `trunc(12.345, 1)` | `12.3` (cuts off) |
| `ceil(12.1)` / `floor(12.9)` | `13` / `12` |
| `abs(-5)` | `5` |
| `power(2, 10)` | `1024` |
| `random()` | a random value between 0 and 1 |

```sql
SELECT title, price, round(price * 0.85, 2) AS sale_price, ceil(price) AS rounded_up
FROM books;
```

## Date and time functions

| Function | Result |
|---|---|
| `current_date` | today's date |
| `now()` | the current date and time (`timestamptz`) |
| `extract(year from d)` | a part of a date: `year`, `month`, `day`, `dow` (day of week, Sunday = 0), … |
| `date_trunc('month', d)` | the date "rounded down" to the start of the month (or `year`, `week`, `day`…) |
| `age(d1, d2)` | the difference as an interval in years, months, days |
| `to_char(d, 'format')` | formats a date as text |

```sql
SELECT order_date,
       extract(year from order_date) AS year,
       extract(month from order_date) AS month,
       date_trunc('month', order_date)::date AS month_start,
       to_char(order_date, 'DD Mon YYYY') AS pretty,
       to_char(order_date, 'Day') AS weekday
FROM orders
LIMIT 5;
```

`extract` and `date_trunc` will be essential later for monthly reports. Common `to_char` patterns: `YYYY` year, `MM` month number, `Mon`/`Month` month name, `DD` day, `HH24:MI` time.

## CASE — conditional values

`CASE` lets a value depend on conditions — like if/else:

```sqlsyntax
CASE
  WHEN condition1 THEN result1
  WHEN condition2 THEN result2
  ELSE default_result
END
```

Conditions are checked **top to bottom**; the first one that's true wins. Without `ELSE`, the result is NULL when nothing matches.

```sql
SELECT title, price,
       CASE
         WHEN price < 10 THEN 'budget'
         WHEN price < 15 THEN 'standard'
         ELSE 'premium'
       END AS price_band
FROM books
ORDER BY price;
```

Note that the second condition doesn't need `price >= 10` — any row reaching it already failed the first condition.

There's also a short form that compares one expression against values:

```sql
SELECT order_id,
       CASE status
         WHEN 'delivered' THEN '✓ done'
         WHEN 'cancelled' THEN '✗ cancelled'
         ELSE '… in progress'
       END AS status_label
FROM orders;
```

`CASE` works anywhere an expression does — including `ORDER BY`, to define a custom sort order:

```sql
SELECT order_id, status
FROM orders
ORDER BY CASE status WHEN 'pending' THEN 1 WHEN 'shipped' THEN 2 ELSE 3 END, order_id;
```

## Finding more functions

Don't memorise everything — learn where to look. The [Functions and Operators](https://www.postgresql.org/docs/current/functions.html) chapter of the docs lists them all by category. And `SELECT` without `FROM` is perfect for trying them out.

## Key takeaways

- Call functions anywhere an expression is allowed; nest them freely.
- Text: `lower`, `upper`, `length`, `left`, `right`, `substring`, `replace`, `trim`, `split_part`, `concat_ws`.
- `||` with NULL gives NULL; `concat()` / `concat_ws()` skip NULLs.
- Math: `round(x, n)`, `trunc`, `ceil`, `floor`, `abs`.
- Dates: `current_date`, `now()`, `extract(part from d)`, `date_trunc('month', d)`, `age()`, `to_char(d, 'YYYY-MM')`.
- `CASE WHEN … THEN … ELSE … END` — first true condition wins; no `ELSE` → NULL.

## Read more

- [String functions](https://www.postgresql.org/docs/current/functions-string.html)
- [Mathematical functions](https://www.postgresql.org/docs/current/functions-math.html)
- [Date/time functions (extract, date_trunc, age)](https://www.postgresql.org/docs/current/functions-datetime.html)
- [Formatting functions (to_char)](https://www.postgresql.org/docs/current/functions-formatting.html)
- [Conditional expressions: CASE, COALESCE, NULLIF](https://www.postgresql.org/docs/current/functions-conditional.html)
