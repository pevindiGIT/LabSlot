import { useState } from 'react'
import { api } from '../lib/api'
import { toDateValue } from '../lib/format'
import { notify } from '../lib/notify'
import type { Entry } from '../lib/schedule'
import type { Booking } from '../lib/types'
import { invalidate } from '../lib/useApi'
import { failureFrom, useForm } from '../lib/useForm'
import { bookingErrors, lengthError, toDate } from '../lib/validation'
import { Button } from './Button'
import { Input, Textarea } from './Input'

interface BookingFormProps {
  resourceId: string
  date: string
  /** Keeps the availability view on the day being booked. */
  onDateChange: (date: string) => void
  /** That day's occupancy, for a warning before sending. The server makes the decision. */
  entries: Entry[]
}

export function BookingForm({ resourceId, date, onDateChange, entries }: BookingFormProps) {
  const [today] = useState(() => toDateValue(new Date()))
  const { values, field, onSubmit, tried, pending, failure, fieldErrors } = useForm(
    { from: '', to: '', purpose: '' },
    (form) => ({ ...bookingErrors({ ...form, date }), purpose: lengthError(form.purpose, 'the purpose', 5, 500) }),
    async (form) => {
      try {
        const booking = await api<Booking>('/api/bookings', {
          method: 'POST',
          body: {
            resourceId,
            startTime: toDate(date, form.from).toISOString(),
            endTime: toDate(date, form.to).toISOString(),
            purpose: form.purpose.trim(),
          },
        })
        notify(`${booking.reference} requested. It is waiting for approval.`)
        invalidate()
        window.location.hash = `#/bookings/${booking.id}`
      } catch (error) {
        // A conflict or a deactivation: refresh what is on screen.
        invalidate()
        return failureFrom<typeof form>(error, ['from', 'to', 'purpose'], {
          startTime: 'from',
          endTime: 'to',
          endAfterStart: 'to',
          endWithinRange: 'to',
        })
      }
    },
  )
  const clash =
    date && values.from && values.to > values.from
      ? entries.some((entry) => entry.kind !== 'pending' && entry.start < toDate(date, values.to) && entry.end > toDate(date, values.from))
      : false
  // Shown once submitting has been tried, like the other fields.
  const dateError = tried ? bookingErrors({ ...values, date }).date : undefined
  const problem = failure ?? (clash ? 'The resource is already booked for this time.' : undefined)

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {/* The date is shared with the availability view, so the parent holds it. */}
      <Input label="Booking date" type="date" name="date" min={today} value={date} error={dateError} onChange={(event) => onDateChange(event.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Start time" type="time" {...field('from')} />
        <Input label="End time" type="time" {...field('to')} />
      </div>
      <Textarea label="Purpose" hint="5 to 500 characters." {...field('purpose')} />
      {(problem || fieldErrors) && (
        <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{problem ?? 'The server rejected these details.'}</p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? 'Sending request…' : 'Request booking'}</Button>
    </form>
  )
}
