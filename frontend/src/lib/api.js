import { handleDemoRequest } from './demoApi'

let demoMode = false
// Frontend-only deployments opt in to the in-memory demo API. A real deployment must surface backend errors,
// otherwise a sleeping or failing backend would silently swap users onto fake data.
const demoFallback = () => process.env.NEXT_PUBLIC_DEMO_FALLBACK === 'true'
export const isDemoMode = () => demoMode

export async function api(path, options = {}) {
  const { method = 'GET', body, form } = options
  if (demoMode) return handleDemoRequest(path, options)

  const json = form == null && body !== undefined
  let response
  try {
    response = await fetch('/api' + path, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers: json ? { 'Content-Type': 'application/json' } : undefined,
      body: form ?? (json ? JSON.stringify(body) : undefined),
    })
  } catch (err) {
    if (!demoFallback()) throw Object.assign(new Error('Cannot reach the server. Check your connection and try again.'), { status: 0, cause: err })
    demoMode = true
    return handleDemoRequest(path, options)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // When no backend server is deployed, proxies return HTML/text or platform JSON without a string error.
    if (demoFallback() && (typeof data?.error !== 'string' || response.status >= 502)) {
      demoMode = true
      return handleDemoRequest(path, options)
    }
    const error = new Error(data?.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}
