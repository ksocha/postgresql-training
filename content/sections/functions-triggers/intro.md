So far, all logic lived in the queries you sent. PostgreSQL can also **store logic inside the database**: **functions** you call from any query, and **triggers** that run automatically when data changes. This section is a gentle introduction, enough to read and write simple ones.

## SQL functions

A function has a name, typed parameters and a return type. The simplest kind has a body written in plain SQL:

```sql
CREATE FUNCTION price_with_vat(net numeric) RETURNS numeric
LANGUAGE sql
RETURN round(net * 1.23, 2);

SELECT title, price, price_with_vat(price) AS gross
FROM books
ORDER BY book_id
LIMIT 3;
```

The body can also be a whole query, written between **dollar quotes** `$$ … $$`. These are just another way to write a string literal, so you don't have to escape the `'` quotes inside it:

```sql
CREATE FUNCTION author_book_count(a_id integer) RETURNS bigint
LANGUAGE sql
AS $$
  SELECT count(*) FROM books WHERE author_id = a_id
$$;

SELECT last_name, author_book_count(author_id) AS books
FROM authors
ORDER BY books DESC, last_name
LIMIT 3;
```

Useful details:

- Parameters can have **defaults**: `(net numeric, rate numeric DEFAULT 0.23)`. Callers may then omit `rate`.
- `CREATE OR REPLACE FUNCTION` updates the body (same name and parameter types); `DROP FUNCTION name(types)` removes it.
- Give parameters names that differ from column names (e.g. `a_id`, not `author_id`), so it's always clear which is which.
- Mark a function `IMMUTABLE` (the same inputs always give the same result), `STABLE` (doesn't change data, same result within one query) or the default `VOLATILE`. These help the planner, and only `IMMUTABLE` functions can be used in an index.

### Functions that return rows

`RETURNS TABLE (…)` makes a function that returns rows, which you use in `FROM` like a parameterised view:

```sql
CREATE FUNCTION books_in_genre(genre_name text)
RETURNS TABLE (title text, price numeric)
LANGUAGE sql
AS $$
  SELECT b.title, b.price
  FROM books b
  JOIN genres g ON g.genre_id = b.genre_id
  WHERE g.name = genre_name
$$;

SELECT * FROM books_in_genre('Fantasy') ORDER BY price;
```

## PL/pgSQL: procedural logic

When you need variables, `IF`, loops or error messages, use **PL/pgSQL**, PostgreSQL's procedural language:

```sql
CREATE FUNCTION discounted(price numeric, pct integer) RETURNS numeric
LANGUAGE plpgsql
AS $$
DECLARE
  result numeric;
BEGIN
  IF pct < 0 OR pct > 50 THEN
    RAISE EXCEPTION 'Discount must be between 0 and 50, got %', pct;
  END IF;
  result := round(price * (100 - pct) / 100, 2);
  RETURN result;
END
$$;

SELECT discounted(20, 15) AS ok;
```

The structure is `DECLARE` variables, then `BEGIN … END` with statements separated by `;`. `:=` assigns a value, `%` in `RAISE` is a placeholder, and `RAISE EXCEPTION` aborts the statement (and the transaction) with an error. Try `SELECT discounted(20, 80)` in the sandbox.

A classic PL/pgSQL pitfall: inside the function, the column names of `RETURNS TABLE (title text, …)` are *variables*. So a bare `title` in a query becomes ambiguous ("column reference is ambiguous"). Qualify columns with a table alias (`b.title`), as in the SQL example above.

## Triggers

A **trigger** makes the database call a function automatically on `INSERT`, `UPDATE` or `DELETE`. It needs two parts:

1. a **trigger function**, written in PL/pgSQL with `RETURNS trigger`;
2. the **trigger** itself, which says when to call that function.

Inside a row-level trigger function you get:

- **`NEW`**: the new version of the row (INSERT, UPDATE),
- **`OLD`**: the old version of the row (UPDATE, DELETE),
- **`TG_OP`**: which operation fired it: `'INSERT'`, `'UPDATE'` or `'DELETE'`.

### BEFORE triggers: change or reject the row

A `BEFORE` trigger runs before the row is written, so it can **modify `NEW`**. It must `RETURN NEW` (returning `NULL` silently skips the row):

```sql
CREATE FUNCTION normalize_email() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.email := lower(trim(NEW.email));
  RETURN NEW;
