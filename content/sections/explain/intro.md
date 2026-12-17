SQL is **declarative**: you say *what* you want, and PostgreSQL's **planner** decides *how* to get it. It chooses which table to read first, whether to use an index, and which join method to use. `EXPLAIN` shows the plan it chose. It's the main tool for answering "why is this query slow?".

This section uses the same 100,000-row **`page_views`** table as the previous one (`view_id`, `visitor_id`, `book_id`, `viewed_at`, `device`, `duration_s`).

## Reading a plan

```sql
EXPLAIN
SELECT * FROM page_views WHERE visitor_id = 4242;
```

```sqlsyntax
Seq Scan on page_views  (cost=0.00..2084.00 rows=5 width=35)
  Filter: (visitor_id = 4242)
```

- **`Seq Scan on page_views`**: the operation (a *plan node*) and the table it reads.
- **`cost=0.00..2084.00`**: the planner's estimated cost, in arbitrary units (roughly "pages read"). The first number is the cost before the first row comes out, the second the cost to produce all rows. Costs are only useful for **comparing** plans.
- **`rows=5`**: the *estimated* number of rows this node returns.
- **`width=35`**: the estimated average row size in bytes.
- **`Filter:`**: a condition checked on every row read.

## Plans are trees

Most plans have several nodes. Each node gets rows from the nodes indented below it (marked `->`), processes them, and passes them up. **Read from the innermost node outwards**: the deepest nodes run first and the top node produces the final result.

```sql
EXPLAIN
SELECT b.title, count(*) AS views
FROM page_views p
JOIN books b ON b.book_id = p.book_id
WHERE p.device = 'tablet'
GROUP BY b.title
ORDER BY views DESC
LIMIT 3;
```

Read it from the bottom up: both tables are scanned (`Seq Scan`), joined (`Hash Join`), grouped (an `…Aggregate` node), sorted (`Sort`), and finally `Limit` keeps the first 3 rows. The exact shape depends on the planner's estimates: it might even aggregate *before* joining, because that's cheaper here.

## Common plan nodes

| Node | What it does |
|---|---|
| `Seq Scan` | reads the whole table |
| `Index Scan` | walks an index, fetches each matching row from the table |
| `Index Only Scan` | answers from the index alone, without touching the table |
| `Bitmap Index Scan` + `Bitmap Heap Scan` | collects matches from an index first, then reads the table pages in physical order. Good for "some hundreds/thousands of rows" |
| `Nested Loop` | join: for each row on one side, look up matches on the other. Great when one side is small and the other is indexed |
| `Hash Join` | join: builds a hash table from one side, then probes it with the other. Good for big unsorted inputs |
| `Merge Join` | join: merges two inputs already sorted on the join key |
| `Sort` | sorts rows (`ORDER BY`, sometimes for grouping or joins) |
| `Aggregate`, `HashAggregate`, `GroupAggregate` | computes aggregates / `GROUP BY` |
| `Limit` | stops after N rows |

## EXPLAIN ANALYZE: run it for real

`EXPLAIN` only *estimates*. `EXPLAIN ANALYZE` **actually runs the query** and adds what really happened:

```sql
EXPLAIN ANALYZE
SELECT * FROM page_views WHERE visitor_id = 4242;
```

- **`actual time=0.5..12.3`**: milliseconds until the first row / until all rows were returned by this node.
- **`rows=5.00`**: the real number of rows. Compare it with the estimate! A big difference (estimated 10, actually 50,000) means the planner's statistics are off, and that often explains a bad plan. Running `ANALYZE table_name;` refreshes the statistics.
- **`loops`**: how many times the node ran (e.g. the inner side of a Nested Loop runs once per outer row). The times and rows shown are per loop.
- **`Buffers`**: how many 8 kB pages were read (`shared hit` = already in memory).
- **`Execution Time`** at the bottom: the total.

Timings vary from run to run, so don't worry if your numbers differ from someone else's.

### Careful with data-changing statements

`EXPLAIN ANALYZE` executes the statement, **including `INSERT`, `UPDATE` and `DELETE`!** To measure a data change without keeping it, wrap it in a transaction and roll it back:

```sql
BEGIN;
EXPLAIN ANALYZE
DELETE FROM page_views WHERE duration_s < 10;
ROLLBACK;

SELECT count(*) FROM page_views;   -- still 100000
```

### Useful options

Options go in parentheses: `EXPLAIN (ANALYZE, COSTS OFF)` hides the cost estimates for a shorter output, and `EXPLAIN (FORMAT JSON)` returns a machine-readable plan (handy for visualisation tools such as [explain.dalibo.com](https://explain.dalibo.com)).

```sql
EXPLAIN (ANALYZE, COSTS OFF)
SELECT count(*) FROM page_views WHERE device = 'tablet';
```

## A tuning workflow

1. Run `EXPLAIN ANALYZE` on the slow query.
2. Find where the time goes: the node with the biggest `actual time`, a `Seq Scan` that returns few of many rows, a `Sort` of a huge input, or a `loops` count in the thousands.
3. Compare estimated and actual `rows`. Bad estimates? Run `ANALYZE`.
4. Fix it: add an index, rewrite a condition so an index can be used (keep columns bare), or reduce the rows earlier.
5. Run `EXPLAIN ANALYZE` again and compare.

Here's a classic case: "the 10 most recent views" without an index has to sort all 100,000 rows to find the top 10:

```sql
EXPLAIN
SELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 10;
```

With an index on `viewed_at`, PostgreSQL reads the index **backwards** and stops after 10 entries, with no `Sort` at all:

```sql
CREATE INDEX ON page_views (viewed_at);

EXPLAIN
SELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 10;
```

## Key takeaways

- `EXPLAIN query` shows the plan without running it; `EXPLAIN ANALYZE query` runs it and shows real times and row counts.
- Plans are trees: read from the most-indented node outwards.
- `cost` is an estimate in arbitrary units, only useful for comparing; `rows` is the estimated row count; `actual time` is in ms.
- Big differences between estimated and actual rows point to stale statistics (`ANALYZE`).
- Scan nodes: Seq Scan, Index Scan, Index Only Scan, Bitmap scans. Join nodes: Nested Loop, Hash Join, Merge Join.
- `EXPLAIN ANALYZE` on `INSERT`/`UPDATE`/`DELETE` really changes data. Wrap it in `BEGIN … ROLLBACK`.

## Read more

- [Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [EXPLAIN command reference](https://www.postgresql.org/docs/current/sql-explain.html)
- [Statistics used by the planner](https://www.postgresql.org/docs/current/planner-stats.html)
