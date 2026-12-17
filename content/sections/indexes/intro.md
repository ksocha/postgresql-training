Our bookstore tables are tiny, so every query is instant. Real tables have millions of rows. To find one row, PostgreSQL would have to read **every row** and test the `WHERE` condition on each one. This is called a **sequential scan**. An **index** is a separate data structure that lets the database jump straight to the matching rows, the same way a book's index takes you to the right page.

## A bigger table

This section (and the next two) adds a generated table **`page_views`** with **100,000 rows**: one row per visit to a book's page in the online shop during 2024.

| column | type | |
|---|---|---|
| `view_id` | bigint | primary key |
| `visitor_id` | integer | 1 – 20,000 |
| `book_id` | integer | references `books` |
| `viewed_at` | timestamptz | during 2024 |
| `device` | text | `mobile`, `desktop` or `tablet` |
| `duration_s` | integer | seconds spent on the page |

```sql
SELECT * FROM page_views ORDER BY view_id LIMIT 5;
```

## Seeing what the database does: EXPLAIN

Put `EXPLAIN` in front of a query and PostgreSQL shows its **plan** (how it intends to run the query) instead of running it. The next section covers plans in detail. For now, look at the first word of each line:

```sql
EXPLAIN
SELECT * FROM page_views WHERE visitor_id = 4242;
```

`Seq Scan on page_views` with `Filter: (visitor_id = 4242)` means: read all 100,000 rows and keep the matching ones (there are 5).

## CREATE INDEX

```sql
CREATE INDEX page_views_visitor_idx ON page_views (visitor_id);

EXPLAIN
SELECT * FROM page_views WHERE visitor_id = 4242;
```

Now the plan uses the index (`Bitmap Index Scan on page_views_visitor_idx`): it looks up 4242 in the index, which points to the 5 matching rows. You don't change the query at all. The **planner** notices the index and decides by itself whether using it is cheaper.

The index name is optional: `CREATE INDEX ON page_views (visitor_id)` picks a name such as `page_views_visitor_id_idx`. To remove an index, use `DROP INDEX page_views_visitor_idx;`. You can list the indexes of a table with:

```sql
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'page_views';
```

`page_views_pkey` is already there: **every primary key and every UNIQUE constraint automatically gets an index**. That's how PostgreSQL checks uniqueness quickly. Foreign keys do *not* get one automatically. Columns used to join or filter (such as `order_items.book_id`) often deserve one.

## How a B-tree index works

The default index type is a **B-tree**: a balanced tree of sorted values, so a lookup needs only a few steps even among millions of rows. Because it's sorted, a B-tree helps with:

- equality: `=`, `IN (…)`
- ranges: `<`, `<=`, `>`, `>=`, `BETWEEN`
- `ORDER BY` on the indexed column, especially with `LIMIT` (read the first entries and stop)
- `LIKE 'abc%'` (a prefix) in some setups; never `LIKE '%abc'`

```sql
CREATE INDEX ON page_views (viewed_at);

EXPLAIN
SELECT * FROM page_views
WHERE viewed_at >= '2024-03-01' AND viewed_at < '2024-03-02';
```

## When an index is *not* used

An index helps only when the query searches for **few rows**. Some typical cases where the planner (rightly) chooses a sequential scan:

- **Small tables.** Reading 30 rows directly is cheaper than going through an index. `EXPLAIN SELECT * FROM books WHERE book_id = 3` shows a Seq Scan even though `book_id` is the primary key.
- **Non-selective conditions.** `WHERE device = 'mobile'` matches a third of the table, so reading everything is faster than 33,000 index lookups.
- **A function or calculation on the column.** An index on `viewed_at` stores `viewed_at` values, not `viewed_at::date` values:

```sql
CREATE INDEX ON page_views (viewed_at);

-- can't use the index: the column is wrapped in a cast
EXPLAIN SELECT count(*) FROM page_views WHERE viewed_at::date = '2024-03-01';

-- same rows, written as a range on the bare column: uses the index
EXPLAIN SELECT count(*) FROM page_views
WHERE viewed_at >= '2024-03-01' AND viewed_at < '2024-03-02';
```

