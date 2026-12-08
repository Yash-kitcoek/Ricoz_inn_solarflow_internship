import mongoose from 'mongoose'
import app from './app.js'
import { env } from './config/env.js'
import { connectDb } from './config/db.js'
<<<<<<< HEAD
import { startDeadlineReminderScheduler } from './services/taskNotifications.js'
await connectDb()
const stopReminderScheduler = startDeadlineReminderScheduler()
const server = app.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`))
const stop = async () => { stopReminderScheduler(); server.close(); await mongoose.disconnect(); process.exit(0) }
=======
import { deliverEmails } from './services/email.js'
import cron from 'node-cron'
import { runReminders } from './services/netMeteringReminders.js'
await connectDb()
const reminders = cron.schedule('0 8 * * *', () => runReminders().catch(err => console.error('Reminders failed:', err.message)), { timezone: 'UTC' })
const emailWorker = cron.schedule('* * * * *', () => deliverEmails().catch(err => console.error('Email worker failed:',err.message)))
const server = app.listen(env.PORT, () => console.log(`API listening on http://localhost:${env.PORT}`))
const stop = async () => { reminders.stop(); emailWorker.stop(); server.close(); await mongoose.disconnect(); process.exit(0) }
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
process.on('SIGINT', stop); process.on('SIGTERM', stop)
