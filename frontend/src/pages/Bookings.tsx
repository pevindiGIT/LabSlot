import { useUser } from '../lib/session'
import { useData } from '../lib/store'
import { useHashRoute } from '../lib/useHashRoute'
import { BookingDetail } from './BookingDetail'
import { BookingHistory } from './BookingHistory'

export function Bookings() {
  const user = useUser()
  const { bookings } = useData()
  const { id } = useHashRoute()
  if (id) return <BookingDetail reference={id} />

  return (
    <BookingHistory
      title="My Bookings"
      description="Your requests and their review status."
      bookings={bookings.filter((booking) => booking.user.email === user.email)}
      initialFilter="ALL"
      emptyMessage="Your booking requests will appear here."
    />
  )
}
