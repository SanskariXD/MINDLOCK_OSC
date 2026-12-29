import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,storageKey,commitChoice,advance} from '../public/progress.js'
import {finishedPair,getPrints,locateCase,witnessKey,lineup} from '../public/witness.js'
import {ids,questions} from '../public/case.js'
import {exchange} from '../api/session.js'
test('postscript refuses unfinished, unsigned, practice and partial cases and never updates a score',async()=>{
 const s=fresh(),room=crypto.randomUUID(),token=crypto.randomUUID()
 s.pair={team:'Test',room,token}
 let sent=0
 const mock=async(body)=>{
  sent++
  assert.deepEqual(body,{action:'witness',room,token})
  return {prints:[1,13],sequence:7}
 }
 for(const id of ids){
  assert.equal(finishedPair(s),false)
  commitChoice(s,id,questions[id].correct,'','end')
  assert.equal(finishedPair(s),false)
  await assert.rejects(getPrints(s,mock))
  advance(s)
 }
 assert.equal(sent,0)
 assert.equal(finishedPair(s),true)
 assert.equal(finishedPair({...s,pair:{team:'Practice'}}),false)
 s.page='report'
 const raw=JSON.stringify(s)
 const key=storageKey+':live:'+room
 const storage={getItem:k=>k===key?raw:null,length:1,key:()=>key}
 assert.equal(locateCase(storage,'other'),undefined)
 const restored=locateCase(storage,room)
 assert.equal(witnessKey(restored).startsWith(storageKey),false)
 assert.deepEqual(locateCase(storage,null),restored)
 assert.deepEqual(await getPrints(restored,mock),{prints:[1,13],sequence:7})
 assert.equal(JSON.stringify(restored),raw)
 await assert.rejects(getPrints(restored,async()=>({prints:[4,4],sequence:9})))
 await exchange('POST',false,{room,token,action:'witness',answers:s.answers,score:400,team:'test'},async(_,options)=>{
   assert.deepEqual(JSON.parse(options.body),{room,token,action:'witness'})
   return Response.json({prints:[1,13],sequence:7})
 })
})
test('no pairing loses its correct seal in randomized recall',()=>{
 for(let a=0;a<16;a++)for(let b=0;b<16;b++)if(a!==b)for(let person=0;person<2;person++){
  const values=lineup({prints:[a,b],sequence:a*761+b*93},person)
  assert.equal(new Set(values).size,4)
  assert.ok(values.includes(a)&&values.includes(b))
  assert.ok(values.every(x=>x>=0&&x<=15))
 }
})
