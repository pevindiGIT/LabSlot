import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

// shortcut: a few flat pages need no router; add one when pages need URL parameters.
export function useHashRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.replace(/^#\/?/, ''))
  const [path, query] = hash.split('?')
  // '#/resources/chem/edit' has section 'resources', id 'chem' and action 'edit'.
  const [section = '', id, action] = path.split('/')
  return { path, section, id, action, query: new URLSearchParams(query) }
}
