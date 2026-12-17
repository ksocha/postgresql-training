Relational design says "one value per column", and that's still the right default. But PostgreSQL also has two **composite types** that are very handy when used with care: **arrays** (a list of values in one column) and **JSONB** (a whole JSON document in one column). Our bookstore uses both: `books.tags` is a `text[]`, and `reviews.details` is a `jsonb`.

## Arrays

```sql
SELECT title, tags FROM books ORDER BY book_id LIMIT 5;
```

You can write an array value in two ways: `ARRAY['classic', 'romance']`, or as a literal string `'{classic,romance}'`. The basics:

```sql
SELECT title,
       tags[1]          AS first_tag,     -- arrays start at 1, not 0!
       cardinality(tags) AS n_tags
FROM books
ORDER BY book_id
LIMIT 5;
```

### Searching in arrays

| expression | meaning |
|---|---|
| `'classic' = ANY (tags)` | the array contains `'classic'` |
| `tags @> ARRAY['classic','romance']` | contains **all** of these |
| `tags && ARRAY['fantasy','scifi']` | contains **at least one** of these (overlap) |

```sql
SELECT title, tags
FROM books
WHERE tags @> ARRAY['classic', 'bestseller'];
```

### unnest and array_agg

`unnest(array)` turns an array into **rows**, one per element. That's how you aggregate over array elements, e.g. "how many books have each tag?":

```sql
SELECT tag, count(*) AS books
FROM books, unnest(tags) AS tag
GROUP BY tag
ORDER BY books DESC, tag;
```

`array_agg` does the opposite: it collects values from many rows into one array:

```sql
SELECT a.last_name, array_agg(b.title ORDER BY b.published_year) AS titles
FROM authors a
JOIN books b ON b.author_id = a.author_id
GROUP BY a.author_id
ORDER BY a.last_name
LIMIT 5;
```

To change an array, use `array_append(tags, 'new')`, `array_remove(tags, 'old')` or concatenate with `||`.

## JSONB

PostgreSQL has two JSON types. `json` stores the text exactly as given. **`jsonb`** stores it in a parsed binary form, which is faster to query and can be indexed. Use `jsonb` unless you have a reason not to.

```sql
SELECT review_id, rating, details
FROM reviews
ORDER BY review_id
LIMIT 5;
```

The documents don't all have the same keys: some reviews have a `format`, some have `tags`, some neither. That flexibility is the point of JSON.

### Getting values out: -> and ->>

| operator | returns | example |
|---|---|---|
| `->` `'key'` | **jsonb** | `details -> 'format'` → `"ebook"` (with quotes: still JSON) |
| `->>` `'key'` | **text** | `details ->> 'format'` → `ebook` |
| `->` `n` | jsonb array element (from **0**) | `details -> 'tags' -> 0` |
| `#>>` `'{a,b}'` | text at a path | `details #>> '{tags,0}'` |

```sql
SELECT review_id,
       details -> 'format'  AS format_json,
       details ->> 'format' AS format_text,
       (details ->> 'helpful_votes')::integer AS votes
FROM reviews
ORDER BY review_id
LIMIT 5;
```

`->>` always gives **text**. To compare numbers or do maths, cast: `(details ->> 'helpful_votes')::integer`. A missing key simply gives `NULL`.

### Filtering on JSON

```sql
SELECT review_id, rating, details ->> 'format' AS format
FROM reviews
WHERE details ->> 'format' = 'ebook'
   OR details @> '{"format": "audiobook"}';
```

- `details ->> 'key' = 'value'`: compare a text value.
- `details @> '{"key": value}'`: **containment**, i.e. the document contains this piece of JSON. It works with nested objects and arrays, and a GIN index can speed it up.
- `details ? 'key'`: the key exists.

### Building and changing JSON

```sql
SELECT jsonb_build_object('title', title, 'price', price) AS doc
FROM books
ORDER BY book_id
LIMIT 3;
```

`jsonb_agg(…)` aggregates rows into a JSON array. To modify a document, use `||` to merge in keys, `-` to remove one, and `jsonb_set` to replace a value at a path:

```sql
SELECT details,
       details || '{"verified_purchase": true}' AS merged,
       details - 'helpful_votes'                AS without_votes
FROM reviews
WHERE review_id = 5;
```

In an `UPDATE`: `UPDATE reviews SET details = details || '{"format": "ebook"}' WHERE …`.

### Arrays inside JSON

`jsonb_array_elements_text(…)` turns a JSON array into rows, the JSON version of `unnest`:

```sql
SELECT tag, count(*) AS reviews
FROM reviews, jsonb_array_elements_text(details -> 'tags') AS tag
GROUP BY tag
ORDER BY reviews DESC, tag;
```

### Indexing

A **GIN** index speeds up `@>`, `?`, `&&` and similar operators on a whole `jsonb` or array column:

```sqlsyntax
CREATE INDEX ON reviews USING gin (details);
CREATE INDEX ON books USING gin (tags);
```

For one specific key, a normal B-tree expression index works too: `CREATE INDEX ON reviews ((details ->> 'format'));`.

## When to use them (and when not)

- **Good fits:** optional or varying attributes (product specs, settings), data received from APIs, short lists of labels such as tags.
- **Bad fits:** values you join on, values that need foreign keys or strict constraints, and anything you query and update constantly. Those belong in regular columns or a separate table. For example, `order_items` is a table, not an array of book ids in `orders`.

## Key takeaways

- Arrays: `ARRAY[…]` or `'{…}'`; indexes start at **1**; `= ANY(arr)`, `@>` (contains all), `&&` (overlap).
- `unnest` turns an array into rows; `array_agg` turns rows into an array.
- Use `jsonb` (not `json`). `->` returns jsonb, `->>` returns text; cast for numbers: `(doc ->> 'n')::int`.
- `@>` tests containment, `?` key existence; GIN indexes accelerate them.
- `jsonb_build_object`, `jsonb_agg`, `||`, `-`, `jsonb_set` build and modify documents; `jsonb_array_elements_text` unnests JSON arrays.
- Keep core, relational data in normal columns. Use JSONB for the flexible extras.

## Read more

- [Arrays](https://www.postgresql.org/docs/current/arrays.html), [Array functions and operators](https://www.postgresql.org/docs/current/functions-array.html)
- [JSON types](https://www.postgresql.org/docs/current/datatype-json.html), [JSON functions and operators](https://www.postgresql.org/docs/current/functions-json.html)
- [GIN indexes](https://www.postgresql.org/docs/current/gin.html)
