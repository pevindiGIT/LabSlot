import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

// shortcut: four flat pages need no router; add one when pages need URL parameters or route guards.
export function useHashRoute() {
  return useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#\/?/, ''))
}
