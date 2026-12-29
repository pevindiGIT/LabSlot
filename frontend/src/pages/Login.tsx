import { AuthLayout } from '../components/AuthLayout'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { demoAccounts, DEMO_PASSWORD } from '../data/sample'
import { roleLabels, signIn } from '../lib/session'
import { useForm } from '../lib/useForm'
import { emailError } from '../lib/validation'

export function Login() {
  const { setValues, field, onSubmit, pending, failure } = useForm(
    { email: '', password: '' },
    ({ email, password }) => ({
      email: emailError(email),
      password: password ? undefined : 'Enter your password.',
    }),
    ({ email, password }) => {
      const account = demoAccounts.find((demo) => demo.email === email.trim().toLowerCase())
      // One message for both cases, so it does not reveal which emails exist.
      if (!account || password !== DEMO_PASSWORD) return 'Email or password is incorrect.'
      signIn(account)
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
      <div className="mt-6 border-t border-line pt-4">
        <p className="text-sm text-muted">This is a preview. Fill in a demo account:</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {demoAccounts.map((account) => (
            <Button key={account.email} variant="secondary" disabled={pending} onClick={() => setValues({ email: account.email, password: DEMO_PASSWORD })}>
              {roleLabels[account.role]}
            </Button>
          ))}
        </div>
      </div>
    </AuthLayout>
  )
}
