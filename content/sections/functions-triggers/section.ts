import type { SectionDef } from '../../../src/types'
import { probe } from '../../checks'

const PRICE_LOG = `CREATE TABLE price_log (
  book_id    integer,
  old_price  numeric(6,2),
  new_price  numeric(6,2),
  changed_at timestamptz DEFAULT now()
);`

/** Exercise a trigger with a few updates, then show the log (deterministic columns only). */
const PRICE_LOG_CHECK = {
  label: 'price_log after some test updates (prices of books 1 and 2 raised, stock of book 3 changed)',
  sql: `UPDATE books SET price = price + 1 WHERE book_id IN (1, 2);
UPDATE books SET in_stock = in_stock + 5 WHERE book_id = 3;
SELECT book_id, old_price, new_price FROM price_log ORDER BY book_id, new_price`,
  ordered: true,
}

const NORMALIZE_STARTER = `CREATE FUNCTION normalize_country() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.country := initcap(trim(NEW.country));
END
$$;

CREATE TRIGGER customers_normalize_country
BEFORE INSERT ON customers
FOR EACH ROW
EXECUTE FUNCTION normalize_country();

-- test it
INSERT INTO customers (first_name, last_name, email, country)
VALUES ('Jan', 'Berg', 'jan.berg@example.no', '  NORWAY ');`

