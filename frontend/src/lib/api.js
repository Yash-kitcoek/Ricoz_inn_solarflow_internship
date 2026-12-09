import { handleDemoRequest } from './demoApi'

let demoMode = false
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
  } catch {
    demoMode = true
    return handleDemoRequest(path, options)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // When no backend server is deployed, proxies return HTML/text or platform JSON without a string error.
    if (typeof data?.error !== 'string' || response.status >= 502) {
      demoMode = true
      return handleDemoRequest(path, options)
    }
    const error = new Error(data?.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}
