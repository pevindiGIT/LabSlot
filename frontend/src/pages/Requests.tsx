import { useHashRoute } from '../lib/useHashRoute'
import { BookingDetail } from './BookingDetail'
import { BookingHistory } from './BookingHistory'

export function Requests() {
  const { id } = useHashRoute()
  if (id) return <BookingDetail id={id} />

  return (
    <BookingHistory
      title="Booking requests"
      description="Review pending requests and browse the booking history."
      endpoint="/api/admin/bookings"
      initialFilter="PENDING"
      emptyMessage="No booking requests have been made."
    />
  )
}
