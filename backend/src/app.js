import mongoose from 'mongoose'
import reports, { audit } from './routes/reports.js'
import { origins, csrf, limitTransfers, validateDeployment } from './middleware/hardening.js'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'
import { env } from './config/env.js'
import { notFound, errorHandler } from './middleware/error.js'
import { connectDb } from './config/db.js'
import auth from './routes/auth.js'
import users from './routes/users.js'
import projects from './routes/projects.js'
import permits from './routes/permits.js'
import permitTemplates from './routes/permitTemplates.js'
import notifications from './routes/notifications.js'
import settings from './routes/settings.js'
import designs, { designShares } from './routes/designs.js'
import netMetering from './routes/netMetering.js'
import contractors from './routes/contractors.js'
import milestones from './routes/milestones.js'
import dashboard from './routes/dashboard.js'
<<<<<<< HEAD
import tasks from './routes/tasks.js'
import reports from './routes/reports.js'
import notifications from './routes/notifications.js'
import customer from './routes/customer.js'
import supportRequests from './routes/supportRequests.js'
=======
import payouts, { callback as payoutCallback } from './routes/payouts.js'
validateDeployment(env, process.env)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
const app = express()
app.disable('x-powered-by'); app.set('trust proxy', env.TRUST_PROXY_HOPS)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }), cors({ origin: origins(env.CLIENT_ORIGIN), credentials: true }), cookieParser())
if (env.NODE_ENV !== 'test') app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', { skip: req => req.path.startsWith('/api/design-shares/') }))
app.use(csrf(env.COOKIE_SAMESITE, origins(env.CLIENT_ORIGIN)), limitTransfers)
app.get('/api/health', async (req, res) => {
  try { await connectDb(); await mongoose.connection.db.command({ ping: 1 }); res.set('Cache-Control','no-store').json({ ok:true }) }
  catch { res.status(503).json({ ok:false }) }
})
app.use(async (req, res, next) => {
  try {
    await connectDb()
    next()
  } catch (err) {
    next(err)
  }
})
app.use('/api/payouts/webhook', payoutCallback)
app.use(express.json({ limit: '100kb' }))
app.use('/api/payouts', payouts)
app.use('/api/auth', auth); app.use('/api/users', users); app.use('/api/projects', projects); app.use('/api/permits', permits); app.use('/api/net-metering', netMetering)
app.use('/api/contractors', contractors); app.use('/api/milestones', milestones); app.use('/api/dashboard', dashboard)
<<<<<<< HEAD
app.use('/api/tasks', tasks); app.use('/api/reports', reports)
app.use('/api/notifications', notifications)
app.use('/api/customer', customer); app.use('/api/support-requests', supportRequests)
=======
app.use('/api/permit-templates', permitTemplates)
app.use('/api/notifications', notifications)
app.use('/api/settings', settings)
app.use('/api/audit', audit)
app.use('/api/reports', reports)
app.use('/api/designs', designs)
app.use('/api/design-shares', designShares)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
app.use(notFound, errorHandler)
export default app
