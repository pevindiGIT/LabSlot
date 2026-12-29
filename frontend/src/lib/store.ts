/**
 * Mock data that behaves like the backend: the same booking rules and messages. It lives in this tab, so
 * signing in as another demo account shows the same bookings.
 */
import { seedBookings, seedResources, type Booking, type Resource } from '../data/sample'
import { createStore } from './createStore'
import type { User } from './session'

interface Data {
  resources: Resource[]
  bookings: Booking[]
}

const KEY = 'labslot-preview-data'
const DATE_KEYS = ['start', 'end', 'reviewedAt']

function load(): Data {
  try {
    const stored = sessionStorage.getItem(KEY)
    if (stored) return JSON.parse(stored, (key, value) => (DATE_KEYS.includes(key) ? new Date(value) : value)) as Data
  } catch {
    // Blocked or unreadable storage: start from the sample data.
  }
  return { resources: seedResources, bookings: seedBookings }
}

const store = createStore<Data>(load())

export const useData = store.use

function save(data: Data) {
  store.set(data)
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // The changes then last until reload.
  }
}

/** Intervals are half-open, so a booking may start when another ends. */
export function findConflict(bookings: Booking[], resourceId: string, start: Date, end: Date) {
  return bookings.find(
    (booking) => booking.resourceId === resourceId && booking.status === 'APPROVED' && booking.start < end && booking.end > start,
  )
}

export const CONFLICT = 'The resource is already booked for this time.'

export const canCancel = (booking: Booking, now: Date) =>
  booking.status === 'PENDING' || (booking.status === 'APPROVED' && booking.start > now)

export const canComplete = (booking: Booking, now: Date) => booking.status === 'APPROVED' && booking.end <= now

export interface BookingDraft {
  resourceId: string
  start: Date
  end: Date
  purpose: string
}

export function createBooking(user: User, draft: BookingDraft): { booking: Booking } | { error: string } {
  const { resources, bookings } = store.get()
  if (resources.find((resource) => resource.id === draft.resourceId)?.status !== 'ACTIVE') {
    return { error: 'This resource is no longer available.' }
  }
  if (findConflict(bookings, draft.resourceId, draft.start, draft.end)) return { error: CONFLICT }
  const last = Math.max(0, ...bookings.map((booking) => Number(booking.reference.slice(3))))
  const booking: Booking = { ...draft, reference: `BK-${String(last + 1).padStart(6, '0')}`, user, status: 'PENDING' }
  save({ resources, bookings: [...bookings, booking] })
  return { booking }
}

/** Applies `change` if the booking still allows it; otherwise returns why not. */
function update(reference: string, refuse: (booking: Booking, data: Data) => string | undefined, change: Partial<Booking>) {
  const data = store.get()
  const booking = data.bookings.find((candidate) => candidate.reference === reference)
  if (!booking) return 'Booking not found.'
  const reason = refuse(booking, data)
  if (reason) return reason
  save({ ...data, bookings: data.bookings.map((other) => (other === booking ? { ...booking, ...change } : other)) })
}

const pendingOnly = (booking: Booking) => (booking.status === 'PENDING' ? undefined : 'Only a pending booking can be reviewed.')

export const cancelBooking = (reference: string) =>
  update(reference, (booking) => (canCancel(booking, new Date()) ? undefined : 'This booking can no longer be cancelled.'), {
    status: 'CANCELLED',
  })

export const approveBooking = (reference: string, admin: User) =>
  update(
    reference,
    (booking, { resources, bookings }) =>
      pendingOnly(booking) ??
      (booking.start <= new Date() ? "The booking's start time has passed." : undefined) ??
      (resources.find((resource) => resource.id === booking.resourceId)?.status !== 'ACTIVE' ? 'The resource is not active.' : undefined) ??
      (findConflict(bookings, booking.resourceId, booking.start, booking.end) ? CONFLICT : undefined),
    { status: 'APPROVED', reviewedBy: admin.fullName, reviewedAt: new Date() },
  )

export const rejectBooking = (reference: string, admin: User, rejectionReason: string) =>
  update(reference, pendingOnly, { status: 'REJECTED', rejectionReason, reviewedBy: admin.fullName, reviewedAt: new Date() })

export const completeBooking = (reference: string) =>
  update(reference, (booking) => (canComplete(booking, new Date()) ? undefined : 'Only an approved booking that has ended can be completed.'), {
    status: 'COMPLETED',
  })

/** Creates the resource when `id` is undefined. Editing keeps the status. Returns the id. */
export function saveResource(id: string | undefined, details: Omit<Resource, 'id' | 'status'>) {
  const data = store.get()
  if (id) {
    save({ ...data, resources: data.resources.map((resource) => (resource.id === id ? { ...details, id, status: resource.status } : resource)) })
    return id
  }
  const created: Resource = { ...details, id: crypto.randomUUID(), status: 'ACTIVE' }
  save({ ...data, resources: [...data.resources, created] })
  return created.id
}

export function setResourceStatus(id: string, status: Resource['status']) {
  const data = store.get()
  save({ ...data, resources: data.resources.map((resource) => (resource.id === id ? { ...resource, status } : resource)) })
}
