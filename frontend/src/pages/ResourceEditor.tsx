import { buttonClass } from '../components/buttonClass'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input, Select, Textarea } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { api } from '../lib/api'
import { notify } from '../lib/notify'
import type { Resource } from '../lib/types'
import { invalidate, useApi } from '../lib/useApi'
import { failureFrom, useForm } from '../lib/useForm'
import { countError, lengthError } from '../lib/validation'

export function ResourceEditor({ id }: { id?: string }) {
  const request = useApi<Resource>(id ? `/api/admin/resources/${encodeURIComponent(id)}` : null)
  const back = id ? `#/resources/${id}` : '#/resources'
  const notFound = (
    <EmptyState title="Resource not found" action={<a href="#/resources" className={buttonClass()}>Back to resources</a>}>
      Check the address and try again.
    </EmptyState>
  )

  return (
    <PageLayout title={id ? 'Edit resource' : 'Add resource'} description={id ? 'Saving keeps the active or inactive status.' : 'New resources start as active.'}>
      <Card className="max-w-2xl">
        {!id ? (
          <ResourceForm back={back} />
        ) : request.missing ? (
          notFound
        ) : (
          <AsyncContent status={request.status} message={request.message} onRetry={request.retry} isEmpty={!request.data} empty={notFound}>
            {request.data && <ResourceForm resource={request.data} back={back} />}
          </AsyncContent>
        )}
      </Card>
    </PageLayout>
  )
}

function ResourceForm({ resource, back }: { resource?: Resource; back: string }) {
  const { field, onSubmit, pending, failure } = useForm(
    {
      name: resource?.name ?? '',
      description: resource?.description ?? '',
      type: resource?.type ?? 'LAB',
      location: resource?.location ?? '',
      capacity: resource?.capacity?.toString() ?? '',
      quantity: resource?.quantity.toString() ?? '1',
    },
    (form) => ({
      name: lengthError(form.name, 'a name', 1, 100),
      description: lengthError(form.description, 'a description', 0, 1000),
      location: lengthError(form.location, 'a location', 1, 150),
      capacity: countError(form.capacity, false),
      quantity: countError(form.quantity, true),
    }),
    async (form) => {
      try {
        const saved = await api<Resource>(resource ? `/api/admin/resources/${resource.id}` : '/api/admin/resources', {
          method: resource ? 'PUT' : 'POST',
          body: {
            name: form.name.trim(),
            description: form.description.trim() || null,
            type: form.type,
            location: form.location.trim(),
            capacity: form.capacity.trim() ? Number(form.capacity) : null,
            quantity: Number(form.quantity),
          },
        })
        notify(`${saved.name} ${resource ? 'saved' : 'added'}.`)
        invalidate()
        window.location.hash = `#/resources/${saved.id}`
      } catch (error) {
        return failureFrom<typeof form>(error, ['name', 'description', 'type', 'location', 'capacity', 'quantity'])
      }
    },
  )

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      {failure && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{failure}</p>}
      <Input label="Name" {...field('name')} />
      <Textarea label="Description" hint="Optional." {...field('description')} />
      <Select label="Type" {...field('type')}>
        <option value="LAB">Lab</option>
        <option value="EQUIPMENT">Equipment</option>
      </Select>
      <Input label="Location" {...field('location')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Capacity" inputMode="numeric" hint="Optional. Number of people." {...field('capacity')} />
        <Input label="Quantity" inputMode="numeric" {...field('quantity')} />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <a href={back} className={buttonClass('secondary')}>Discard changes</a>
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save resource'}</Button>
      </div>
    </form>
  )
}
