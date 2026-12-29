import type { Entry, useDaySchedule } from '../lib/schedule'
import { useUser } from '../lib/session'
import type { Resource } from '../lib/types'
import { ErrorState, LoadingState } from './States'

const OPEN = 8
const CLOSE = 18
const hours = Array.from({ length: (CLOSE - OPEN) / 2 + 1 }, (_, i) => OPEN + i * 2)

// Pattern as well as colour separates the three kinds.
const kinds = {
  booked: { label: 'Booked', className: 'bg-muted/25' },
  yours: { label: 'Your booking', className: 'bg-brand' },
  pending: { label: 'Awaiting approval', className: 'border-2 border-dashed border-warn bg-warn/10' },
}

const percent = (hour: number) => ((hour - OPEN) / (CLOSE - OPEN)) * 100
const hourOf = (date: Date) => date.getHours() + date.getMinutes() / 60
const clock = (hour: number) =>
  `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`

/** Clamps an entry to the opening hours of its day; one that began or ends on another day fills that side. */
function span(entry: Entry, day: string) {
  const midnight = new Date(`${day}T00:00`)
  const from = entry.start < midnight ? OPEN : Math.max(OPEN, hourOf(entry.start))
  const to = entry.end.getDate() !== midnight.getDate() ? CLOSE : Math.min(CLOSE, hourOf(entry.end))
  return to > from ? { from, to } : null
}

interface DayTimelineProps {
  resources: Resource[]
  /** yyyy-mm-dd */
  day: string
  schedule: ReturnType<typeof useDaySchedule>
}

/** Occupancy of each resource on one day, between the opening hours. */
export function DayTimeline({ resources, day, schedule }: DayTimelineProps) {
  const isAdmin = useUser().role === 'ADMIN'
  if (schedule.status === 'loading') return <LoadingState />
  if (schedule.status === 'error') return <ErrorState onRetry={schedule.retry} message={schedule.message} />

  const describe = (entry: Entry) => `${kinds[entry.kind].label}, ${clock(hourOf(entry.start))} to ${clock(hourOf(entry.end))}`
  const legend = Object.entries(kinds).filter(([kind]) => kind !== 'yours' || !isAdmin)

  return (
    <>
      <div role="region" aria-label="Day schedule" tabIndex={0} className="overflow-x-auto">
        <div className="min-w-md sm:min-w-xl">
          <div aria-hidden="true" className="ml-28 flex justify-between pb-2 text-xs text-muted tabular-nums sm:ml-44">
            {hours.map((hour) => <span key={hour}>{clock(hour)}</span>)}
          </div>
          <ul>
            {resources.map((resource) => (
              <li key={resource.id} className="flex items-center border-t border-line py-1.5">
                <a href={`#/resources/${resource.id}`} className="w-28 shrink-0 truncate pr-2 text-xs font-medium hover:text-brand sm:w-44 sm:pr-3 sm:text-sm" title={resource.name}>
                  {resource.name}
                </a>
                <ul className="relative h-7 flex-1">
                  {schedule.entries
                    .filter((entry) => entry.resourceId === resource.id)
                    .map((entry) => {
                      const shown = span(entry, day)
                      return (
                        shown && (
                          <li
                            key={`${entry.kind} ${entry.start.getTime()} ${entry.end.getTime()}`}
                            title={describe(entry)}
                            className={`absolute inset-y-0 rounded-md ${kinds[entry.kind].className}`}
                            style={{ left: `${percent(shown.from)}%`, width: `calc(${percent(shown.to) - percent(shown.from)}% - 2px)` }}
                          >
                            <span className="sr-only">{describe(entry)}</span>
                          </li>
                        )
                      )
                    })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {legend.map(([, kind]) => (
          <li key={kind.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-3 w-5 rounded-sm ${kind.className}`} />
            {kind.label}
          </li>
        ))}
      </ul>
    </>
  )
}
