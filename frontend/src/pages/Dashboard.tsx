import { useState } from 'react'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { DayTimeline } from '../components/DayTimeline'
import { PageLayout } from '../components/PageLayout'
import { StatusBadge } from '../components/StatusBadge'
import { bookings, resources, user } from '../data/sample'
import { formatDay, formatTimeRange } from '../lib/format'

export function Dashboard() {
  // Read once when the page opens; render must stay pure.
  const [now] = useState(() => new Date())
  const upcoming = bookings
    .filter((booking) => booking.end > now && (booking.status === 'APPROVED' || booking.status === 'PENDING'))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
  const summary = [
    { label: 'Upcoming bookings', value: upcoming.length },
    { label: 'Awaiting approval', value: bookings.filter((booking) => booking.status === 'PENDING').length },
    { label: 'Labs and equipment', value: resources.length },
  ]

  return (
    <PageLayout
      title={`Welcome back, ${user.fullName.split(' ')[0]}`}
      description={`Today is ${formatDay(now)}. See what is free before you request a slot.`}
      actions={<a href="#/resources" className={buttonClass()}>Browse resources</a>}
    >
      <Card title="Today across the labs">
        <DayTimeline />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Your next bookings" className="lg:col-span-2" action={<a href="#/bookings" className="text-sm font-medium text-brand hover:underline">View all bookings</a>}>
          <ul className="divide-y divide-line">
            {upcoming.map((booking) => (
              <li key={booking.reference} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium">{booking.resourceName}</p>
                  <p className="text-sm text-muted tabular-nums">{formatDay(booking.start)}, {formatTimeRange(booking.start, booking.end)}</p>
                </div>
                <StatusBadge status={booking.status} />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="At a glance">
          <dl className="space-y-4">
            {summary.map(({ label, value }) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </PageLayout>
  )
}
