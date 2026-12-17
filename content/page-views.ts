// A larger, generated table for the performance lessons (Module 5).
// 100 000 deterministic rows: big enough that the planner prefers an index when one fits.

export const PAGE_VIEWS = `CREATE TABLE page_views (
  view_id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visitor_id integer NOT NULL,
  book_id    integer NOT NULL REFERENCES books,
  viewed_at  timestamptz NOT NULL,
  device     text NOT NULL,
  duration_s integer NOT NULL
);
INSERT INTO page_views (visitor_id, book_id, viewed_at, device, duration_s)
SELECT 1 + (g::bigint * 7919) % 20000,
       1 + (g::bigint * 104729) % 30,
       timestamptz '2024-01-01' + ((g::bigint * 15485863) % 525600) * interval '1 minute',
       (ARRAY['mobile', 'desktop', 'tablet'])[1 + g % 3],
       5 + (g::bigint * 31) % 600
FROM generate_series(1, 100000) AS g;
ANALYZE page_views;`
