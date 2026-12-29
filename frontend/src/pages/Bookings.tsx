import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { bookings } from '../data/sample'
import { useUser } from '../lib/session'
import { useSample } from '../lib/useSample'

const filters = {
  ALL: 'All',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

export function Bookings() {
  const user = useUser()
  const [filter, setFilter] = useState<keyof typeof filters>('ALL')
  const { status, items, retry } = useSample(bookings.filter((booking) => booking.user.email === user.email))
  const shown = items
    .filter((booking) => filter === 'ALL' || booking.status === filter)
    .sort((a, b) => b.start.getTime() - a.start.getTime())

  return (
    <PageLayout title="My Bookings" description="Your requests and their review status, newest first.">
      <FilterGroup label="Booking status" options={filters} value={filter} onChange={setFilter} />
      <p role="status" className="sr-only">{status === 'ready' && `${shown.length} bookings shown`}</p>
      <Card>
        <AsyncContent
          status={status}
          onRetry={retry}
          isEmpty={shown.length === 0}
          empty={
            <EmptyState title="No bookings here">
              {items.length === 0 ? 'Your booking requests will appear here.' : 'No bookings have this status.'}
            </EmptyState>
          }
        >
          <BookingList bookings={shown} detailed />
        </AsyncContent>
      </Card>
    </PageLayout>
  )
}
