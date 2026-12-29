import { useHashRoute } from '../lib/useHashRoute'
import { BookingDetail } from './BookingDetail'
import { BookingHistory } from './BookingHistory'

export function Bookings() {
  const { id } = useHashRoute()
  if (id) return <BookingDetail id={id} />

  return (
    <BookingHistory
      title="My Bookings"
      description="Your requests and their review status."
      endpoint="/api/bookings/my"
      initialFilter="ALL"
      emptyMessage="Your booking requests will appear here."
    />
  )
}
