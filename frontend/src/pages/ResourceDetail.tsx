import { useState } from 'react'
import { Badge } from '../components/Badge'
import { BookingForm } from '../components/BookingForm'
import { Button } from '../components/Button'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { DayTimeline } from '../components/DayTimeline'
import { Input } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { formatTimeRange, toDateValue } from '../lib/format'
import { notify } from '../lib/notify'
import { useUser } from '../lib/session'
import { setResourceStatus, useData } from '../lib/store'
import { useSample } from '../lib/useSample'

export function ResourceDetail({ id }: { id: string }) {
  const isAdmin = useUser().role === 'ADMIN'
  const { resources, bookings } = useData()
  const [day, setDay] = useState(() => toDateValue(new Date()))
  const [confirming, setConfirming] = useState(false)
  const { status, items, retry } = useSample(
    resources.filter((resource) => resource.id === id && (isAdmin || resource.status === 'ACTIVE')),
  )
  const resource = items[0]
  const isActive = resource?.status === 'ACTIVE'
  const booked = bookings
    .filter((booking) => booking.resourceId === id && booking.status === 'APPROVED' && toDateValue(booking.start) === day)
    .sort((a, b) => a.start.getTime() - b.start.getTime())

  function toggle() {
    setResourceStatus(id, isActive ? 'INACTIVE' : 'ACTIVE')
    setConfirming(false)
    notify(`${resource.name} ${isActive ? 'deactivated' : 'activated'}.`)
  }

  return (
    <PageLayout
      title={resource?.name ?? 'Resource'}
      description={resource?.description ?? 'Specifications and availability.'}
      actions={
        <div className="flex flex-wrap gap-2">
          <a href="#/resources" className={buttonClass('secondary')}>Back to resources</a>
          {isAdmin && resource && (
            <>
              <a href={`#/resources/${id}/edit`} className={buttonClass('secondary')}>Edit</a>
              <Button onClick={() => setConfirming(true)}>{isActive ? 'Deactivate' : 'Activate'}</Button>
            </>
          )}
        </div>
      }
    >
      <AsyncContent
        status={status}
        onRetry={retry}
        isEmpty={!resource}
        empty={
          <Card>
            <EmptyState title="Resource not found">It may have been deactivated, or the address is wrong.</EmptyState>
          </Card>
        }
      >
        {resource && (
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <Card title="Availability">
                <Input label="Date" type="date" className="mb-4 max-w-56" value={day} onChange={(event) => setDay(event.target.value)} />
                <DayTimeline resources={[resource]} day={day} />
                <p className="mt-4 text-sm">
                  {booked.length === 0 ? 'Nothing is booked on this day.' : `Booked: ${booked.map((booking) => formatTimeRange(booking.start, booking.end)).join('; ')}.`}
                </p>
              </Card>
              <Card title="Specifications">
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
                  <dt className="text-muted">Type</dt>
                  <dd>{resource.type === 'LAB' ? 'Lab' : 'Equipment'}</dd>
                  <dt className="text-muted">Location</dt>
                  <dd className="break-words">{resource.location}</dd>
                  <dt className="text-muted">Capacity</dt>
                  <dd>{resource.capacity ? `${resource.capacity} people` : 'Not applicable'}</dd>
                  <dt className="text-muted">Quantity</dt>
                  <dd>{resource.quantity}</dd>
                  <dt className="text-muted">Status</dt>
                  <dd><Badge tone={isActive ? 'ok' : 'neutral'}>{isActive ? 'Active' : 'Inactive'}</Badge></dd>
                </dl>
              </Card>
            </div>
            {!isAdmin && (
              <Card title="Request a booking">
                <BookingForm resourceId={id} date={day} onDateChange={setDay} />
              </Card>
            )}
          </div>
        )}
      </AsyncContent>
      {confirming && resource && (
        <ConfirmDialog
          title={isActive ? 'Deactivate this resource?' : 'Activate this resource?'}
          confirmLabel={isActive ? 'Deactivate resource' : 'Activate resource'}
          onConfirm={toggle}
          onClose={() => setConfirming(false)}
        >
          <p>
            {isActive
              ? 'Students and lecturers will no longer see it or request it. Bookings already approved stay in place.'
              : 'Students and lecturers will see it and can request it again.'}
          </p>
        </ConfirmDialog>
      )}
    </PageLayout>
  )
}
