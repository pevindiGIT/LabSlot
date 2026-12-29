import { useState } from 'react'
import { MapPin, Package, Users } from 'lucide-react'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { Input } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { resources } from '../data/sample'

const types = { ALL: 'All', LAB: 'Labs', EQUIPMENT: 'Equipment' }

export function Resources() {
  const [type, setType] = useState<keyof typeof types>('ALL')
  const [keyword, setKeyword] = useState('')
  const needle = keyword.trim().toLowerCase()
  const shown = resources.filter(
    (resource) =>
      (type === 'ALL' || resource.type === type) &&
      `${resource.name} ${resource.description} ${resource.location}`.toLowerCase().includes(needle),
  )

  return (
    <PageLayout title="Resources" description="Labs and equipment you can request.">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Input label="Search" type="search" placeholder="Name, description or location" className="w-full sm:w-80" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <FilterGroup label="Resource type" options={types} value={type} onChange={setType} />
      </div>
      <p role="status" className="sr-only">{shown.length} resources shown</p>
      {shown.length === 0 ? (
        <Card>
          <p className="text-muted">Nothing matches. Try a shorter search or choose All.</p>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((resource) => (
            <li key={resource.id} className="grid">
              <Card>
                <Badge tone="brand">{resource.type === 'LAB' ? 'Lab' : 'Equipment'}</Badge>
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
      )}
    </PageLayout>
  )
}
