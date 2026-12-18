Every column and every value in PostgreSQL has a **data type**. The type decides what can be stored (`'abc'` can't go into a number column), how values behave (`7 / 2` vs `7.0 / 2`), how they sort, and which functions apply. Choosing types well is a big part of designing tables, and knowing them helps you understand query results.

## Numbers

| Type | What it stores | Notes |
|---|---|---|
| `smallint`, `integer` (`int`), `bigint` | whole numbers | 2, 4 and 8 bytes. `integer` goes up to about 2.1 billion |
| `numeric(p, s)` (`decimal`) | exact decimal numbers | `p` total digits, `s` after the decimal point. Slower than integers |
| `real`, `double precision` | approximate floating-point numbers | fast, but inexact |

The bookstore stores prices as `numeric(6,2)`: up to 6 digits, 2 of them after the point (so up to 9999.99).

Why does "exact" matter? Floating-point numbers are stored in binary and can't represent most decimal fractions precisely:

```sql
SELECT 0.1::double precision + 0.2::double precision AS floating,
       0.1::numeric + 0.2::numeric AS exact;
```

That tiny error is unacceptable for money. **Never store money in `real` or `double precision`.** There are two exact designs, and both are common:

| Design | Example column | Strengths | Watch out for |
|---|---|---|---|
| `numeric(p, s)` | `price numeric(10,2)` holding `19.99` | readable values; SQL arithmetic and `round()` work directly; can hold fractions of a cent (tax rates, fuel prices like `1.239`) | slower than integers; many app languages have no exact decimal type, so the driver hands you a string or a float |
| an integer in the smallest unit | `price_cents bigint` holding `1999` | fast; maps exactly to integers in any language; common in payment APIs and ledgers | you convert for display (`price_cents / 100.0`); the number of decimals depends on the currency (JPY has 0, KWD has 3); division and percentages need explicit rounding rules |

The bookstore uses `numeric(6,2)`, which keeps the examples readable. In a system that moves real money, integer minor units are an equally good choice, as long as the whole codebase agrees on the unit.

PostgreSQL also has a `money` type, but how it formats and reads values depends on the `lc_monetary` setting and it holds no currency code, so it is usually avoided.

Integers have limits too — overflow is an error, not a silent wraparound:

```sql
-- fails on purpose: integer out of range
SELECT 2147483647 + 1;
```

## Text

| Type | Meaning |
|---|---|
| `text` | text of any length |
| `varchar(n)` | text of at most *n* characters |
| `char(n)` | exactly *n* characters, padded with spaces (rarely useful) |

In PostgreSQL, `text` and `varchar` perform the same. A common recommendation is to use `text`, and `varchar(n)` only when a length limit is a real business rule.

## Booleans

`boolean` holds `true`, `false` (or NULL). In query results, Postgres shows them as `t` and `f`:

```sql
SELECT title, in_stock > 0 AS available FROM books;
```

A boolean column can be used directly as a condition: `WHERE available` instead of `WHERE available = true`.

## Dates and times

| Type | Example value |
|---|---|
| `date` | `2025-03-15` |
| `time` | `14:30:00` |
| `timestamp` | `2025-03-15 14:30:00` (no time zone) |
| `timestamptz` (`timestamp with time zone`) | a moment in time; shown in the session's time zone |
| `interval` | `3 days`, `2 hours 30 minutes`, `1 year 2 mons` |

Dates are written as text in ISO format `'YYYY-MM-DD'` — always prefer that format, it's unambiguous. Date arithmetic is intuitive:

```sql
SELECT order_id,
       order_date,
       shipped_date,
       shipped_date - order_date AS days_to_ship,
       order_date + 30 AS payment_due,
       order_date + interval '1 month' AS one_month_later
FROM orders
LIMIT 5;
```

- `date - date` → a number of days (an `integer`).
- `date + integer` → a date that many days later.
- `date + interval` → a timestamp.

Postgres validates dates — there is no 30th of February:

```sql
-- fails on purpose: date/time field value out of range
SELECT '2025-02-30'::date;
```

## Converting between types (casting)

A value can be converted to another type with a **cast**. There are two spellings:

```sqlsyntax
CAST(expression AS type)   -- standard SQL
expression::type           -- PostgreSQL shorthand
```

```sql
SELECT CAST('42' AS integer) + 1 AS a,
       '3.5'::numeric * 2       AS b,
       12.7::integer            AS rounded,
       price::integer           AS whole_price
FROM books
LIMIT 3;
```

Casting a decimal to `integer` **rounds** (it doesn't just cut off the fraction). A cast fails if the value doesn't make sense for the target type:

```sql
-- fails on purpose: invalid input syntax for type integer
SELECT 'twelve'::integer;
```

Casting fixes the integer-division trap from earlier:

```sql
SELECT 7 / 2 AS int_div, 7::numeric / 2 AS num_div;
```

### What type is this?

The function `pg_typeof()` tells you the type of any expression — handy when experimenting:

```sql
SELECT pg_typeof(42), pg_typeof(42.0), pg_typeof('2025-01-01'::date), pg_typeof(now());
```

## A few more types you'll meet

**`uuid`** — a 128-bit identifier written as 32 hex digits, like `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11`. UUIDs are unique without asking a central counter, so applications can generate them anywhere, and they don't reveal how many rows exist. `gen_random_uuid()` makes a random one; `uuidv7()` (PostgreSQL 18+) makes one that starts with a timestamp, so new values sort roughly in creation order — friendlier for indexes.

```sql
SELECT gen_random_uuid() AS random_id, uuidv7() AS time_ordered_id;
```

**Enums** — a type with a fixed list of allowed values, which you define yourself with `CREATE TYPE`. The values sort in the order you declared them, not alphabetically:

```sql
CREATE TYPE priority AS ENUM ('low', 'normal', 'high');

SELECT 'high'::priority > 'low'::priority AS high_beats_low,
       'normal'::priority < 'high'::priority AS normal_below_high;
```

```sql
-- fails on purpose: 'urgent' isn't one of the allowed values
CREATE TYPE priority AS ENUM ('low', 'normal', 'high');
SELECT 'urgent'::priority;
```

You can add values later (`ALTER TYPE priority ADD VALUE 'urgent';`), but not easily remove them. That's why many schemas — including the bookstore's `orders.status` — use plain `text` with a `CHECK` constraint instead, which is easier to change. Both are fine choices.

**Arrays and `jsonb`** hold several values in one column; they get a section of their own in Module 6.

## A note on literals

Notice that `'2025-01-01'` and `'42'` are *text literals* that Postgres converts to the needed type automatically when the context makes it clear — `WHERE order_date >= '2025-01-01'` compares with a date, so the literal is read as a date. When the context is ambiguous, add an explicit cast.

## Key takeaways

- Integers: `smallint`, `integer`, `bigint`. Exact decimals: `numeric(p, s)`. `real` / `double precision` are approximate, so **never use them for money**: store money as `numeric` or as an integer count of cents.
- Text: `text` (any length) or `varchar(n)` (with a limit).
- `boolean`: `true`/`false`, displayed as `t`/`f`.
- Dates and times: `date`, `time`, `timestamp`, `timestamptz`, `interval`. Write dates as `'YYYY-MM-DD'`.
- `date - date` = days (integer); `date + n` = n days later; `+ interval '1 month'` for calendar units.
- Cast with `CAST(x AS type)` or `x::type`. Casting to `integer` rounds. Invalid casts are errors.
- `pg_typeof(expr)` shows an expression's type.
- `uuid` for globally unique ids (`gen_random_uuid()`, `uuidv7()`); `CREATE TYPE name AS ENUM (…)` for a fixed list of values (or `text` + `CHECK`).

## Read more

- [Data types overview](https://www.postgresql.org/docs/current/datatype.html)
- [Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html)
- [Character types](https://www.postgresql.org/docs/current/datatype-character.html)
- [Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html)
- [UUID type](https://www.postgresql.org/docs/current/datatype-uuid.html)
- [Enumerated types](https://www.postgresql.org/docs/current/datatype-enum.html)
- [Type casts](https://www.postgresql.org/docs/current/sql-expressions.html#SQL-SYNTAX-TYPE-CASTS)
