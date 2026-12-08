export async function api(path, { method = 'GET', body, form } = {}) {
<<<<<<< HEAD
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body))
  })
  const contentType = response.headers.get('content-type') || ''
  const result = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    const error = new Error(result?.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return result
=======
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
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}
