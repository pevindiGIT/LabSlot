import { useState } from 'react'
import { toDateValue } from '../lib/format'
import { notify } from '../lib/notify'
import { useUser } from '../lib/session'
import { CONFLICT, createBooking, findConflict, useData } from '../lib/store'
import { useForm } from '../lib/useForm'
import { bookingErrors, lengthError, toDate } from '../lib/validation'
import { Button } from './Button'
import { Input, Textarea } from './Input'

interface BookingFormProps {
  resourceId: string
  date: string
  /** Keeps the availability view on the day being booked. */
  onDateChange: (date: string) => void
}

export function BookingForm({ resourceId, date, onDateChange }: BookingFormProps) {
  const user = useUser()
  const { bookings } = useData()
  const [today] = useState(() => toDateValue(new Date()))
  const { values, field, onSubmit, tried, pending, failure } = useForm(
    { from: '', to: '', purpose: '' },
    (form) => ({ ...bookingErrors({ ...form, date }), purpose: lengthError(form.purpose, 'the purpose', 5, 500) }),
    (form) => {
      const result = createBooking(user, {
        resourceId,
        start: toDate(date, form.from),
        end: toDate(date, form.to),
        purpose: form.purpose.trim(),
      })
      if ('error' in result) return result.error
      notify(`${result.booking.reference} requested. It is waiting for approval.`)
      window.location.hash = `#/bookings/${result.booking.reference}`
    },
  )
  // Warns while the times are chosen; submitting checks again.
  const clash =
    date && values.from && values.to > values.from
      ? findConflict(bookings, resourceId, toDate(date, values.from), toDate(date, values.to))
      : undefined
  // Shown once submitting has been tried, like the other fields.
  const dateError = tried ? bookingErrors({ ...values, date }).date : undefined
  const problem = failure ?? (clash ? CONFLICT : undefined)

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {/* The date is shared with the availability view, so the parent holds it. */}
      <Input label="Booking date" type="date" name="date" min={today} value={date} error={dateError} onChange={(event) => onDateChange(event.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Start time" type="time" {...field('from')} />
        <Input label="End time" type="time" {...field('to')} />
      </div>
      <Textarea label="Purpose" hint="5 to 500 characters." {...field('purpose')} />
      {problem && (
        <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{problem} Choose another time.</p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? 'Sending request…' : 'Request booking'}</Button>
    </form>
  )
}
