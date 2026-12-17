## The scenario

Congratulations on reaching the final project! The bookstore's management wants an **analytics dashboard**. Each widget on it is backed by one query, and they've asked you to write them all. You'll need most of what you've learned: joins, grouping, CTEs, **window functions**, **JSONB**, and finally a **trigger** that keeps an audit trail.

The tasks are independent and all use the bookstore database. Some ground rules from the business:

- **Revenue** = `sum(quantity * unit_price)` from `order_items`, counting only orders whose status is **not `'cancelled'`**.
- "Copies sold" = `sum(quantity)`, again without cancelled orders.
- Review metadata lives in `reviews.details` (JSONB): `verified_purchase` (boolean), `helpful_votes` (number), and optionally `format` (text) and `tags` (an array of text).

## Tips

- Build each query in steps. Write a CTE for the base numbers (e.g. revenue per customer), run it, and only then add the window function on top.
- Check intermediate results in the editor (**Run**) before you press **Check answer**.
- Remember the order of evaluation: `FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → **window functions** → `SELECT` → `ORDER BY` → `LIMIT`. To filter on a window function's result, wrap the query in a CTE.

```sqlsyntax
WITH base AS (
  SELECT …, sum(…) AS total
  FROM … JOIN … WHERE … GROUP BY …
),
ranked AS (
  SELECT *, dense_rank() OVER (ORDER BY total DESC) AS rnk
  FROM base
)
SELECT … FROM ranked WHERE rnk <= 5 ORDER BY …;
```

## Key takeaways

- Real reports are built in layers: base aggregates in CTEs, then window functions, then filtering and formatting.
- Window functions answer "rank", "share of total", "running total" and "compared with the previous" questions without losing detail rows.
- JSONB fields need `->>` plus a cast before you aggregate them; `jsonb_array_elements_text` unnests JSON arrays.
- Triggers can maintain audit trails automatically, so every change is recorded no matter which application made it.
- You now know enough PostgreSQL to build and query real applications. Keep the cheat sheet nearby and explore the official docs!
