As queries grow, nested subqueries become hard to read — you have to read them inside-out. A **common table expression (CTE)**, written with `WITH`, lets you name a subquery and then use it like a table. Queries become a readable sequence of steps. CTEs also unlock **recursive** queries, which can walk hierarchies like an org chart.

## WITH: naming a step

```sqlsyntax
WITH step_name AS (
  SELECT ...
)
SELECT ... FROM step_name ...;
```

Remember the "average order value" query with a subquery in `FROM`? Here it is with a CTE:

```sql
WITH order_totals AS (
  SELECT order_id, sum(quantity * unit_price) AS total
  FROM order_items
  GROUP BY order_id
)
SELECT round(avg(total), 2) AS avg_order_value,
       max(total) AS biggest_order
FROM order_totals;
```

It reads top to bottom: *first compute the totals per order, then summarise them.* The CTE exists only for the duration of this one statement.

## Several steps

Separate multiple CTEs with commas. Later CTEs can use earlier ones:

```sql
WITH order_totals AS (
  SELECT o.order_id, o.customer_id, sum(oi.quantity * oi.unit_price) AS total
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY o.order_id, o.customer_id
),
customer_totals AS (
  SELECT customer_id, count(*) AS orders, sum(total) AS spent
  FROM order_totals
  GROUP BY customer_id
)
SELECT c.first_name, c.last_name, ct.orders, ct.spent
FROM customer_totals ct
JOIN customers c ON c.customer_id = ct.customer_id
WHERE ct.spent > (SELECT avg(spent) FROM customer_totals)
ORDER BY ct.spent DESC;
```

Notice how `customer_totals` is used **twice** — once in `FROM` and once in the subquery. With nested subqueries, you'd have to write it out twice.

> **Tip:** When debugging a CTE query, temporarily change the final `SELECT` to `SELECT * FROM step_name` to look at any intermediate step.

## Recursive CTEs

Some questions involve a chain of unknown length: *"Who are all the people reporting to the Head of Sales — directly or indirectly?"* In `employees`, Adam reports to Piotr, who reports to Tom, who reports to Maria. A plain join only goes one level. A **recursive CTE** keeps joining until there's nothing left.

```sqlsyntax
WITH RECURSIVE name AS (
  anchor query             -- the starting row(s)
  UNION ALL
  recursive query          -- refers to "name": finds the next level
)
SELECT ... FROM name;
```

How it runs:

1. Run the **anchor** query → these rows are the first level.
2. Run the **recursive** part, where `name` means *"the rows found in the previous step"* → the next level.
3. Repeat step 2 until it returns no new rows.
4. The result is all levels together.

Let's start with something tiny — counting from 1 to 5:

```sql
WITH RECURSIVE numbers AS (
  SELECT 1 AS n          -- anchor
  UNION ALL
  SELECT n + 1           -- next level
  FROM numbers
  WHERE n < 5            -- stop condition!
)
SELECT n FROM numbers;
```

And the org chart, with the depth of each person below the CEO:

```sql
WITH RECURSIVE chain AS (
  SELECT employee_id, first_name, last_name, title, 0 AS level
  FROM employees
  WHERE manager_id IS NULL                        -- anchor: the CEO
  UNION ALL
  SELECT e.employee_id, e.first_name, e.last_name, e.title, c.level + 1
  FROM employees e
  JOIN chain c ON e.manager_id = c.employee_id    -- people managed by the previous level
)
SELECT repeat('    ', level) || first_name || ' ' || last_name AS person, title, level
FROM chain
ORDER BY level, last_name;
```

> **Always make sure the recursion stops.** If the recursive part never returns zero rows, the query runs forever. In this course, a query that runs longer than 8 seconds is stopped for you; on a real server it would just keep going.

## When to use what

- **Subquery** — short, used once, reads fine inline (`WHERE price > (SELECT avg(price) …)`).
- **CTE** — multi-step logic, a result used more than once, or anything you want to name for readability.
- **Recursive CTE** — hierarchies (org charts, categories, comment threads) and generated sequences.

In modern PostgreSQL (12+), a simple CTE is usually optimised just like the equivalent subquery, so you can choose CTEs for readability without worrying about speed.

## Key takeaways

- `WITH name AS (query)` names a subquery so the main query can use it like a table.
- Chain several CTEs with commas; later ones can reference earlier ones; a CTE can be referenced multiple times.
- CTEs exist only for the one statement they belong to.
- `WITH RECURSIVE`: anchor query `UNION ALL` recursive query that references the CTE itself.
- The recursion stops when the recursive part returns no rows — always include a stop condition.
- Use recursive CTEs for hierarchies (e.g. `manager_id` chains) and sequences.

## Read more

- [WITH queries (common table expressions)](https://www.postgresql.org/docs/current/queries-with.html)
- [Recursive queries](https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-RECURSIVE)
- [SELECT reference: the WITH clause](https://www.postgresql.org/docs/current/sql-select.html#SQL-WITH)
