import { persistStaged, removeStored } from './storage.js'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { uploadsRoot } from '../middleware/upload.js'

import { AppError } from '../utils/AppError.js'

const signatures = {
  'application/pdf': Buffer.from('%PDF-'),
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
  'image/png': Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
}
export function validDocument(mime, buffer) {
  const prefix = signatures[mime]
  return !!prefix && buffer.subarray(0, prefix.length).equals(prefix)
}
export const documentDir = (id, folder = 'permits') => path.join(uploadsRoot, folder, String(id))
export async function attachDocument(item, user, upload, { folder = 'permits', kind, filter = {} } = {}) {
  if (!upload || !validDocument(upload.mimetype, upload.buffer)) throw new AppError(400, 'File signature must match PDF, JPEG or PNG')
  const name = path.basename(upload.originalname).replace(/[\x00-\x1f\x7f]/g, '').trim()
  if (!name || name.length > 255) throw new AppError(400, 'Invalid document name')
  const doc = { name, file: crypto.randomUUID(), mime: upload.mimetype, uploadedBy: user._id }
  if (kind) doc.kind = kind
  const dir = documentDir(item._id, folder)
  await fs.mkdir(dir, { recursive: true })
  const target = path.join(dir, doc.file)
  await fs.writeFile(target, upload.buffer, { flag: 'wx' })
  try {
    await persistStaged(target, upload.mimetype)
    const result = await item.constructor.updateOne({ _id: item._id, ...filter }, { $push: { documents: doc } })
    if (!result.matchedCount) throw new AppError(404, 'Item not found')
  } catch (err) {
    await removeStored(target)
    throw err
  }
  return name
}
