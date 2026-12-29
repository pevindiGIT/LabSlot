import { useState } from 'react'
import { MapPin, Package, Users } from 'lucide-react'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { Input } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { resources } from '../data/sample'
import { useUser } from '../lib/session'
import { useSample } from '../lib/useSample'

const types = { ALL: 'All', LAB: 'Labs', EQUIPMENT: 'Equipment' }

export function Resources() {
  const [type, setType] = useState<keyof typeof types>('ALL')
  const [keyword, setKeyword] = useState('')
  const isAdmin = useUser().role === 'ADMIN'
  // Only administrators see inactive resources.
  const { status, items, retry } = useSample(resources.filter((resource) => isAdmin || resource.status === 'ACTIVE'))
  const needle = keyword.trim().toLowerCase()
  const shown = items.filter(
    (resource) =>
      (type === 'ALL' || resource.type === type) &&
      `${resource.name} ${resource.description} ${resource.location}`.toLowerCase().includes(needle),
  )

  return (
    <PageLayout title="Resources" description={isAdmin ? 'Every lab and piece of equipment, including inactive ones.' : 'Labs and equipment you can request.'}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Input label="Search" type="search" placeholder="Name, description or location" className="w-full sm:w-80" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <FilterGroup label="Resource type" options={types} value={type} onChange={setType} />
      </div>
      <p role="status" className="sr-only">{status === 'ready' && `${shown.length} resources shown`}</p>
      <AsyncContent
        status={status}
        onRetry={retry}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState title="No resources to show">
              {items.length === 0 ? 'No resources have been added yet.' : 'Try a shorter search or choose All.'}
            </EmptyState>
          </Card>
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((resource) => (
            <li key={resource.id} className="grid">
              <Card>
                <div className="flex gap-2">
                  <Badge tone="brand">{resource.type === 'LAB' ? 'Lab' : 'Equipment'}</Badge>
                  {resource.status === 'INACTIVE' && <Badge>Inactive</Badge>}
                </div>
                <h2 className="mt-3 font-semibold">{resource.name}</h2>
                <p className="mt-1 text-sm text-muted">{resource.description}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li className="flex items-center gap-2">
                    <MapPin aria-hidden="true" className="size-4 text-muted" />
                    {resource.location}
                  </li>
                  <li className="flex items-center gap-2">
                    {resource.capacity ? <Users aria-hidden="true" className="size-4 text-muted" /> : <Package aria-hidden="true" className="size-4 text-muted" />}
                    {resource.capacity ? `Seats ${resource.capacity}` : `${resource.quantity} units`}
                  </li>
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      </AsyncContent>
    </PageLayout>
  )
}
