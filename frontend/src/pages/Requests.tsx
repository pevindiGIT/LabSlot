import { BookingList } from '../components/BookingList'
import { Card } from '../components/Card'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { pendingRequests } from '../data/sample'
import { useSample } from '../lib/useSample'

export function Requests() {
  const { status, items, retry } = useSample(pendingRequests)

  return (
    <PageLayout title="Booking requests" description="Pending requests, soonest first. Review actions arrive with the backend connection.">
      <Card>
        <AsyncContent
          status={status}
          onRetry={retry}
          isEmpty={items.length === 0}
          empty={<EmptyState title="All caught up">No booking requests are waiting.</EmptyState>}
        >
          <BookingList bookings={items} detailed showRequester />
        </AsyncContent>
      </Card>
    </PageLayout>
  )
}
