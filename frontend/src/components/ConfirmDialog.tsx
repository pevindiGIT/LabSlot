import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  title: string
  confirmLabel: string
  busy?: boolean
  onConfirm: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}

/** Mount it to open it. Escape and the back button both call onClose. */
export function ConfirmDialog({ title, confirmLabel, busy = false, onConfirm, onClose, children }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onConfirm(event)
        }}
      >
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 space-y-3 text-sm text-muted">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Go back</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Working…' : confirmLabel}</Button>
        </div>
      </form>
    </dialog>
  )
}
