import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

test('admin lifecycle, one-time reset, scoped exports, audit filters and delivery', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/admin_test_'+randomUUID().replaceAll('-','')
  Object.assign(process.env,{MONGODB_URI:uri.href,JWT_SECRET:randomUUID(),NODE_ENV:'test',COOKIE_SAMESITE:'none',CLIENT_ORIGIN:'https://solar.example'})
  const { default: app } = await import('../src/app.js')
  const { deliverEmails } = await import('../src/services/email.js')
  await mongoose.connect(uri.href)
  const server=app.listen(0,'127.0.0.1')
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await mongoose.connection.dropDatabase();await mongoose.disconnect()})
  const {User,Project,Contractor,Milestone,PermitItem,Notification,ActivityLog}=mongoose.models
  const password=randomUUID(), passwordHash=await bcrypt.hash(password,4)
  const company=await Contractor.create({companyName:'Builder'})
  const [admin,pm,engineer,contractor,finance]=await Promise.all(['admin','project_manager','engineer','contractor','finance'].map(role=>
    User.create({name:role,email:role+'@example.test',role,approved:true,passwordHash,contractor:role==='contractor'?company._id:null})))
  const token=u=>jwt.sign({sub:u.id},process.env.JWT_SECRET)
  async function req(user,method,path,status,body,headers={}) {
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api'+path,{method,headers:{
      ...(user && {cookie:'token='+(typeof user==='string'?user:token(user))}),Origin:'https://solar.example',
      ...(body && {'Content-Type':'application/json'}),...headers},body:body&&JSON.stringify(body)})
    const data=res.headers.get('content-type')?.includes('application/json')?await res.json():await res.text()
    assert.equal(res.status,status,method+' '+path+' '+JSON.stringify(data).slice(0,200))
    return {data,headers:res.headers}
  }
  const health=await req(null,'GET','/health',200)
  assert.equal(health.headers.get('x-content-type-options'),'nosniff')
  assert.equal(health.headers.get('access-control-allow-origin'),'https://solar.example')
  assert.equal((await req(null,'GET','/health',200,undefined,{Origin:'https://other.example'})).headers.get('access-control-allow-origin'),null)
  await req(admin,'PATCH','/users/'+pm.id,403,{active:false},{Origin:'https://other.example'})
  await req(admin,'PATCH','/users/'+admin.id,409,{role:'finance'})
  await req(admin,'PATCH','/users/'+admin.id,409,{active:false})
  const originalCommand=mongoose.connection.db.command
  mongoose.connection.db.command=async()=>{throw Error('unavailable')}
  try { await req(null,'GET','/health',503) } finally { mongoose.connection.db.command=originalCommand }
  const login=async(email,pw,status=200)=>(await req(null,'POST','/auth/login',status,{email,password:pw})).headers.get('set-cookie')?.match(/token=([^;]+)/)?.[1]
  const old=await login(pm.email,password)
  await req(admin,'PATCH','/users/'+pm.id,200,{active:false})
  await req(old,'GET','/auth/me',401)
  await login(pm.email,password,403)
  await req(admin,'PATCH','/users/'+pm.id,200,{active:true,name:'Manager',email:'manager@example.test'})
  await req(old,'GET','/auth/me',401)
  const session=await login('manager@example.test',password)
  async function reset(){return (await req(admin,'POST','/users/'+pm.id+'/reset-password',200)).data.path.split('#')[1]}
  const superseded=await reset(),current=await reset(), newPassword=randomUUID()
  await req(null,'POST','/auth/reset-password',400,{token:superseded,password:newPassword})
  await req(null,'POST','/auth/reset-password',200,{token:current,password:newPassword})
  await req(null,'POST','/auth/reset-password',400,{token:current,password:newPassword})
  await req(session,'GET','/auth/me',401)
  await login('manager@example.test',password,401)
  const managerToken=await login('manager@example.test',newPassword)
  const expired=await reset()
  await User.updateOne({_id:pm._id},{resetExpires:new Date(0)})
  await req(null,'POST','/auth/reset-password',400,{token:expired,password:newPassword})
  const mkProject=(code,people)=>Project.create({code,name:code,customerName:'Owner',type:'Residential',capacityKw:1,...people})
  const own=await mkProject('OWN',{projectManager:pm._id,engineer:engineer._id}), outside=await mkProject('OTHER',{})
  const outsider=await Contractor.create({companyName:'Other'})
  for(const [p,c] of [[own,company],[outside,outsider]]){
    await PermitItem.create({project:p._id,title:p.code})
    await Milestone.create({project:p._id,contractor:c._id,description:p.code,amount:100,status:'pending_approval'})
  }
  for(const [actor,all,permits,payments] of [[admin,true,true,true],[managerToken,false,true,true],[engineer,false,true,false],[contractor,false,false,true],[finance,true,false,true]]){
    for(const [name,allowed] of [['projects',true],['permits',permits],['payments',payments]]){
      const {data}=await req(actor,'GET','/reports/'+name+'.csv',allowed?200:403)
      if(allowed){assert.ok(data.includes('OWN'));assert.equal(data.includes('OTHER'),all)}
    }
    if(actor!==admin) {
      await req(actor,'GET','/audit',403);await req(actor,'GET','/audit/export.csv',403)
      await req(actor,'POST','/users/'+pm.id+'/reset-password',403)
      assert.equal((await req(actor,'GET','/dashboard',200)).data.admin,undefined)
    }
  }
  await req(admin,'PATCH','/contractors/'+company.id,200,{companyName:'Renamed',active:false})
  await req(admin,'POST','/milestones',404,{project:own.id,contractor:company.id,description:'New',amount:50})
  await req(admin,'PATCH','/contractors/'+company.id,200,{active:true})
  await req(admin,'POST','/milestones',201,{project:own.id,contractor:company.id,description:'New',amount:50})
  assert.equal((await req(admin,'GET','/dashboard',200)).data.admin.awaitingApproval,2)
  for(const [project,actor,at] of [[own,pm,'2026-01-01'],[own,pm,'2026-01-02'],[outside,pm,'2026-01-02'],[own,admin,'2026-01-02']]){
    await ActivityLog.collection.insertOne({project:project._id,actor:actor._id,action:'fixture',detail:'=formula',at:new Date(at)})
  }
  const q='?project='+own.id+'&user='+pm.id+'&action=fixture&from=2026-01-01&to=2026-01-03'
  const a=(await req(admin,'GET','/audit'+q+'&limit=1',200)).data,b=(await req(admin,'GET','/audit'+q+'&limit=1&page=2',200)).data
  assert.equal(a.total,2);assert.notEqual(a.entries[0]._id,b.entries[0]._id)
  assert.equal((await req(admin,'GET','/audit'+q.replace('to=2026-01-03','to=2026-01-02'),200)).data.total,1)
  const csv=(await req(admin,'GET','/audit/export.csv'+q,200)).data
  assert.ok(csv.includes("'=formula"));assert.equal(csv.trim().split('\r\n').length,3)
  await req(admin,'GET','/audit?project=invalid',400)
  const note=()=>Notification.create({user:pm._id,project:own._id,item:new mongoose.Types.ObjectId(),type:'permit_due',message:'Due',link:'/permits',emailState:'pending',emailNext:new Date(),emailAttempts:0})
  process.env.RESEND_API_KEY=randomUUID();process.env.EMAIL_FROM='test@example.test'
  await req(managerToken,'PATCH','/auth/preferences',200,{emailNotifications:false})
  let sent=0
  await note();await deliverEmails(async()=>{sent++})
  assert.equal(sent,0)
  await req(managerToken,'PATCH','/auth/preferences',200,{emailNotifications:true})
  const n=await note()
  await deliverEmails(async()=>{throw Error('temporary')})
  assert.equal((await Notification.findById(n.id)).emailState,'pending')
  await Notification.updateOne({_id:n.id},{emailNext:new Date()})
  await Promise.all([deliverEmails(async()=>{sent++}),deliverEmails(async()=>{sent++})])
  assert.equal(sent,1);assert.equal((await Notification.findById(n.id)).emailState,'sent')
  const queued=await note()
  const stub=t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://api.resend.com/emails')
    assert.equal(options.headers['Idempotency-Key'],'notification/'+queued.id)
    assert.deepEqual(JSON.parse(options.body).to,['manager@example.test'])
    return new Response('{}',{status:200})
  })
  await deliverEmails()
  assert.equal(stub.mock.callCount(),1)
  stub.mock.restore()
  assert.equal((await Notification.findById(queued.id)).emailState,'sent')
  // Two admins trying to deactivate one another cannot remove the last admin.
  const second=await User.create({name:'Second',email:'second@example.test',role:'admin',approved:true,passwordHash})
  const {editUser}=await import('../src/services/accounts.js')
  await Promise.allSettled([editUser(admin.id,{active:false}),editUser(second.id,{active:false})])
  assert.ok(await User.countDocuments({role:'admin',approved:true,active:{$ne:false}})>=1)
})
