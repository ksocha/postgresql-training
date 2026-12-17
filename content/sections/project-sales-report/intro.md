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

## Key takeaways

- Report queries = joins to collect the data + `WHERE` to scope it + `GROUP BY` for the dimension + aggregates for the measures.
- Use the stored transaction price (`unit_price`), not the current list price, for revenue.
- After joining a "many" table, count the "one" side with `count(DISTINCT …)`.
- Use `LEFT JOIN` + `COALESCE` so missing dimensions still show up (as 0 or "Uncategorized").
