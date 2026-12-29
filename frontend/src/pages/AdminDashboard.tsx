import { BookingList } from '../components/BookingList'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { DayTimeline } from '../components/DayTimeline'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { Stats } from '../components/Stats'
import { pendingRequests, resources } from '../data/sample'
import { useSample } from '../lib/useSample'

export function AdminDashboard() {
  const { status, items, retry } = useSample(pendingRequests)
  const active = resources.filter((resource) => resource.status === 'ACTIVE').length

  return (
    <PageLayout
      title="Lab administration"
      description="Requests waiting for review and how the labs are used today."
      actions={<a href="#/requests" className={buttonClass()}>Open booking requests</a>}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Waiting for review" className="lg:col-span-2">
          <AsyncContent
            status={status}
            onRetry={retry}
            isEmpty={items.length === 0}
            empty={<EmptyState title="All caught up">No booking requests are waiting.</EmptyState>}
          >
            <BookingList bookings={items} showRequester />
          </AsyncContent>
        </Card>
        <Stats
          items={[
            { label: 'Pending requests', value: status === 'ready' ? items.length : '–' },
            { label: 'Active resources', value: active },
            { label: 'Inactive resources', value: resources.length - active },
          ]}
        />
      </div>
      <Card title="Today across the labs">
        <DayTimeline />
      </Card>
    </PageLayout>
  )
}
