import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { once } from 'node:events'
import { validateDeployment, limitTransfers } from '../src/middleware/hardening.js'
test('production requires HTTPS frontend origins, private storage configuration and a strong signing secret',()=>{
  const env={ NODE_ENV:'production', JWT_SECRET:'x'.repeat(32), CLIENT_ORIGIN:'https://solar.example' }
  const s3={ S3_BUCKET:'private',S3_ENDPOINT:'https://objects.example',S3_ACCESS_KEY:'test',S3_SECRET_KEY:'test' }
  validateDeployment(env,s3)
  assert.throws(()=>validateDeployment(env,{}))
  assert.throws(()=>validateDeployment({...env,JWT_SECRET:'short'},s3))
  assert.throws(()=>validateDeployment({...env,CLIENT_ORIGIN:'https://*.example'},s3))
  assert.throws(()=>validateDeployment(env,{...s3,S3_ENDPOINT:'http://objects.example'}))
  assert.throws(()=>validateDeployment(env,{...s3,EMAIL_FROM:'example@test.example'}))
})
test('multipart requests and CSV exports have independent rate limits',async t=>{
  const app=express()
  app.use(limitTransfers);app.use((req,res)=>res.sendStatus(200))
  const server=app.listen(0,'127.0.0.1')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port
  for(let i=0;i<31;i++) assert.equal((await fetch(base+'/export.csv')).status,i===30?429:200)
  for(let i=0;i<91;i++) assert.equal((await fetch(base+'/upload',{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary=t'},body:'--t--'})).status,i===90?429:200)
  assert.equal((await fetch(base+'/normal')).status,200)
})
