import type { Booking, BookingStatus } from '../data/sample'
import { Card } from './Card'

const statuses: [BookingStatus, string][] = [
  ['PENDING', 'Pending'],
  ['APPROVED', 'Approved'],
  ['COMPLETED', 'Completed'],
  ['REJECTED', 'Rejected'],
  ['CANCELLED', 'Cancelled'],
]

export function StatusOverview({ bookings }: { bookings: Booking[] }) {
  return (
    <Card title="Bookings by status">
      <ul className="space-y-1">
        {statuses.map(([status, label]) => {
          const count = bookings.filter((booking) => booking.status === status).length
          return (
            <li key={status}>
              <a href={`#/requests?status=${status}`} className="grid min-h-9 grid-cols-[6rem_1fr_2rem] items-center gap-3 rounded-lg px-1 text-sm hover:bg-page">
                <span>{label}</span>
                <span aria-hidden="true" className="h-2 rounded-full bg-line">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${bookings.length ? (count / bookings.length) * 100 : 0}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{count}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
