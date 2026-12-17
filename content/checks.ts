// Reusable check queries for exercises that change the database (state checks).

/** Structure of a table, for state checks. */
export const columnsOf = (table: string) => ({
  label: `the columns of "${table}"`,
  sql: `SELECT column_name, data_type, is_nullable, is_identity, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = '${table}'
        ORDER BY ordinal_position`,
  ordered: true,
})

export const primaryKeyOf = (table: string) => ({
  label: `the primary key of "${table}"`,
  sql: `SELECT a.attname
        FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey)
        WHERE i.indrelid = '${table}'::regclass AND i.indisprimary
        ORDER BY a.attname`,
})

export const tablesList = {
  label: 'the list of tables',
  sql: `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`,
  ordered: true,
}

/** All constraints of a table (type + definition), e.g. CHECK (price >= 0). */
export const constraintsOf = (table: string) => ({
  label: `the constraints of "${table}"`,
  sql: `SELECT contype, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE conrelid = '${table}'::regclass
        ORDER BY contype, definition`,
  ordered: true,
})

/** Full table contents, sorted by all columns. */
export const contentsOf = (table: string, orderBy = '1') => ({
  label: `the rows of "${table}"`,
  sql: `SELECT * FROM ${table} ORDER BY ${orderBy}`,
  ordered: true,
})

const PROBE_FN = `CREATE OR REPLACE FUNCTION pg_temp.probe_sql(stmt text) RETURNS text LANGUAGE plpgsql AS $probe$
BEGIN
  EXECUTE stmt;
  RAISE EXCEPTION 'probe-ok';
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM = 'probe-ok' THEN RETURN 'ok'; END IF;
  RETURN SQLSTATE;
END
$probe$;`

/**
 * Behavioural check: runs each statement in isolation (always rolled back) and records
 * 'ok' or the SQLSTATE of the error. Two databases behave the same ⇔ same outcomes.
 * Great for constraints: it doesn't matter how the learner spelled the CHECK expression.
 */
export const probe = (label: string, statements: string[]) => ({
  label,
  sql:
    PROBE_FN +
    `\nSELECT s.ord, CASE pg_temp.probe_sql(s.stmt) WHEN 'ok' THEN 'accepted' WHEN '23514' THEN 'rejected (CHECK)' WHEN '23505' THEN 'rejected (UNIQUE)' WHEN '23502' THEN 'rejected (NOT NULL)' WHEN '23503' THEN 'rejected (FOREIGN KEY)' ELSE 'error' END AS outcome, s.stmt
FROM unnest(ARRAY[${statements.map((s) => `'${s.replace(/'/g, "''")}'`).join(', ')}]::text[]) WITH ORDINALITY AS s(stmt, ord)
ORDER BY s.ord`,
  ordered: true,
})
