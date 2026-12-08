export async function api(path, { method = 'GET', body, form } = {}) {
  const json = form == null && body !== undefined
  const response = await fetch('/api' + path, {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers: json ? { 'Content-Type': 'application/json' } : undefined,
    body: form ?? (json ? JSON.stringify(body) : undefined),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}

