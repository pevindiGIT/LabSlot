import { useUser } from '../lib/session'
import { AdminDashboard } from './AdminDashboard'
import { MemberDashboard } from './MemberDashboard'

export function Dashboard() {
  return useUser().role === 'ADMIN' ? <AdminDashboard /> : <MemberDashboard />
}
