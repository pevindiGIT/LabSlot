import { BookingActions } from '../components/BookingActions'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { StatusBadge } from '../components/StatusBadge'
import { formatDay, formatTimeRange } from '../lib/format'
import { useUser } from '../lib/session'
import { useData } from '../lib/store'
import { useSample } from '../lib/useSample'

export function BookingDetail({ reference }: { reference: string }) {
  const user = useUser()
  const { bookings, resources } = useData()
  const isAdmin = user.role === 'ADMIN'
  const list = isAdmin ? 'requests' : 'bookings'
  // Another user's booking is reported as missing, as the backend does.
  const { status, items, retry } = useSample(
    bookings.filter((booking) => booking.reference === reference && (isAdmin || booking.user.email === user.email)),
  )
  const booking = items[0]
  const resource = resources.find((candidate) => candidate.id === booking?.resourceId)

  return (
    <PageLayout
      title={`Booking ${reference}`}
      description="Details and review status."
      actions={<a href={`#/${list}`} className={buttonClass('secondary')}>Back to all bookings</a>}
    >
      <Card className="max-w-2xl">
        <AsyncContent
          status={status}
          onRetry={retry}
          isEmpty={!booking}
          empty={<EmptyState title="Booking not found">It may belong to another account, or the address is wrong.</EmptyState>}
        >
          {booking && (
            <div className="space-y-5">
              <StatusBadge status={booking.status} />
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
                {[
                  ['Resource', resource?.name],
                  ['Location', resource?.location],
                  ['Requested by', `${booking.user.fullName} (${booking.user.email})`],
                  ['Date', formatDay(booking.start)],
                  ['Time', formatTimeRange(booking.start, booking.end)],
                  ['Purpose', booking.purpose],
                  ['Reviewed by', booking.reviewedAt && `${booking.reviewedBy} on ${formatDay(booking.reviewedAt)}`],
                  ['Rejection reason', booking.rejectionReason],
                ]
                  .filter(([, value]) => value)
                  .map(([term, value]) => (
                    <div key={term} className="contents">
                      <dt className="text-sm text-muted">{term}</dt>
                      <dd className="min-w-0 text-sm break-words">{value}</dd>
                    </div>
                  ))}
              </dl>
              <BookingActions booking={booking} />
            </div>
          )}
        </AsyncContent>
      </Card>
    </PageLayout>
  )
}
