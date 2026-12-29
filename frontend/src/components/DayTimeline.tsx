import type { Booking, Resource } from '../data/sample'
import { toDateValue } from '../lib/format'
import { useUser } from '../lib/session'
import { useData } from '../lib/store'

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

interface DayTimelineProps {
  resources: Resource[]
  /** yyyy-mm-dd */
  day: string
}

/** Occupancy of each resource on one day, between the opening hours. */
export function DayTimeline({ resources, day }: DayTimelineProps) {
  const user = useUser()
  const { bookings } = useData()
  const isAdmin = user.role === 'ADMIN'
  const mine = (booking: Booking) => booking.user.email === user.email

  // Others' pending requests are visible to administrators only.
  const shown = bookings.filter(
    (booking) =>
      toDateValue(booking.start) === day &&
      (booking.status === 'APPROVED' || booking.status === 'COMPLETED' || (booking.status === 'PENDING' && (isAdmin || mine(booking)))),
  )
  const kindOf = (booking: Booking) => (booking.status === 'PENDING' ? 'pending' : mine(booking) ? 'yours' : 'booked')
  const describe = (booking: Booking) => `${kinds[kindOf(booking)].label}, ${clock(hourOf(booking.start))} to ${clock(hourOf(booking.end))}`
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
                  {shown
                    .filter((booking) => booking.resourceId === resource.id && hourOf(booking.start) < CLOSE && hourOf(booking.end) > OPEN)
                    .map((booking) => {
                      const from = Math.max(OPEN, hourOf(booking.start))
                      const to = Math.min(CLOSE, hourOf(booking.end))
                      return (
                        <li
                          key={booking.reference}
                          title={describe(booking)}
                          className={`absolute inset-y-0 rounded-md ${kinds[kindOf(booking)].className}`}
                          style={{ left: `${percent(from)}%`, width: `calc(${percent(to) - percent(from)}% - 2px)` }}
                        >
                          <span className="sr-only">{describe(booking)}</span>
                        </li>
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
