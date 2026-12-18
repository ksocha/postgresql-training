## The scenario

You've just joined the bookstore's web team. The new online **catalog page** is almost ready — but every widget on it needs a query, and the developers are waiting for you. Each task below is a real feature request. Everything you need comes from Module 1: `SELECT`, expressions, `WHERE`, patterns, NULL handling, sorting, `LIMIT`/`OFFSET`, type casts, functions and `CASE`.

Work through the tasks in order — they get gradually harder. Before writing each query, take a moment to plan:

1. **Which table** has the data? (Use the **Schema** button in the top bar.)
2. **Which rows** should appear? → `WHERE`
3. **Which columns**, and do any need computing or renaming? → select list, functions, `CASE`, `AS`
4. **In what order**, and how many? → `ORDER BY`, `LIMIT`, `OFFSET`

> **Tip:** Build queries step by step. Start with `SELECT * FROM books`, run it, add the `WHERE`, run again, then shape the columns, then sort. Small steps make mistakes easy to spot.

## A refresher you'll need

The catalog formats prices as text like `$14.99`. You can build such text by concatenating a literal with a cast value:

```sql
SELECT title, '$' || price::text AS price_label
FROM books
LIMIT 3;
```

And remember `CASE` can produce text that depends on several conditions — exactly what an "availability" badge needs.

## Key takeaways

- Plan a query by asking: which table → which rows → which columns → which order / how many.
- Build complex queries incrementally and run them often.
- Pagination = `ORDER BY` + `LIMIT` + `OFFSET`; add a tie-breaker column to make the order fully deterministic.
- Watch out for NULLs (`IS DISTINCT FROM`) and AND/OR precedence (parentheses) in filters.
