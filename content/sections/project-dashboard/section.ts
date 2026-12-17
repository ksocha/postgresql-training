import type { SectionDef } from '../../../src/types'

const STATUS_LOG = `CREATE TABLE order_status_log (
  log_id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id   integer NOT NULL,
  old_status text,
  new_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);`

const TOP_CUSTOMERS = `WITH spending AS (
  SELECT c.customer_id, c.first_name, c.last_name,
         sum(oi.quantity * oi.unit_price) AS spent
  FROM customers c
  JOIN orders o ON o.customer_id = c.customer_id
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status <> 'cancelled'
  GROUP BY c.customer_id
),
ranked AS (
  SELECT first_name, last_name, spent,
         dense_rank() OVER (ORDER BY spent DESC) AS spending_rank
  FROM spending
)
SELECT first_name, last_name, spent, spending_rank
FROM ranked
WHERE spending_rank <= 5
ORDER BY spending_rank, last_name;`

export default {
  title: 'Project: Analytics dashboard',
  summary: 'The final project: rankings, shares, running totals, JSONB review statistics and an audit trigger for a management dashboard.',
  kind: 'project',
  quiz: [],
  exercises: [
    {
      id: 'p6-top-customers',
      title: '1. Top customers leaderboard',
      prompt:
        'Show the customers whose spending rank is **5 or better**: `first_name`, `last_name`, `spent` (their revenue) and `spending_rank` (using `dense_rank()`, highest spending = 1). Order by rank, then last name.',
      hints: [
        'CTE 1: revenue per customer (join customers → orders → order_items, skip cancelled orders, group by customer).',
        'CTE 2: add `dense_rank() OVER (ORDER BY spent DESC)`. Then filter `WHERE spending_rank <= 5` outside.',
      ],
      solution: TOP_CUSTOMERS,
      wrong: [
        TOP_CUSTOMERS.replace("  WHERE o.status <> 'cancelled'\n", ''),
        TOP_CUSTOMERS.replace('dense_rank()', 'rank()').replace('spending_rank <= 5', 'spending_rank <= 4'),
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p6-genre-bestsellers',
      title: '2. Bestseller of each genre',
      prompt:
        'For each genre, find the book with the most **copies sold**. Show `genre`, `title` and `copies`. If two books in a genre sold the same number, pick the one whose title comes first alphabetically. Books that never sold don’t count.',
      hints: [
        'CTE: copies per book (`sum(oi.quantity)`), joined with books and genres, without cancelled orders.',
        '`row_number() OVER (PARTITION BY genre ORDER BY copies DESC, title) AS rn`, then keep `rn = 1`.',
      ],
      solution:
        "WITH sold AS (\n  SELECT g.name AS genre, b.title, sum(oi.quantity) AS copies\n  FROM order_items oi\n  JOIN orders o ON o.order_id = oi.order_id\n  JOIN books b ON b.book_id = oi.book_id\n  JOIN genres g ON g.genre_id = b.genre_id\n  WHERE o.status <> 'cancelled'\n  GROUP BY g.name, b.title\n),\nranked AS (\n  SELECT genre, title, copies,\n         row_number() OVER (PARTITION BY genre ORDER BY copies DESC, title) AS rn\n  FROM sold\n)\nSELECT genre, title, copies\nFROM ranked\nWHERE rn = 1;",
      wrong: [
        "WITH sold AS (SELECT g.name AS genre, b.title, count(*) AS copies FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id JOIN genres g ON g.genre_id = b.genre_id WHERE o.status <> 'cancelled' GROUP BY g.name, b.title), ranked AS (SELECT genre, title, copies, row_number() OVER (PARTITION BY genre ORDER BY copies DESC, title) AS rn FROM sold) SELECT genre, title, copies FROM ranked WHERE rn = 1;",
        "WITH sold AS (SELECT g.name AS genre, b.title, sum(oi.quantity) AS copies FROM order_items oi JOIN orders o ON o.order_id = oi.order_id JOIN books b ON b.book_id = oi.book_id JOIN genres g ON g.genre_id = b.genre_id WHERE o.status <> 'cancelled' GROUP BY g.name, b.title), ranked AS (SELECT genre, title, copies, row_number() OVER (ORDER BY copies DESC, title) AS rn FROM sold) SELECT genre, title, copies FROM ranked WHERE rn = 1;",
      ],
      check: { kind: 'result' },
    },
    {
      id: 'p6-monthly-share',
      title: '3. Revenue through the year',
      prompt:
        'For each month of **2024**: `month` (first day of the month, as a date), `revenue`, `running_total` (from January up to that month) and `pct_of_year`: the month’s share of the whole year’s revenue in percent, rounded to 1 decimal. Order by month.',
      hints: [
        'Monthly revenue in a CTE, as in the window functions section.',
        '`sum(revenue) OVER (ORDER BY month)` for the running total, `round(100 * revenue / sum(revenue) OVER (), 1)` for the share.',
      ],
      solution:
        "WITH monthly AS (\n  SELECT date_trunc('month', o.order_date)::date AS month,\n         sum(oi.quantity * oi.unit_price) AS revenue\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status <> 'cancelled'\n    AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'\n  GROUP BY 1\n)\nSELECT month, revenue,\n       sum(revenue) OVER (ORDER BY month) AS running_total,\n       round(100 * revenue / sum(revenue) OVER (), 1) AS pct_of_year\nFROM monthly\nORDER BY month;",
      wrong: [
        "WITH monthly AS (SELECT date_trunc('month', o.order_date)::date AS month, sum(oi.quantity * oi.unit_price) AS revenue FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status <> 'cancelled' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01' GROUP BY 1) SELECT month, revenue, sum(revenue) OVER (ORDER BY month) AS running_total, round(100 * revenue / sum(revenue) OVER (ORDER BY month), 1) AS pct_of_year FROM monthly ORDER BY month;",
      ],
      check: { kind: 'result', ordered: true },
      explanation: 'Note the two different windows: `OVER (ORDER BY month)` is cumulative, `OVER ()` is the whole year.',
    },
    {
      id: 'p6-review-stats',
      title: '4. Review scorecard',
      prompt:
        'For every book with **at least 2 reviews**: `title`, `reviews` (count), `avg_rating` (rounded to 2 decimals), `helpful_votes` (the **sum** of `details ->> \'helpful_votes\'`) and `verified` (how many of its reviews are verified purchases). Best average rating first, ties by title.',
      hints: [
        "`sum((r.details ->> 'helpful_votes')::integer)`",
        "Count verified ones with `count(*) FILTER (WHERE (r.details ->> 'verified_purchase')::boolean)`; finish with `HAVING count(*) >= 2`.",
      ],
      solution:
        "SELECT b.title,\n       count(*) AS reviews,\n       round(avg(r.rating), 2) AS avg_rating,\n       sum((r.details ->> 'helpful_votes')::integer) AS helpful_votes,\n       count(*) FILTER (WHERE (r.details ->> 'verified_purchase')::boolean) AS verified\nFROM reviews r\nJOIN books b ON b.book_id = r.book_id\nGROUP BY b.book_id, b.title\nHAVING count(*) >= 2\nORDER BY avg_rating DESC, b.title;",
      wrong: [
        "SELECT b.title, count(*) AS reviews, round(avg(r.rating), 2) AS avg_rating, sum((r.details ->> 'helpful_votes')::integer) AS helpful_votes, count(r.details -> 'verified_purchase') AS verified FROM reviews r JOIN books b ON b.book_id = r.book_id GROUP BY b.book_id, b.title HAVING count(*) >= 2 ORDER BY avg_rating DESC, b.title;",
        "SELECT b.title, count(*) AS reviews, round(avg(r.rating), 2) AS avg_rating, sum((r.details ->> 'helpful_votes')::integer) AS helpful_votes, count(*) FILTER (WHERE (r.details ->> 'verified_purchase')::boolean) AS verified FROM reviews r JOIN books b ON b.book_id = r.book_id GROUP BY b.book_id, b.title ORDER BY avg_rating DESC, b.title;",
      ],
      check: { kind: 'result', ordered: true },
      explanation: '`count(expr)` counts non-NULL values, and `false` is not NULL. That’s why counting `details -> \'verified_purchase\'` counts every review. `FILTER (WHERE …)` or `sum(CASE WHEN … THEN 1 ELSE 0 END)` count only matching ones.',
    },
    {
      id: 'p6-review-tags',
      title: '5. What reviewers tag',
      prompt:
        'Some reviews have a `tags` array in `details`. For each tag: `tag`, `reviews` (how many reviews use it) and `avg_rating` of those reviews (rounded to 2 decimals). Most used first, ties by tag.',
      hints: [
        "`FROM reviews r, jsonb_array_elements_text(r.details -> 'tags') AS tag`",
        'Then `GROUP BY tag ORDER BY reviews DESC, tag`.',
      ],
      solution:
        "SELECT tag,\n       count(*) AS reviews,\n       round(avg(r.rating), 2) AS avg_rating\nFROM reviews r,\n     jsonb_array_elements_text(r.details -> 'tags') AS tag\nGROUP BY tag\nORDER BY reviews DESC, tag;",
      wrong: [
        "SELECT r.details ->> 'tags' AS tag, count(*) AS reviews, round(avg(r.rating), 2) AS avg_rating FROM reviews r WHERE r.details ? 'tags' GROUP BY 1 ORDER BY reviews DESC, tag;",
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p6-status-audit',
      title: '6. Audit trail for order statuses',
      setup: STATUS_LOG,
      prompt:
        'Support wants to know when an order’s status changed. The table `order_status_log (log_id, order_id, old_status, new_status, changed_at)` exists. Create a trigger function and a trigger on `orders` so that every `UPDATE` that **changes the status** adds a row with `order_id`, `old_status` and `new_status` (`log_id` and `changed_at` fill themselves). Updates that keep the same status must not be logged.',
      hints: [
        'An AFTER UPDATE row trigger; compare `NEW.status IS DISTINCT FROM OLD.status`.',
        '`INSERT INTO order_status_log (order_id, old_status, new_status) VALUES (NEW.order_id, OLD.status, NEW.status);` then `RETURN NULL;`',
      ],
      solution:
        'CREATE FUNCTION log_status_change() RETURNS trigger\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  IF NEW.status IS DISTINCT FROM OLD.status THEN\n    INSERT INTO order_status_log (order_id, old_status, new_status)\n    VALUES (NEW.order_id, OLD.status, NEW.status);\n  END IF;\n  RETURN NULL;\nEND\n$$;\n\nCREATE TRIGGER orders_status_log\nAFTER UPDATE ON orders\nFOR EACH ROW\nEXECUTE FUNCTION log_status_change();',
      wrong: [
        'CREATE FUNCTION log_status_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO order_status_log (order_id, old_status, new_status) VALUES (NEW.order_id, OLD.status, NEW.status); RETURN NULL; END $$; CREATE TRIGGER orders_status_log AFTER UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION log_status_change();',
        "CREATE FUNCTION log_status_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.status IS DISTINCT FROM OLD.status THEN INSERT INTO order_status_log (order_id, old_status, new_status) VALUES (NEW.order_id, OLD.status, NEW.status); END IF; RETURN NULL; END $$; CREATE TRIGGER orders_status_log AFTER INSERT ON orders FOR EACH ROW EXECUTE FUNCTION log_status_change();",
      ],
      check: {
        kind: 'state',
        queries: [
          {
            label: 'order_status_log after test updates (pending orders shipped, then one delivered, plus an update that keeps the status)',
            sql: `UPDATE orders SET status = 'shipped', shipped_date = '2025-04-30' WHERE status = 'pending';
UPDATE orders SET status = 'delivered' WHERE order_id = (SELECT min(order_id) FROM orders WHERE status = 'shipped');
UPDATE orders SET employee_id = employee_id WHERE order_id = 1;
SELECT order_id, old_status, new_status FROM order_status_log ORDER BY log_id`,
            ordered: true,
          },
        ],
      },
      explanation: 'Because it’s a trigger, the log is complete no matter which application or person changes an order, even someone typing SQL by hand.',
    },
  ],
} satisfies SectionDef
