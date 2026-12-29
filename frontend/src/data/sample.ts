// Sample data for the preview. Names and fields follow the backend's API.
import type { User } from '../lib/session'

export type ResourceType = 'LAB' | 'EQUIPMENT'
export type ResourceStatus = 'ACTIVE' | 'INACTIVE'
export type BookingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface Resource {
  id: string
  name: string
  description: string
  type: ResourceType
  location: string
  capacity?: number
  quantity: number
  status: ResourceStatus
}

export interface Booking {
  reference: string
  user: User
  resourceId: string
  start: Date
  end: Date
  purpose: string
  status: BookingStatus
  rejectionReason?: string
  reviewedBy?: string
  reviewedAt?: Date
}

export const DEMO_PASSWORD = 'labslot123'

const student: User = { fullName: 'Amaya Perera', email: 'student@example.edu', role: 'STUDENT' }
const lecturer: User = { fullName: 'Nimal Silva', email: 'lecturer@example.edu', role: 'LECTURER' }
const admin: User = { fullName: 'Kavindi Fernando', email: 'admin@example.edu', role: 'ADMIN' }

export const demoAccounts = [student, lecturer, admin]

export const seedResources: Resource[] = [
  { id: 'chem', name: 'Chemistry Lab 2', description: 'Fume hoods and wet benches for synthesis work.', type: 'LAB', location: 'Science Block, Level 2', capacity: 32, quantity: 1, status: 'ACTIVE' },
  { id: 'elec', name: 'Electronics Lab', description: 'Soldering stations, bench supplies and signal generators.', type: 'LAB', location: 'Engineering Block, Level 1', capacity: 24, quantity: 1, status: 'ACTIVE' },
  { id: 'net', name: 'Networking Lab', description: 'Racked routers and switches for practical sessions.', type: 'LAB', location: 'Computing Block, Level 3', capacity: 40, quantity: 1, status: 'ACTIVE' },
  { id: 'scope', name: 'Digital Oscilloscope', description: 'Four-channel, 200 MHz bench oscilloscope.', type: 'EQUIPMENT', location: 'Engineering Block, Level 1', quantity: 6, status: 'ACTIVE' },
  { id: 'spec', name: 'UV-Vis Spectrophotometer', description: 'Absorbance measurements from 190 to 1100 nm.', type: 'EQUIPMENT', location: 'Science Block, Level 2', quantity: 2, status: 'ACTIVE' },
  { id: 'print', name: '3D Printer', description: 'Filament printer for PLA and PETG prototypes.', type: 'EQUIPMENT', location: 'Design Studio', quantity: 3, status: 'ACTIVE' },
  { id: 'bio', name: 'Microbiology Lab', description: 'Closed for biosafety cabinet servicing.', type: 'LAB', location: 'Science Block, Level 1', capacity: 18, quantity: 1, status: 'INACTIVE' },
]

/** A time on the day that is `days` from today, so the preview never looks out of date. */
function at(days: number, hour: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(Math.floor(hour), (hour % 1) * 60, 0, 0)
  return date
}

const other: User = { fullName: 'Ruwan Jayasuriya', email: 'ruwan@example.edu', role: 'STUDENT' }
const another: User = { fullName: 'Ishara de Silva', email: 'ishara@example.edu', role: 'LECTURER' }

const reviewed = { reviewedBy: admin.fullName, reviewedAt: at(-14, 11) }

function booking(number: number, user: User, resourceId: string, day: number, from: number, to: number, purpose: string, status: BookingStatus): Booking {
  const review = status === 'APPROVED' || status === 'COMPLETED' || status === 'REJECTED' ? reviewed : {}
  return { reference: `BK-000${number}`, user, resourceId, start: at(day, from), end: at(day, to), purpose, status, ...review }
}

export const seedBookings: Booking[] = [
  booking(148, student, 'elec', 0, 14, 16, 'Amplifier circuit measurements', 'APPROVED'),
  booking(152, student, 'spec', 2, 10, 11.5, 'Absorbance curves for the kinetics report', 'PENDING'),
  booking(155, student, 'print', 5, 9, 12, 'Enclosure prototype for the final-year project', 'PENDING'),
  booking(131, student, 'chem', -6, 13, 15, 'Titration practice', 'COMPLETED'),
  { ...booking(127, student, 'net', -9, 9, 11, 'Routing exercise with project group', 'REJECTED'), rejectionReason: 'The lab was reserved for an examination.' },
  booking(119, student, 'scope', -12, 15, 16, 'Sensor signal check', 'CANCELLED'),
  booking(150, lecturer, 'chem', 0, 8, 10, 'CH2201 practical, group A', 'APPROVED'),
  booking(157, lecturer, 'net', 3, 13, 16, 'Second-year networking practical', 'PENDING'),
  booking(134, lecturer, 'elec', -4, 9, 12, 'Circuit design tutorial', 'COMPLETED'),
  booking(141, other, 'chem', 0, 13, 17, 'Organic synthesis session', 'APPROVED'),
  booking(142, another, 'elec', 0, 9, 12, 'EE1102 practical', 'APPROVED'),
  booking(143, another, 'net', 0, 10, 13, 'Protocol analysis workshop', 'APPROVED'),
  booking(144, other, 'scope', 0, 11, 12.5, 'Waveform capture', 'APPROVED'),
  booking(145, other, 'spec', 0, 12, 15, 'Protein concentration assay', 'APPROVED'),
  booking(146, another, 'print', 1, 9, 17, 'Printing demonstration parts', 'APPROVED'),
  booking(139, other, 'scope', -1, 10, 11, 'Filter response test', 'APPROVED'),
  booking(158, other, 'spec', 2, 10.5, 12, 'Enzyme activity readings', 'PENDING'),
]
