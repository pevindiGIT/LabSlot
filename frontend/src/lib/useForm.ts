import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'

type Errors<T> = Partial<Record<keyof T, string>>

/**
 * Validates on submit, then as the user types. A valid form shows a pending state for a moment, as a
 * request would, before `submit` runs; `submit` returns a message if it fails.
 */
export function useForm<T extends Record<string, string>>(
  initial: T,
  validate: (values: T) => Errors<T>,
  submit: (values: T) => string | undefined,
) {
  const [values, setValues] = useState(initial)
  const [tried, setTried] = useState(false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const errors: Errors<T> = tried ? validate(values) : {}

  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function field(name: keyof T & string) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setValues({ ...values, [name]: event.target.value })
        setFailure(undefined)
      },
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setTried(true)
    setFailure(undefined)
    const invalid = Object.entries(validate(values)).find(([, message]) => message)
    if (invalid) {
      const input = event.currentTarget.elements.namedItem(invalid[0])
      if (input instanceof HTMLElement) input.focus()
    } else {
      setPending(true)
      timer.current = window.setTimeout(() => {
        setFailure(submit(values))
        setPending(false)
      }, 600)
    }
  }

  return { values, setValues, field, onSubmit, tried, pending, failure }
}
