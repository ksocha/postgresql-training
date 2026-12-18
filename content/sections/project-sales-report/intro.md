## The scenario

It's the end of the quarter and the owner of the bookstore wants a **sales report**. They don't want spreadsheets copied by hand — they want queries they can re-run any time. You'll write each part of the report.

Throughout this project, **revenue** means:

> the sum of `quantity * unit_price` over the order items of all orders **that were not cancelled**.

Note that the price paid is stored per item in `order_items.unit_price` — it can differ from the current `books.price` because of discounts. Always use `unit_price` for revenue.

## Building blocks you'll combine

Most report queries follow the same skeleton:

```sqlsyntax
SELECT <what to group by>, <aggregates>
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN ...                                  -- other tables you need
WHERE o.status <> 'cancelled'
GROUP BY <what to group by>
ORDER BY ...;
```

For example, revenue per year:

```sql
SELECT extract(year from o.order_date) AS year,
       sum(oi.quantity * oi.unit_price) AS revenue
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
WHERE o.status <> 'cancelled'
GROUP BY year
ORDER BY year;
```

Two things to keep in mind:

- After joining `order_items`, there's one row **per item**, not per order. To count orders, use `count(DISTINCT o.order_id)`.
- If a dimension can be missing (a book without a genre, an employee without orders), think about whether you need a `LEFT JOIN` and `COALESCE`.

### Months with nothing in them

A month without any matching orders simply doesn't appear in a `GROUP BY` result — the report silently skips it. To show it with 0, start from a list of **all** months made by `generate_series`, and `LEFT JOIN` the data to it:

```sql
-- delivered orders per month in Q1 2025, including empty months
SELECT m::date AS month, count(o.order_id) AS delivered
FROM generate_series('2025-01-01'::date, '2025-03-01'::date, interval '1 month') AS m
LEFT JOIN orders o
  ON date_trunc('month', o.order_date) = m
 AND o.status = 'delivered'
GROUP BY m
ORDER BY m;
```

Note that the status filter is part of the **`ON`** condition: in `WHERE`, it would remove the empty months again (the *WHERE trap* from the outer joins section). And `count(o.order_id)` counts 0 for an empty month, where `count(*)` would count 1.

## Key takeaways

- Report queries = joins to collect the data + `WHERE` to scope it + `GROUP BY` for the dimension + aggregates for the measures.
- Use the stored transaction price (`unit_price`), not the current list price, for revenue.
- After joining a "many" table, count the "one" side with `count(DISTINCT …)`.
- Use `LEFT JOIN` + `COALESCE` so missing dimensions still show up (as 0 or "Uncategorized").
- For time series without gaps, `LEFT JOIN` the data to `generate_series(...)`; put filters on the joined table in `ON`, not `WHERE`.
