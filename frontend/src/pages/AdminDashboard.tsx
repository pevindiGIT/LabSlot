import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { DayTimeline } from '../components/DayTimeline'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { Stats } from '../components/Stats'
import { StatusOverview } from '../components/StatusOverview'
import { toDateValue } from '../lib/format'
import { useData } from '../lib/store'
import { useSample } from '../lib/useSample'

export function AdminDashboard() {
  const { bookings, resources } = useData()
  const [now] = useState(() => new Date())
  const { status, items, retry } = useSample(
    bookings.filter((booking) => booking.status === 'PENDING').sort((a, b) => a.start.getTime() - b.start.getTime()),
  )
  const active = resources.filter((resource) => resource.status === 'ACTIVE')

  return (
    <PageLayout
      title="Lab administration"
      description="Requests waiting for review and how the labs are used today."
      actions={<a href="#/requests" className={buttonClass()}>Open booking requests</a>}
    >
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="Waiting for review" className="lg:col-span-2">
          <AsyncContent
            status={status}
            onRetry={retry}
            isEmpty={items.length === 0}
            empty={<EmptyState title="All caught up">No booking requests are waiting.</EmptyState>}
          >
            <BookingList bookings={items} />
          </AsyncContent>
        </Card>
        <div className="space-y-6">
          <Stats
            items={[
              { label: 'Pending requests', value: status === 'ready' ? items.length : '–' },
              { label: 'Upcoming approved', value: bookings.filter((booking) => booking.status === 'APPROVED' && booking.end > now).length },
              { label: 'Active resources', value: active.length },
              { label: 'Inactive resources', value: resources.length - active.length },
            ]}
          />
          <StatusOverview bookings={bookings} />
        </div>
      </div>
      <Card title="Today across the labs">
        <DayTimeline resources={active} day={toDateValue(now)} />
      </Card>
    </PageLayout>
  )
}
