const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')
let accessToken = null
let refreshPromise = null

export function setAccessToken(token) { accessToken = token || null }
export function getAccessToken() { return accessToken }

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_ORIGIN}/api/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (response) => { const payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(payload.error?.message || 'Session expired.'); accessToken = payload.data.accessToken; return payload.data })
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}
export function restoreSession() { return refreshAccessToken() }

export async function api(path, options = {}) {
  const { method = 'GET', body, signal, authenticated = true, retry = true } = options
  const headers = new Headers(options.headers || {})
  if (body !== undefined && !(body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (authenticated && accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const response = await fetch(`${API_ORIGIN}/api${path}`, { method, headers, credentials: 'include', signal, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) })
  if (response.status === 401 && authenticated && retry && !path.startsWith('/auth/')) {
    try { await refreshAccessToken(); return api(path, { ...options, retry: false }) } catch { accessToken = null }
  }
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(payload.error?.message || `Request failed (${response.status}).`)
    error.status = response.status; error.code = payload.error?.code; error.fields = payload.error?.fields
    throw error
  }
  return payload.data ?? payload
}

export async function authenticate(path, body) {
  const result = await api(path, { method: 'POST', body, authenticated: false })
  if (result.accessToken) setAccessToken(result.accessToken)
  return result
}

export { API_ORIGIN }
