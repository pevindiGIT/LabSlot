import type { Booking } from '../data/sample'
import { formatDay, formatTimeRange } from '../lib/format'
import { useUser } from '../lib/session'
import { useData } from '../lib/store'
import { BookingActions } from './BookingActions'
import { StatusBadge } from './StatusBadge'

interface BookingListProps {
  bookings: Booking[]
  /** Adds the purpose, reference and action buttons. */
  detailed?: boolean
}

export function BookingList({ bookings, detailed = false }: BookingListProps) {
  const { resources } = useData()
  const isAdmin = useUser().role === 'ADMIN'

  return (
    <ul className="divide-y divide-line">
      {bookings.map((booking) => (
        <li key={booking.reference} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <a href={`#/${isAdmin ? 'requests' : 'bookings'}/${booking.reference}`} className="font-medium hover:text-brand hover:underline">
                {resources.find((resource) => resource.id === booking.resourceId)?.name}
                <span className="sr-only">, booking {booking.reference}</span>
              </a>
              {isAdmin && <p className="text-sm">{booking.user.fullName}</p>}
              <p className="text-sm text-muted tabular-nums">
                {formatDay(booking.start)}, {formatTimeRange(booking.start, booking.end)}
              </p>
              {detailed && (
                <>
                  <p className="mt-1 text-sm break-words">{booking.purpose}</p>
                  <p className="mt-1 text-xs text-muted">{booking.reference}</p>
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
