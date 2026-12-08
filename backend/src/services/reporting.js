export function csvCell(value) {
  let text = String(value ?? '')
  if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export async function csv(res, name, columns, cursor, values) {
  res.set('Cache-Control','no-store').attachment(name).type('text/csv')
  res.write(columns.map(csvCell).join(',') + '\r\n')
  try {
    for await (const row of cursor) {
      if (res.destroyed) break
      if (!res.write(values(row).map(csvCell).join(',') + '\r\n')) {
        await new Promise(resolve => {
          const done = () => { res.off('drain',done); res.off('close',done); resolve() }
          res.once('drain',done); res.once('close',done)
        })
      }
    }
    res.end()
  } finally { await cursor.close() }
}
export function auditFilter({ project, user, action, from, to }) {
  const filter = {}
  if (project) filter.project = project
  if (user) filter.actor = user
  if (action) filter.action = action
  if (from || to) filter.at = { ...(from && { $gte: from }), ...(to && { $lt: to }) }
  return filter
}
