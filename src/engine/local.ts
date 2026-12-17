// Engine that talks to PGlite directly. Used inside the web worker and by the test suite.
import { PGlite } from '@electric-sql/pglite'
import bookstoreSql from '../../datasets/bookstore.sql?raw'
import type { Dataset, Engine, ResultSet, RunOutcome, SqlError } from '../types'

/** Return every value as the text Postgres sends (same as psql shows) instead of JS objects. */
const RAW_PARSERS = new Proxy({}, { get: () => (v: string) => v, has: () => true })

export const DATASETS: Record<Dataset, string> = {
  bookstore: bookstoreSql,
  empty: '',
}

export class LocalEngine implements Engine {
  private templates = new Map<string, Promise<PGlite>>()
  private dbs = new Map<number, PGlite>()
  private nextId = 1

  private template(dataset: Dataset, setup = ''): Promise<PGlite> {
    const key = dataset + '\u0000' + setup
    let t = this.templates.get(key)
    if (!t) {
      t = (async () => {
        const db = await PGlite.create()
        const seed = DATASETS[dataset] + '\n' + setup
        if (seed.trim()) await db.exec(seed)
        return db
      })()
      this.templates.set(key, t)
      // a broken setup should not poison the cache forever
      t.catch(() => this.templates.delete(key))
    }
    return t
  }

  async open(dataset: Dataset, setup?: string): Promise<number> {
    const tpl = await this.template(dataset, setup)
    const db = (await tpl.clone()) as PGlite
    const id = this.nextId++
    this.dbs.set(id, db)
    return id
  }

  async run(handle: number, sql: string): Promise<RunOutcome> {
    const db = this.dbs.get(handle)
    if (!db) return { ok: false, error: { message: 'Database session expired — please run again.' }, notices: [] }
    const notices: string[] = []
    try {
      const res = await db.exec(sql, {
        rowMode: 'array',
        parsers: RAW_PARSERS,
        onNotice: (n) => notices.push(`${n.severity}: ${n.message}`),
      })
      const results: ResultSet[] = res.map((r) => ({
        columns: r.fields.map((f) => f.name),
        types: r.fields.map((f) => f.dataTypeID),
        rows: r.rows as unknown as (string | null)[][],
        affectedRows: r.affectedRows ?? 0,
      }))
      return { ok: true, results, notices }
    } catch (e) {
      return { ok: false, error: toSqlError(e), notices }
    }
  }

  async close(handle: number): Promise<void> {
    const db = this.dbs.get(handle)
    this.dbs.delete(handle)
    if (db) await db.close()
  }

  async dispose() {
    for (const h of [...this.dbs.keys()]) await this.close(h)
    for (const t of this.templates.values()) (await t.catch(() => null))?.close()
    this.templates.clear()
  }
}

function toSqlError(e: unknown): SqlError {
  const err = e as Record<string, unknown>
  const pos = err?.position != null ? Number(err.position) : undefined
  return {
    message: String(err?.message ?? e),
    code: err?.code ? String(err.code) : undefined,
    position: Number.isFinite(pos) ? pos : undefined,
    detail: err?.detail ? String(err.detail) : undefined,
    hint: err?.hint ? String(err.hint) : undefined,
  }
}
