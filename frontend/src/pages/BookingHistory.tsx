import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { PageLayout } from '../components/PageLayout'
import { Pagination } from '../components/Pagination'
import { AsyncContent, EmptyState } from '../components/States'
import type { Booking, Page } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useHashRoute } from '../lib/useHashRoute'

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
  /** The list endpoint. */
  endpoint: string
  initialFilter: Filter
  emptyMessage: string
}

/** The list both members and administrators see, filtered and paged by the server. */
export function BookingHistory({ title, description, endpoint, initialFilter, emptyMessage }: BookingHistoryProps) {
  const asked = useHashRoute().query.get('status')
  const [filter, setFilter] = useState<Filter>(asked && Object.hasOwn(filters, asked) ? (asked as Filter) : initialFilter)
  const [page, setPage] = useState(0)
  // Pending requests are reviewed soonest first; history reads newest first.
  const params = new URLSearchParams({ page: String(page), size: '10', sort: `startTime,${filter === 'PENDING' ? 'asc' : 'desc'}` })
  if (filter !== 'ALL') params.set('status', filter)
  const request = useApi<Page<Booking>>(`${endpoint}?${params}`)
  const bookings = request.data?.content ?? []

  // Reviewing the last booking on a page leaves that page empty.
  if (page > 0 && request.data && page >= request.data.totalPages) setPage(Math.max(0, request.data.totalPages - 1))

  return (
    <PageLayout title={title} description={description}>
      <FilterGroup
        label="Booking status"
        options={filters}
        value={filter}
        onChange={(next) => {
          setFilter(next)
          setPage(0)
        }}
      />
      <p role="status" className="sr-only">{request.data && `${request.data.totalElements} bookings found`}</p>
      <Card>
        <AsyncContent
          status={request.status}
          message={request.message}
          onRetry={request.retry}
          isEmpty={bookings.length === 0}
          empty={<EmptyState title="No bookings here">{filter === 'ALL' ? emptyMessage : 'No bookings have this status.'}</EmptyState>}
        >
          <BookingList bookings={bookings} detailed />
        </AsyncContent>
      </Card>
      <Pagination page={page} totalPages={request.data?.totalPages ?? 0} onChange={setPage} />
    </PageLayout>
  )
}
