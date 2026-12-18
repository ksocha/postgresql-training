`SELECT` is the statement you will write more than any other. It reads data and always returns a **result table**.

## Choosing columns

The simplest form is:

```sqlsyntax
SELECT column1, column2, ... FROM table_name;
```

Instead of `*` (all columns), list only the columns you need, separated by commas. The result has the columns **in the order you list them**:

```sql
SELECT title, price FROM books;
```

```sql
SELECT last_name, first_name, country FROM authors;
```

> **Tip:** In real applications, avoid `SELECT *`. Listing columns makes queries clearer, faster to transfer, and they don't break when someone adds a column to the table.

## Expressions: computing new values

The select list isn't limited to columns. Each item is an **expression** — anything that produces a value:

```sql
SELECT title, price, price * 2, in_stock - 1
FROM books;
```

Postgres supports the usual arithmetic operators: `+`, `-`, `*`, `/`, and `%` (remainder). Text values can be glued together ("concatenated") with `||`:

```sql
SELECT first_name || ' ' || last_name
FROM authors;
```

Note the `' '` in the middle — a text literal containing one space. **Text literals use single quotes** (`'...'`).

## Naming result columns with `AS`

Computed columns get automatic names like `?column?`, which is not helpful. Give them a name — an **alias** — with `AS`:

```sql
SELECT title,
       price AS price_usd,
       price * 4 AS price_pln,
       first_name || ' ' || last_name AS full_name
FROM books, authors
WHERE books.author_id = authors.author_id;
```

(Don't worry about the `FROM books, authors WHERE ...` part — it combines two tables, and you'll learn the proper way to do it in the joins section.)

The word `AS` is optional (`price * 4 price_pln` also works), but writing it makes queries easier to read.

## Identifiers and double quotes

Names of tables and columns are called **identifiers**. Postgres converts unquoted identifiers to **lowercase**, so `SELECT TITLE FROM BOOKS` works just like `SELECT title FROM books`.

If you want an alias with spaces, capital letters or other special characters, put it in **double quotes**:

```sql
SELECT title AS "Book title", price AS "Price ($)"
FROM books;
```

Remember the difference — it trips up everyone at first:

| Quotes | Meaning | Example |
|---|---|---|
| `'single'` | a text **value** | `'Hello'` |
| `"double"` | an **identifier** (a name) | `"Book title"` |

```sql
-- fails on purpose: 'Book title' is a value, not a name
SELECT title AS 'Book title' FROM books;
```

### A quote inside a text value

What if the text itself contains a single quote, like *It's*? Write the quote **twice**: inside a text value, `''` stands for one `'`.

```sql
SELECT 'It''s easy' AS doubled_quote,
       'His Master''s Voice' AS title;
```

Postgres also has **dollar quoting**: everything between `$$` and `$$` is taken literally, quotes included — `$$It's easy$$`. You'll see it again when writing functions in Module 6.

> **Never** build SQL by gluing user input into a string. A name like `O'Brien` breaks the query — and a malicious value can change what it does (*SQL injection*). Applications pass values separately, as *parameters*; the appendix shows how.

## SELECT without a table

`FROM` is optional in PostgreSQL. Without it, `SELECT` simply evaluates expressions — handy as a calculator or to test functions:

```sql
SELECT 2 + 3 * 4 AS result, 'SQL' || 'ite' AS word, now() AS right_now;
```

## Division gotcha

When you divide two **integers**, the result is an integer — the fractional part is dropped:

```sql
SELECT 7 / 2 AS integer_division, 7.0 / 2 AS decimal_division;
```

If at least one side is a decimal number, you get a decimal result. You'll learn more about types (and how to convert between them) in the *Data types* section.

## Key takeaways

- `SELECT col1, col2 FROM table;` picks columns; results follow the order you list them.
- The select list can contain **expressions**: arithmetic (`+ - * / %`) and text concatenation with `||`.
- Use `AS alias` to name result columns. Aliases with spaces or capitals need **double quotes**: `AS "Full name"`.
- `'single quotes'` = text value; `"double quotes"` = identifier (name).
- A single quote inside a text value is written twice: `'It''s'`.
- Unquoted names are lowercased: `TITLE` = `title`.
- `integer / integer` → integer (`7 / 2` = `3`).

## Read more

- [Tutorial: Querying a Table](https://www.postgresql.org/docs/current/tutorial-select.html)
- [SELECT lists and column labels](https://www.postgresql.org/docs/current/queries-select-lists.html)
- [Identifiers and keywords](https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS)
- [Mathematical operators](https://www.postgresql.org/docs/current/functions-math.html)
