import type { BookingStatus } from '../lib/types'
import { useCount } from '../lib/useApi'
import { Card } from './Card'

const statuses: [BookingStatus, string][] = [
  ['PENDING', 'Pending'],
  ['APPROVED', 'Approved'],
  ['COMPLETED', 'Completed'],
  ['REJECTED', 'Rejected'],
  ['CANCELLED', 'Cancelled'],
]

function Row({ status, label, total }: { status: BookingStatus; label: string; total: number }) {
  const count = useCount(`/api/admin/bookings?status=${status}`)
  return (
    <li>
      <a href={`#/requests?status=${status}`} className="grid min-h-9 grid-cols-[6rem_1fr_2.5rem] items-center gap-3 rounded-lg px-1 text-sm hover:bg-page">
        <span>{label}</span>
        <span aria-hidden="true" className="h-2 rounded-full bg-line">
          <span className="block h-full rounded-full bg-brand" style={{ width: `${total && count ? Math.min(100, (count / total) * 100) : 0}%` }} />
        </span>
        <span className="text-right font-semibold tabular-nums">{count ?? '–'}</span>
      </a>
    </li>
  )
}

export function StatusOverview() {
  const total = useCount('/api/admin/bookings') ?? 0
  return (
    <Card title="Bookings by status">
      <ul className="space-y-1">
        {statuses.map(([status, label]) => <Row key={status} status={status} label={label} total={total} />)}
      </ul>
    </Card>
  )
}
