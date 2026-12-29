import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

// shortcut: a few flat pages need no router; add one when pages need URL parameters.
export function useHashRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#\/?/, ''))
  const [path, query] = hash.split('?')
  return { path, query: new URLSearchParams(query) }
}
