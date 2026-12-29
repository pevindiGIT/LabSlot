import { useId, type ComponentProps, type ReactNode } from 'react'

interface FieldProps {
  label: string
  hint?: string
  error?: string
  className?: string
}

const control =
  'min-h-10 w-full rounded-lg border border-control bg-surface px-3 text-sm placeholder:text-muted aria-invalid:border-bad'

interface Aria {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

function Field({ label, hint, error, className = '', children }: FieldProps & { children: (aria: Aria) => ReactNode }) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': message ? messageId : undefined })}
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-bad' : 'text-muted'}`}>{message}</p>
      )}
    </div>
  )
}

export function Input({ label, hint, error, className, ...props }: FieldProps & ComponentProps<'input'>) {
  return (
    <Field {...{ label, hint, error, className }}>
      {(aria) => <input {...aria} className={`${control} read-only:border-line read-only:bg-page`} {...props} />}
    </Field>
  )
}

export function Textarea({ label, hint, error, className, ...props }: FieldProps & ComponentProps<'textarea'>) {
  return (
    <Field {...{ label, hint, error, className }}>
      {(aria) => <textarea {...aria} rows={3} className={`${control} py-2`} {...props} />}
    </Field>
  )
}

export function Select({ label, hint, error, className, children, ...props }: FieldProps & ComponentProps<'select'>) {
  return (
    <Field {...{ label, hint, error, className }}>
      {(aria) => (
        <select {...aria} className={control} {...props}>
          {children}
        </select>
      )}
    </Field>
  )
}
