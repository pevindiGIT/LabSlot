/** All requests to the backend. Tokens and request bodies are never logged. */

// sessionStorage lasts as long as the tab. Any script on the page could read it, so never render untrusted HTML.
const TOKEN_KEY = 'labslot-token'

let token = read()

function read() {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export const hasToken = () => token !== null

export function setToken(next: string | null) {
  token = next
  try {
    if (next) sessionStorage.setItem(TOKEN_KEY, next)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage can be blocked; the session then lasts until reload.
  }
}

export class ApiError extends Error {
  status: number
  /** Messages by request field, from validation failures. */
  fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

let onAuthFailure: (status: 401 | 403) => void = () => {}

export function setAuthFailureHandler(handler: typeof onAuthFailure) {
  onAuthFailure = handler
}

interface Options {
  method?: string
  body?: unknown
  signal?: AbortSignal
  /** False for sign-in and registration, which must not send a token. */
  auth?: boolean
}

export async function api<T>(path: string, { method = 'GET', body, signal, auth = true }: Options = {}): Promise<T> {
  const sent = auth ? token : null
  const headers: Record<string, string> = {}
  if (sent) headers.Authorization = `Bearer ${sent}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const timeout = AbortSignal.timeout(15000)

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  const data: unknown = await response.json().catch(() => null)
  if (response.ok && data !== null) return data as T

  // A late reply to an earlier session's request must not end the current one.
  if (sent && sent === token && (response.status === 401 || response.status === 403)) onAuthFailure(response.status)
  const problem = data as { detail?: string; errors?: Record<string, string> } | null
  const fallback = response.status >= 500 || response.ok ? 'The server had a problem. Try again shortly.' : 'The request was refused.'
  throw new ApiError(response.status, problem?.detail ?? fallback, problem?.errors)
}

export const errorMessage = (error: unknown) => (error instanceof ApiError ? error.message : 'Something went wrong. Try again.')
