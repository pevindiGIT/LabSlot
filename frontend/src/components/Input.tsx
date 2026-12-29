import { useId, type ComponentProps } from 'react'

export function Input({ label, className = '', ...props }: ComponentProps<'input'> & { label: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        id={id}
        className="min-h-10 w-full rounded-lg border border-control bg-surface px-3 text-sm placeholder:text-muted read-only:border-line read-only:bg-page"
        {...props}
      />
    </div>
  )
}
