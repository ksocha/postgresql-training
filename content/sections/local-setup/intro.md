Everything in this course runs in your browser, on a real PostgreSQL compiled to WebAssembly (PGlite). For your own projects you'll want a **real PostgreSQL server** on your computer. This optional appendix shows the quickest ways to get one, how to use the `psql` command-line client, and how to load the course's bookstore database into it. There are no exercises here, just follow along in your terminal.

## Option 1: Docker (recommended)

If you have [Docker](https://www.docker.com/products/docker-desktop/) installed, one command starts a server:

```bash
docker run --name pg-course \
  -e POSTGRES_PASSWORD=secret \
  -p 5432:5432 \
  -v pg-course-data:/var/lib/postgresql \
  -d postgres:18
```

- `--name pg-course`: a name for the container, so you can refer to it later.
- `-e POSTGRES_PASSWORD=secret`: the password of the default superuser `postgres` (required).
- `-p 5432:5432`: makes the server reachable at `localhost:5432` (5432 is PostgreSQL's standard port).
- `-v pg-course-data:/var/lib/postgresql`: stores the data in a named Docker volume, so it survives restarts and container re-creation. (For images of PostgreSQL 17 and older, the path was `/var/lib/postgresql/data`.)
- `postgres:18`: the official image, pinned to a major version. Use the newest major version available.

Useful follow-ups:

```bash
docker stop pg-course        # stop the server
docker start pg-course       # start it again (data is kept)
docker exec -it pg-course psql -U postgres   # open psql inside the container
docker rm -f pg-course && docker volume rm pg-course-data   # delete everything
```

## Option 2: Install it natively

- **macOS**: [Postgres.app](https://postgresapp.com/) (drag to Applications and click *Initialize*), or Homebrew: `brew install postgresql@18`, then `brew services start postgresql@18`.
- **Windows**: the installer linked from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/), which includes `psql` and pgAdmin.
- **Linux**: your distribution's packages, or the official PostgreSQL repositories ([postgresql.org/download](https://www.postgresql.org/download/)). On Debian/Ubuntu: `sudo apt install postgresql`.

## psql: the command-line client

`psql` connects to a server and lets you type SQL. With Docker you can use the copy inside the container (as above). If you installed PostgreSQL natively, it's on your machine:

```bash
psql -h localhost -U postgres            # connect to the default "postgres" database
psql "postgresql://postgres:secret@localhost:5432/postgres"   # the same, as a URL
```

Type SQL and end every statement with `;`. Without a semicolon, psql waits for more input: the prompt changes from `postgres=#` to `postgres-#`. Commands starting with a **backslash** are **meta-commands**, interpreted by psql itself rather than sent to the server as SQL:

| command | what it does |
|---|---|
| `\?` | help for all meta-commands (`\h SELECT` gives help on SQL syntax) |
| `\l` | list databases |
| `\c bookstore` | connect to another database |
| `\dt` | list tables (`\dv` views, `\dm` materialized views, `\di` indexes, `\df` functions) |
| `\d books` | describe a table: columns, types, indexes, constraints, triggers |
| `\x` | toggle expanded display (one column per line, which is great for wide rows) |
| `\timing` | show how long each query takes |
| `\i file.sql` | run the SQL commands from a file |
| `\e` | edit the last query in your text editor |
| `\q` | quit |

## Load the course's bookstore database

The course's sample data is a plain SQL file in this project: **`datasets/bookstore.sql`**. Create a database and run the file into it:

```bash
# with Docker (run from the project folder)
docker exec -it pg-course createdb -U postgres bookstore
docker exec -i pg-course psql -U postgres -d bookstore < datasets/bookstore.sql

# with a native installation
createdb -h localhost -U postgres bookstore
psql -h localhost -U postgres -d bookstore -f datasets/bookstore.sql
```

Then connect and explore:

```sqlsyntax
\c bookstore
\dt
\d books
SELECT title, price FROM books ORDER BY price DESC LIMIT 5;
```

Every query from the course works there too. The `page_views` table from Module 5 isn't in the file because it's generated; to recreate it, run the `CREATE TABLE` / `INSERT … generate_series` script from `content/page-views.ts`.

## Using PostgreSQL from an application

Sooner or later you'll query Postgres from code. Every language has a driver, and they all connect with the same details, often written as one **connection string**:

```bash
postgresql://user:password@localhost:5432/bookstore
```

### The one rule: pass values as parameters

The most dangerous mistake is to build SQL by gluing user input into a string. Imagine a login form that does this:

```sqlsyntax
-- the app builds:  "SELECT * FROM customers WHERE email = '" + input + "'"
-- the user types:  x' OR '1'='1
SELECT * FROM customers WHERE email = 'x' OR '1'='1';   -- returns EVERY customer
```

The input closed the quote and added its own SQL. This is **SQL injection**, and it has caused countless data breaches. Even innocent input breaks such queries: an email like `o'brien@example.com` produces a syntax error.

The fix is to never put values into the SQL text. Write **placeholders**, and pass the values separately; the driver sends them to the server apart from the query, so they can never be read as SQL.

**Node.js** with [node-postgres](https://node-postgres.com/) (`npm install pg`) uses `$1`, `$2`, …:

```javascript
import pg from 'pg'
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const email = 'anna.nowak@example.com'   // e.g. from a form
const res = await pool.query(
  'SELECT first_name, last_name FROM customers WHERE email = $1',
  [email],
)
console.log(res.rows)
await pool.end()
```

**Python** with [psycopg](https://www.psycopg.org/psycopg3/) (`pip install "psycopg[binary]"`) uses `%s` — not to be confused with Python's own `%` formatting:

```python
import psycopg

email = "anna.nowak@example.com"   # e.g. from a form
with psycopg.connect("postgresql://postgres:secret@localhost:5432/bookstore") as conn:
    rows = conn.execute(
        "SELECT first_name, last_name FROM customers WHERE email = %s",
        (email,),
    ).fetchall()
    print(rows)
```

Two more habits for real applications:

- **Don't connect as `postgres`.** Create a role for the app with only the privileges it needs (see *Schemas, roles and privileges*). If the app is ever compromised, the damage stays limited.
- **Keep the connection string out of the code** — in an environment variable or a secrets manager — so the password doesn't end up in version control.

## Backups: pg_dump and pg_restore

`pg_dump` writes a database to a file: its tables, data, indexes, views and functions. It takes a consistent snapshot, so it's safe to run while the database is in use.

```bash
# a plain SQL file: readable, restored with psql
docker exec pg-course pg_dump -U postgres bookstore > bookstore-backup.sql

# the "custom" format: compressed, restored with pg_restore
docker exec pg-course pg_dump -U postgres -Fc bookstore > bookstore.dump

# restore the custom dump into a new, empty database
docker exec pg-course createdb -U postgres bookstore_copy
docker exec -i pg-course pg_restore -U postgres -d bookstore_copy < bookstore.dump
```

(Without Docker, drop the `docker exec …` prefix and add `-h localhost`.) `pg_dump` covers one database; roles are stored at the server level, so back them up with `pg_dumpall --globals-only`. And a backup you've never restored is only a hope — try a restore now and then.

## Graphical tools

If you prefer clicking to typing, connect a GUI client to `localhost`, port `5432`, user `postgres` and your password:

- **[pgAdmin](https://www.pgadmin.org/)**: the official, free PostgreSQL administration tool.
- **[DBeaver](https://dbeaver.io/)**: a free, general-purpose database tool.
- Your code editor may also have a PostgreSQL extension, e.g. for VS Code.

Even with a GUI, it pays to know `psql`: it's available on every server, and it's what most documentation and tutorials use.

## Key takeaways

- `docker run --name pg -e POSTGRES_PASSWORD=… -p 5432:5432 -v pg-data:/var/lib/postgresql -d postgres:18` gives you a server in seconds.
- `psql -h localhost -U postgres` connects; end SQL statements with `;`.
- Meta-commands: `\l` databases, `\c db` connect, `\dt` tables, `\d name` describe, `\x` expanded, `\timing`, `\i file`, `\q` quit.
- Load a SQL file with `psql -d db -f file.sql` (or `\i file.sql` inside psql).
- From code, always pass values as **parameters** (`$1` in node-postgres, `%s` in psycopg) — never glue them into the SQL string (SQL injection).
- Apps should connect with their own least-privilege role, with the connection string kept out of the code.
- Back up with `pg_dump` (`-Fc` for the custom format) and restore with `psql` or `pg_restore`; `pg_dumpall --globals-only` saves roles.
- GUI tools (pgAdmin, DBeaver) connect with host, port, user and password.

## Read more

- [Tutorial: Getting started](https://www.postgresql.org/docs/current/tutorial-start.html)
- [psql reference](https://www.postgresql.org/docs/current/app-psql.html)
- [pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html) and [pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html)
- [Backup and restore (chapter)](https://www.postgresql.org/docs/current/backup.html)
- [OWASP: SQL injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [The official Docker image](https://hub.docker.com/_/postgres)
- [Downloads for all platforms](https://www.postgresql.org/download/)
