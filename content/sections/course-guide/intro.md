Welcome! This course teaches you **PostgreSQL** (often just "Postgres") from zero. You don't need to install anything: a real PostgreSQL engine runs inside this browser tab, thanks to a project called [PGlite](https://pglite.dev/) — PostgreSQL compiled to WebAssembly. Every query you run here is executed by actual Postgres, so what you learn transfers directly to a "real" server.

## How a section works

Every section has the same rhythm:

1. **Learn** — a short explanation with examples. Examples are *live*: press **Run** (or <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd>) to execute them. You can edit them and run again — experimenting is encouraged. The circular arrow next to **Run** restores the original example.
2. **Check your understanding** — two or three quick quiz questions. They check that you understood the *idea*, not just the syntax. Every answer comes with an explanation, right or wrong.
3. **Practice** — exercises where you write SQL yourself:
   - **Run** just executes your query and shows the result.
   - **Check answer** (<kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd>) runs your SQL on a fresh copy of the database and compares the outcome with the expected one. If something is off, you get a hint about *what* is off (wrong number of rows, a missing column, wrong order…).
   - **Get a hint** reveals hints one at a time. When you're really stuck, the eye icon shows a solution, and the circular arrow resets the editor.
   - Exercises labelled **Fix the bug** start with a broken query. Your job is to repair it.
4. **Key takeaways** — a short recap. All recaps are also collected on the [cheat sheet](#/cheatsheet) page.
5. **Sandbox** — a free-form editor at the bottom of each section. Changes you make there persist until you press **Reset database**.

At the end of each module there is a **Project**: a realistic multi-step task that combines everything from the module.

> **Nothing can break.** Every example and every check runs on a fresh copy of the database. You can `DROP` tables, delete everything — the next run starts clean again.

## Try it

Here is your first SQL statement. Press **Run**:

```sql
SELECT 'Hello, PostgreSQL!' AS greeting;
```

The result is a small table with one column (`greeting`) and one row. Every query result in SQL is a table — even this one.

Now change the text between the quotes and run it again.

## The sample database

Most of the course uses one sample database: a small **online bookstore**. It has books, authors, genres, customers, orders, the employees who handle orders, and book reviews. Open it any time with the **Schema** button in the top bar — click a table there to peek at its rows.

```sql
SELECT title, price FROM books LIMIT 5;
```

Don't worry if this query doesn't make sense yet — the next sections explain every word.

## Your progress

Solved exercises and quiz answers are saved in your browser (local storage), together with whatever you typed in the editors. The bar at the top shows your overall progress. If you want to start over, use *Reset progress* at the bottom of the left menu.

## Sources

The explanations follow the [official PostgreSQL documentation](https://www.postgresql.org/docs/current/) — especially its excellent [tutorial](https://www.postgresql.org/docs/current/tutorial.html) — and each section ends with links to the relevant pages so you can read more.

## Key takeaways

- Run examples with **Run** or <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd>; check exercises with **Check answer**.
- Every run uses a fresh database copy — experiment freely.
- The **Schema** button shows the bookstore database at any time.
