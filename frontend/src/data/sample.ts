// Sample data for the preview. Names and fields follow the backend's API.

export type ResourceType = 'LAB' | 'EQUIPMENT'
export type BookingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface Resource {
  id: string
  name: string
  description: string
  type: ResourceType
  location: string
  capacity?: number
  quantity: number
}

export interface Booking {
  reference: string
  resourceName: string
  location: string
  start: Date
  end: Date
  purpose: string
  status: BookingStatus
  rejectionReason?: string
}

export const user = { fullName: 'Amaya Perera', email: 'amaya.perera@example.edu', role: 'STUDENT' }

export const resources: Resource[] = [
  { id: 'chem', name: 'Chemistry Lab 2', description: 'Fume hoods and wet benches for synthesis work.', type: 'LAB', location: 'Science Block, Level 2', capacity: 32, quantity: 1 },
  { id: 'elec', name: 'Electronics Lab', description: 'Soldering stations, bench supplies and signal generators.', type: 'LAB', location: 'Engineering Block, Level 1', capacity: 24, quantity: 1 },
  { id: 'net', name: 'Networking Lab', description: 'Racked routers and switches for practical sessions.', type: 'LAB', location: 'Computing Block, Level 3', capacity: 40, quantity: 1 },
  { id: 'scope', name: 'Digital Oscilloscope', description: 'Four-channel, 200 MHz bench oscilloscope.', type: 'EQUIPMENT', location: 'Engineering Block, Level 1', quantity: 6 },
  { id: 'spec', name: 'UV-Vis Spectrophotometer', description: 'Absorbance measurements from 190 to 1100 nm.', type: 'EQUIPMENT', location: 'Science Block, Level 2', quantity: 2 },
  { id: 'print', name: '3D Printer', description: 'Filament printer for PLA and PETG prototypes.', type: 'EQUIPMENT', location: 'Design Studio', quantity: 3 },
]

/** A time on the day that is `days` from today, so the preview never looks out of date. */
function at(days: number, hour: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(Math.floor(hour), (hour % 1) * 60, 0, 0)
  return date
}

export const bookings: Booking[] = [
  { reference: 'BK-000148', resourceName: 'Electronics Lab', location: 'Engineering Block, Level 1', start: at(0, 14), end: at(0, 16), purpose: 'Amplifier circuit measurements', status: 'APPROVED' },
  { reference: 'BK-000152', resourceName: 'UV-Vis Spectrophotometer', location: 'Science Block, Level 2', start: at(2, 10), end: at(2, 11.5), purpose: 'Absorbance curves for the kinetics report', status: 'PENDING' },
  { reference: 'BK-000155', resourceName: '3D Printer', location: 'Design Studio', start: at(5, 9), end: at(5, 12), purpose: 'Enclosure prototype for the final-year project', status: 'PENDING' },
  { reference: 'BK-000131', resourceName: 'Chemistry Lab 2', location: 'Science Block, Level 2', start: at(-6, 13), end: at(-6, 15), purpose: 'Titration practice', status: 'COMPLETED' },
  { reference: 'BK-000127', resourceName: 'Networking Lab', location: 'Computing Block, Level 3', start: at(-9, 9), end: at(-9, 11), purpose: 'Routing exercise with project group', status: 'REJECTED', rejectionReason: 'The lab was reserved for an examination.' },
  { reference: 'BK-000119', resourceName: 'Digital Oscilloscope', location: 'Engineering Block, Level 1', start: at(-12, 15), end: at(-12, 16), purpose: 'Sensor signal check', status: 'CANCELLED' },
]

export interface Slot {
  from: number
  to: number
  kind: 'booked' | 'yours' | 'pending'
}

/** Today's occupancy by resource id, in hours of the day. */
export const todaySlots: Record<string, Slot[]> = {
  chem: [{ from: 8, to: 10, kind: 'booked' }, { from: 13, to: 17, kind: 'booked' }],
  elec: [{ from: 9, to: 12, kind: 'booked' }, { from: 14, to: 16, kind: 'yours' }],
  net: [{ from: 10, to: 13, kind: 'booked' }],
  scope: [{ from: 11, to: 12.5, kind: 'booked' }, { from: 16, to: 18, kind: 'pending' }],
  spec: [{ from: 8, to: 9.5, kind: 'booked' }, { from: 12, to: 15, kind: 'booked' }],
  print: [{ from: 9, to: 18, kind: 'booked' }],
}
