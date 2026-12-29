import { CalendarCheck, ClipboardList, FlaskConical, LayoutDashboard, UserRound } from 'lucide-react'
import type { Role } from './lib/session'
import { Bookings } from './pages/Bookings'
import { Dashboard } from './pages/Dashboard'
import { Profile } from './pages/Profile'
import { Requests } from './pages/Requests'
import { Resources } from './pages/Resources'

const everyone: Role[] = ['STUDENT', 'LECTURER', 'ADMIN']

/** The route guard and the sidebar both read `roles`, so they cannot disagree. */
export const pages = [
  { path: '', label: 'Dashboard', icon: LayoutDashboard, roles: everyone, Page: Dashboard },
  { path: 'requests', label: 'Booking requests', icon: ClipboardList, roles: ['ADMIN'] as Role[], Page: Requests },
  { path: 'resources', label: 'Resources', icon: FlaskConical, roles: everyone, Page: Resources },
  { path: 'bookings', label: 'My Bookings', icon: CalendarCheck, roles: ['STUDENT', 'LECTURER'] as Role[], Page: Bookings },
  { path: 'profile', label: 'Profile', icon: UserRound, roles: everyone, Page: Profile },
]

export const pagesFor = (role: Role) => pages.filter((page) => page.roles.includes(role))
