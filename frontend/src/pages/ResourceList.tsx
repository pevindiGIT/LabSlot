import { useEffect, useState } from 'react'
import { MapPin, Package, Plus, Users } from 'lucide-react'
import { Badge } from '../components/Badge'
import { buttonClass } from '../components/buttonClass'
import { Card } from '../components/Card'
import { FilterGroup } from '../components/FilterGroup'
import { Input, Select } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { Pagination } from '../components/Pagination'
import { AsyncContent, EmptyState } from '../components/States'
import { useUser } from '../lib/session'
import type { Page, Resource } from '../lib/types'
import { useApi } from '../lib/useApi'

const types = { ALL: 'All', LAB: 'Labs', EQUIPMENT: 'Equipment' }
const statuses = { ALL: 'Any status', ACTIVE: 'Active', INACTIVE: 'Inactive' }

export function ResourceList() {
  const isAdmin = useUser().role === 'ADMIN'
  const [type, setType] = useState<keyof typeof types>('ALL')
  const [state, setState] = useState<keyof typeof statuses>('ALL')
  const [location, setLocation] = useState('')
  const [search, setSearch] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)

  // One request after typing pauses, not one per key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Administrators use the endpoint that includes inactive resources.
  const endpoint = isAdmin ? '/api/admin/resources' : '/api/resources'
  const params = new URLSearchParams({ page: String(page), size: '12', sort: 'name' })
  if (type !== 'ALL') params.set('type', type)
  if (state !== 'ALL') params.set('status', state)
  if (location) params.set('location', location)
  if (keyword) params.set('keyword', keyword)
  const request = useApi<Page<Resource>>(`${endpoint}?${params}`)
  const shown = request.data?.content ?? []
  const filtered = Boolean(type !== 'ALL' || state !== 'ALL' || location || keyword)
  // shortcut: the location choices come from the first 100 resources; add a locations endpoint beyond that.
  const all = useApi<Page<Resource>>(`${endpoint}?size=100&sort=location`)
  const locations = [...new Set(all.data?.content.map((resource) => resource.location))]

  /** Changing a filter returns to the first page. */
  const filter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setPage(0)
  }

  if (page > 0 && request.data && page >= request.data.totalPages) setPage(Math.max(0, request.data.totalPages - 1))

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
        <Input label="Search" type="search" placeholder="Name or description" className="w-full sm:w-72" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select label="Location" className="w-full sm:w-64" value={location} onChange={(event) => filter(setLocation)(event.target.value)}>
          <option value="">All locations</option>
          {locations.map((option) => <option key={option}>{option}</option>)}
        </Select>
        <FilterGroup label="Resource type" options={types} value={type} onChange={filter(setType)} />
        {isAdmin && <FilterGroup label="Resource status" options={statuses} value={state} onChange={filter(setState)} />}
      </div>
      <p role="status" className="sr-only">{request.data && `${request.data.totalElements} resources found`}</p>
      <AsyncContent
        status={request.status}
        message={request.message}
        onRetry={request.retry}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState title="No resources to show">
              {filtered ? 'Try a shorter search or clear a filter.' : 'No resources have been added yet.'}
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
      <Pagination page={page} totalPages={request.data?.totalPages ?? 0} onChange={setPage} />
    </PageLayout>
  )
}
