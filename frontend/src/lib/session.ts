import { useSyncExternalStore } from 'react'

export type Role = 'STUDENT' | 'LECTURER' | 'ADMIN'

export interface User {
  fullName: string
  email: string
  role: Role
}

export const roleLabels: Record<Role, string> = { STUDENT: 'Student', LECTURER: 'Lecturer', ADMIN: 'Administrator' }

// UI-only sign-in: anyone can edit this storage, so the backend must enforce every permission.
const KEY = 'labslot-preview-user'

function load(): User | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as User | null
    return stored && Object.hasOwn(roleLabels, stored.role) ? stored : null
  } catch {
    return null
  }
}

let current = load()
const listeners = new Set<() => void>()

function set(user: User | null) {
  current = user
  try {
    if (user) sessionStorage.setItem(KEY, JSON.stringify(user))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage can be blocked; the session then lasts until reload.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const signIn = (user: User) => set(user)
export const signOut = () => set(null)
export const useSession = () => useSyncExternalStore(subscribe, () => current)

/** For pages behind the route guard, where a user always exists. */
export function useUser() {
  const user = useSession()
  if (!user) throw new Error('This page needs a signed-in user')
  return user
}
