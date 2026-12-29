import { resources, todaySlots, type Slot } from '../data/sample'
import { useUser } from '../lib/session'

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
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, '0')}:${hour % 1 ? '30' : '00'}`

const active = resources.filter((resource) => resource.status === 'ACTIVE')

export function DayTimeline() {
  const user = useUser()
  const kindOf = (slot: Slot) => (slot.pending ? 'pending' : slot.email === user.email ? 'yours' : 'booked')
  const describe = (slot: Slot) => `${kinds[kindOf(slot)].label}, ${clock(slot.from)} to ${clock(slot.to)}`
  // Administrators do not book, so the legend leaves out "Your booking".
  const legend = Object.entries(kinds).filter(([kind]) => kind !== 'yours' || user.role !== 'ADMIN')

  return (
    <>
      <div role="region" aria-label="Today's schedule" tabIndex={0} className="overflow-x-auto">
        <div className="min-w-md sm:min-w-xl">
          <div aria-hidden="true" className="ml-28 flex sm:ml-44 justify-between pb-2 text-xs text-muted tabular-nums">
            {hours.map((hour) => <span key={hour}>{clock(hour)}</span>)}
          </div>
          <ul>
            {active.map((resource) => (
              <li key={resource.id} className="flex items-center border-t border-line py-1.5">
                <span className="w-28 shrink-0 truncate pr-2 text-xs sm:w-44 sm:pr-3 sm:text-sm font-medium" title={resource.name}>{resource.name}</span>
                <ul className="relative h-7 flex-1">
                  {(todaySlots[resource.id] ?? []).map((slot) => (
                    <li
                      key={slot.from}
                      title={describe(slot)}
                      className={`absolute inset-y-0 rounded-md ${kinds[kindOf(slot)].className}`}
                      style={{ left: `${percent(slot.from)}%`, width: `calc(${percent(slot.to) - percent(slot.from)}% - 2px)` }}
                    >
                      <span className="sr-only">{describe(slot)}</span>
                    </li>
                  ))}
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
