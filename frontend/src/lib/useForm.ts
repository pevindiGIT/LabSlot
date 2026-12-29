import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ApiError, errorMessage } from './api'

type Errors<T> = Partial<Record<keyof T, string>>

export interface Failure<T> {
  message?: string
  fields?: Errors<T>
}

/**
 * Turns a server error into form errors. `names` maps request fields to form fields; a field with no
 * matching input is reported in the form-level message instead.
 */
export function failureFrom<T>(error: unknown, inputs: (keyof T & string)[], names: Record<string, keyof T & string> = {}): Failure<T> {
  const fields: Errors<T> = {}
  const rest: string[] = []
  for (const [field, message] of Object.entries(error instanceof ApiError ? error.fields : {})) {
    const name = names[field] ?? (field as keyof T & string)
    if (inputs.includes(name)) fields[name] = message
    else rest.push(message)
  }
  if (Object.keys(fields).length > 0) return { fields, message: rest.join(' ') || undefined }
  return { message: rest.join(' ') || errorMessage(error) }
}

/** Validates on submit, then as the user types. `submit` returns the failure, if any. */
export function useForm<T extends Record<string, string>>(
  initial: T,
  validate: (values: T) => Errors<T>,
  submit: (values: T) => Promise<Failure<T> | undefined>,
) {
  const [values, setValues] = useState(initial)
  const [tried, setTried] = useState(false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<Failure<T>>({})
  const busy = useRef(false)
  const errors: Errors<T> = tried ? validate(values) : {}

  function field(name: keyof T & string) {
    return {
      name,
      value: values[name],
      error: errors[name] ?? failure.fields?.[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setValues({ ...values, [name]: event.target.value })
        setFailure({})
      },
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // A ref, because a second submit can arrive before the state has rendered.
    if (busy.current) return
    const form = event.currentTarget
    setTried(true)
    setFailure({})
    const invalid = Object.entries(validate(values)).find(([, message]) => message)
    if (invalid) {
      const input = form.elements.namedItem(invalid[0])
      if (input instanceof HTMLElement) input.focus()
      return
    }
    busy.current = true
    setPending(true)
    try {
      setFailure((await submit(values)) ?? {})
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  return { values, field, onSubmit, tried, pending, failure: failure.message, fieldErrors: failure.fields }
}
