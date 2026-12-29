import { Button } from './Button'

interface FilterGroupProps<T extends string> {
  label: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
}

export function FilterGroup<T extends string>({ label, options, value, onChange }: FilterGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {(Object.keys(options) as T[]).map((key) => (
        <Button key={key} variant={key === value ? 'primary' : 'secondary'} aria-pressed={key === value} onClick={() => onChange(key)}>
          {options[key]}
        </Button>
      ))}
    </div>
  )
}
