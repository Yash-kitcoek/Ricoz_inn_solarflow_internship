import { api } from './api'

export const acceptedDesigns = '.dwg,.dxf,.pdf,.png,.jpg,.jpeg'
export async function uploadDesign(url, fields) {
  const form = new FormData()
  form.append('file', fields.get('file'))
  fields.delete('file')
  return api(url + '?' + new URLSearchParams(fields), { method: 'POST', form })
}
