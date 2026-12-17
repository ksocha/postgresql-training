// Main-thread engine: forwards calls to the PGlite web worker and enforces a time limit.
import type { Dataset, Engine, RunOutcome } from '../types'

const RUN_TIMEOUT_MS = 8000

type Pending = { resolve: (v: any) => void; reject: (e: Error) => void }

export class WorkerEngine implements Engine {
  private worker!: Worker
  private pending = new Map<number, Pending>()
  private nextId = 1
  /** Bumped every time the worker is restarted; handles from older generations are dead. */
  private generation = 0
  private handleGen = new Map<number, number>()

  constructor() {
    this.spawn()
  }

  private spawn() {
    this.worker = new Worker(new URL('./sql.worker.ts', import.meta.url), { type: 'module' })
    this.worker.onmessage = (ev) => {
      const { id, result, error } = ev.data
      const p = this.pending.get(id)
      if (!p) return
      this.pending.delete(id)
      if (error) p.reject(new Error(error))
      else p.resolve(result)
    }
    this.generation++
  }

  private restart(reason: string) {
    this.worker.terminate()
    for (const p of this.pending.values()) p.reject(new Error(reason))
    this.pending.clear()
    this.handleGen.clear()
    this.spawn()
  }

  private call<T>(msg: Record<string, unknown>, timeoutMs?: number): Promise<T> {
    const id = this.nextId++
    return new Promise<T>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v) },
        reject: (e) => { clearTimeout(timer); reject(e) },
      })
      if (timeoutMs) {
        timer = setTimeout(() => {
          if (this.pending.has(id)) this.restart(`TIMEOUT`)
        }, timeoutMs)
      }
      this.worker.postMessage({ id, ...msg })
    })
  }

  async open(dataset: Dataset, setup?: string): Promise<number> {
    const h = await this.call<number>({ op: 'open', dataset, setup })
    this.handleGen.set(h, this.generation)
    return h
  }

  isAlive(handle: number) {
    return this.handleGen.get(handle) === this.generation
  }

  async run(handle: number, sql: string): Promise<RunOutcome> {
    if (!this.isAlive(handle)) {
      return { ok: false, error: { message: 'The database was reset. Please run your query again.', code: 'RESET' }, notices: [] }
    }
    try {
      return await this.call<RunOutcome>({ op: 'run', handle, sql }, RUN_TIMEOUT_MS)
    } catch (e) {
      const msg = (e as Error).message
      if (msg === 'TIMEOUT') {
        return {
          ok: false,
          error: {
            message: `Query stopped: it ran for more than ${RUN_TIMEOUT_MS / 1000} seconds.`,
            hint: 'Is there an endless loop, e.g. a recursive CTE without a stop condition, or a huge CROSS JOIN?',
            code: 'TIMEOUT',
          },
          notices: [],
        }
      }
      return { ok: false, error: { message: msg }, notices: [] }
    }
  }

  async close(handle: number): Promise<void> {
    if (!this.isAlive(handle)) return
    this.handleGen.delete(handle)
    await this.call({ op: 'close', handle }).catch(() => {})
  }
}

let shared: WorkerEngine | undefined
export function engine(): WorkerEngine {
  return (shared ??= new WorkerEngine())
}
