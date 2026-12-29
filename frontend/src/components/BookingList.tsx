import { formatDay, formatTimeRange } from '../lib/format'
import { useUser } from '../lib/session'
import type { Booking } from '../lib/types'
import { BookingActions } from './BookingActions'
import { StatusBadge } from './StatusBadge'

interface BookingListProps {
  bookings: Booking[]
  /** Adds the purpose, reference, rejection reason and action buttons. */
  detailed?: boolean
}

export function BookingList({ bookings, detailed = false }: BookingListProps) {
  const isAdmin = useUser().role === 'ADMIN'

  return (
    <ul className="divide-y divide-line">
      {bookings.map((booking) => (
        <li key={booking.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <a href={`#/${isAdmin ? 'requests' : 'bookings'}/${booking.id}`} className="font-medium break-words hover:text-brand hover:underline">
                {booking.resourceName}
                <span className="sr-only">, booking {booking.reference}</span>
              </a>
              {isAdmin && <p className="text-sm break-words">{booking.userName}</p>}
              <p className="text-sm text-muted tabular-nums">
                {formatDay(new Date(booking.startTime))}, {formatTimeRange(new Date(booking.startTime), new Date(booking.endTime))}
              </p>
              {detailed && (
                <>
                  <p className="mt-1 text-sm break-words">{booking.purpose}</p>
                  <p className="mt-1 text-xs text-muted">{booking.reference}</p>
                  {booking.rejectionReason && <p className="mt-1 text-sm break-words text-bad">{booking.rejectionReason}</p>}
                </>
              )}
            </div>
            <StatusBadge status={booking.status} />
          </div>
          {detailed && (
            <div className="mt-2 empty:hidden">
              <BookingActions booking={booking} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
