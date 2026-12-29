import { useEffect, useState } from 'react'
import { api, ApiError, errorMessage } from './api'
import { createStore } from './createStore'

export type LoadStatus = 'loading' | 'error' | 'ready'

const version = createStore(0)

/** Call after changing anything, so every visible list and detail is fetched again. */
export const invalidate = () => version.set(version.get() + 1)

interface Result<T> {
  path: string
  key: string
  data?: T
  error?: unknown
}

/** GETs `path`, or nothing while it is null. Data already shown stays while it is refreshed. */
export function useApi<T>(path: string | null) {
  const current = version.use()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T>>()
  const key = `${current} ${attempt} ${path}`

  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      (data) => !controller.signal.aborted && setResult({ path, key, data }),
      (error: unknown) => !controller.signal.aborted && setResult({ path, key, error }),
    )
    return () => controller.abort()
  }, [path, key])

  const mine = result?.path === path ? result : undefined
  const failed = mine?.error !== undefined
  const status: LoadStatus = !mine || (failed && mine.key !== key) ? 'loading' : failed ? 'error' : 'ready'
  const code = mine?.error instanceof ApiError ? mine.error.status : undefined

  return {
    status,
    data: status === 'ready' ? mine?.data : undefined,
    message: failed ? errorMessage(mine.error) : undefined,
    /** True when the server says there is no such thing, including a malformed id. */
    missing: code === 404 || code === 400,
    retry: () => setAttempt((n) => n + 1),
  }
}

/** The number of items a list endpoint would return. */
export function useCount(path: string) {
  const { data } = useApi<{ totalElements: number }>(`${path}${path.includes('?') ? '&' : '?'}size=1`)
  return data?.totalElements
}
