import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {readFile,readdir} from 'node:fs/promises'
import {scenes,optics,prepare,ready} from '../public/scenes.js'
import {questions,groups,ids,validate,points,score,maxScore,chapterOf,chapters,people} from '../public/case.js'
import {handle,makeRow,resultList} from '../server/standings.js'
import {volatileStore,bucketStore} from '../server/storage.js'
const perfect=Object.fromEntries(ids.map(k=>[k,questions[k].correct]))
const input=()=>({id:randomUUID(),alias:'QA Team 04',answers:perfect})
const submission=(body)=>({method:'POST',headers:{'content-type':'application/json'},body})
test('all seven chapters have unique scored decisions and deeper explanations',()=>{
 assert.equal(groups.length,7)
 assert.equal(ids.length,25)
 assert.equal(Object.keys(questions).length,new Set(ids).size)
 for(const [id,q] of Object.entries(questions)){
  assert.ok(ids.includes(id))
  assert.ok(q.why.length>75&&q.deep.length>70,id)
  assert.ok(q.options[q.correct]);assert.equal(points(id,q.correct),40)
  for(let i=0;i<q.options.length;i++)assert.ok([0,20,40].includes(points(id,i)))
 }
 chapters.forEach(([name,pages],i)=>pages.split(' ').forEach(page=>assert.equal(chapterOf(page),i)))
})
test('a complete first pass is worth 1000, and an empty log scores zero',()=>{
 assert.equal(score(perfect),1000);assert.equal(maxScore,1000);assert.equal(score({}),0)
 for(const p of Object.values(people)){
  assert.equal(p.replies.length,questions[p.q].options.length)
  assert.equal(points(p.q,questions[p.q].half),20)
  assert.deepEqual(p.replies.map((_,i)=>points(p.q,i)).sort((a,b)=>a-b),[0,20,40])
 }
})
test('the API ignores a supplied score, rejects edited answers and omits private notes',()=>{
 const inputRow={...input(),score:99999,answers:{...perfect,askV:0},notes:'Personal reflection'}
 const r=makeRow(inputRow)
 assert.equal(r.score,980);assert.equal(r.chapters.reduce((a,b)=>a+b),r.score)
 assert.ok(!('notes' in r));assert.ok(!('answers' in r))
 for(const a of [{},[],null,{...perfect,x:0},{...perfect,safe:'1'},{...perfect,print:3},{...perfect,count:-1}]){
  assert.ok(!validate(a));assert.throws(()=>makeRow({...inputRow,answers:a}))
 }
 for(const alias of ['=sum(1,2)','"hello"','+9123444','X','<script>','a'.repeat(25),'@Name','-42','ab\ncd'])assert.throws(()=>makeRow({...inputRow,alias}))
 assert.equal(makeRow({...inputRow,alias:'ತಂಡ 4'}).alias,'ತಂಡ 4')
})
test('only an authorized organizer can retrieve chapter totals and all aliases',async()=>{
 const key=randomUUID(),hash=createHash('sha256').update(key).digest('hex'),store=volatileStore()
 const get=async key=>handle({method:'GET',headers:key?{authorization:'Bearer '+key}:{}},store,hash)
 const row=input()
 await handle(submission(row),store)
 await handle(submission({...row,alias:'Edited'}),store)
 for(let i=0;i<28;i++)await handle(submission(input()),store)
 const pub=await get()
 assert.equal(pub.count,29);assert.equal(pub.rows.length,25)
 assert.deepEqual(Object.keys(pub.rows[0]),['alias','score'])
 assert.equal(pub.rows.find(x=>x.alias==='Edited'),undefined)
 await assert.rejects(get('wrong'),{status:403})
 const admin=await get(key)
 assert.equal(admin.rows.length,29);assert.equal(admin.rows[0].chapters.length,7)
 assert.ok(!('id' in admin.rows[0]))
 await assert.rejects(handle({...submission(row),headers:{'content-type':'application/json','sec-fetch-site':'cross-site'}},store),{status:403})
})
test('ranks use points, then submission time',()=>{
 const a=makeRow(input(),1),b=makeRow({...input(),alias:'Latest'},2),c=makeRow({...input(),alias:'Fewest',answers:{...perfect,order:1}},0)
 assert.deepEqual(resultList([b,a,c]).rows.map(r=>r.alias),[a.alias,b.alias,c.alias])
})
test('private blob writer retries a simultaneous create and stale read without dropping rows',async()=>{
 class Conflict extends Error{}
 let db=new Map()
 const fake={BlobPreconditionFailedError:Conflict,
  async get(path,config){assert.equal(config.access,'private');const r=db.get(path);return r?{stream:r.value,blob:{etag:r.etag}}:null},
  async put(path,value,opts){
   assert.equal(opts.access,'private')
   const r=db.get(path)
   if(r&&!opts.allowOverwrite)throw Error('Already exists')
   if(r&&opts.ifMatch!==r.etag)throw new Conflict()
   db.set(path,{value,etag:randomUUID()})
  }}
 const store=bucketStore(fake,'test'),row=makeRow(input())
 const batch=Array.from({length:4},()=>({...row,id:row.id[0]+randomUUID().slice(1)}))
 await Promise.all(batch.map(r=>store.add(r)))
 await store.add(batch[1]);assert.equal((await store.list()).length,4)
})
test('HD shooting assets are standalone, valid and within the chapter budget', async()=>{
 const files=await readdir('public/assets/hd')
 const keys=Object.keys(scenes)
 assert.deepEqual(new Set(files),new Set([...optics,...Object.values(scenes).flat()].map(name=>name+'.webp')))
 const sizes={}
 for(const name of files){
  const file=await readFile('public/assets/hd/'+name)
  const id=name.replace('.webp','')
  sizes[id]=file.length
  assert.equal(file.toString('ascii',0,4),'RIFF',name)
  assert.equal(file.readUInt32LE(4)+8,file.length,'Truncated file '+name)
  assert.equal(file.toString('ascii',8,12),'WEBP',name)
  const codec=file.toString('ascii',12,16)
  assert.match(codec,/^VP8[ X]$/,name)
  const extended=codec==='VP8X'
  const w=extended?file.readUIntLE(24,3)+1:file.readUInt16LE(26)&16383
  const h=extended?file.readUIntLE(27,3)+1:file.readUInt16LE(28)&16383
  if(/^(hero|frame[1-4]|desk|cork|registry|bath|brief)$/.test(id))assert.ok(w>=1672&&h>=940,name)
  if(/^(watch|cassette|ledger|dossier|maya|julian|vance|drive|recorder|reverse|folder|loupe)$/.test(id)){
   assert.ok(extended&&file[20]&16,'Missing transparency on '+name)
   assert.ok(Math.max(w,h)>=(['folder','recorder'].includes(id)?540:750),name)
  }
 }
 for(const key of optics)assert.ok(sizes[key]<160000)
 assert.ok(sizes.hero<175000)
 for(const scene of keys){
  const size=scenes[scene].reduce((sum,id)=>sum+sizes[id],0)
  assert.ok(size<1100000,scene+' requires '+size+' bytes')
 }
})
test('concurrent loads coalesce, wait for slow decoding and recover from a failed image',async t=>{
 const pending=[]
 const old=globalThis.Image
 t.after(()=>{globalThis.Image=old})
 globalThis.Image=class {
  decode(){return new Promise((resolve,reject)=>pending.push({resolve,reject}))}
 }
 const keys=['quick','delayed']
 const counts=[]
 const first=prepare(keys,n=>counts.push(n))
 const other=prepare(keys,()=>{})
 assert.equal(pending.length,2)
 pending[0].resolve()
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(counts,[1])
 assert.equal(ready(keys),false)
 pending[1].reject(new Error('offline'))
 await Promise.all([first,other].map(p=>assert.rejects(p,/offline/)))
 const retry=prepare(keys,()=>{})
 assert.equal(pending.length,3)
 pending[2].resolve()
 await retry
 assert.equal(ready(keys),true)
})
test('each typeface is packaged locally with an open font license',async()=>{
 const files=await readdir('public/type')
 for(const family of ['dm-sans','dm-mono','montserrat','lora']){
  const fonts=files.filter(name=>name.toLowerCase().startsWith(family.replace('-','')+'_')&&name.endsWith('.woff'))
  assert.ok(fonts.length,family)
  for(const name of fonts){
   const data=await readFile('public/type/'+name)
   assert.equal(data.toString('ascii',0,4),'wOFF',name)
   assert.equal(data.readUInt32BE(8),data.length,name)
  }
  assert.match(await readFile('public/type/'+family+'-LICENSE.txt','utf8'),/OPEN FONT LICENSE/i)
 }
})
