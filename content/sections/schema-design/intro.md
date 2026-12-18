You now know how to create tables and constraints. The harder question is **which tables to create**. Good schema design makes data easy to query and hard to corrupt; bad design leads to duplicated, contradictory data. This section covers the core ideas: relationships and normalization.

## Why not one big table?

Imagine storing orders in a single spreadsheet-like table:

| order_id | customer_name | customer_email | book_title | book_price | author |
|---|---|---|---|---|---|
| 1 | Anna Nowak | anna@… | Emma | 8.99 | Jane Austen |
| 2 | Anna Nowak | anna@… | Solaris | 11.99 | Stanisław Lem |
| 3 | Anna Nowak | **anna.new@…** | Emma | 8.99 | Jane Austen |

Problems appear quickly:

- **Redundancy** — Anna's name and email, and Emma's price, are repeated in many rows.
- **Update anomalies** — Anna changed her email, but only one row was updated. Which email is correct now?
- **Insert anomalies** — you can't store a new book until someone orders it.
- **Delete anomalies** — delete the only order of a book, and you lose the fact that the book exists.

The cure is to split the data so that **each fact is stored exactly once**. That process is called **normalization**.

## Normalization in plain words

Database theory defines a series of *normal forms*. For practical work, the first three cover most of what matters:

1. **First normal form (1NF)** — every cell holds **one value**. No comma-separated lists like `'Emma, Solaris'` in one column, no repeating columns like `book1, book2, book3`. Use a separate table with one row per item instead.
2. **Second normal form (2NF)** — every non-key column depends on the **whole** key. This only matters when the primary key has **several columns**: a table with a single-column key that is in 1NF is automatically in 2NF. In `order_items`, the key is the pair `(order_id, book_id)`. If it also had a `book_title` column, that title would depend only on `book_id` — half of the key — so it belongs in `books`.
3. **Third normal form (3NF)** — non-key columns depend **only on the key**, not on other non-key columns. In `books (book_id, author_id, author_country)`, `author_country` depends on `author_id` — it belongs in `authors`.

A memorable summary: *every non-key column must describe the key, the whole key, and nothing but the key.*

There are stricter forms too — Boyce–Codd normal form (BCNF), 4NF and 5NF — which deal with rarer kinds of dependencies. In practice, **3NF is the usual target**: a schema in 3NF is almost always in BCNF as well, and the higher forms seldom change a real design.

The bookstore database is normalized: customer data lives in `customers`, book data in `books`, and `orders` / `order_items` only store **ids** that point to them.

## Relationships

### One-to-many (1:N)

The most common relationship: one author has many books; each book has one author. Implement it with a **foreign key on the "many" side**:

```sqlsyntax
books.author_id  →  authors.author_id
```

### Many-to-many (N:M)

An order contains many books, and a book appears in many orders. A foreign key column can hold only one value, so you need a **junction table** (also called a link or associative table) with two foreign keys:

```sqlsyntax
orders  1 ── N  order_items  N ── 1  books
```

The junction table's primary key is usually the **pair** of foreign keys — `PRIMARY KEY (order_id, book_id)` — which prevents the same pair from being linked twice. It can carry extra facts about the relationship itself, like `quantity` and `unit_price`.

```sql
CREATE TABLE students (student_id integer PRIMARY KEY, name text NOT NULL);
CREATE TABLE courses  (course_id  integer PRIMARY KEY, title text NOT NULL);
CREATE TABLE enrollments (
  student_id integer REFERENCES students ON DELETE CASCADE,
  course_id  integer REFERENCES courses ON DELETE CASCADE,
  enrolled_on date NOT NULL DEFAULT current_date,
  PRIMARY KEY (student_id, course_id)
);

INSERT INTO students VALUES (1, 'Ann'), (2, 'Ben');
INSERT INTO courses VALUES (10, 'SQL basics'), (20, 'Data modelling');
INSERT INTO enrollments (student_id, course_id) VALUES (1, 10), (1, 20), (2, 10);

SELECT s.name, c.title
FROM enrollments e
JOIN students s ON s.student_id = e.student_id
JOIN courses c ON c.course_id = e.course_id
ORDER BY s.name, c.title;
```

### One-to-one (1:1)

Each row in A relates to at most one row in B — e.g. a customer and their loyalty card. Implement it as a foreign key with a `UNIQUE` constraint (or by sharing the primary key). Often a 1:1 relation could just be extra columns in the same table; splitting makes sense for optional or rarely used data.

## Choosing keys

- A **surrogate key** is an artificial id with no meaning outside the database (`customer_id` from an identity column). Stable, compact, never needs to change.
- A **natural key** is a real-world identifier (an email, an ISBN, a country code). Meaningful, but real-world values can change (people change emails!).

A common practice — used in the bookstore — is a surrogate primary key **plus** a `UNIQUE` constraint on the natural key (`customers.email`). You get stable references and still prevent duplicates.

## When to denormalize

Normalization is the default. Occasionally you deliberately store a derived or copied value — like `order_items.unit_price`, which copies the book's price **at the time of the order**. That isn't redundancy: the historical price is a different fact from the current price. Duplicating data purely for speed is something to consider only once you have a measured performance problem.

## A design checklist

1. List the **things** (entities) — they become tables: customers, books, orders…
2. List their **attributes** — columns with appropriate types.
3. Find the **relationships** and their cardinality (1:1, 1:N, N:M); add foreign keys or junction tables.
4. Choose **primary keys**; add `UNIQUE` for natural keys.
5. Add **constraints** for every rule you know (`NOT NULL`, `CHECK`, foreign keys).
6. Check for repeated facts → normalize.

## Key takeaways

- Store each fact **once**; redundancy leads to update, insert and delete anomalies.
- 1NF: one value per cell. 2NF/3NF: non-key columns depend on the key, the whole key (this matters for multi-column keys), and nothing but the key. 3NF is the usual practical target.
- 1:N → foreign key on the "many" side. N:M → junction table with two foreign keys and a composite primary key.
- 1:1 → foreign key + `UNIQUE` (or extra columns in the same table).
- Use a surrogate primary key plus `UNIQUE` on natural keys.
- Copying a value that represents a *different fact* (historical price) is fine; denormalizing for speed should be a measured decision.

## Read more

- [Database normalization (Wikipedia)](https://en.wikipedia.org/wiki/Database_normalization)
- [PostgreSQL docs: Foreign keys (incl. many-to-many example)](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK)
- [PostgreSQL docs: Data Definition chapter](https://www.postgresql.org/docs/current/ddl.html)
