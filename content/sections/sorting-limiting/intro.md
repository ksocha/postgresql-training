Remember: rows in a table have no order. If the order of the result matters — and for anything shown to a human it usually does — you must ask for it with `ORDER BY`. This section also covers taking only the first *N* rows, and removing duplicates.

## ORDER BY

```sqlsyntax
SELECT columns FROM table
WHERE condition
ORDER BY expression [ASC | DESC], ...;
```

`ASC` (ascending, smallest first) is the default; `DESC` sorts descending.

```sql
SELECT title, price FROM books ORDER BY price;
```

```sql
SELECT title, price FROM books ORDER BY price DESC;
```

Text sorts alphabetically, dates chronologically.

### Sorting by several columns

List several sort keys: rows are sorted by the first one, and **ties** are broken by the next:

```sql
-- by genre, and within each genre from the most expensive
SELECT genre_id, title, price
FROM books
ORDER BY genre_id, price DESC;
```

Each key has its own direction: here `genre_id` is ascending and `price` descending.

### Sorting by aliases and expressions

`ORDER BY` is evaluated *after* the select list, so — unlike `WHERE` — it **can** use column aliases:

```sql
SELECT title, price * in_stock AS stock_value
FROM books
ORDER BY stock_value DESC;
```

You can also sort by an expression that isn't selected, e.g. `ORDER BY length(title)`.

### Where do NULLs go?

PostgreSQL treats NULL as *larger* than any value: NULLs come **last** in ascending order and **first** in descending order. Override it with `NULLS FIRST` / `NULLS LAST`:

```sql
SELECT first_name, last_name, birth_year
FROM authors
ORDER BY birth_year DESC NULLS LAST;
```

## LIMIT and OFFSET

`LIMIT n` returns at most *n* rows. Combined with `ORDER BY`, it answers "top N" questions:

```sql
-- the 3 most expensive books
SELECT title, price
FROM books
ORDER BY price DESC
LIMIT 3;
```

`OFFSET m` skips the first *m* rows — that's how pagination works ("page 2, 5 items per page"):

```sql
SELECT title, price
FROM books
ORDER BY price DESC
LIMIT 5 OFFSET 5;
```

> **Always combine LIMIT with ORDER BY.** Without it, "the first 3 rows" is whatever the database happens to produce first — it can change between runs.

The SQL standard spelling is `FETCH FIRST 3 ROWS ONLY` — it does the same thing as `LIMIT 3`, and you'll see it in other databases.

## DISTINCT — removing duplicates

`SELECT DISTINCT` removes duplicate rows from the result:

```sql
SELECT DISTINCT country FROM customers ORDER BY country;
```

With several columns, a row is a duplicate only if **all** selected columns are equal:

```sql
SELECT DISTINCT country, city FROM customers ORDER BY country, city;
```

PostgreSQL also has `DISTINCT ON (expr)`, which keeps only the *first* row for each value of `expr` (according to `ORDER BY`). For example, the cheapest book of each author:

```sql
SELECT DISTINCT ON (author_id) author_id, title, price
FROM books
ORDER BY author_id, price;
```

## The order of clauses

Clauses must be written in this order (you'll add more later):

```sqlsyntax
SELECT ... FROM ... WHERE ... ORDER BY ... LIMIT ... OFFSET ...;
```

## Key takeaways

- Use `ORDER BY` whenever order matters. `ASC` is the default; `DESC` reverses.
- Multiple sort keys: ties on the first are broken by the next; each key has its own direction.
- `ORDER BY` can use select-list aliases (`WHERE` can't).
- NULLs sort last in `ASC`, first in `DESC`; change with `NULLS FIRST` / `NULLS LAST`.
- `LIMIT n OFFSET m` for top-N and pagination — always with `ORDER BY`.
- `SELECT DISTINCT` removes duplicate rows; `DISTINCT ON (x)` keeps the first row per `x`.

## Read more

- [Sorting rows (ORDER BY)](https://www.postgresql.org/docs/current/queries-order.html)
- [LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html)
- [DISTINCT and DISTINCT ON](https://www.postgresql.org/docs/current/queries-select-lists.html#QUERIES-DISTINCT)
