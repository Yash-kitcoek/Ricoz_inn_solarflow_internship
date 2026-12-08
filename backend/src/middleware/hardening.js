import rateLimit from 'express-rate-limit'
import { AppError } from '../utils/AppError.js'
export const origins = value => value.split(',').map(s => s.trim())
export function validateDeployment(env, settings) {
  if (Boolean(settings.RESEND_API_KEY) !== Boolean(settings.EMAIL_FROM)) throw new Error('Set RESEND_API_KEY and EMAIL_FROM together')
  if (settings.S3_BUCKET && (!settings.S3_ENDPOINT || !settings.S3_ACCESS_KEY || !settings.S3_SECRET_KEY))
    throw new Error('Configure the S3 endpoint and credentials for this bucket')
  if (env.NODE_ENV !== 'production') return
  if (env.JWT_SECRET.length < 32) throw new Error('Production JWT_SECRET requires at least 32 characters')
  
  // Allow running without S3 for demos/hackathons (uses local uploads)
  if (!process.env.ALLOW_LOCAL_UPLOADS && (!settings.S3_BUCKET || new URL(settings.S3_ENDPOINT).protocol !== 'https:')) {
    throw new Error('Production uploads require a private bucket with an HTTPS S3 endpoint. Set ALLOW_LOCAL_UPLOADS=true to use local storage (not recommended for production)')
  }
  
  for (const value of origins(env.CLIENT_ORIGIN)) {
    const origin = new URL(value)
    if (origin.protocol !== 'https:' || origin.origin !== value || value.includes('*')) throw new Error('Configure exact HTTPS frontend origins')
  }
}
export function csrf(sameSite, allowed) {
  return (req,res,next) => {
    if (sameSite !== 'none' || ['GET','HEAD','OPTIONS'].includes(req.method) || req.path === '/api/payouts/webhook') return next()
    if (!req.cookies?.token && req.headers.authorization?.startsWith('Bearer ')) return next()
    if (!allowed.includes(req.get('Origin'))) return next(new AppError(403,'Trusted request origin required'))
    next()
  }
}
const limit = (max,message) => rateLimit({ windowMs: 15*60000, limit:max, standardHeaders:true, legacyHeaders:false, message:{error:message} })
const upload = limit(90,'Upload limit reached. Try again later.')
const download = limit(30,'Export limit reached. Try again later.')
export function limitTransfers(req,res,next) {
  if (req.is('multipart/form-data')) return upload(req,res,next)
  if (/\.csv\/?$/i.test(req.path)) return download(req,res,next)
  next()
}
