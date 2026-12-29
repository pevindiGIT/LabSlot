// The limits mirror the backend's RegisterRequest and LoginRequest.

export function emailError(email: string) {
  const value = email.trim()
  if (!value) return 'Enter your email address.'
  if (value.length > 254) return 'Email can be at most 254 characters.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter an email address like name@university.edu.'
}

export function fullNameError(name: string) {
  const value = name.trim()
  if (!value) return 'Enter your full name.'
  if (value.length > 100) return 'Name can be at most 100 characters.'
}

export function newPasswordError(password: string) {
  if (!password) return 'Create a password.'
  if (password.length < 8 || password.length > 72) return 'Use 8 to 72 characters.'
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.'
  // BCrypt's limit is in bytes, and non-ASCII characters take more than one.
  if (new TextEncoder().encode(password).length > 72) return 'This password is too long. Use fewer special characters.'
}

export function lengthError(value: string, label: string, min: number, max: number) {
  const length = value.trim().length
  if (length === 0 && min > 0) return `Enter ${label}.`
  if (length < min) return `Use at least ${min} characters.`
  if (length > max) return `Use at most ${max} characters.`
}

export function countError(value: string, required: boolean) {
  if (!value.trim()) return required ? 'Enter a number.' : undefined
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1 || number > 100000) return 'Enter a whole number from 1 to 100000.'
}

/** `date` is yyyy-mm-dd and `time` hh:mm, as the native inputs give them, in local time. */
export const toDate = (date: string, time: string) => new Date(`${date}T${time}`)

export function bookingErrors({ date, from, to }: { date: string; from: string; to: string }, now = new Date()) {
  const errors: { date?: string; from?: string; to?: string } = {}
  if (!date) errors.date = 'Choose a date.'
  else if (toDate(date, '23:59') < now) errors.date = 'Choose today or a later date.'
  if (!from) errors.from = 'Choose a start time.'
  else if (date && !errors.date && toDate(date, from) <= now) errors.from = 'The start time must be in the future.'
  if (!to) errors.to = 'Choose an end time.'
  else if (from && to <= from) errors.to = 'The end time must be after the start time.'
  return errors
}
