import { useState } from 'react'
import { AuthLayout } from '../components/AuthLayout'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { api, ApiError } from '../lib/api'
import { notify } from '../lib/notify'
import { login, roleLabels } from '../lib/session'
import { failureFrom, useForm } from '../lib/useForm'
import { emailError, fullNameError, newPasswordError } from '../lib/validation'

// ADMIN accounts cannot be self-registered.
const roles = ['STUDENT', 'LECTURER'] as const

export function Register() {
  const [role, setRole] = useState<(typeof roles)[number]>('STUDENT')
  const { field, onSubmit, pending, failure } = useForm(
    { fullName: '', email: '', password: '' },
    ({ fullName, email, password }) => ({
      fullName: fullNameError(fullName),
      email: emailError(email),
      password: newPasswordError(password),
    }),
    async (form) => {
      const email = form.email.trim()
      try {
        await api('/api/auth/register', {
          method: 'POST',
          body: { fullName: form.fullName.trim(), email, password: form.password, role },
          auth: false,
        })
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) return { message: 'Email is already registered. Sign in instead.' }
        return failureFrom<typeof form>(error, ['fullName', 'email', 'password'], { passwordWithinByteLimit: 'password' })
      }
      try {
        await login(email, form.password)
      } catch {
        notify('Your account was created. Sign in to continue.')
        window.location.hash = '#/login'
      }
    },
  )

  return (
    <AuthLayout
      title="Create an account"
      description="For students and lecturers."
      footer={<>Already registered? <a href="#/login" className="font-medium text-brand hover:underline">Sign in</a></>}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {failure && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{failure}</p>}
        <Input label="Full name" autoComplete="name" {...field('fullName')} />
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <Input label="Password" type="password" autoComplete="new-password" hint="8 to 72 characters, with a letter and a number." {...field('password')} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">I am a</legend>
          <div className="flex gap-5">
            {roles.map((option) => (
              <label key={option} className="flex min-h-10 items-center gap-2 text-sm">
                <input type="radio" name="role" className="size-4 accent-brand" checked={role === option} onChange={() => setRole(option)} />
                {roleLabels[option]}
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? 'Creating account…' : 'Create account'}</Button>
      </form>
    </AuthLayout>
  )
}
