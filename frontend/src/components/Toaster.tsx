import { useEffect } from 'react'
import { X } from 'lucide-react'
import { noticeStore } from '../lib/notify'
import { Button } from './Button'

export function Toaster() {
  const notice = noticeStore.use()

  // Successes fade; failures stay until dismissed, so they are not missed.
  useEffect(() => {
    if (!notice || notice.failed) return
    const timer = setTimeout(() => noticeStore.set(null), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  // The live region stays mounted so that new messages are announced.
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-4">
      {notice && (
        <div className={`pointer-events-auto flex max-w-lg items-center gap-3 rounded-lg border bg-surface py-2 pr-2 pl-4 shadow-lg ${notice.failed ? 'border-bad text-bad' : 'border-ok'}`}>
          <p className="text-sm font-medium">{notice.message}</p>
          <Button variant="ghost" className="px-2.5" onClick={() => noticeStore.set(null)} aria-label="Dismiss message">
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