END
$$;

CREATE TRIGGER customers_normalize_email
BEFORE INSERT OR UPDATE ON customers
FOR EACH ROW
EXECUTE FUNCTION normalize_email();

INSERT INTO customers (first_name, last_name, email, country)
VALUES ('Eva', 'Novak', '  Eva.NOVAK@Example.com ', 'Czechia')
RETURNING customer_id, email;
```

### AFTER triggers: react to a change

An `AFTER` trigger runs once the row is written. It's typical for **audit logs**: recording who changed what. Its return value is ignored, so `RETURN NULL` is customary:

```sql
CREATE TABLE price_log (
  book_id    integer,
  old_price  numeric(6,2),
  new_price  numeric(6,2),
  changed_at timestamptz DEFAULT now()
);

CREATE FUNCTION log_price_change() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.price IS DISTINCT FROM OLD.price THEN
    INSERT INTO price_log (book_id, old_price, new_price)
    VALUES (NEW.book_id, OLD.price, NEW.price);
  END IF;
  RETURN NULL;
END
$$;

CREATE TRIGGER books_price_log
AFTER UPDATE ON books
FOR EACH ROW
EXECUTE FUNCTION log_price_change();

UPDATE books SET price = price * 1.10 WHERE author_id = 1;
UPDATE books SET in_stock = 0 WHERE book_id = 2;   -- not a price change: not logged

SELECT book_id, old_price, new_price FROM price_log ORDER BY book_id;
```

`IS DISTINCT FROM` is a NULL-safe `<>`. You could also restrict the trigger itself with `AFTER UPDATE OF price ON books`, or with a `WHEN (…)` condition.

## Use them wisely

Triggers are powerful but **invisible**: someone running an `UPDATE` may not know that it also writes to three other tables. Good uses include keeping audit logs, setting `updated_at` timestamps, normalising data, and enforcing rules too complex for a `CHECK`. Avoid hiding core business logic in long chains of triggers. Also: if a constraint can express a rule (`CHECK`, `UNIQUE`, foreign key), prefer the constraint.

(There are also **procedures**, `CREATE PROCEDURE … ; CALL name(…)`, which can commit transactions inside their body. They're useful for batch jobs but beyond this intro.)

## Key takeaways

- `CREATE FUNCTION name(params) RETURNS type LANGUAGE sql|plpgsql AS $$ … $$` stores reusable logic; call it like a built-in function.
- `RETURNS TABLE (…)` functions return rows and are used in `FROM`.
- PL/pgSQL adds `DECLARE`, `IF`, `:=`, `RAISE EXCEPTION`, loops. Qualify column names to avoid clashes with variables.
- A trigger = a `RETURNS trigger` function + `CREATE TRIGGER … BEFORE|AFTER INSERT|UPDATE|DELETE ON table FOR EACH ROW EXECUTE FUNCTION f()`.
- `NEW` and `OLD` hold the row versions. BEFORE triggers can change `NEW` and must `RETURN NEW`; AFTER triggers suit audit logs.
- Prefer constraints when they can express the rule; keep triggers small and documented.

## Read more

- [CREATE FUNCTION](https://www.postgresql.org/docs/current/sql-createfunction.html), [SQL functions](https://www.postgresql.org/docs/current/xfunc-sql.html)
- [PL/pgSQL](https://www.postgresql.org/docs/current/plpgsql.html) (especially "Basic statements" and "Control structures")
- [Trigger functions in PL/pgSQL](https://www.postgresql.org/docs/current/plpgsql-trigger.html), [CREATE TRIGGER](https://www.postgresql.org/docs/current/sql-createtrigger.html)
