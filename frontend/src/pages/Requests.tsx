import { useData } from '../lib/store'
import { useHashRoute } from '../lib/useHashRoute'
import { BookingDetail } from './BookingDetail'
import { BookingHistory } from './BookingHistory'

export function Requests() {
  const { bookings } = useData()
  const { id } = useHashRoute()
  if (id) return <BookingDetail reference={id} />

  return (
    <BookingHistory
      title="Booking requests"
      description="Review pending requests and browse the booking history."
      bookings={bookings}
      initialFilter="PENDING"
      emptyMessage="No booking requests have been made."
    />
  )
}
