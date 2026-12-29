import { useState } from 'react'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { PageLayout } from '../components/PageLayout'
import { StatusBadge } from '../components/StatusBadge'
import { bookings } from '../data/sample'
import { formatDay, formatTimeRange } from '../lib/format'

const filters = {
  ALL: 'All',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

export function Bookings() {
  const [status, setStatus] = useState<keyof typeof filters>('ALL')
  const shown = bookings
    .filter((booking) => status === 'ALL' || booking.status === status)
    .sort((a, b) => b.start.getTime() - a.start.getTime())

  return (
    <PageLayout title="My Bookings" description="Your requests and their review status, newest first.">
      <FilterGroup label="Booking status" options={filters} value={status} onChange={setStatus} />
      <p role="status" className="sr-only">{shown.length} bookings shown</p>
      <Card>
        {shown.length === 0 && <p className="text-muted">No bookings with this status.</p>}
        <ul className="divide-y divide-line">
          {shown.map((booking) => (
            <li key={booking.reference} className="grid gap-2 py-4 first:pt-0 last:pb-0 md:grid-cols-[1fr_14rem_7rem] md:items-start md:gap-4">
              <div>
                <h2 className="font-medium">{booking.resourceName}</h2>
                <p className="text-sm text-muted">{booking.purpose}</p>
                <p className="mt-1 text-xs text-muted">{booking.reference} in {booking.location}</p>
                {booking.rejectionReason && <p className="mt-1 text-sm text-bad">{booking.rejectionReason}</p>}
              </div>
              <p className="text-sm tabular-nums">
                {formatDay(booking.start)}
                <br />
                {formatTimeRange(booking.start, booking.end)}
              </p>
              <div className="md:text-right">
                <StatusBadge status={booking.status} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </PageLayout>
  )
}
