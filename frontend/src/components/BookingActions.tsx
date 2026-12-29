import { useRef, useState } from 'react'
import { api, ApiError, errorMessage } from '../lib/api'
import { formatDay, formatTimeRange } from '../lib/format'
import { notify } from '../lib/notify'
import { useUser } from '../lib/session'
import type { Booking } from '../lib/types'
import { invalidate } from '../lib/useApi'
import { lengthError } from '../lib/validation'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import { Textarea } from './Input'

type Action = 'cancel' | 'approve' | 'reject' | 'complete'

const actions = {
  cancel: { button: 'Cancel booking', title: 'Cancel this booking?', confirm: 'Yes, cancel it', done: 'cancelled' },
  approve: { button: 'Approve', title: 'Approve this booking?', confirm: 'Approve booking', done: 'approved' },
  reject: { button: 'Reject', title: 'Reject this booking?', confirm: 'Reject booking', done: 'rejected' },
  complete: { button: 'Mark completed', title: 'Mark as completed?', confirm: 'Mark completed', done: 'completed' },
}

/** The actions that make sense for this booking. The server decides whether each one is allowed. */
export function BookingActions({ booking }: { booking: Booking }) {
  const user = useUser()
  const [now] = useState(() => new Date())
  const [open, setOpen] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const start = new Date(booking.startTime)

  const available: Action[] = []
  if (user.role === 'ADMIN') {
    if (booking.status === 'PENDING') available.push('approve', 'reject')
    if (booking.status === 'APPROVED' && new Date(booking.endTime) <= now) available.push('complete')
  } else if (booking.userId === user.id && (booking.status === 'PENDING' || (booking.status === 'APPROVED' && start > now))) {
    available.push('cancel')
  }

  function close() {
    setOpen(null)
    setReason('')
    setReasonError(undefined)
  }

  async function confirm(action: Action) {
    if (action === 'reject') {
      const error = lengthError(reason, 'a reason', 5, 500)
      setReasonError(error)
      if (error) return
    }
    if (sending.current) return
    sending.current = true
    setBusy(true)
    const base = user.role === 'ADMIN' ? '/api/admin/bookings' : '/api/bookings'
    try {
      await api(`${base}/${booking.id}/${action}`, { method: 'PATCH', body: action === 'reject' ? { reason: reason.trim() } : undefined })
      close()
      notify(`${booking.reference} ${actions[action].done}.`)
    } catch (error) {
      if (error instanceof ApiError && error.fields.reason) {
        setReasonError(error.fields.reason)
        return
      }
      close()
      notify(`${booking.reference}: ${errorMessage(error)}`, true)
    } finally {
      sending.current = false
      setBusy(false)
    }
    // Also after a refusal: it usually means the booking changed elsewhere.
    invalidate()
  }

  if (available.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {available.map((action) => (
        <Button key={action} variant={action === 'approve' ? 'primary' : 'secondary'} onClick={() => setOpen(action)}>
          {actions[action].button}
        </Button>
      ))}
      {open && (
        <ConfirmDialog title={actions[open].title} confirmLabel={actions[open].confirm} busy={busy} onConfirm={() => confirm(open)} onClose={close}>
          <p>
            {booking.reference}: {booking.resourceName} on {formatDay(start)}, {formatTimeRange(start, new Date(booking.endTime))}, for {booking.userName}.
          </p>
          {open === 'reject' && (
            <Textarea
              label="Reason for rejection"
              hint="The person who asked will see this."
              error={reasonError}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
            />
          )}
        </ConfirmDialog>
      )}
    </div>
  )
}
