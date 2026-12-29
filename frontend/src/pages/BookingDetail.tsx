import { BookingActions } from '../components/BookingActions'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { StatusBadge } from '../components/StatusBadge'
import { formatDay, formatTimeRange } from '../lib/format'
import { useUser } from '../lib/session'
import type { Booking } from '../lib/types'
import { useApi } from '../lib/useApi'

export function BookingDetail({ id }: { id: string }) {
  const isAdmin = useUser().role === 'ADMIN'
  const request = useApi<Booking>(`${isAdmin ? '/api/admin/bookings' : '/api/bookings'}/${encodeURIComponent(id)}`)
  const booking = request.data
  const notFound = <EmptyState title="Booking not found">It may belong to another account, or the address is wrong.</EmptyState>

  return (
    <PageLayout
      title={booking ? `Booking ${booking.reference}` : 'Booking'}
      description="Details and review status."
      actions={<a href={`#/${isAdmin ? 'requests' : 'bookings'}`} className={buttonClass('secondary')}>Back to all bookings</a>}
    >
      <Card className="max-w-2xl">
        {request.missing ? (
          notFound
        ) : (
          <AsyncContent status={request.status} message={request.message} onRetry={request.retry} isEmpty={!booking} empty={notFound}>
            {booking && (
              <div className="space-y-5">
                <StatusBadge status={booking.status} />
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
                  {[
                    ['Resource', booking.resourceName],
                    ['Requested by', booking.userName],
                    ['Date', formatDay(new Date(booking.startTime))],
                    ['Time', formatTimeRange(new Date(booking.startTime), new Date(booking.endTime))],
                    ['Purpose', booking.purpose],
                    ['Reviewed on', booking.reviewedAt && formatDay(new Date(booking.reviewedAt))],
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
        )}
      </Card>
    </PageLayout>
  )
}
