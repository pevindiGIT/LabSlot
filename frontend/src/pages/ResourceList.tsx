import { useState } from 'react'
import { MapPin, Package, Plus, Users } from 'lucide-react'
import { Badge } from '../components/Badge'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { Input, Select } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { AsyncContent, EmptyState } from '../components/States'
import { useUser } from '../lib/session'
import { useData } from '../lib/store'
import { useSample } from '../lib/useSample'

const types = { ALL: 'All', LAB: 'Labs', EQUIPMENT: 'Equipment' }
const statuses = { ALL: 'Any status', ACTIVE: 'Active', INACTIVE: 'Inactive' }

export function ResourceList() {
  const isAdmin = useUser().role === 'ADMIN'
  const { resources } = useData()
  const [type, setType] = useState<keyof typeof types>('ALL')
  const [state, setState] = useState<keyof typeof statuses>('ALL')
  const [location, setLocation] = useState('')
  const [keyword, setKeyword] = useState('')
  // Only administrators see inactive resources.
  const { status, items, retry } = useSample(resources.filter((resource) => isAdmin || resource.status === 'ACTIVE'))
  const locations = [...new Set(items.map((resource) => resource.location))].sort()
  const needle = keyword.trim().toLowerCase()
  const shown = items.filter(
    (resource) =>
      (type === 'ALL' || resource.type === type) &&
      (state === 'ALL' || resource.status === state) &&
      (!location || resource.location === location) &&
      `${resource.name} ${resource.description}`.toLowerCase().includes(needle),
  )

  return (
    <PageLayout
      title="Resources"
      description={isAdmin ? 'Every lab and piece of equipment, including inactive ones.' : 'Labs and equipment you can request.'}
      actions={
        isAdmin && (
          <a href="#/resources/new" className={buttonClass()}>
            <Plus aria-hidden="true" className="size-4" />
            Add resource
          </a>
        )
      }
    >
      <div className="flex flex-wrap items-end gap-4">
        <Input label="Search" type="search" placeholder="Name or description" className="w-full sm:w-72" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <Select label="Location" className="w-full sm:w-64" value={location} onChange={(event) => setLocation(event.target.value)}>
          <option value="">All locations</option>
          {locations.map((option) => <option key={option}>{option}</option>)}
        </Select>
        <FilterGroup label="Resource type" options={types} value={type} onChange={setType} />
        {isAdmin && <FilterGroup label="Resource status" options={statuses} value={state} onChange={setState} />}
      </div>
      <p role="status" className="sr-only">{status === 'ready' && `${shown.length} resources shown`}</p>
      <AsyncContent
        status={status}
        onRetry={retry}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState title="No resources to show">
              {items.length === 0 ? 'No resources have been added yet.' : 'Try a shorter search or clear a filter.'}
            </EmptyState>
          </Card>
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((resource) => (
            <li key={resource.id} className="relative grid rounded-xl focus-within:outline-2 focus-within:outline-brand">
              <Card className="hover:border-brand">
                <div className="flex gap-2">
                  <Badge tone="brand">{resource.type === 'LAB' ? 'Lab' : 'Equipment'}</Badge>
                  {resource.status === 'INACTIVE' && <Badge>Inactive</Badge>}
                </div>
                <h2 className="mt-3 font-semibold break-words">
                  {/* The pseudo-element makes the whole card clickable. */}
                  <a href={`#/resources/${resource.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">{resource.name}</a>
                </h2>
                <p className="mt-1 text-sm break-words text-muted">{resource.description}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li className="flex items-center gap-2">
                    <MapPin aria-hidden="true" className="size-4 shrink-0 text-muted" />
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
