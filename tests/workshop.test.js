import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {readFile,readdir} from 'node:fs/promises'
import {sep} from 'node:path'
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
test('the four original PNGs and two WebP conversions match their reference checksums',async()=>{
 const digests={
  'questioning.png':'3fc8777670526bdcdd26ec391d85567b7199d123154fc9b6bd041732670147fe',
  'darkroom.webp':'197e3775f9487be6970b70173273e3315e870ba36f70f4b98b315ee7bedd2f57',
  'wall.png':'e111b6e76e861040ed290e025ac56c12a8874973e1eb25c325b0d5046aabf6b0',
  'strings.webp':'b3577b0d99a2a7090de9dce6987d21929c716d646906b4641a88088282694ed2',
  'registry.png':'3d8f0592ca6f867722dfb88937febd64dece2a762437aa767722c88e5c2f000d',
  'tabletop.png':'c4bedc1ad4d9536c2289260753debc2f9c230a24552cd05a09aca78797e64460'
 }
 for(const [name,digest] of Object.entries(digests)){
  const bytes=await readFile('public/assets/source/'+name)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,name)
 }
})
test('the camera reel, set textures and separate witness images are intact WebP files',async()=>{
 const textures=(await readdir('public/assets',{recursive:true})).filter(f=>f.endsWith('.webp')).map(path=>path.split(sep).join('/'))
 for(const name of ['title/empty','room/bath','room/cork','room/felt','cast/julian','cast/vance']){
  assert.ok(textures.includes(name+'.webp'),'Missing texture '+name)
 }
 for(const path of ['art/tape.webp',...textures.map(name=>'assets/'+name)]){
  const file=await readFile('public/'+path)
  assert.equal(file.toString('ascii',0,4),'RIFF',path)
  assert.equal(file.readUInt32LE(4)+8,file.length,'Truncated file '+path)
  assert.equal(file.toString('ascii',8,12),'WEBP',path)
  const codec=file.toString('ascii',12,16)
  assert.match(codec,/^VP8[ LX]$/,path)
  // The seated actors are laid over the interview room. An opaque export
  // would hide the table and lamp behind a rectangular background.
  if(path.startsWith('assets/cast/')){
   const alpha=codec==='VP8X' ? file[20]&0x10 : codec==='VP8L' && file[24]&0x10
   assert.ok(alpha,'Missing transparent channel in '+path)
  }
 }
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
