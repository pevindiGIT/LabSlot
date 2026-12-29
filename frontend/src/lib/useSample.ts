import { useEffect, useState } from 'react'
import { useHashRoute } from './useHashRoute'

export type LoadStatus = 'loading' | 'error' | 'ready'

/**
 * Stands in for an API request until the backend is connected. Add ?state=loading, ?state=empty or
 * ?state=error to a page's address to preview that state.
 */
export function useSample<T>(data: T[]) {
  const { path, query } = useHashRoute()
  const forced = query.get('state')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [loading])

  const status: LoadStatus = loading || forced === 'loading' ? 'loading' : forced === 'error' ? 'error' : 'ready'

  function retry() {
    window.location.hash = `#/${path}`
    setLoading(true)
  }

  return { status, items: forced === 'empty' ? [] : data, retry }
}
