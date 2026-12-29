import { useState } from 'react'
import type { Booking } from '../data/sample'
import { formatDay, formatTimeRange } from '../lib/format'
import { notify } from '../lib/notify'
import { useUser } from '../lib/session'
import { approveBooking, cancelBooking, canCancel, canComplete, completeBooking, rejectBooking, useData } from '../lib/store'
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

/** The buttons this user may use on this booking, each behind a confirmation. */
export function BookingActions({ booking }: { booking: Booking }) {
  const user = useUser()
  const { resources } = useData()
  const [now] = useState(() => new Date())
  const [open, setOpen] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string>()

  const available: Action[] = []
  if (user.role === 'ADMIN') {
    if (booking.status === 'PENDING') available.push('approve', 'reject')
    if (canComplete(booking, now)) available.push('complete')
  } else if (booking.user.email === user.email && canCancel(booking, now)) {
    available.push('cancel')
  }

  function close() {
    setOpen(null)
    setReason('')
    setReasonError(undefined)
  }

  function confirm(action: Action) {
    if (action === 'reject') {
      const error = lengthError(reason, 'a reason', 5, 500)
      setReasonError(error)
      if (error) return
    }
    const run = {
      cancel: () => cancelBooking(booking.reference),
      approve: () => approveBooking(booking.reference, user),
      reject: () => rejectBooking(booking.reference, user, reason.trim()),
      complete: () => completeBooking(booking.reference),
    }[action]
    const failure = run()
    close()
    if (failure) notify(`${booking.reference}: ${failure}`, true)
    else notify(`${booking.reference} ${actions[action].done}.`)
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
        <ConfirmDialog title={actions[open].title} confirmLabel={actions[open].confirm} onConfirm={() => confirm(open)} onClose={close}>
          <p>
            {booking.reference}: {resources.find((resource) => resource.id === booking.resourceId)?.name} on{' '}
            {formatDay(booking.start)}, {formatTimeRange(booking.start, booking.end)}, for {booking.user.fullName}.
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
