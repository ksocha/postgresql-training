Two things every SQL beginner needs early: searching text by **pattern**, and understanding **NULL** — SQL's way of saying "unknown". NULL causes more confusing bugs than anything else in SQL, so take your time with this one.

## Pattern matching with LIKE

`=` compares text exactly. `LIKE` compares it against a **pattern** with two wildcards:

| Wildcard | Matches | Example | Matches |
|---|---|---|---|
| `%` | any sequence of characters (including none) | `'The%'` | `The Hobbit`, `The` |
| `_` | exactly one character | `'_mma'` | `Emma` |

```sql
-- titles that start with "The"
SELECT title FROM books WHERE title LIKE 'The%';
```

```sql
-- titles containing the word "of" anywhere
SELECT title FROM books WHERE title LIKE '% of %';
```

`LIKE` is case-sensitive. PostgreSQL also has **`ILIKE`** — the same thing, but case-insensitive (it's a PostgreSQL extension, not standard SQL):

```sql
-- finds Marta.W@Example.com and EWA.LEWANDOWSKA@EXAMPLE.COM too
SELECT first_name, email FROM customers WHERE email ILIKE '%@example.com';
```

Use `NOT LIKE` / `NOT ILIKE` to exclude matches.

> **Tip:** Another case-insensitive approach that works in every database: `lower(email) LIKE '%@example.com'`. You'll meet `lower()` in the functions section.

### Searching for `%` or `_` themselves

What if the text you're looking for contains a wildcard character, like *50%*? Put a **backslash** before it, and it matches literally:

```sql
SELECT '50% off' LIKE '%\%%'   AS has_percent,
       'no discount' LIKE '%\%%' AS also_has_percent;
```

In `'%\%%'`, the first and last `%` are wildcards, and `\%` means a real percent sign.

### Regular expressions

When `%` and `_` aren't enough, PostgreSQL supports **regular expressions** (a small language for describing text patterns) with the `~` operator:

| Operator | Meaning |
|---|---|
| `text ~ 'pattern'` | matches (case-sensitive) |
| `text ~* 'pattern'` | matches, ignoring case |
| `text !~ 'pattern'` / `!~*` | does **not** match |

A regex matches if it is found **anywhere** in the text — no `%` needed. A few building blocks: `^` start, `$` end, `.` any character, `[0-9]` one digit, `[A-Z]` one uppercase letter, `+` "one or more of the previous", `|` "or".

```sql
-- titles that consist of exactly one word
SELECT title FROM books WHERE title ~ '^[A-Za-z]+$';
```

```sql
-- UK or Irish phone numbers
SELECT first_name, phone FROM customers WHERE phone ~ '^\+(44|353) ';
```

`regexp_replace(text, pattern, replacement, 'g')` replaces every match (`'g'` = global):

```sql
SELECT phone, regexp_replace(phone, '[^0-9]', '', 'g') AS digits_only
FROM customers
WHERE phone IS NOT NULL;
```

`LIKE` is simpler and enough for most searches; reach for a regex when you need character classes, alternatives or anchors.

## NULL: the missing value

Some cells have no value at all. For example, we don't know the birth year of the pseudonymous author Elena Ferrante, and some customers didn't give a phone number:

```sql
SELECT first_name, last_name, phone FROM customers;
```

Those empty cells are **NULL**. NULL is not zero, and not an empty string `''` — it means *"unknown / not applicable"*.

### NULL is contagious

Almost any operation involving NULL gives NULL — if one input is unknown, the result is unknown too:

```sql
SELECT 1 + NULL AS a, 'abc' || NULL AS b, NULL = NULL AS c;
```

Look at `c`: even `NULL = NULL` is not true — it's NULL! (Two unknown values are not *known* to be equal.)

### Three-valued logic

So a condition can be **true**, **false**, or **NULL (unknown)**. And here's the key rule:

> `WHERE` keeps a row only when the condition is **true**. Rows where it's false *or NULL* are dropped.

That's why this finds nothing, even though some customers have no phone:

```sql
SELECT first_name, phone FROM customers WHERE phone = NULL;
```

### IS NULL and IS NOT NULL

To test for NULL, use the special operators `IS NULL` / `IS NOT NULL`:

```sql
SELECT first_name, last_name FROM customers WHERE phone IS NULL;
```

```sql
SELECT first_name, last_name, birth_year FROM authors WHERE birth_year IS NOT NULL;
```

### NULLs disappear from "not equal" filters

A subtle consequence. Book 28 has no genre (`genre_id` is NULL). Which books are *not* Classics (genre 1)?

```sql
SELECT book_id, title, genre_id FROM books WHERE genre_id <> 1;
```

Book 28 is missing! `NULL <> 1` is NULL, not true, so the row is filtered out. If you want to include it, say so explicitly — either with `OR genre_id IS NULL`, or with PostgreSQL's NULL-safe comparison **`IS DISTINCT FROM`**, which treats NULL like an ordinary value:

```sql
SELECT book_id, title, genre_id FROM books WHERE genre_id IS DISTINCT FROM 1;
```

### The NOT IN trap

`x NOT IN (1, 2, NULL)` means `x <> 1 AND x <> 2 AND x <> NULL`. The last part is always NULL, so the whole condition is never true and the query returns **no rows at all**:

```sql
SELECT title FROM books WHERE genre_id NOT IN (1, 2, NULL);
```

Keep NULLs out of `NOT IN` lists. (This bites people most often with subqueries — more on that in Module 3.)

## COALESCE: replacing NULL with a default

`COALESCE(a, b, c, ...)` returns the **first argument that is not NULL**. It's the standard way to display a fallback value:

```sql
SELECT first_name,
       COALESCE(phone, 'no phone') AS phone,
       COALESCE(city, '(unknown city)') AS city
FROM customers;
```

The reverse helper, `NULLIF(a, b)`, returns NULL when `a = b` — handy for turning a "special" value into NULL, e.g. `NULLIF(in_stock, 0)`.

## Key takeaways

- `LIKE` patterns: `%` = any sequence, `_` = exactly one character. `LIKE` is case-sensitive; `ILIKE` is case-insensitive. `\%` and `\_` match the characters themselves.
- Regular expressions: `~` (case-sensitive), `~*` (ignore case), `!~` (doesn't match); `regexp_replace(text, pattern, replacement, 'g')`.
- `NULL` means *unknown*. It's not `0` and not `''`.
- Operations with NULL usually return NULL — even `NULL = NULL`.
- `WHERE` keeps only rows where the condition is **true**; false and NULL are both dropped.
- Test for NULL with `IS NULL` / `IS NOT NULL` — never `= NULL`.
- `a <> 1` silently excludes rows where `a` is NULL; `IS DISTINCT FROM` is the NULL-safe comparison.
- Never put NULL in a `NOT IN` list — the result is empty.
- `COALESCE(a, b, …)` returns the first non-NULL value; `NULLIF(a, b)` returns NULL if `a = b`.

## Read more

- [Pattern matching: LIKE and ILIKE](https://www.postgresql.org/docs/current/functions-matching.html#FUNCTIONS-LIKE)
- [Regular expressions (POSIX)](https://www.postgresql.org/docs/current/functions-matching.html#FUNCTIONS-POSIX-REGEXP)
- [Comparison predicates: IS NULL, IS DISTINCT FROM](https://www.postgresql.org/docs/current/functions-comparison.html)
- [COALESCE and NULLIF](https://www.postgresql.org/docs/current/functions-conditional.html)
- [Logical operators and NULL (truth tables)](https://www.postgresql.org/docs/current/functions-logical.html)
