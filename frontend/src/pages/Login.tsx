import { AuthLayout } from '../components/AuthLayout'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { login } from '../lib/session'
import { failureFrom, useForm } from '../lib/useForm'
import { emailError } from '../lib/validation'

export function Login() {
  const { field, onSubmit, pending, failure } = useForm(
    { email: '', password: '' },
    ({ email, password }) => ({
      email: emailError(email),
      password: password ? undefined : 'Enter your password.',
    }),
    async (form) => {
      try {
        await login(form.email.trim(), form.password)
      } catch (error) {
        return failureFrom<typeof form>(error, ['email', 'password'])
      }
    },
  )

  return (
    <AuthLayout
      title="Sign in"
      description="Use your university account."
      footer={<>New to LabSlot? <a href="#/register" className="font-medium text-brand hover:underline">Create an account</a></>}
    >
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        {failure && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{failure}</p>}
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <Input label="Password" type="password" autoComplete="current-password" {...field('password')} />
        <Button type="submit" className="w-full" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </AuthLayout>
  )
}
