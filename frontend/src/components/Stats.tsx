import { Card } from './Card'

export function Stats({ items }: { items: { label: string; value: number | string }[] }) {
  return (
    <Card title="At a glance">
      <dl className="space-y-4">
        {items.map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
