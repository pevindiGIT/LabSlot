import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { roleLabels, signOut, useUser } from '../lib/session'

export function Profile() {
  const user = useUser()
  return (
    <PageLayout title="Profile" description="Your account details.">
      <Card title="Account" className="max-w-xl">
        <div className="space-y-4">
          <Input label="Full name" value={user.fullName} readOnly />
          <Input label="Email" type="email" value={user.email} readOnly />
          <Input label="Role" value={roleLabels[user.role]} readOnly />
          <p className="text-sm text-muted">This is a preview account. Details cannot be edited.</p>
          <Button variant="secondary" onClick={signOut}>Sign out</Button>
        </div>
      </Card>
    </PageLayout>
  )
}
