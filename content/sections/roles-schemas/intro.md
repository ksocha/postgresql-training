So far you've worked as the all-powerful `postgres` user, with every table in one shared namespace. Real databases are used by several people and applications that should see and change different things. This section covers how PostgreSQL **organises** objects (schemas) and **who may do what** with them (roles and privileges).

## The big picture

```text
server (a "cluster")
├── roles: postgres, bookstore_app, analyst …   ← shared by all databases
├── database "bookstore"
│   ├── schema public               → books, orders, customers …
│   ├── schema reporting            → daily_sales …
│   ├── schema pg_catalog           → the system's own tables
│   └── schema information_schema   → standard views about the database
└── database "another_app" …
```

A server holds several **databases**, and a session connects to one of them at a time. Inside a database, **schemas** group tables, views and functions, a bit like folders. **Roles** — users and groups — live at the server level, so one role can have different rights in different databases.

## Schemas

Every table you've created so far landed in the schema **`public`**, which every new database has. You can create more:

```sql
CREATE SCHEMA reporting;

CREATE TABLE reporting.daily_sales (
  day     date PRIMARY KEY,
  revenue numeric(10,2) NOT NULL
);
INSERT INTO reporting.daily_sales VALUES ('2025-01-01', 120.50), ('2025-01-02', 98.00);

SELECT * FROM reporting.daily_sales;
```

`reporting.daily_sales` is a **qualified name**: schema, dot, table. Two schemas may contain tables with the same name — `public.orders` and `archive.orders` are two different tables.

Schemas are useful to separate parts of an application (`billing`, `inventory`), to keep reports or imported data apart from the main tables, and to grant a team rights on a whole group of tables at once.

### search_path: where unqualified names are found

When you write just `books`, Postgres looks for it in the schemas listed in the **`search_path`** setting, in order:

```sql
SHOW search_path;
```

