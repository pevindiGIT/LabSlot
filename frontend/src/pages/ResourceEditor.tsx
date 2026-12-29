import { buttonClass } from '../components/buttonClass'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input, Select, Textarea } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import type { Resource, ResourceType } from '../data/sample'
import { notify } from '../lib/notify'
import { saveResource, useData } from '../lib/store'
import { useForm } from '../lib/useForm'
import { useSample } from '../lib/useSample'
import { countError, lengthError } from '../lib/validation'

export function ResourceEditor({ id }: { id?: string }) {
  const { resources } = useData()
  const resource = resources.find((candidate) => candidate.id === id)
  const { status, retry, items } = useSample(id ? (resource ? [resource] : []) : [null])
  const back = id ? `#/resources/${id}` : '#/resources'

  return (
    <PageLayout title={id ? 'Edit resource' : 'Add resource'} description={id ? 'Saving keeps the active or inactive status.' : 'New resources start as active.'}>
      <Card className="max-w-2xl">
        <AsyncContent
          status={status}
          onRetry={retry}
          isEmpty={items.length === 0}
          empty={<EmptyState title="Resource not found" action={<a href="#/resources" className={buttonClass()}>Back to resources</a>}>Check the address and try again.</EmptyState>}
        >
          <ResourceForm resource={resource} back={back} />
        </AsyncContent>
      </Card>
    </PageLayout>
  )
}

function ResourceForm({ resource, back }: { resource?: Resource; back: string }) {
  const { field, onSubmit, pending } = useForm(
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
    (form) => {
      const id = saveResource(resource?.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        type: form.type as ResourceType,
        location: form.location.trim(),
        capacity: form.capacity.trim() ? Number(form.capacity) : undefined,
        quantity: Number(form.quantity),
      })
      notify(`${form.name.trim()} ${resource ? 'saved' : 'added'}.`)
      window.location.hash = `#/resources/${id}`
      return undefined
    },
  )

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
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
