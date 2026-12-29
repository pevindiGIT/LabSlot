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
import { api, errorMessage } from '../lib/api'
import { notify } from '../lib/notify'
import { useDaySchedule } from '../lib/schedule'
import { useUser } from '../lib/session'
import type { Resource } from '../lib/types'
import { invalidate, useApi } from '../lib/useApi'

export function ResourceDetail({ id }: { id: string }) {
  const isAdmin = useUser().role === 'ADMIN'
  const [day, setDay] = useState(() => toDateValue(new Date()))
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const request = useApi<Resource>(`${isAdmin ? '/api/admin/resources' : '/api/resources'}/${encodeURIComponent(id)}`)
  const schedule = useDaySchedule(day, id)
  const resource = request.data
  const isActive = resource?.status === 'ACTIVE'
  const booked = schedule.entries.filter((entry) => entry.kind !== 'pending')
  const notFound = (
    <Card>
      <EmptyState title="Resource not found">It may have been deactivated, or the address is wrong.</EmptyState>
    </Card>
  )

  async function toggle() {
    if (busy || !resource) return
    setBusy(true)
    try {
      await api(`/api/admin/resources/${resource.id}/status`, { method: 'PATCH', body: { status: isActive ? 'INACTIVE' : 'ACTIVE' } })
      notify(`${resource.name} ${isActive ? 'deactivated' : 'activated'}.`)
      invalidate()
    } catch (error) {
      notify(errorMessage(error), true)
    }
    setBusy(false)
    setConfirming(false)
  }

  return (
    <PageLayout
      title={resource?.name ?? 'Resource'}
      description={resource?.description || 'Specifications and availability.'}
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
      {request.missing ? (
        notFound
      ) : (
      <AsyncContent status={request.status} message={request.message} onRetry={request.retry} isEmpty={!resource} empty={notFound}>
        {resource && (
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <Card title="Availability">
                <Input label="Date" type="date" className="mb-4 max-w-56" value={day} onChange={(event) => setDay(event.target.value)} />
                <DayTimeline resources={[resource]} day={day} schedule={schedule} />
                {schedule.status === 'ready' && (
                  <p className="mt-4 text-sm">
                    {booked.length === 0 ? 'Nothing is booked on this day.' : `Booked: ${booked.map((entry) => formatTimeRange(entry.start, entry.end)).join('; ')}.`}
                  </p>
                )}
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
                <BookingForm resourceId={id} date={day} onDateChange={setDay} entries={schedule.entries} />
              </Card>
            )}
          </div>
        )}
      </AsyncContent>
      )}
      {confirming && resource && (
        <ConfirmDialog
          title={isActive ? 'Deactivate this resource?' : 'Activate this resource?'}
          confirmLabel={isActive ? 'Deactivate resource' : 'Activate resource'}
          busy={busy}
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
