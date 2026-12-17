## The scenario

The marketing team is planning next season's campaigns and comes to you with a list of questions about **customers** — who's drifting away, who loves which genres, who spends above the norm — plus one request from HR about the org chart. These questions need the tools from Module 3: subqueries, `EXISTS`, set operations and CTEs, on top of joins and grouping.

## Strategy for harder questions

Break each question into steps, and give every step a name with a CTE:

1. **What's the "unit" of the answer?** One row per customer? Per customer and book? Per employee?
2. **What intermediate facts do I need?** E.g. "each customer's last order date", "each customer's total spend".
3. **How do I combine them?** Join the intermediate results, filter, sort.

For example, *"customers who spent more than the average customer"*:

```sql
WITH spend AS (                      -- step 1: one row per customer
  SELECT o.customer_id, sum(oi.quantity * oi.unit_price) AS spent
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY o.customer_id
)
SELECT customer_id, spent            -- step 2: compare with the average
FROM spend
WHERE spent > (SELECT avg(spent) FROM spend)
ORDER BY spent DESC;
```

Check each step on its own before building the next one.

## Key takeaways

- Decide the "unit" (grain) of the result first — it tells you what to `GROUP BY`.
- Name intermediate results with CTEs; test each one separately.
- "Never" / "no …" questions → `NOT EXISTS` or `LEFT JOIN … IS NULL`; remember LEFT JOINs need `count(column)`.
- Compare a row with its group (e.g. country average) by joining to a per-group CTE.
- Recursive CTEs can build strings along the way, like a path in a hierarchy.