On a standard server the default is `"$user", public`: first a schema with the same name as the current user (usually there is none, so it's skipped), then `public`. That's why `books` finds `public.books`. (The engine running in this browser is configured with just `public`, which is why the example shows that.) You can change the path for your session:

```sql
CREATE SCHEMA reporting;
CREATE TABLE reporting.daily_sales (day date PRIMARY KEY, revenue numeric(10,2));
INSERT INTO reporting.daily_sales VALUES ('2025-01-01', 120.50);

SET search_path TO reporting, public;

-- daily_sales is found in reporting; books is still found in public
SELECT day, revenue, (SELECT count(*) FROM books) AS books_in_shop
FROM daily_sales;
```

New tables without a schema name are created in the **first existing** schema of the path. In application code, qualified names (`reporting.daily_sales`) are clearer than relying on the path.

PostgreSQL's own tables live in `pg_catalog`, which is always searched, and the SQL-standard views in `information_schema` — that's where `information_schema.columns`, used in earlier sections, comes from.

## Roles: users and groups

PostgreSQL has one concept for "who": the **role**. A role that may log in is what other systems call a *user*. A role that can't log in is typically used as a *group* that collects privileges.

```sqlsyntax
CREATE ROLE analyst NOLOGIN;                     -- a group
CREATE ROLE maria LOGIN PASSWORD 'change-me';    -- a user
GRANT analyst TO maria;                          -- maria becomes a member of analyst
DROP ROLE maria;                                 -- remove a role
```

`CREATE USER maria` is a shortcut for `CREATE ROLE maria LOGIN`. Members **inherit** the privileges of their groups, so you grant rights to the group once, and then just add or remove people.

A **superuser** — like `postgres`, the role this course runs as — skips all permission checks. Use it for administration only, never as the account an application connects with.

## Privileges: GRANT and REVOKE

The role that creates an object is its **owner** and can do anything with it. Every other role starts with **no rights** on a table until it is granted some:

```sqlsyntax
GRANT privilege [, …] ON table [, …] TO role;
REVOKE privilege [, …] ON table [, …] FROM role;
```

The common table privileges are `SELECT`, `INSERT`, `UPDATE` and `DELETE` (`ALL` means all of them). Let's try it. **`SET ROLE`** makes the session act as another role — perfect for testing:

```sql
CREATE ROLE shop_reader NOLOGIN;
GRANT SELECT ON books, authors TO shop_reader;

SET ROLE shop_reader;      -- from now on, act as shop_reader
SELECT b.title, a.last_name
FROM books b JOIN authors a USING (author_id)
LIMIT 3;
```

```sql
-- fails on purpose: shop_reader may read books, but not customers
CREATE ROLE shop_reader NOLOGIN;
GRANT SELECT ON books TO shop_reader;

SET ROLE shop_reader;
SELECT email FROM customers;
```

`RESET ROLE` switches back to your own role. (In the sandbox, a `SET ROLE` lasts until you reset it.)

To check rights without switching, ask `has_table_privilege(role, table, privilege)`:

```sql
CREATE ROLE shop_reader NOLOGIN;
GRANT SELECT ON books TO shop_reader;

SELECT has_table_privilege('shop_reader', 'books', 'SELECT')  AS can_read_books,
       has_table_privilege('shop_reader', 'books', 'UPDATE')  AS can_update_books,
       has_table_privilege('shop_reader', 'orders', 'SELECT') AS can_read_orders;
```

### Finer and broader grants

**Columns.** A grant can list columns. The role can then use only those columns — even `SELECT *` fails:

```sql
CREATE ROLE support NOLOGIN;
GRANT SELECT (customer_id, first_name, last_name, city) ON customers TO support;

SET ROLE support;
SELECT first_name, last_name, city FROM customers LIMIT 3;   -- allowed: no email, no phone
```

`UPDATE (in_stock)` works the same way: the role may change that column and no other.

**All tables of a schema.** `GRANT SELECT ON ALL TABLES IN SCHEMA public TO analyst;` covers the tables that exist **now**. For tables created later, also run `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO analyst;`.

**Schemas themselves.** To use anything inside a schema other than `public`, a role also needs `GRANT USAGE ON SCHEMA reporting TO analyst;` — and `CREATE` on a schema to create tables in it.

**Views.** Granting access to a view instead of its table exposes only the rows and columns the view selects. You'll build views in Module 5.

## Putting it together: least privilege

A typical setup for one application:

```sqlsyntax
CREATE ROLE bookstore_app LOGIN PASSWORD '…';   -- what the application connects as
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bookstore_app;

CREATE ROLE analyst NOLOGIN;                    -- a read-only group for people
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analyst;
GRANT analyst TO maria, james;
```

The application can change data but can't drop tables; analysts can only read. If one of these accounts leaks, the damage is limited. This is the **principle of least privilege**: every role gets only the rights it actually needs.

## Key takeaways

- A server holds databases; a database holds schemas; schemas hold tables, views and functions. Roles are server-wide.
- Every database has a `public` schema. `CREATE SCHEMA name;` makes another; refer to its objects as `schema.table`.
- `search_path` (default `"$user", public`) decides where unqualified names are looked up and where new tables are created.
- A role with `LOGIN` is a user; one without is usually a group. `GRANT group TO user` makes a member, who inherits the group's privileges.
- Owners and superusers may do anything; others need `GRANT SELECT | INSERT | UPDATE | DELETE ON table TO role`. `REVOKE … FROM role` takes rights away.
- Column grants: `GRANT SELECT (col1, col2) ON t TO role`. Whole schema: `ON ALL TABLES IN SCHEMA s` (+ `ALTER DEFAULT PRIVILEGES` for future tables, + `USAGE` on non-public schemas).
- Test with `SET ROLE name` / `RESET ROLE`, or `has_table_privilege(role, table, privilege)`.
- Least privilege: applications and people get their own roles with only the rights they need; never connect an app as a superuser.

## Read more

- [Schemas](https://www.postgresql.org/docs/current/ddl-schemas.html)
- [Privileges](https://www.postgresql.org/docs/current/ddl-priv.html)
- [Database roles and role membership](https://www.postgresql.org/docs/current/user-manag.html)
- [GRANT](https://www.postgresql.org/docs/current/sql-grant.html) and [REVOKE](https://www.postgresql.org/docs/current/sql-revoke.html)
- [ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html)
