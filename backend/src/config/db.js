import dns from 'node:dns'
import mongoose from 'mongoose'
import { env } from './env.js'
export async function connectDb() {
  if (mongoose.connection.readyState === 1) return
  if (mongoose.connection.readyState === 2) return mongoose.connection.asPromise()
  if (process.platform === 'win32' && env.MONGODB_URI.startsWith('mongodb+srv')) {
    try { dns.setServers(['8.8.8.8', '1.1.1.1']) } catch {}
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  console.log('MongoDB connected')
  // Older databases have a non-partial reminder index that rejects task notifications; rebuild to match the schema.
  const { default: Notification } = await import('../models/Notification.js')
  await Notification.syncIndexes().catch(err => console.error('Notification index sync failed:', err.message))
}
