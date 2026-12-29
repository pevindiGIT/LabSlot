import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { Stats } from '../components/Stats'
import { StatusOverview } from '../components/StatusOverview'
import { TodayCard } from '../components/TodayCard'
import type { Booking, Page } from '../lib/types'
import { useApi, useCount } from '../lib/useApi'

export function AdminDashboard() {
  const [now] = useState(() => new Date().toISOString())
  const pending = useApi<Page<Booking>>('/api/admin/bookings?status=PENDING&sort=startTime,asc&size=5')
  const upcoming = useCount(`/api/admin/bookings?status=APPROVED&from=${now}`)
  const active = useCount('/api/admin/resources?status=ACTIVE')
  const inactive = useCount('/api/admin/resources?status=INACTIVE')

  return (
    <PageLayout
      title="Lab administration"
      description="Requests waiting for review and how the labs are used today."
      actions={<a href="#/requests" className={buttonClass()}>Open booking requests</a>}
    >
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card title="Waiting for review" className="lg:col-span-2">
          <AsyncContent
            status={pending.status}
            message={pending.message}
            onRetry={pending.retry}
            isEmpty={pending.data?.content.length === 0}
            empty={<EmptyState title="All caught up">No booking requests are waiting.</EmptyState>}
          >
            <BookingList bookings={pending.data?.content ?? []} />
          </AsyncContent>
        </Card>
        <div className="space-y-6">
          <Stats
            items={[
              { label: 'Pending requests', value: pending.data?.totalElements ?? '–' },
              { label: 'Upcoming approved', value: upcoming ?? '–' },
              { label: 'Active resources', value: active ?? '–' },
              { label: 'Inactive resources', value: inactive ?? '–' },
            ]}
          />
          <StatusOverview />
        </div>
      </div>
      <TodayCard />
    </PageLayout>
  )
}
