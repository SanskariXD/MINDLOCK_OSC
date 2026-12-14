// Exercise the same action dispatcher as the buttons, without a browser dependency.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {questions,people,ids} from '../public/case.js'
const memory=new Map(),handlers={}
const root={innerHTML:'',focus(){}}
const dialog={addEventListener(){},close(){},showModal(){},querySelector(){return null}}
const dummy={scrollIntoView(){},addEventListener(){},querySelectorAll(){return []}}
globalThis.document={
 body:{classList:{toggle(){}}},
 querySelector(name){return name==='#game'?root:name==='#overlay'?dialog:['.pinboard','.strips','.inset'].includes(name)?dummy:null},
 addEventListener(name,fn){handlers[name]=fn}
}
globalThis.localStorage={setItem(k,v){memory.set(k,v)},getItem(k){return memory.get(k)??null}}
globalThis.window={addEventListener(){}}
globalThis.Image=class {}
await import('../public/main.js')
const state=()=>JSON.parse(memory.get('mindlock:402:v1')??null)
function play(...actions){
 for(const item of actions){
  assert.ok(root.innerHTML.includes('data-do="'+item+'"')||dialog.innerHTML?.includes('data-do="'+item+'"'),'Expected '+item+' on '+state()?.page)
  handlers.click({target:{closest(){return {dataset:{do:item}}}}})
 }
}
function route(right=true,follow='words'){
 play('new','watch','advance','advance','advance','recall')
 const answer=id=>{
  const q=questions[id]
  play('pick:'+id+':'+(right?q.correct:(q.correct+1)%q.options.length))
  assert.equal(state().feedback,id)
  assert.ok(root.innerHTML.includes(q.concept))
  if(id.startsWith('ask')){
   assert.ok(!root.innerHTML.includes('data-do="after"'))
   play('follow:'+follow)
   assert.equal(state().follow[id],follow)
  }
  play('after')
 }
 answer('count');answer('shift');play('confidence:High');answer('bench')
 play('lab','look:drawer','uncover','align');answer('drawer')
 play('look:terminal','sheet');answer('terminal')
 play('look:print','sheet');answer('print')
 play('look:safe','visual');answer('safe')
 play('archive','look:cue','word:Ice');answer('cue')
 play('look:key','pull:0','pull:2');answer('key')
 play('look:tag','sheet');answer('tag')
 play('voices')
 for(const p of Object.keys(people)){play('person:'+p,'listen');answer(p)}
 play('talk')
 for(const p of Object.keys(people)){play('person:'+p);answer(people[p].q)}
 play('links')
 for(let i=0;i<3;i++)play('card:'+2*i,'card:'+(right?2*i+1:(2*i+3)%6),'link','after')
 play('order')
 if(right)play('slot:0','slot:3','slot:2','slot:5','slot:3','slot:4')
 play('checkOrder','after');answer('counter');answer('recover')
 if(!right)play('retryUnit')
 play('take:1','verdict')
 answer('verdict');answer('red');answer('ethics')
 play('epilogue','epilogue','epilogue')
 assert.equal(state().page,'report')
 assert.equal(Object.keys(state().answers).length,ids.length)
 assert.equal(state().evidence.at(-1),'drive')
 assert.ok(root.innerHTML.includes('Investigation report'))
 play('home','continue')
 assert.equal(state().page,'report')
}
test('perfect route, optional clues and questions in the witness’s own words',()=>{
 route(true)
 assert.ok(root.innerHTML.includes('1000<small> / 1000'))
})
test('every incorrect first decision still ends with the backup and a personal report',()=>{
 play('home','restart');route(false,'record')
 assert.ok(root.innerHTML.includes('Revisit your phrasing'))
})
