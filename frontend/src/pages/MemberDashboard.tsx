import { useState } from 'react'
import { BookingList } from '../components/BookingList'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { DayTimeline } from '../components/DayTimeline'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { Stats } from '../components/Stats'
import { formatDay, toDateValue } from '../lib/format'
import { useUser } from '../lib/session'
import { useData } from '../lib/store'
import { useSample } from '../lib/useSample'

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
  const { bookings, resources } = useData()
  const { status, items, retry } = useSample(bookings.filter((booking) => booking.user.email === user.email))
  const upcoming = items
    .filter((booking) => booking.end > now && (booking.status === 'APPROVED' || booking.status === 'PENDING'))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
  const count = (value: number) => (status === 'ready' ? value : '–')

  return (
    <PageLayout
      title={`Welcome, ${user.fullName.split(' ')[0]}`}
      description={`Today is ${formatDay(now)}. ${text.hint}`}
      actions={<a href="#/resources" className={buttonClass()}>Browse resources</a>}
    >
      <Card title="Today across the labs">
        <DayTimeline resources={resources.filter((resource) => resource.status === 'ACTIVE')} day={toDateValue(now)} />
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={text.list} className="lg:col-span-2" action={<a href="#/bookings" className="text-sm font-medium text-brand hover:underline">View all bookings</a>}>
          <AsyncContent
            status={status}
            onRetry={retry}
            isEmpty={upcoming.length === 0}
            empty={<EmptyState title="Nothing booked yet">Browse the resources to find a lab or instrument.</EmptyState>}
          >
            <BookingList bookings={upcoming} />
          </AsyncContent>
        </Card>
        <Stats
          items={[
            { label: text.count, value: count(upcoming.length) },
            { label: 'Awaiting approval', value: count(items.filter((booking) => booking.status === 'PENDING').length) },
            { label: 'Completed', value: count(items.filter((booking) => booking.status === 'COMPLETED').length) },
          ]}
        />
      </div>
    </PageLayout>
  )
}
