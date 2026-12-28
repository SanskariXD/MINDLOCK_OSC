import test from 'node:test'
import assert from 'node:assert/strict'
import {exchange} from '../api/session.js'
import {uploader,syncText} from '../public/team.js'
import {score} from '../public/case.js'

test('game relay only forwards registration fields and anonymous first decisions to OSC',async()=>{
 const room=crypto.randomUUID(),token=crypto.randomUUID()
 const fake=async(url,options)=>{
  assert.equal(url,'https://osc-aub.in/api/live/mindlock')
  assert.equal(options.redirect,'error')
  const sent=JSON.parse(options.body)
  assert.equal(sent.token,token)
  assert.equal(sent.room,room)
  assert.equal(options.headers.Origin,'https://mindlock-osc.vercel.app')
  assert.deepEqual(Object.keys(sent).sort(),(sent.action==='join'?['action','room','token','team','first','second']:['action','room','token','answers']).sort())
  return Response.json({count:1,score:40})
 }
 for(const action of ['join','sync']){
  const {status}=await exchange('POST',false,{room,token,action,team:'Team',first:'A',second:'B',answers:{count:1},notes:'private',score:1000},fake)
  assert.equal(status,200)
 }
 assert.equal((await exchange('POST',false,{action:'admin'},fake)).status,400)
})
test('sync recovers offline decisions, coalesces and confirms the latest score',async()=>{
 const s={pair:{room:'test',synced:0,token:'token'},answers:{count:1}}
 let calls=0,finish
 const sent=[]
 const sync=uploader(()=>s,()=>{},()=>{},async({answers})=>{
  sent.push(answers)
  if(++calls===1)throw Error('offline')
  if(calls===2)await new Promise(done=>finish=done)
  return {count:Object.keys(answers).length,score:score(answers)}
 })
 await sync()
 assert.match(syncText(s),/Reconnecting/)
 const pending=sync()
 s.answers.shift=0
 await sync()
 finish()
 await pending
 await new Promise(r=>setTimeout(r,25))
 assert.deepEqual(sent,[{count:1},{count:1},{count:1,shift:0}])
 assert.equal(s.pair.synced,2)
 assert.match(syncText(s),/Live/)
})
test('closed workshops stop automatic uploads and show the reason',async()=>{
 const s={pair:{room:'test',synced:0},answers:{count:1}}
 let n=0
 const sync=uploader(()=>s,()=>{},()=>{},async()=>{n++;throw Object.assign(Error('Session closed'),{code:'closed'})})
 await sync()
 await sync()
 assert.equal(n,1)
 assert.equal(syncText(s),'Session closed')
 assert.equal(s.pair.synced,0)
})
