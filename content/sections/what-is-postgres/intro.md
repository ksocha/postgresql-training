## What is a database?

A **database** is an organised collection of data that a program — the **database management system (DBMS)** — stores safely and lets you query and change. PostgreSQL is a DBMS. More precisely, it is a **relational** DBMS: it stores data in **tables** (the formal name is *relations*).

A table looks like a spreadsheet, but with stricter rules:

| book_id | title | author_id | price |
|---|---|---|---|
| 1 | Pride and Prejudice | 1 | 9.99 |
| 4 | Nineteen Eighty-Four | 2 | 12.50 |
| 6 | The Hobbit | 3 | 14.99 |

- A **column** has a name and a **data type**. Every value in the `price` column must be a number, for example. Postgres enforces this.
- A **row** is one record — here, one book.
- Rows have **no inherent order**. If you want them sorted, you ask for it explicitly (you will learn `ORDER BY` soon).
- A table usually has a **primary key**: a column (or columns) whose value identifies each row uniquely. Here it's `book_id`.

## Tables are connected

Look at `author_id` above. It doesn't store the author's name — it stores the *id* of a row in another table, `authors`:

| author_id | first_name | last_name |
|---|---|---|
| 1 | Jane | Austen |
| 2 | George | Orwell |
| 3 | J.R.R. | Tolkien |

A column that points to a row in another table is a **foreign key**. Splitting data like this means each fact is stored **once**: if an author's name changes, you update one row, not every book. Combining tables back together is done with **joins** (Module 2). This is the core idea of the *relational model*.

## What is SQL?

**SQL** (Structured Query Language) is the language you use to talk to a relational database. It is *declarative*: you describe **what** you want, and the database figures out **how** to get it.

```sql
SELECT * FROM genres;
```

This means: *"give me all columns (`*`) of all rows from the table `genres`"*. Run it!

SQL statements fall into a few families — you'll meet all of them in this course:

| Family | Purpose | Examples |
|---|---|---|
| Queries | read data | `SELECT` |
| Data manipulation (DML) | change rows | `INSERT`, `UPDATE`, `DELETE` |
| Data definition (DDL) | create / change structure | `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` |
| Transaction control | group changes safely | `BEGIN`, `COMMIT`, `ROLLBACK` |

A few syntax rules:

- Statements end with a **semicolon** `;`. You can run several statements at once.
- **Keywords are case-insensitive**: `select`, `SELECT` and `SeLeCt` are the same. By convention, keywords are written in UPPERCASE and names in lowercase.
- `--` starts a **comment** until the end of the line; `/* ... */` comments can span multiple lines.

```sql
-- two statements, run one after the other
SELECT * FROM genres;
select first_name, last_name from authors;  /* lowercase works too */
```

## What is PostgreSQL?

PostgreSQL is a free, open-source relational database system with a long history. It started in 1986 as the **POSTGRES** project at the University of California, Berkeley, led by Professor Michael Stonebraker. SQL support was added in the mid-1990s and the project was renamed **PostgreSQL** in 1996. Today it is developed by a worldwide community and is one of the most popular databases in the world.

Why people like it:

- **Reliable** — it takes data safety seriously (transactions, crash recovery).
- **Standards-compliant** — it follows the SQL standard closely, so your skills transfer to other databases.
- **Feature-rich** — JSON documents, arrays, full-text search, window functions, custom types and functions, and a large ecosystem of extensions.
- **Free** — the PostgreSQL License lets anyone use it for any purpose.

## Client and server

A normal PostgreSQL installation is a **server** program. You connect to it with a **client** — for example the command-line tool `psql`, a GUI like pgAdmin or DBeaver, or your own application. The client sends SQL text; the server executes it and sends back results.

In this course, the "server" runs inside your browser tab and the editors are your client. The optional [appendix](#/s/local-setup) shows how to run a real server on your computer.

## Key takeaways

- A relational database stores data in **tables** made of **rows** and typed **columns**.
- A **primary key** uniquely identifies each row; a **foreign key** points to a row in another table.
- Rows in a table have **no guaranteed order**.
- **SQL** is declarative: describe *what* you want. Statements end with `;`, keywords are case-insensitive, `--` starts a comment.
- `SELECT * FROM table_name;` returns all columns and rows of a table.

## Read more

- [PostgreSQL docs: What Is PostgreSQL?](https://www.postgresql.org/docs/current/intro-whatis.html)
- [A Brief History of PostgreSQL](https://www.postgresql.org/docs/current/history.html)
- [Tutorial: Concepts](https://www.postgresql.org/docs/current/tutorial-concepts.html)
- [SQL Syntax: lexical structure (keywords, identifiers, comments)](https://www.postgresql.org/docs/current/sql-syntax-lexical.html)
