import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import type { Booking } from '../data/sample'
import { useHashRoute } from '../lib/useHashRoute'
import { useSample } from '../lib/useSample'

const filters = {
  ALL: 'All',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

type Filter = keyof typeof filters

interface BookingHistoryProps {
  title: string
  description: string
  bookings: Booking[]
  initialFilter: Filter
  emptyMessage: string
}

/** The list both members and administrators see, with a status filter. */
export function BookingHistory({ title, description, bookings, initialFilter, emptyMessage }: BookingHistoryProps) {
  const asked = useHashRoute().query.get('status')
  const [filter, setFilter] = useState<Filter>(asked && Object.hasOwn(filters, asked) ? (asked as Filter) : initialFilter)
  const { status, items, retry } = useSample(bookings)
  // Pending requests are reviewed soonest first; history reads newest first.
  const direction = filter === 'PENDING' ? 1 : -1
  const shown = items
    .filter((booking) => filter === 'ALL' || booking.status === filter)
    .sort((a, b) => direction * (a.start.getTime() - b.start.getTime()))

  return (
    <PageLayout title={title} description={description}>
      <FilterGroup label="Booking status" options={filters} value={filter} onChange={setFilter} />
      <p role="status" className="sr-only">{status === 'ready' && `${shown.length} bookings shown`}</p>
      <Card>
        <AsyncContent
          status={status}
          onRetry={retry}
          isEmpty={shown.length === 0}
          empty={<EmptyState title="No bookings here">{items.length === 0 ? emptyMessage : 'No bookings have this status.'}</EmptyState>}
        >
          <BookingList bookings={shown} detailed />
        </AsyncContent>
      </Card>
    </PageLayout>
  )
}