export default {
  title: 'Functions and triggers',
  summary: 'Store logic in the database: SQL and PL/pgSQL functions, and triggers that react to INSERT/UPDATE/DELETE.',
  quiz: [
    {
      id: 'fn-q1',
      question: 'What does the last statement return?',
      code: 'CREATE FUNCTION double_it(x integer) RETURNS integer\nLANGUAGE sql\nRETURN x * 2;\n\nSELECT double_it(double_it(5));',
      runCode: true,
      verify: { value: '20' },
      options: [
        { text: '`10`', why: 'The function is applied twice: `double_it(5)` = 10, then `double_it(10)` = 20.' },
        { text: '`20`', correct: true, why: 'Yes. A user-defined function can be nested and used anywhere an expression is allowed.' },
        { text: 'An error: functions can’t be nested.', why: 'They can, just like built-in functions.' },
      ],
    },
    {
      id: 'fn-q2',
      question: 'You want a trigger to **change a value** in the row before it is stored (e.g. lowercase an email). Which kind do you need?',
      options: [
        { text: '`BEFORE INSERT … FOR EACH ROW`, modifying `NEW` and returning it', correct: true, why: 'Right: only BEFORE row triggers can change the row that gets written.' },
        { text: '`AFTER INSERT … FOR EACH ROW`, modifying `NEW`', why: 'In an AFTER trigger the row is already stored; changes to NEW have no effect.' },
        { text: '`AFTER INSERT … FOR EACH STATEMENT`', why: 'Statement-level triggers have no NEW row at all.' },
      ],
    },
    {
      id: 'fn-q3',
      question: 'In a row-level trigger fired by a `DELETE`, which record holds the row being deleted?',
      options: [
        { text: '`NEW`', why: 'There is no new row for a DELETE.' },
        { text: '`OLD`', correct: true, why: 'Correct. OLD is available in UPDATE and DELETE triggers, NEW in INSERT and UPDATE triggers.' },
        { text: '`TG_OP`', why: '`TG_OP` is a text value naming the operation (`\'DELETE\'`), not the row.' },
      ],
    },
  ],
  exercises: [
    {
      id: 'fn-author-name',
      title: 'A name function',
      prompt:
        'Create a function **`author_name(a_id integer)`** that returns (as `text`) the full name of the author with that id, as first name, space, last name (e.g. `Jane Austen`).',
      hints: [
        "The body is a query: `SELECT first_name || ' ' || last_name FROM authors WHERE author_id = a_id`.",
        "`CREATE FUNCTION author_name(a_id integer) RETURNS text LANGUAGE sql AS $$ … $$;`",
      ],
      solution:
        "CREATE FUNCTION author_name(a_id integer) RETURNS text\nLANGUAGE sql\nAS $$\n  SELECT first_name || ' ' || last_name\n  FROM authors\n  WHERE author_id = a_id\n$$;",
      wrong: [
        "CREATE FUNCTION author_name(a_id integer) RETURNS text LANGUAGE sql AS $$ SELECT last_name || ' ' || first_name FROM authors WHERE author_id = a_id $$;",
        "CREATE FUNCTION author_name(a_id integer) RETURNS text LANGUAGE sql AS $$ SELECT first_name || last_name FROM authors WHERE author_id = a_id $$;",
      ],
      check: {
        kind: 'state',
        queries: [{ label: 'author_name() for every author', sql: 'SELECT author_id, author_name(author_id) FROM authors ORDER BY author_id', ordered: true }],
      },
    },
    {
      id: 'fn-default-param',
      title: 'Gross price with a default rate',
      prompt:
        'Create **`gross_price(net numeric, vat_rate numeric DEFAULT 0.23)`** that returns `net * (1 + vat_rate)` rounded to 2 decimals. Callers should be able to omit the rate: `gross_price(10)` → `12.30`, `gross_price(10, 0.05)` → `10.50`.',
      hints: ['Declare the default right in the parameter list.', '`… LANGUAGE sql RETURN round(net * (1 + vat_rate), 2);`'],
      solution: 'CREATE FUNCTION gross_price(net numeric, vat_rate numeric DEFAULT 0.23)\nRETURNS numeric\nLANGUAGE sql\nRETURN round(net * (1 + vat_rate), 2);',
      wrong: [
        'CREATE FUNCTION gross_price(net numeric, vat_rate numeric DEFAULT 0.23) RETURNS numeric LANGUAGE sql RETURN net * (1 + vat_rate);',
        'CREATE FUNCTION gross_price(net numeric, vat_rate numeric DEFAULT 0.2) RETURNS numeric LANGUAGE sql RETURN round(net * (1 + vat_rate), 2);',
      ],
      check: {
        kind: 'state',
        queries: [
          {
            label: 'some calls of gross_price()',
            sql: 'SELECT gross_price(10) AS a, gross_price(10, 0.05) AS b, gross_price(9.99) AS c, gross_price(19.99, 0.08) AS d',
          },
        ],
      },
    },
    {
      id: 'fn-returns-table',
      title: 'A parameterised list',
      prompt:
        'Create **`cheaper_than(max_price numeric)`** returning a table **`(title text, price numeric)`** with all books cheaper than `max_price`. Usage: `SELECT * FROM cheaper_than(10);`',
      hints: [
        '`RETURNS TABLE (title text, price numeric)`',
        'A SQL body: `SELECT b.title, b.price FROM books b WHERE b.price < max_price`.',
      ],
      solution:
        'CREATE FUNCTION cheaper_than(max_price numeric)\nRETURNS TABLE (title text, price numeric)\nLANGUAGE sql\nAS $$\n  SELECT b.title, b.price\n  FROM books b\n  WHERE b.price < max_price\n$$;',
      wrong: [
        'CREATE FUNCTION cheaper_than(max_price numeric) RETURNS TABLE (title text, price numeric) LANGUAGE sql AS $$ SELECT b.title, b.price FROM books b WHERE b.price <= max_price $$;',
      ],
      check: {
        kind: 'state',
        queries: [
          { label: 'SELECT * FROM cheaper_than(10)', sql: 'SELECT * FROM cheaper_than(10) ORDER BY title', ordered: true },
          { label: 'SELECT * FROM cheaper_than(9.99)', sql: 'SELECT * FROM cheaper_than(9.99) ORDER BY title', ordered: true },
        ],
      },
    },
    {
      id: 'fn-plpgsql-check',
      title: 'Validate with PL/pgSQL',
      prompt:
        'Create a PL/pgSQL function **`restock(b_id integer, qty integer)`** returning `integer` that:\n\n- raises an exception if `qty` is not positive (`qty <= 0`),\n- otherwise adds `qty` to `in_stock` of that book and returns the **new** `in_stock`.',
      hints: [
        '`IF qty <= 0 THEN RAISE EXCEPTION \'Quantity must be positive, got %\', qty; END IF;`',
        'Use `UPDATE … RETURNING in_stock INTO new_stock;` then `RETURN new_stock;` (declare `new_stock integer;`).',
      ],
      solution:
        "CREATE FUNCTION restock(b_id integer, qty integer) RETURNS integer\nLANGUAGE plpgsql\nAS $$\nDECLARE\n  new_stock integer;\nBEGIN\n  IF qty <= 0 THEN\n    RAISE EXCEPTION 'Quantity must be positive, got %', qty;\n  END IF;\n  UPDATE books SET in_stock = in_stock + qty\n  WHERE book_id = b_id\n  RETURNING in_stock INTO new_stock;\n  RETURN new_stock;\nEND\n$$;",
      wrong: [
        'CREATE FUNCTION restock(b_id integer, qty integer) RETURNS integer LANGUAGE plpgsql AS $$ DECLARE new_stock integer; BEGIN UPDATE books SET in_stock = in_stock + qty WHERE book_id = b_id RETURNING in_stock INTO new_stock; RETURN new_stock; END $$;',
        "CREATE FUNCTION restock(b_id integer, qty integer) RETURNS integer LANGUAGE plpgsql AS $$ BEGIN IF qty <= 0 THEN RAISE EXCEPTION 'bad'; END IF; UPDATE books SET in_stock = in_stock + qty WHERE book_id = b_id; RETURN qty; END $$;",
      ],
      check: {
        kind: 'state',
        queries: [
          { label: 'restock(1, 5): book 1 has 25 copies', sql: 'SELECT restock(1, 5) AS new_stock' },
          probe('calls with invalid quantities', ['SELECT restock(1, 0)', 'SELECT restock(1, -2)', 'SELECT restock(1, 1)']),
        ],
      },
    },
    {
      id: 'trg-price-log',
      title: 'An audit trigger',
      setup: PRICE_LOG,
      prompt:
        'The table `price_log (book_id, old_price, new_price, changed_at)` exists. Create a trigger function and an **AFTER UPDATE** trigger on `books` so that **whenever a book’s price changes**, a row with the book id, the old and the new price is added to `price_log`. Updates that don’t change the price must **not** be logged (`changed_at` fills itself).',
      hints: [
        'Trigger function: `RETURNS trigger LANGUAGE plpgsql`. Inside, compare `NEW.price` with `OLD.price`, then `INSERT INTO price_log (book_id, old_price, new_price) VALUES (NEW.book_id, OLD.price, NEW.price);`. Finish with `RETURN NULL;`.',
        '`CREATE TRIGGER books_price_log AFTER UPDATE ON books FOR EACH ROW EXECUTE FUNCTION log_price_change();`',
      ],
      solution:
        'CREATE FUNCTION log_price_change() RETURNS trigger\nLANGUAGE plpgsql\nAS $$\nBEGIN\n  IF NEW.price IS DISTINCT FROM OLD.price THEN\n    INSERT INTO price_log (book_id, old_price, new_price)\n    VALUES (NEW.book_id, OLD.price, NEW.price);\n  END IF;\n  RETURN NULL;\nEND\n$$;\n\nCREATE TRIGGER books_price_log\nAFTER UPDATE ON books\nFOR EACH ROW\nEXECUTE FUNCTION log_price_change();',
      wrong: [
        'CREATE FUNCTION log_price_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO price_log (book_id, old_price, new_price) VALUES (NEW.book_id, OLD.price, NEW.price); RETURN NULL; END $$; CREATE TRIGGER books_price_log AFTER UPDATE ON books FOR EACH ROW EXECUTE FUNCTION log_price_change();',
        'CREATE FUNCTION log_price_change() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.price IS DISTINCT FROM OLD.price THEN INSERT INTO price_log (book_id, old_price, new_price) VALUES (NEW.book_id, NEW.price, OLD.price); END IF; RETURN NULL; END $$; CREATE TRIGGER books_price_log AFTER UPDATE ON books FOR EACH ROW EXECUTE FUNCTION log_price_change();',
      ],
      check: { kind: 'state', queries: [PRICE_LOG_CHECK] },
      explanation: '`CREATE TRIGGER … AFTER UPDATE OF price ON books … WHEN (OLD.price IS DISTINCT FROM NEW.price)` is an alternative that filters before the function is even called.',
    },
    {
      id: 'trg-fix-return',
      title: 'The silent trigger',
      variant: 'fix',
      prompt:
        'This BEFORE trigger should tidy up country names (`\'  NORWAY \'` → `\'Norway\'`) on insert, but the test INSERT at the end fails. Fix the trigger function so the customer is inserted with the cleaned-up country.',
      starter: NORMALIZE_STARTER,
      hints: [
        'Read the error: the function reaches its end without returning anything.',
        'A BEFORE row trigger must return the row to store: add `RETURN NEW;` after the assignment.',
      ],
      solution: NORMALIZE_STARTER.replace('initcap(trim(NEW.country));', 'initcap(trim(NEW.country));\n  RETURN NEW;'),
      wrong: [
        NORMALIZE_STARTER.replace('initcap(trim(NEW.country));', 'initcap(trim(NEW.country));\n  RETURN NULL;'),
        NORMALIZE_STARTER.replace('initcap(trim(NEW.country));', 'initcap(trim(NEW.country));\n  RETURN OLD;'),
      ],
      check: {
        kind: 'state',
        queries: [{ label: 'the customers (last 3)', sql: 'SELECT first_name, last_name, country FROM customers ORDER BY customer_id DESC LIMIT 3', ordered: true }],
      },
      explanation: 'Returning `NULL` from a BEFORE trigger is allowed but means "skip this row": the INSERT silently does nothing. `OLD` is NULL in an INSERT trigger, so it skips the row too.',
    },
  ],
} satisfies SectionDef
