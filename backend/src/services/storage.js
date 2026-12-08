import { Client } from 'minio'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import 'dotenv/config'
import { AppError } from '../utils/AppError.js'

export const uploadsRoot = path.resolve(process.env.UPLOAD_DIR || (process.env.VERCEL ? '/tmp/uploads' : 'uploads'))

const bucket = process.env.S3_BUCKET
let client
if (bucket) {
  const endpoint = new URL(process.env.S3_ENDPOINT)
  client = new Client({ endPoint: endpoint.hostname, port: Number(endpoint.port) || undefined, useSSL: endpoint.protocol === 'https:',
    accessKey: process.env.S3_ACCESS_KEY, secretKey: process.env.S3_SECRET_KEY, region: process.env.S3_REGION || 'us-east-1' })
}
export function storageKey(file) {
  const key = path.relative(uploadsRoot, file)
  if (!key || key.startsWith('..') || path.isAbsolute(key)) throw new AppError(400, 'Invalid upload path')
  return key.split(path.sep).join('/')
}
export async function persistStaged(file, mime) {
  const key = storageKey(file)
  if (!client) return
  try { await client.fPutObject(bucket, key, file, { 'Content-Type': mime }) }
  finally { await unlink(file) }
}
export async function removeStored(file) {
  const key = storageKey(file)
  if (client) await client.removeObject(bucket, key)
  await unlink(file).catch(e => { if (e.code !== 'ENOENT') throw e })
}
export async function sendStored(res, file, next) {
  const key = storageKey(file)
  res.set('Cache-Control','private, no-store')
  if (!client) return res.sendFile(file, { cacheControl: false }, err => { if (err) next(new AppError(err.statusCode || 500, 'File unavailable')) })
  try {
    const stream = await client.getObject(bucket, key)
    await pipeline(stream, res)
  } catch (err) {
    if (!res.headersSent) throw new AppError(['NoSuchKey','NotFound'].includes(err.code) ? 404 : 503, 'File unavailable')
    res.destroy()
  }
}
