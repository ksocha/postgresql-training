A data type stops you from putting text into a number column. But many rules are more specific: *a price can't be negative*, *two customers can't share an email*, *every order must belong to an existing customer*. **Constraints** let the database enforce such rules — for every insert and update, from every application, forever. Data that breaks a constraint is simply refused.

> The examples in this section use small tables on an empty database. Several of them **fail on purpose**, so you can see what a violation looks like.

## NOT NULL

The value is required:

```sql
CREATE TABLE members (
  member_id integer PRIMARY KEY,
  name      text NOT NULL,
  nickname  text            -- optional
);
-- fails on purpose: null value in column "name" violates not-null constraint
INSERT INTO members (member_id, nickname) VALUES (1, 'Bookworm');
```

## UNIQUE

No two rows may have the same value:

```sql
CREATE TABLE members (
  member_id integer PRIMARY KEY,
  email     text NOT NULL UNIQUE
);
INSERT INTO members VALUES (1, 'ann@example.com');
-- fails on purpose: duplicate key value violates unique constraint
INSERT INTO members VALUES (2, 'ann@example.com');
```

NULLs don't count as duplicates — a `UNIQUE` column can contain several NULLs (unless declared `UNIQUE NULLS NOT DISTINCT`).

A uniqueness rule can span **several columns** — then the *combination* must be unique. Declare it after the columns, as a *table constraint*:

```sql
CREATE TABLE seats (
  hall text,
  seat_row integer,
  seat_number integer,
  UNIQUE (hall, seat_row, seat_number)
);
INSERT INTO seats VALUES ('A', 1, 1), ('A', 1, 2), ('B', 1, 1);   -- all different combinations
SELECT * FROM seats;
```

## PRIMARY KEY

A primary key is **UNIQUE + NOT NULL**, and a table can have only one. It can also span several columns — `order_items` in the bookstore uses `PRIMARY KEY (order_id, book_id)`, so a book can appear only once per order.

## CHECK

A `CHECK` constraint is any boolean condition that every row must satisfy:

```sql
CREATE TABLE products (
  product_id integer PRIMARY KEY,
  price      numeric(8,2) NOT NULL CHECK (price >= 0),
  discount   integer CHECK (discount BETWEEN 0 AND 90)
);
INSERT INTO products VALUES (1, 9.99, 10);
-- fails on purpose: new row violates check constraint "products_price_check"
INSERT INTO products VALUES (2, -5, NULL);
```

A check is satisfied when the condition is true **or NULL** — so `discount` may still be NULL. (Add `NOT NULL` if it shouldn't.) Table-level checks can compare columns: `CHECK (shipped_date >= order_date)`.

## FOREIGN KEY

A foreign key guarantees that a value refers to an **existing row** in another table — this is called *referential integrity*:

```sql
CREATE TABLE authors (author_id integer PRIMARY KEY, name text NOT NULL);
CREATE TABLE books (
  book_id   integer PRIMARY KEY,
  title     text NOT NULL,
  author_id integer NOT NULL REFERENCES authors (author_id)
);
INSERT INTO authors VALUES (1, 'Jane Austen');
INSERT INTO books VALUES (1, 'Emma', 1);           -- fine: author 1 exists
-- fails on purpose: violates foreign key constraint (author 99 doesn't exist)
INSERT INTO books VALUES (2, 'Mystery Book', 99);
```

The foreign key also protects the **other direction**: you can't delete an author who still has books.

```sql
CREATE TABLE authors (author_id integer PRIMARY KEY, name text NOT NULL);
CREATE TABLE books (book_id integer PRIMARY KEY, author_id integer REFERENCES authors);
INSERT INTO authors VALUES (1, 'Jane Austen');
INSERT INTO books VALUES (1, 1);
-- fails on purpose: update or delete on table "authors" violates foreign key constraint
DELETE FROM authors WHERE author_id = 1;
```

### What happens on delete?

You choose what should happen to the referencing rows when the referenced row is deleted:

| Option | Effect |
|---|---|
| `ON DELETE NO ACTION` (default) / `RESTRICT` | refuse the delete |
| `ON DELETE CASCADE` | delete the referencing rows too |
| `ON DELETE SET NULL` | set the foreign key column to NULL |
| `ON DELETE SET DEFAULT` | set it to its default value |

```sql
CREATE TABLE orders (order_id integer PRIMARY KEY);
CREATE TABLE order_lines (
  order_id integer REFERENCES orders ON DELETE CASCADE,
  item text
);
INSERT INTO orders VALUES (1), (2);
INSERT INTO order_lines VALUES (1, 'pen'), (1, 'ink'), (2, 'paper');
DELETE FROM orders WHERE order_id = 1;
SELECT * FROM order_lines;   -- the lines of order 1 are gone too
```

`CASCADE` fits "parts" that make no sense without their parent (order lines, an order's items). For important independent data, the default (refuse) is safer.

## Naming constraints and adding them later

Postgres names constraints automatically (`products_price_check`), but you can choose a name with `CONSTRAINT name`. Names appear in error messages, so good names help:

```sql
CREATE TABLE products (
  product_id integer PRIMARY KEY,
  price numeric(8,2),
  CONSTRAINT price_not_negative CHECK (price >= 0)
);
ALTER TABLE products ADD CONSTRAINT price_below_1000 CHECK (price < 1000);
ALTER TABLE products DROP CONSTRAINT price_below_1000;
```

Adding a constraint to a table that already has data fails if existing rows violate it — fix the data first.

## Constraint errors have codes

Each kind of violation has a standard **SQLSTATE** error code, which applications use to react (e.g. "this email is already registered"):

| SQLSTATE | Meaning |
|---|---|
| `23502` | not-null violation |
| `23505` | unique violation |
| `23503` | foreign-key violation |
| `23514` | check violation |

## Key takeaways

- Constraints make the database reject invalid data, no matter which application writes it.
- `NOT NULL` — required; `UNIQUE` — no duplicates (NULLs allowed); `PRIMARY KEY` — unique + not null, one per table.
- Multi-column `UNIQUE (a, b)` / `PRIMARY KEY (a, b)` constrain the combination.
- `CHECK (condition)` — passes when the condition is true **or NULL**.
- `REFERENCES other_table (col)` — the value must exist there; deletes of referenced rows are refused unless `ON DELETE CASCADE / SET NULL` says otherwise.
- Name constraints with `CONSTRAINT name …`; add/drop later with `ALTER TABLE … ADD/DROP CONSTRAINT`.
- Violations raise SQLSTATE `23502`, `23505`, `23503`, `23514`.

## Read more

- [Constraints (the full chapter)](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [Tutorial: Foreign Keys](https://www.postgresql.org/docs/current/tutorial-fk.html)
- [PostgreSQL error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html)
