import { api, ApiError, hasToken, setAuthFailureHandler, setToken } from './api'
import { createStore } from './createStore'
import { noticeStore, notify } from './notify'
import type { Role, User } from './types'

export const roleLabels: Record<Role, string> = { STUDENT: 'Student', LECTURER: 'Lecturer', ADMIN: 'Administrator' }

interface Session {
  status: 'checking' | 'unreachable' | 'anonymous' | 'signedIn'
  user: User | null
}

const anonymous: Session = { status: 'anonymous', user: null }

const store = createStore<Session>(hasToken() ? { status: 'checking', user: null } : anonymous)

export const useSession = store.use

const me = () => api<User>('/api/auth/me')

/** Loads the user behind a stored token, after a reload. */
export async function restoreSession() {
  if (!hasToken()) return
  store.set({ status: 'checking', user: null })
  try {
    store.set({ status: 'signedIn', user: await me() })
  } catch (error) {
    // A 401 has already ended the session. Anything else may be temporary, so the token is kept.
    if (!(error instanceof ApiError && error.status === 401)) store.set({ status: 'unreachable', user: null })
  }
}

export async function login(email: string, password: string) {
  const { accessToken } = await api<{ accessToken: string }>('/api/auth/login', { method: 'POST', body: { email, password }, auth: false })
  setToken(accessToken)
  try {
    store.set({ status: 'signedIn', user: await me() })
    // Drops an earlier "session has ended" message.
    noticeStore.set(null)
  } catch (error) {
    setToken(null)
    throw error
  }
}

/** The backend keeps no sessions and has no logout endpoint: signing out discards the token. */
export function signOut() {
  setToken(null)
  store.set(anonymous)
}

setAuthFailureHandler((status) => {
  if (status === 401) {
    signOut()
    notify('Your session has ended. Sign in again.', true)
  } else if (store.get().user) {
    // The role may have changed since sign-in.
    me().then(
      (user) => store.get().user && store.set({ status: 'signedIn', user }),
      () => {},
    )
  }
})

/** For pages behind the route guard, where a user always exists. */
export function useUser() {
  const { user } = useSession()
  if (!user) throw new Error('This page needs a signed-in user')
  return user
}
