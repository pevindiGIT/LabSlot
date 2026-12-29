import { CalendarCheck, FlaskConical, LayoutDashboard, UserRound } from 'lucide-react'
import { Bookings } from './pages/Bookings'
import { Dashboard } from './pages/Dashboard'
import { Profile } from './pages/Profile'
import { Resources } from './pages/Resources'

export const pages = [
  { path: '', label: 'Dashboard', icon: LayoutDashboard, Page: Dashboard },
  { path: 'resources', label: 'Resources', icon: FlaskConical, Page: Resources },
  { path: 'bookings', label: 'My Bookings', icon: CalendarCheck, Page: Bookings },
  { path: 'profile', label: 'Profile', icon: UserRound, Page: Profile },
]
