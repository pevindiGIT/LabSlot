import { useState } from 'react'
import { toDateValue } from '../lib/format'
import { useDaySchedule } from '../lib/schedule'
import type { Page, Resource } from '../lib/types'
import { useApi } from '../lib/useApi'
import { Card } from './Card'
import { DayTimeline } from './DayTimeline'
import { AsyncContent, EmptyState } from './States'

export function TodayCard() {
  const [day] = useState(() => toDateValue(new Date()))
  // The public list holds active resources only.
  const resources = useApi<Page<Resource>>('/api/resources?size=10&sort=name')
  const schedule = useDaySchedule(day)
  const shown = resources.data?.content ?? []
  const total = resources.data?.totalElements ?? 0

  return (
    <Card title="Today across the labs">
      <AsyncContent
        status={resources.status}
        message={resources.message}
        onRetry={resources.retry}
        isEmpty={shown.length === 0}
        empty={<EmptyState title="No resources yet">Labs and equipment appear here once an administrator adds them.</EmptyState>}
      >
        <DayTimeline resources={shown} day={day} schedule={schedule} />
        {total > shown.length && (
          <p className="mt-3 text-sm text-muted">
            Showing {shown.length} of {total}. <a href="#/resources" className="font-medium text-brand hover:underline">See all resources</a>
          </p>
        )}
      </AsyncContent>
    </Card>
  )
}
