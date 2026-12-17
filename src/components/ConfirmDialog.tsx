// A promise-based confirmation dialog: `if (await confirm({...})) …`
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from './ui'

interface ConfirmOptions {
  title: string
  message?: ReactNode
  confirmLabel?: string
  danger?: boolean
}

type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>

const Ctx = createContext<ConfirmFn>(async () => false)

export const useConfirm = () => useContext(Ctx)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  const confirm = useCallback<ConfirmFn>((o) => new Promise((resolve) => setState({ ...o, resolve })), [])

  useEffect(() => {
    if (state && !dialog.current?.open) dialog.current?.showModal()
  }, [state])

  const close = (v: boolean) => {
    state?.resolve(v)
    dialog.current?.close()
    setState(null)
  }

  return (
    <Ctx.Provider value={confirm}>
      {children}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault()
          close(false)
        }}
        onClick={(e) => e.target === dialog.current && close(false)}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-zinc-800 shadow-2xl ring-1 ring-zinc-200 backdrop:bg-zinc-950/40 backdrop:backdrop-blur-[2px] dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-800"
      >
        {state && (
          <div className="p-6">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{state.title}</h2>
            {state.message && <div className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{state.message}</div>}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                autoFocus
                className={state.danger ? 'bg-rose-600! hover:bg-rose-500! dark:bg-rose-500!' : undefined}
                onClick={() => close(true)}
              >
                {state.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  )
}
