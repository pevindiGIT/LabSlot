import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { Stats } from '../components/Stats'
import { TodayCard } from '../components/TodayCard'
import { formatDay } from '../lib/format'
import { useUser } from '../lib/session'
import type { Booking, Page } from '../lib/types'
import { useApi, useCount } from '../lib/useApi'

// Students and lecturers have the same permissions, so they share a layout with different wording.
const wording = {
  STUDENT: { list: 'Your next bookings', count: 'Upcoming bookings', hint: 'See what is free before you request a slot.' },
  LECTURER: { list: 'Your teaching sessions', count: 'Upcoming sessions', hint: 'Check lab availability before you plan a practical.' },
}

export function MemberDashboard() {
  const user = useUser()
  const text = wording[user.role === 'LECTURER' ? 'LECTURER' : 'STUDENT']
  // Read once when the page opens; render must stay pure.
  const [now] = useState(() => new Date())
  const upcomingPath = (status: string) => `/api/bookings/my?status=${status}&from=${now.toISOString()}&sort=startTime,asc&size=5`
  const approved = useApi<Page<Booking>>(upcomingPath('APPROVED'))
  const pending = useApi<Page<Booking>>(upcomingPath('PENDING'))
  const completed = useCount('/api/bookings/my?status=COMPLETED')

  const failed = approved.status === 'error' ? approved : pending.status === 'error' ? pending : undefined
  const total = approved.data && pending.data ? approved.data.totalElements + pending.data.totalElements : undefined
  const upcoming = [...(approved.data?.content ?? []), ...(pending.data?.content ?? [])]
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .slice(0, 5)

  return (
    <PageLayout
      title={`Welcome, ${user.fullName.split(' ')[0]}`}
      description={`Today is ${formatDay(now)}. ${text.hint}`}
      actions={<a href="#/resources" className={buttonClass()}>Browse resources</a>}
    >
      <TodayCard />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={text.list} className="lg:col-span-2" action={<a href="#/bookings" className="text-sm font-medium text-brand hover:underline">View all bookings</a>}>
          <AsyncContent
            status={failed ? 'error' : total === undefined ? 'loading' : 'ready'}
            message={failed?.message}
            onRetry={() => {
              approved.retry()
              pending.retry()
            }}
            isEmpty={upcoming.length === 0}
            empty={<EmptyState title="Nothing booked yet">Browse the resources to find a lab or instrument.</EmptyState>}
          >
            <BookingList bookings={upcoming} />
          </AsyncContent>
        </Card>
        <Stats
          items={[
            { label: text.count, value: total ?? '–' },
            { label: 'Awaiting approval', value: pending.data?.totalElements ?? '–' },
            { label: 'Completed', value: completed ?? '–' },
          ]}
        />
      </div>
    </PageLayout>
  )
}
