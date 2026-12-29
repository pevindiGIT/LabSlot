import { buttonClass } from '../components/buttonClass'
import { PageLayout } from '../components/PageLayout'
import { ForbiddenState } from '../components/States'
import { useUser } from '../lib/session'
import { useHashRoute } from '../lib/useHashRoute'
import { ResourceDetail } from './ResourceDetail'
import { ResourceEditor } from './ResourceEditor'
import { ResourceList } from './ResourceList'

export function Resources() {
  const isAdmin = useUser().role === 'ADMIN'
  const { id, action } = useHashRoute()
  const editing = id === 'new' || action === 'edit'

  if (editing && !isAdmin) {
    return (
      <PageLayout title="Resources" description="Labs and equipment you can request.">
        <ForbiddenState title="You cannot open this page" action={<a href="#/resources" className={buttonClass()}>Browse resources</a>}>
          Only administrators can add or edit resources.
        </ForbiddenState>
      </PageLayout>
    )
  }
  if (editing) return <ResourceEditor id={id === 'new' ? undefined : id} />
  return id ? <ResourceDetail id={id} /> : <ResourceList />
}