Rule of thumb: **leave the indexed column bare** on one side of the comparison, and do the calculation on the other side.

## Multicolumn indexes

An index can cover several columns, for example `(visitor_id, viewed_at)`. Entries are sorted by `visitor_id` first, then by `viewed_at` within each visitor, like a phone book sorted by last name and then first name. Such an index is great for:

- `WHERE visitor_id = 4242` (the leading column alone)
- `WHERE visitor_id = 4242 AND viewed_at >= '2024-06-01'`
- `WHERE visitor_id = 4242 ORDER BY viewed_at DESC LIMIT 1`

…but **not** for a condition only on `viewed_at`, just as a phone book doesn't help you find everyone called "Anna". This is the **leftmost prefix** rule:

```sql
CREATE INDEX ON page_views (visitor_id, viewed_at);

-- uses the index
EXPLAIN SELECT * FROM page_views WHERE visitor_id = 4242 ORDER BY viewed_at DESC LIMIT 1;

-- can't use it: viewed_at isn't the leading column
EXPLAIN SELECT * FROM page_views WHERE viewed_at >= '2024-03-01' AND viewed_at < '2024-03-02';
```

A nuance: since PostgreSQL 18, the planner can sometimes do a **skip scan**: if the leading column has only a few distinct values (say, 30 book ids), it searches the index once per value. With 20,000 different visitors that's too expensive, so above it falls back to a Seq Scan. Design your indexes for the leftmost-prefix rule and treat skip scan as a bonus.

## Unique, expression and partial indexes

A **unique index** rejects duplicate values, just like a `UNIQUE` constraint (which is implemented with one).

An **expression index** indexes the result of an expression. A classic one is case-insensitive emails, where `Anna@Example.com` and `anna@example.com` should count as the same address:

```sql
CREATE UNIQUE INDEX customers_email_lower_idx ON customers (lower(email));

-- fails on purpose: same email, different capitals
INSERT INTO customers (first_name, last_name, email, country)
VALUES ('Anna', 'Nowak', 'ANNA.NOWAK@example.com', 'Poland');
```

That index is also used by queries that filter on the same expression, `WHERE lower(email) = …`.

A **partial index** covers only the rows matching a `WHERE` condition. It's smaller, and it's perfect when you always query the same subset:

```sql
CREATE INDEX page_views_long_idx ON page_views (book_id) WHERE duration_s > 590;

EXPLAIN
SELECT * FROM page_views WHERE book_id = 7 AND duration_s > 590;
```

## Indexes aren't free

- Every `INSERT`, `UPDATE` and `DELETE` must also update **every index** on the table, so too many indexes slow down writes.
- Indexes take disk space. An index on a big table can be hundreds of megabytes.
- The planner needs up-to-date **statistics** (collected by `ANALYZE`, which normally runs automatically) to choose well.

So index the columns your important queries **filter, join and sort** by, check with `EXPLAIN` that the index is actually used, and drop indexes nobody uses.

## Key takeaways

- Without an index, finding rows means a **Seq Scan**: reading the whole table.
- `CREATE INDEX [name] ON table (column, …)`; `DROP INDEX name`. Primary keys and UNIQUE constraints get an index automatically, foreign keys don't.
- The planner decides whether to use an index; check with `EXPLAIN`.
- B-tree indexes help with `=`, ranges, `ORDER BY … LIMIT` and prefix `LIKE`.
- Keep the indexed column bare: `col::date = …` or `lower(col) = …` can't use a plain index on `col`. Rewrite the condition, or create an expression index.
- Multicolumn indexes follow the leftmost-prefix rule (skip scan in PostgreSQL 18+ helps only when the leading column has few distinct values).
- Partial indexes (`… WHERE condition`) cover only a subset of rows.
- Each index slows down writes and uses space, so index deliberately.

## Read more

- [Indexes (chapter 11)](https://www.postgresql.org/docs/current/indexes.html)
- [Multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html), [Indexes on expressions](https://www.postgresql.org/docs/current/indexes-expressional.html), [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html)
- [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)
- [Use The Index, Luke!](https://use-the-index-luke.com/): a free, beginner-friendly book on SQL indexing
