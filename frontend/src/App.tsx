import { useEffect } from 'react'
import { AppShell } from './components/AppShell'
import { buttonClass } from './components/buttonClass'
import { ForbiddenState } from './components/States'
import { useSession } from './lib/session'
import { useHashRoute } from './lib/useHashRoute'
import { pages } from './navigation'
import { Login } from './pages/Login'
import { Register } from './pages/Register'

/** Where the route guard sends this visitor instead, or null to stay. */
function redirectFor(path: string, signedIn: boolean) {
  const isAuthPage = path === 'login' || path === 'register'
  if (!signedIn) return isAuthPage ? null : 'login'
  return pages.some((page) => page.path === path) ? null : ''
}

function App() {
  const { path } = useHashRoute()
  const user = useSession()
  const redirect = redirectFor(path, user !== null)
  const page = pages.find((candidate) => candidate.path === path)

  useEffect(() => {
    // replace, so Back does not return to a page that only redirects again.
    if (redirect !== null) window.location.replace(`#/${redirect}`)
  }, [redirect])

  useEffect(() => {
    if (page) document.title = `${page.label} · LabSlot`
    window.scrollTo(0, 0)
  }, [page])

  if (redirect !== null) return null
  if (!user) return path === 'register' ? <Register /> : <Login />
  if (!page) return null

  return (
    <AppShell current={path}>
      {page.roles.includes(user.role) ? (
        <page.Page key={path} />
      ) : (
        <ForbiddenState title="You cannot open this page" action={<a href="#/" className={buttonClass()}>Go to dashboard</a>}>
          Your account does not have access to {page.label}.
        </ForbiddenState>
      )}
    </AppShell>
  )
}

export default App
