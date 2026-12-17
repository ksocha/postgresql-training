So far every query returned **all** rows of a table. Usually you want only some of them — the books under $10, the orders from last month, the customers from Poland. That's what `WHERE` is for.

## The WHERE clause

```sqlsyntax
SELECT columns
FROM table
WHERE condition;
```

Postgres checks the **condition** for every row and keeps only the rows where it is **true**.

```sql
SELECT title, price
FROM books
WHERE price < 10;
```

## Comparison operators

| Operator | Meaning |
|---|---|
| `=` | equal (just one `=`, not `==`) |
| `<>` or `!=` | not equal |
| `<`, `>` | less than, greater than |
| `<=`, `>=` | less or equal, greater or equal |

They work on numbers, text and dates. Text and dates are written as quoted literals:

```sql
SELECT first_name, last_name, city
FROM customers
WHERE country = 'Poland';
```

```sql
SELECT order_id, order_date, status
FROM orders
WHERE order_date >= '2025-01-01';
```

> **Text comparisons are case-sensitive.** `country = 'poland'` finds nothing, because the stored value is `'Poland'`. The next section shows how to search case-insensitively.

## Combining conditions: AND, OR, NOT

- `a AND b` — both must be true.
- `a OR b` — at least one must be true.
- `NOT a` — reverses a condition.

```sql
-- cheap AND in stock
SELECT title, price, in_stock
FROM books
WHERE price < 12 AND in_stock > 0;
```

```sql
-- customers from either country
SELECT first_name, last_name, country
FROM customers
WHERE country = 'Poland' OR country = 'Germany';
```

### Watch the precedence!

`AND` binds more tightly than `OR` (just like `*` binds more tightly than `+` in maths). So

```sqlsyntax
WHERE genre_id = 2 OR genre_id = 3 AND price < 12
```

means `genre_id = 2 OR (genre_id = 3 AND price < 12)` — *all* science fiction books, plus cheap fantasy ones. Probably not what you meant! **Use parentheses** whenever you mix `AND` and `OR`:

```sql
SELECT title, genre_id, price
FROM books
WHERE (genre_id = 2 OR genre_id = 3) AND price < 12;
```

## BETWEEN — ranges

`x BETWEEN a AND b` is a shorthand for `x >= a AND x <= b`. **Both ends are included.**

```sql
SELECT title, published_year
FROM books
WHERE published_year BETWEEN 1950 AND 1969;
```

`NOT BETWEEN` gives everything outside the range.

## IN — a list of values

`x IN (a, b, c)` is a shorthand for `x = a OR x = b OR x = c`:

```sql
SELECT first_name, last_name, country
FROM customers
WHERE country IN ('Poland', 'Germany', 'France');
```

And `NOT IN (...)` excludes the listed values. (Careful with `NULL` inside a `NOT IN` list — the next section explains why.)

## Filtering on expressions

The condition can use any expression — not just plain columns:

```sql
-- books where the stock is worth more than $250
SELECT title, price, in_stock, price * in_stock AS stock_value
FROM books
WHERE price * in_stock > 250;
```

Note that you **cannot** use the alias `stock_value` inside `WHERE`. `WHERE` is evaluated *before* the select list, so the alias doesn't exist yet:

```sql
-- fails on purpose: column "stock_value" does not exist
SELECT title, price * in_stock AS stock_value
FROM books
WHERE stock_value > 250;
```

## Key takeaways

- `WHERE condition` keeps only the rows for which the condition is true.
- Comparison: `=`, `<>`/`!=`, `<`, `>`, `<=`, `>=`. Equality is a single `=`.
- Text and date literals use single quotes: `'Poland'`, `'2025-01-01'`. Text comparison is case-sensitive.
- `AND` binds tighter than `OR` — use **parentheses** when mixing them.
- `BETWEEN a AND b` includes both ends; `IN (a, b, c)` matches any value in a list.
- Select-list aliases can't be used in `WHERE`.

## Read more

- [Tutorial: Querying a Table (WHERE)](https://www.postgresql.org/docs/current/tutorial-select.html)
- [The WHERE clause](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-WHERE)
- [Comparison operators and BETWEEN](https://www.postgresql.org/docs/current/functions-comparison.html)
- [Logical operators (AND, OR, NOT)](https://www.postgresql.org/docs/current/functions-logical.html)
- [Row and array comparisons (IN)](https://www.postgresql.org/docs/current/functions-comparisons.html)
