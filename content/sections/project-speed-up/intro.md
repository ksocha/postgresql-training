## The scenario

The bookstore's marketing team has a "Trending books" page in their admin panel. It reads from the **`page_views`** table (100,000 visits in 2024, the same table as in the last two sections), and as traffic grows it keeps getting slower. Your job is to:

1. write the report query,
2. make it fast with the right index,
3. give it a name with a view, so every dashboard uses the same definition,
4. pre-compute the all-time statistics in a materialized view and keep it fresh,
5. fix one more slow query from the app.

Each task starts from a database where the previous tasks are already done, exactly as their descriptions specify.

## Reminder: the table

| column | type | |
|---|---|---|
| `view_id` | bigint | primary key |
| `visitor_id` | integer | 1 – 20,000 |
| `book_id` | integer | references `books` |
| `viewed_at` | timestamptz | during 2024 |
| `device` | text | `mobile`, `desktop` or `tablet` |
| `duration_s` | integer | seconds spent on the page |

## Tips

- Use `EXPLAIN` (and `EXPLAIN ANALYZE`) before and after every change. The tasks check the plan, so learn to read it.
- Dates: "the week of December 24–30, 2024" is `viewed_at >= '2024-12-24' AND viewed_at < '2024-12-31'`: a half-open range on the bare column.
- `Seq Scan on books` is harmless (30 rows). Look out for `Seq Scan on page_views`.

```sqlsyntax
-- the tools for this project
EXPLAIN [ANALYZE] SELECT …;
CREATE INDEX [name] ON table (column, …) [WHERE …];
CREATE VIEW name AS SELECT …;
CREATE MATERIALIZED VIEW name AS SELECT …;
REFRESH MATERIALIZED VIEW [CONCURRENTLY] name;
```

## Key takeaways

- Measure first (`EXPLAIN ANALYZE`), change one thing, measure again.
- Index the columns that make the query **selective**, here the time range.
- A view gives a query one shared definition; it doesn't make it faster.
- A materialized view makes reads fast in exchange for freshness; `REFRESH … CONCURRENTLY` (which needs a unique index) lets readers keep reading during the refresh.
- Formatting or casting a column in `WHERE` (`to_char(col, …) = …`) hides it from its index. Compare the bare column with a range.
