import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, randomBytes, createHmac } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

test('manual payouts freeze the quote, serialize release and retry, and reconcile once', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/payout_test_' + randomUUID().replaceAll('-','')
  process.env.MONGODB_URI = uri.href
  process.env.JWT_SECRET = randomUUID()
  process.env.NODE_ENV = 'test'
  process.env.CONTRACTOR_ENCRYPTION_KEY = randomBytes(32).toString('hex')
  process.env.PAYOUT_WEBHOOK_SECRET = randomUUID()
  process.env.UPLOAD_DIR = await mkdtemp(path.join(os.tmpdir(),'payout-files-'))
  const { default: app } = await import('../src/app.js')
  await mongoose.connect(uri.href)
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await mongoose.connection.dropDatabase(); await mongoose.disconnect()
    await rm(process.env.UPLOAD_DIR,{recursive:true,force:true})
  })
  const { Project, User, Contractor, Milestone } = mongoose.models
  const company = await Contractor.create({ companyName:'=Sample' })
  const [finance,pm,admin,other] = await Promise.all(['finance','project_manager','admin','contractor'].map(role =>
    User.create({ name:role, email:role+'@example.test', role, approved:true, passwordHash:'unused' })))
  const project = await Project.create({ code:'Q',name:'Roof',customerName:'Owner',type:'Residential',capacityKw:4,projectManager:pm._id })
  const make = status => Milestone.create({ project:project._id,contractor:company._id,description:'Work',amount:100,status,verifiedBy:admin._id })
  const m = await make('pending_approval'), base = '/milestones/'+m.id
  async function req(user,method,route,status,body,extra={}) {
    const headers = { ...extra }
    if (user) headers.cookie = 'token='+jwt.sign({ sub:user.id },process.env.JWT_SECRET)
    if (body && !(body instanceof FormData)) headers['Content-Type']='application/json'
    const r = await fetch('http://127.0.0.1:'+server.address().port+'/api'+route,{ method,headers,body:body instanceof FormData ? body : JSON.stringify(body) })
    const data = r.headers.get('content-type')?.includes('application/json') ? await r.json() : await r.text()
    assert.equal(r.status,status,method+' '+route+' '+JSON.stringify(data).slice(0,200))
    return data
  }
  await req(pm,'POST','/milestones',400,{project:project.id,contractor:company.id,description:'Bad precision',amount:1.001})
  const details = '/contractors/'+company.id+'/payout-details'
  await req(pm,'PATCH',details,403,{bankAccount:'1234567890'})
  assert.deepEqual((await req(finance,'PATCH',details,200,{bankAccount:'1234567890'})).payoutLast4,{bankAccount:'7890'})
  assert.deepEqual((await req(admin,'PATCH',details,200,{upi:'demo@example'})).payoutLast4,{upi:'mple'})
  assert.ok(!(await req(pm,'GET','/contractors',200)).contractors[0].payoutLast4)
  const stored = await Contractor.collection.findOne({_id:company._id})
  assert.ok(!JSON.stringify(stored).includes('demo@example'))
  const policy = { section:'Example',retentionPercent:5,retentionBase:'before_gst',tdsPercent:2,tdsBase:'before_gst',gstMode:'exclusive',gstPercent:18 }
  const approve = { to:'approved_for_payment',policy }
  await req(finance,'POST',base+'/transition',409,approve)
  await req(finance,'PUT','/payouts/policies',200,policy)
  await req(admin,'POST',base+'/transition',409,approve)
  const quote = (await req(finance,'GET',base+'/quote?section=Example',200)).breakdown
  assert.equal(quote.netPaise,11100)
  await req(finance,'POST',base+'/transition',200,approve)
  await req(finance,'PUT','/payouts/policies',200,{...policy,tdsPercent:0})
  assert.deepEqual((await req(finance,'GET',base+'/quote?section=Example',200)).breakdown,quote)
  const key = randomUUID(), start = () => req(finance,'POST',base+'/release',200,{key})
  await req(pm,'POST',base+'/release',403,{key})
  await Promise.all([start(),start()])
  await req(finance,'POST',base+'/release',409,{key:randomUUID()})
  await req(finance,'POST',base+'/pay',200,{key,status:'failed',reason:'Bank rejected'})
  const retry = randomUUID()
  await req(finance,'POST',base+'/release',409,{key:retry})
  await req(finance,'POST',base+'/release',200,{key:retry,retryOf:key})
  await req(finance,'POST',base+'/pay',409,{key,status:'paid',reference:'stale'})
  const event = { milestone:m.id,result:{key:retry,status:'paid',reference:'bank-123'} }
  const timestamp = String(Math.floor(Date.now()/1000))
  const signature = createHmac('sha256',process.env.PAYOUT_WEBHOOK_SECRET).update(timestamp+'.'+JSON.stringify(event)).digest('hex')
  await req(null,'POST','/payouts/webhook',401,event)
  const callback = () => req(null,'POST','/payouts/webhook',200,event,{'x-payout-timestamp':timestamp,'x-payout-signature':signature})
  await Promise.all([callback(),callback()])
  const paid = await Milestone.findById(m.id)
  assert.equal(paid.status,'paid')
  assert.deepEqual(paid.payoutHistory.map(h=>h.status),['approved_for_payment','processing','failed','processing','paid'])
  assert.equal(paid.attempts.length,2)
  const csv = await req(finance,'GET','/payouts/export.csv',200)
  assert.ok(csv.includes('111.00') && csv.includes('bank-123') && csv.includes("'=Sample"))
  await req(pm,'GET','/payouts/export.csv',403)
  const legacy = await make('approved_for_payment'), legacyBase = '/milestones/'+legacy.id
  await req(finance,'POST',legacyBase+'/release',409,{key:randomUUID()})
  await req(finance,'POST',legacyBase+'/freeze',409,{policy})
  await req(finance,'POST',legacyBase+'/freeze',200,{policy:{...policy,tdsPercent:0}})
  const manualKey = randomUUID()
  await req(finance,'POST',legacyBase+'/release',200,{key:manualKey})
  await req(finance,'POST',legacyBase+'/pay',400,{key:manualKey,status:'paid'})
  await req(finance,'POST',legacyBase+'/pay',200,{key:manualKey,status:'paid',reference:'bank-456'})
  const invoice = await make('awaiting_evidence'), invoiceBase='/milestones/'+invoice.id+'/invoice'
  await req(pm,'PUT',invoiceBase,200,{number:'INV-1',date:new Date()})
  const file = bytes => { const form=new FormData(); form.append('document',new Blob([bytes],{type:'application/pdf'}),'invoice.pdf');return form }
  await req(pm,'POST',invoiceBase+'/files',400,file('wrong'))
  await req(pm,'POST',invoiceBase+'/files',201,file('%PDF-1.4'))
  const saved = await Milestone.findById(invoice.id)
  assert.equal(saved.invoice.number,'INV-1')
  const url=invoiceBase+'/files/'+saved.documents[0].id
  assert.equal(await req(finance,'GET',url,200),'%PDF-1.4')
  await req(other,'GET',url,404)
})
