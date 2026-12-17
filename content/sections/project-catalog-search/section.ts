import type { SectionDef } from '../../../src/types'

export default {
  title: 'Project: Catalog search',
  summary: 'Write the queries behind an online bookstore catalog page.',
  kind: 'project',
  quiz: [],
  exercises: [
    {
      id: 'p1-search-box',
      title: 'The search box',
      prompt:
        'A visitor types **`of`** into the search box. Return the `title` and `price` of every book whose title contains `of` (any letter case), but **only books in stock**. Sort alphabetically by title.',
      hints: ["`title ILIKE '%of%'`", 'In stock means `in_stock > 0`.', 'Finish with `ORDER BY title`.'],
      solution: "SELECT title, price FROM books WHERE title ILIKE '%of%' AND in_stock > 0 ORDER BY title;",
      wrong: [
        "SELECT title, price FROM books WHERE title ILIKE '%of%' ORDER BY title;",
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p1-price-filter',
      title: 'Price and genre filter',
      prompt:
        'The sidebar has filters: **genre** = Science Fiction (2) or Fantasy (3), **price** from 10 to 15 (inclusive). Show `title`, `genre_id`, `price`, cheapest first; books with the same price sorted by title.',
      hints: ['`genre_id IN (2, 3) AND price BETWEEN 10 AND 15`', '`ORDER BY price, title`'],
      solution: 'SELECT title, genre_id, price FROM books WHERE genre_id IN (2, 3) AND price BETWEEN 10 AND 15 ORDER BY price, title;',
      wrong: [
        'SELECT title, genre_id, price FROM books WHERE genre_id = 2 OR genre_id = 3 AND price BETWEEN 10 AND 15 ORDER BY price, title;',
        'SELECT title, genre_id, price FROM books WHERE genre_id IN (2, 3) AND price BETWEEN 10 AND 15 ORDER BY price DESC, title;',
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p1-product-card',
      title: 'Product cards',
      prompt:
        'Each product card shows three things. Return, for every book:\n\n- `title`\n- **`price_label`**: the price with a dollar sign, e.g. `$14.99`\n- **`availability`**: `Out of stock` when `in_stock` is 0, `Only N left` when fewer than 5 are left (e.g. `Only 3 left`), otherwise `In stock`\n\nSort by title.',
      hints: [
        "`'$' || price::text AS price_label`",
        "`CASE WHEN in_stock = 0 THEN 'Out of stock' WHEN in_stock < 5 THEN 'Only ' || in_stock || ' left' ELSE 'In stock' END`",
      ],
      solution:
        "SELECT title,\n       '$' || price::text AS price_label,\n       CASE\n         WHEN in_stock = 0 THEN 'Out of stock'\n         WHEN in_stock < 5 THEN 'Only ' || in_stock || ' left'\n         ELSE 'In stock'\n       END AS availability\nFROM books\nORDER BY title;",
      wrong: [
        "SELECT title, '$' || price::text AS price_label, CASE WHEN in_stock < 5 THEN 'Only ' || in_stock || ' left' WHEN in_stock = 0 THEN 'Out of stock' ELSE 'In stock' END AS availability FROM books ORDER BY title;",
      ],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p1-new-arrivals',
      title: 'Modern classics, page 2',
      prompt:
        'The "Modern books" page lists books published **after 1950**, newest first (books from the same year sorted by title), **4 per page**. Return **page 2**: `title` and `published_year`.',
      hints: ['`WHERE published_year > 1950`', '`ORDER BY published_year DESC, title`', 'Page 2 → `LIMIT 4 OFFSET 4`'],
      solution: 'SELECT title, published_year FROM books WHERE published_year > 1950 ORDER BY published_year DESC, title LIMIT 4 OFFSET 4;',
      wrong: [
        'SELECT title, published_year FROM books WHERE published_year > 1950 ORDER BY published_year DESC, title LIMIT 4;',
      ],
      check: { kind: 'result', ordered: true },
    },
    {
      id: 'p1-author-initials',
      title: 'Author index',
      prompt:
        'The author index shows names like **`AUSTEN, J.`** — the last name in uppercase, a comma, a space, and the first letter of the first name followed by a dot. Return it as **`index_name`** together with `country`, sorted by `index_name`.',
      hints: ["`upper(last_name) || ', ' || left(first_name, 1) || '.'`"],
      solution: "SELECT upper(last_name) || ', ' || left(first_name, 1) || '.' AS index_name, country FROM authors ORDER BY index_name;",
      wrong: ["SELECT upper(last_name) || ', ' || first_name AS index_name, country FROM authors ORDER BY index_name;"],
      check: { kind: 'result', ordered: true, matchColumnNames: true },
    },
    {
      id: 'p1-fix-bargains',
      title: 'The broken bargain bin',
      variant: 'fix',
      prompt:
        'The "Bargain bin" should show books that are **cheaper than 10**, **in stock**, and **not Dystopian** (genre 5) — books without a genre count as "not Dystopian". The current query is wrong in two ways. Fix it.',
      starter: 'SELECT title, genre_id, price, in_stock\nFROM books\nWHERE genre_id <> 5 AND price < 10 OR in_stock > 0;',
      hints: [
        'Think about which rows `... OR in_stock > 0` lets in.',
        'All three conditions must hold — they should all be combined with AND.',
        'Good habit for the genre: `genre_id IS DISTINCT FROM 5` also keeps books whose genre is NULL.',
      ],
      solution: 'SELECT title, genre_id, price, in_stock\nFROM books\nWHERE genre_id IS DISTINCT FROM 5 AND price < 10 AND in_stock > 0;',
      check: { kind: 'result' },
    },
  ],
} satisfies SectionDef
