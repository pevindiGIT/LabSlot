import type { Booking } from '../data/sample'
import { formatDay, formatTimeRange } from '../lib/format'
import { StatusBadge } from './StatusBadge'

interface BookingListProps {
  bookings: Booking[]
  /** Adds the purpose, reference and location. */
  detailed?: boolean
  showRequester?: boolean
}

export function BookingList({ bookings, detailed = false, showRequester = false }: BookingListProps) {
  return (
    <ul className="divide-y divide-line">
      {bookings.map((booking) => (
        <li key={booking.reference} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
          <div>
            <p className="font-medium">{booking.resourceName}</p>
            {showRequester && <p className="text-sm">{booking.user.fullName}</p>}
            <p className="text-sm text-muted tabular-nums">
              {formatDay(booking.start)}, {formatTimeRange(booking.start, booking.end)}
            </p>
            {detailed && (
              <>
                <p className="mt-1 text-sm">{booking.purpose}</p>
                <p className="mt-1 text-xs text-muted">{booking.reference} in {booking.location}</p>
                {booking.rejectionReason && <p className="mt-1 text-sm text-bad">{booking.rejectionReason}</p>}
              </>
            )}
          </div>
          <StatusBadge status={booking.status} />
        </li>
      ))}
    </ul>
  )
}
