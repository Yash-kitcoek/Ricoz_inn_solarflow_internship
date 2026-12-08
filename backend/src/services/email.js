import Notification from '../models/Notification.js'
import User from '../models/User.js'
import { accessibleProjectIds } from './access.js'
import { record } from '../models/ActivityLog.js'

export function newEmailDelivery() {
  return process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? { emailState:'pending', emailNext:new Date(), emailAttempts:0 } : {}
}
async function sendEmail(notification, user) {
  const origin = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',')[0].trim()
  const response = await fetch('https://api.resend.com/emails', {
    method:'POST', signal:AbortSignal.timeout(10000),
    headers:{ Authorization:'Bearer '+process.env.RESEND_API_KEY, 'Content-Type':'application/json', 'Idempotency-Key':'notification/'+notification.id },
    body:JSON.stringify({ from:process.env.EMAIL_FROM, to:[user.email], subject:'SolarFlow reminder', text:notification.message+'\n'+origin+notification.link })
  })
  if (!response.ok) throw new Error('Delivery failed: '+response.status)
}
export async function deliverEmails(send = sendEmail) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return
  for (let count=0; count<50; count++) {
    const n = await Notification.findOneAndUpdate({emailState:'pending',emailNext:{$lte:new Date()}},
      {$set:{emailNext:new Date(Date.now()+120000)},$inc:{emailAttempts:1}}, {new:true,sort:{emailNext:1}})
    if (!n) return
    const claim = {_id:n._id,emailAttempts:n.emailAttempts}
    try {
      const user = await User.findOne({_id:n.user,approved:true,active:{$ne:false},emailNotifications:{$ne:false},role:{$in:['admin','project_manager','engineer']}})
      const ids = user && await accessibleProjectIds(user)
      if (!user || ids && !ids.some(id=>id.equals(n.project))) {
        await Notification.updateOne(claim, { emailState:'skipped' }); continue
      }
      await send(n,user)
      await Notification.updateOne(claim,{emailState:'sent'})
      await record({name:'Email delivery'},n.project,'emailed notification',n.id)
    } catch {
      await Notification.updateOne(claim,{emailState:n.emailAttempts>=8?'failed':'pending', emailNext:new Date(Date.now()+60000*2**Math.min(n.emailAttempts,8))})
      if (n.emailAttempts >= 8) await record({name:'Email delivery'},n.project,'email delivery failed',n.id)
    }
  }
}
