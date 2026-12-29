import { useEffect } from 'react'
import { AppShell } from './components/AppShell'
import { Button } from './components/Button'
import { buttonClass } from './components/buttonClass'
import { ErrorState, ForbiddenState, LoadingState } from './components/States'
import { Toaster } from './components/Toaster'
import { restoreSession, signOut, useSession } from './lib/session'
import { useHashRoute } from './lib/useHashRoute'
import { pages } from './navigation'
import { Login } from './pages/Login'
import { Register } from './pages/Register'

/** Where the route guard sends this visitor instead, or null to stay. */
function redirectFor(section: string, signedIn: boolean) {
  const isAuthPage = section === 'login' || section === 'register'
  if (!signedIn) return isAuthPage ? null : 'login'
  return pages.some((page) => page.path === section) ? null : ''
}

// Once per page load, outside React so that it cannot run twice.
restoreSession()

function Screen() {
  const { path, section } = useHashRoute()
  const { status, user } = useSession()
  // Nothing is decided until a stored token has been checked.
  const settled = status === 'anonymous' || status === 'signedIn'
  const redirect = settled ? redirectFor(section, user !== null) : null
  const page = pages.find((candidate) => candidate.path === section)

  useEffect(() => {
    // replace, so Back does not return to a page that only redirects again.
    if (redirect !== null) window.location.replace(`#/${redirect}`)
  }, [redirect])

  useEffect(() => {
    if (page) document.title = `${page.label} · LabSlot`
    window.scrollTo(0, 0)
  }, [page, path])

  if (!settled) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-8">
        {status === 'checking' ? (
          <LoadingState />
        ) : (
          <>
            <ErrorState onRetry={restoreSession} message="The server could not be reached." />
            <Button variant="ghost" className="w-full" onClick={signOut}>Sign out</Button>
          </>
        )}
      </main>
    )
  }
  if (redirect !== null) return null
  if (!user) return section === 'register' ? <Register /> : <Login />
  if (!page) return null

  return (
    <AppShell current={section}>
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

function App() {
  return (
    <>
      <Screen />
      <Toaster />
    </>
  )
}

export default App
