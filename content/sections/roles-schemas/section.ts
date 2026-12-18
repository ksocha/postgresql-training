import type { SectionDef } from '../../../src/types'
import { columnPrivilegesOf, privilegesOf, rolesInfo, tablesList } from '../../checks'

const INVENTORY = `CREATE SCHEMA inventory;
CREATE TABLE inventory.stock_counts (
  book_id    integer PRIMARY KEY REFERENCES books,
  counted    integer NOT NULL,
  counted_on date NOT NULL
);
INSERT INTO inventory.stock_counts VALUES
  (1, 12, '2025-04-01'), (2, 3, '2025-04-01'), (3, 0, '2025-04-02'), (4, 7, '2025-04-02'), (5, 4, '2025-04-03');`

export default {
  title: 'Schemas, roles and privileges',
  summary: 'Organise tables into schemas, find them via search_path, and control who may read or change them.',
  quiz: [
    {
      id: 'roles-q-search-path',
      question: 'On a standard PostgreSQL server, what does `SHOW search_path;` return in a freshly created database?',
      options: [
        { text: '`public`', why: 'Close, but the default path has one more entry in front of `public`.' },
        { text: '`"$user", public`', correct: true, why: 'Right — first a schema named after the current user (skipped if it doesn’t exist), then `public`.' },
        { text: '`pg_catalog, public`', why: '`pg_catalog` is always searched, but it isn’t listed in the default setting.' },
      ],
    },
    {
      id: 'roles-q-new-role',
      question: 'An admin runs `CREATE ROLE analyst LOGIN;` and nothing else. Analyst connects and runs `SELECT * FROM books;`. What happens?',
      options: [
        { text: 'It works: any role that can log in may read tables.', why: 'Logging in and reading a table are separate rights. Tables start with no privileges for other roles.' },
        { text: 'It works, because `books` is in the `public` schema.', why: '`public` lets every role *look up* objects in it, but reading a table still needs `SELECT` on that table.' },
        { text: 'It fails with *permission denied for table books* until someone grants `SELECT`.', correct: true, why: 'Correct — only the owner (and superusers) can use a table until privileges are granted.' },
      ],
    },
    {
      id: 'roles-q-user-vs-role',
      question: 'What is the difference between a *user* and a *role* in PostgreSQL?',
      options: [
        { text: 'A user is simply a role that has the `LOGIN` attribute.', correct: true, why: 'Exactly — PostgreSQL only has roles. `CREATE USER` is `CREATE ROLE … LOGIN`.' },
        { text: 'Users belong to one database; roles belong to the whole server.', why: 'Both are the same kind of object, and all roles are server-wide.' },
        { text: 'Only users can be granted privileges on tables.', why: 'Any role can receive privileges — granting them to a group role is the recommended way.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'schema-archive',
      title: 'An archive schema',
      prompt:
        'Old orders should move to their own schema. Create a schema **`archive`** and, inside it, a table **`orders_2024`** containing **all orders from 2024** with all the columns of `orders`.\n\nTip: `CREATE TABLE name AS SELECT …` creates a table from the result of a query.',
      hints: ['First `CREATE SCHEMA archive;`', "`CREATE TABLE archive.orders_2024 AS SELECT * FROM orders WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01';`"],
      solution:
        "CREATE SCHEMA archive;\n\nCREATE TABLE archive.orders_2024 AS\nSELECT * FROM orders\nWHERE order_date >= '2024-01-01' AND order_date < '2025-01-01';",
      wrong: [
        "CREATE TABLE orders_2024 AS SELECT * FROM orders WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01';",
        'CREATE SCHEMA archive;\nCREATE TABLE archive.orders_2024 AS SELECT * FROM orders;',
      ],
      check: {
        kind: 'state',
        queries: [
          { label: 'the schema "archive"', sql: "SELECT nspname FROM pg_namespace WHERE nspname = 'archive'" },
          { label: 'the rows of archive.orders_2024', sql: 'SELECT order_id, customer_id, order_date, status FROM archive.orders_2024 ORDER BY order_id', ordered: true },
          tablesList,
        ],
      },
      explanation: 'The table list of `public` is unchanged: the new table lives only in `archive`. A real archiving job would then delete those rows from `public.orders` in the same transaction.',
    },
    {
      id: 'schema-fix-search-path',
      title: 'Where is that table?',
      variant: 'fix',
      setup: INVENTORY,
      prompt:
        'The warehouse team keeps its stock counts in the table `stock_counts` in the schema **`inventory`**. This query should list the books (`book_id`, `counted`) with **fewer than 5** copies counted, but it fails with *relation "stock_counts" does not exist*. Fix it.',
      starter: 'SELECT book_id, counted\nFROM stock_counts\nWHERE counted < 5;',
      hints: ['The table isn’t in any schema on the `search_path`.', 'Qualify the name: `FROM inventory.stock_counts`.'],
      solution: 'SELECT book_id, counted\nFROM inventory.stock_counts\nWHERE counted < 5;',
      check: { kind: 'result' },
      explanation: '`SET search_path TO inventory, public;` before the query works too, but a qualified name is clearer and doesn’t depend on session settings.',
    },
    {
      id: 'roles-reporter',
      title: 'A read-only reporter',
      prompt:
        'Create a role **`reporter`** that **cannot log in** and may **read** the tables `books`, `authors` and `genres` — nothing else: no other tables, and no changes.',
      hints: ['`CREATE ROLE reporter NOLOGIN;` (`NOLOGIN` is also the default).', 'One GRANT can list several tables: `GRANT SELECT ON books, authors, genres TO reporter;`'],
      solution: 'CREATE ROLE reporter NOLOGIN;\nGRANT SELECT ON books, authors, genres TO reporter;',
      wrong: [
        'CREATE ROLE reporter LOGIN;\nGRANT SELECT ON books, authors, genres TO reporter;',
        'CREATE ROLE reporter NOLOGIN;\nGRANT SELECT ON ALL TABLES IN SCHEMA public TO reporter;',
        'CREATE ROLE reporter NOLOGIN;\nGRANT ALL ON books, authors, genres TO reporter;',
      ],
      check: { kind: 'state', queries: [rolesInfo('reporter'), privilegesOf('reporter')] },
      explanation: 'A role without `LOGIN` can’t connect by itself — it’s meant to be granted to people or apps, who then inherit its read access.',
    },
    {
      id: 'roles-support-columns',
      title: 'Only some columns',
      prompt:
        'The support team may look customers up, but must not see their phone numbers, cities or other details. Create a role **`support`** (no login) that can read **only** the columns `customer_id`, `first_name`, `last_name` and `email` of `customers`, and nothing else in the database.',
      hints: ['List the columns in the GRANT: `GRANT SELECT (col1, col2, …) ON customers TO support;`'],
      solution: 'CREATE ROLE support NOLOGIN;\nGRANT SELECT (customer_id, first_name, last_name, email) ON customers TO support;',
      wrong: [
        'CREATE ROLE support NOLOGIN;\nGRANT SELECT ON customers TO support;',
        'CREATE ROLE support NOLOGIN;\nGRANT SELECT (customer_id, first_name, last_name, email, phone) ON customers TO support;',
      ],
      check: { kind: 'state', queries: [rolesInfo('support'), columnPrivilegesOf('support', 'customers', 'SELECT'), privilegesOf('support')] },
      explanation: 'As `support`, `SELECT first_name, email FROM customers` works, while `SELECT *` or `SELECT phone` fail with *permission denied*.',
    },
    {
      id: 'roles-staff-group',
      title: 'A group and a member',
      prompt:
        'Create a **group role `staff`** (no login) that may **read and insert** rows in `orders` and `order_items`. Then create a role **`maria`** that **can log in** and is a **member of `staff`**. Don’t grant any table privileges to `maria` directly — she should get them through the group.',
      hints: [
        '`CREATE ROLE staff NOLOGIN;` then `GRANT SELECT, INSERT ON orders, order_items TO staff;`',
        '`CREATE ROLE maria LOGIN;` then `GRANT staff TO maria;`',
      ],
      solution:
        'CREATE ROLE staff NOLOGIN;\nGRANT SELECT, INSERT ON orders, order_items TO staff;\n\nCREATE ROLE maria LOGIN;\nGRANT staff TO maria;',
      wrong: [
        'CREATE ROLE staff NOLOGIN;\nGRANT SELECT, INSERT ON orders, order_items TO staff;\nCREATE ROLE maria LOGIN;\nGRANT SELECT, INSERT ON orders, order_items TO maria;',
        'CREATE ROLE staff NOLOGIN;\nGRANT SELECT, INSERT ON orders, order_items TO staff;\nCREATE ROLE maria NOLOGIN;\nGRANT staff TO maria;',
        'CREATE ROLE staff NOLOGIN;\nGRANT SELECT, INSERT, UPDATE ON orders, order_items TO staff;\nCREATE ROLE maria LOGIN;\nGRANT staff TO maria;',
      ],
      check: {
        kind: 'state',
        queries: [
          rolesInfo('staff', 'maria'),
          { label: 'whether maria is a member of staff', sql: "RESET ROLE;\nSELECT pg_has_role('maria', 'staff', 'MEMBER') AS maria_in_staff" },
          {
            label: 'privileges granted to maria directly',
            sql: "RESET ROLE;\nSELECT count(*) AS direct_grants\nFROM pg_class c, aclexplode(c.relacl) a\nWHERE a.grantee = 'maria'::regrole",
          },
          privilegesOf('staff'),
          privilegesOf('maria'),
        ],
      },
      explanation: 'When James joins, one `GRANT staff TO james;` gives him the same rights — and changing the group’s privileges updates every member at once.',
    },
    {
      id: 'roles-fix-clerk',
      title: 'Permission denied',
      variant: 'fix',
      prompt:
        'A clerk must be able to reduce `in_stock` when a book is sold, but this script fails with *permission denied for table books*. Add the **smallest** privilege that makes it work: the clerk must still **not** be able to change any other column (like `price`).',
      starter:
        'CREATE ROLE clerk NOLOGIN;\nGRANT SELECT ON books TO clerk;\n\nSET ROLE clerk;\nUPDATE books SET in_stock = in_stock - 1 WHERE book_id = 1;\nRESET ROLE;',
      hints: ['The clerk can read `books`, but an UPDATE needs the `UPDATE` privilege.', 'Limit it to one column: `GRANT UPDATE (in_stock) ON books TO clerk;` — before `SET ROLE`.'],
      solution:
        'CREATE ROLE clerk NOLOGIN;\nGRANT SELECT ON books TO clerk;\nGRANT UPDATE (in_stock) ON books TO clerk;\n\nSET ROLE clerk;\nUPDATE books SET in_stock = in_stock - 1 WHERE book_id = 1;\nRESET ROLE;',
      wrong: [
        'CREATE ROLE clerk NOLOGIN;\nGRANT SELECT ON books TO clerk;\nGRANT UPDATE ON books TO clerk;\n\nSET ROLE clerk;\nUPDATE books SET in_stock = in_stock - 1 WHERE book_id = 1;\nRESET ROLE;',
      ],
      check: {
        kind: 'state',
        queries: [
          { label: 'the stock of book 1', sql: 'RESET ROLE;\nSELECT book_id, in_stock FROM books WHERE book_id = 1' },
          columnPrivilegesOf('clerk', 'books', 'UPDATE'),
        ],
      },
      explanation: 'The `GRANT` must run as a role that may grant it (here: the owner, before `SET ROLE`). As `clerk`, `UPDATE books SET price = 0` would still fail.',
    },
  ],
} satisfies SectionDef
