// Web worker hosting PGlite, so a runaway query can't freeze the page:
// the main thread terminates this worker if a query takes too long.
import { LocalEngine } from './local'

const engine = new LocalEngine()

type Req =
  | { id: number; op: 'open'; dataset: 'bookstore' | 'empty'; setup?: string }
  | { id: number; op: 'run'; handle: number; sql: string }
  | { id: number; op: 'close'; handle: number }

self.onmessage = async (ev: MessageEvent<Req>) => {
  const req = ev.data
  try {
    let result: unknown
    if (req.op === 'open') result = await engine.open(req.dataset, req.setup)
    else if (req.op === 'run') result = await engine.run(req.handle, req.sql)
    else result = await engine.close(req.handle)
    self.postMessage({ id: req.id, result })
  } catch (e) {
    self.postMessage({ id: req.id, error: String((e as Error)?.message ?? e) })
  }
}
