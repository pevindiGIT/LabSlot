import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { PageLayout } from '../components/PageLayout'
import { user } from '../data/sample'

export function Profile() {
  return (
    <PageLayout title="Profile" description="Your account details.">
      <Card title="Account" className="max-w-xl">
        <div className="space-y-4">
          <Input label="Full name" value={user.fullName} readOnly />
          <Input label="Email" type="email" value={user.email} readOnly />
          <Input label="Role" value={user.role === 'LECTURER' ? 'Lecturer' : 'Student'} readOnly />
          <p className="text-sm text-muted">These details are sample data and cannot be edited.</p>
        </div>
      </Card>
    </PageLayout>
  )
}
