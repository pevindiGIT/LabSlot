import { useId, type ComponentProps } from 'react'

interface InputProps extends ComponentProps<'input'> {
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, className = '', ...props }: InputProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className="min-h-10 w-full rounded-lg border border-control bg-surface px-3 text-sm placeholder:text-muted read-only:border-line read-only:bg-page aria-invalid:border-bad"
        {...props}
      />
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-bad' : 'text-muted'}`}>{message}</p>
      )}
    </div>
  )
}
