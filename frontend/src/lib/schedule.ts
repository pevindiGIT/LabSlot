import type { Booking, Page, Slot } from './types'
import { useUser } from './session'
import { useApi } from './useApi'

export interface Entry {
  resourceId: string
  start: Date
  end: Date
  kind: 'booked' | 'yours' | 'pending'
}

/** Local midnight to local midnight, or null for an empty or unfinished date. */
function dayRange(day: string) {
  const from = new Date(`${day}T00:00`)
  if (Number.isNaN(from.getTime()) || from.getFullYear() < 2000) return null
  const to = new Date(from)
  to.setDate(to.getDate() + 1)
  return `from=${from.toISOString()}&to=${to.toISOString()}`
}

/**
 * One day's occupancy. Approved intervals come from the availability endpoint, which says nothing about who
 * booked. The user's own bookings (or, for an administrator, pending requests) are merged in.
 */
export function useDaySchedule(day: string, resourceId?: string) {
  const isAdmin = useUser().role === 'ADMIN'
  const range = dayRange(day)
  const only = resourceId ? `&resourceId=${encodeURIComponent(resourceId)}` : ''
  const slots = useApi<Slot[]>(range && `/api/availability?${range}${only}`)
  // shortcut: at most 100 of these a day; page through them if a day ever holds more.
  const extra = useApi<Page<Booking>>(range && `${isAdmin ? '/api/admin/bookings?status=PENDING&' : '/api/bookings/my?'}${range}&size=100`)

  const own = (extra.data?.content ?? []).filter((booking) => !resourceId || booking.resourceId === resourceId)
  const entries: Entry[] = (slots.data ?? []).map((slot) => {
    const yours = !isAdmin && own.some((booking) => booking.status === 'APPROVED' && booking.resourceId === slot.resourceId && booking.startTime === slot.startTime)
    return { resourceId: slot.resourceId, start: new Date(slot.startTime), end: new Date(slot.endTime), kind: yours ? 'yours' : 'booked' }
  })
  for (const booking of own.filter((candidate) => candidate.status === 'PENDING')) {
    entries.push({ resourceId: booking.resourceId, start: new Date(booking.startTime), end: new Date(booking.endTime), kind: 'pending' })
  }

  const failed = slots.status === 'error' ? slots : extra.status === 'error' ? extra : undefined
  return {
    status: failed ? ('error' as const) : slots.status === 'ready' && extra.status === 'ready' ? ('ready' as const) : ('loading' as const),
    entries: entries.sort((a, b) => a.start.getTime() - b.start.getTime()),
    message: failed?.message,
    retry: () => {
      slots.retry()
      extra.retry()
    },
  }
}
