import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ids, notes, people, questions, score, validate, initialPick} from '../public/case.js'
import {fresh, storageKey, recordNote, recordMiss, commitChoice, advance} from '../public/progress.js'
import {clips, enable, playSample} from '../public/sound.js'
import {coach} from '../public/guide.js'
import {mount as lab} from '../public/lab.js'
import {mount as interview} from '../public/interview.js'

const reload = state => JSON.parse(JSON.stringify(state))
const correct = id => questions[id].correct
const wrong = id => questions[id].options.findIndex((_, i) => i !== correct(id) && i !== questions[id].half)

// Visit the lab and the witnesses out of directory order. Each action specifies
// its own next scene, and the player can reload during any concept explanation.
const route = [
  ['watch', 'count shift bench'],
  ['lab', 'drawer terminal safe print'],
  ['archive', 'cue key tag'],
  ['voices', 'vance julian maya'],
  ['talk', 'askJ askM askV'],
  ['links', 'link0 link1 link2'],
  ['order', 'order'], ['counter', 'counter'], ['recover', 'recover'],
  ['verdict', 'verdict'], ['red', 'red'], ['ethics', 'ethics']
].flatMap(([page, keys]) => keys.split(' ').map(id => ({page,id})))

function investigate(choose) {
  let s = fresh()
  s.page = 'watch'
  for (const [i, {page,id}] of route.entries()) {
    if (id === 'verdict') {
      recordNote(s,'drive')
      s.page = 'verdict'
    }
    assert.equal(s.page, page)
    const next = id === 'recover' ? 'recover' : route[i+1]?.page ?? 'end'
    const pick = choose(id)
    const label = id === 'order' ? 'First submitted timeline' : ''
    assert.equal(commitChoice(s,id,pick,label,next), true, id)
    s = reload(s)
    assert.equal(s.page, page)
    assert.deepEqual(s.lesson, {id,next})
    assert.equal(s.choices[id], label || questions[id].options[pick])
    assert.equal(s.finished, undefined, 'Read the final explanation before finishing')
    assert.equal(commitChoice(s,id,correct(id),'Edited','intro'), false)
    assert.equal(advance(s), true)
    assert.equal(s.lesson, undefined)
    const saved = reload(s)
    assert.equal(commitChoice(s,id,correct(id),'Edited','intro'), false)
    assert.equal(advance(s), false)
    assert.deepEqual(s, saved)
    assert.equal(s.answers[id], pick)
  }
  assert.equal(s.page, 'end')
  assert.ok(s.finished >= s.started)
  assert.equal(validate(s.answers), true)
  assert.deepEqual(s.evidence, [...route.map(r=>r.id).filter(id=>notes[id]), 'drive'])
  return s
}

test('new investigations isolate notes, scene state and tutorial history from prior saves', () => {
  assert.equal(storageKey, 'mindlock:402:v3')
  const s = fresh()
  assert.equal(s.page,'intro')
  const baseline = reload(s)
  s.extras.watch = {watched:true}
  s.guided.frame = true
  s.notes = 'My observations'
  recordNote(s,'count')
  recordNote(s,'count')
  recordNote(s,'not-an-exhibit')
  commitChoice(s,'count',0,'','watch')
  assert.deepEqual(s.evidence,['count'])
  assert.deepEqual({...fresh(),started:baseline.started}, baseline)
})

test('all 25 lessons resume from saves, including a zero score and partial interview credit', () => {
  assert.deepEqual(route.map(r=>r.id).sort(), [...ids].sort())
  assert.equal(score(investigate(correct).answers), 1000)
  assert.equal(score(investigate(wrong).answers), 0)
  assert.equal(score(investigate(id => questions[id].half >= 0 ? questions[id].half : correct(id)).answers), 940)
})

test('a miss on any one decision costs 40 even after a successful retry', () => {
  for (const missed of ids) {
    const s = investigate(id => id === missed ? wrong(id) : correct(id))
    assert.equal(score(s.answers), 960, missed)
  }
})

test('a pending lesson blocks other decisions without dropping personal notes or scene state', () => {
  let s = fresh()
  s.page = 'links'
  s.extras.board = {first:{link0:{index:1,label:'An unverified link'}}}
  s.notes = 'Remember to check the network cable.'
  s.confidence = 'High'
  s.word = 'Ice'
  s.guided.boardTest = true
  commitChoice(s,'link0',1,'An unverified link','links')
  const saved = reload(s)
  s = reload(saved)
  assert.equal(commitChoice(s,'link1',0,'Another link','order'), false)
  assert.deepEqual(s, saved)
  assert.equal(advance(s), true)
  assert.equal(commitChoice(s,'link1',0,'Another link','links'), true)
  assert.equal(score(s.answers),40)
})

test('omitting any decision prevents completion, even after the remaining lessons', () => {
  for (const missing of ids) {
    const s = fresh()
    for (const id of ids.filter(id=>id!==missing)) {
      commitChoice(s,id,correct(id),'','watch')
      advance(s)
    }
    assert.equal(validate(s.answers),false,missing)
    assert.equal(s.finished,undefined,missing)
    assert.equal(advance(s),false)
  }
})

test('unknown decisions and invalid option types or ranges leave the save untouched', () => {
  const s = fresh(), original = reload(s)
  for (const id of ['missing','__proto__','constructor','drive',undefined]) {
    assert.throws(()=>commitChoice(s,id,0,'','watch'), /Invalid choice/)
  }
  for (const id of ids) {
    for (const pick of [-1,questions[id].options.length,0.5,'0',false,null,undefined,NaN]) {
      assert.throws(()=>commitChoice(s,id,pick,'','watch'), /Invalid choice/)
    }
  }
  assert.deepEqual(s, original)
})

// Record the scheduled triangle oscillators, excluding the room tone queued
// during enable(). This checks the actual hallway mapping used by playSample.
test('the hallway reproduces only the safe latch rhythm and pitches', t => {
  const attacks = []
  const param = () => ({
    setValueAtTime(v){this.value=v}, cancelScheduledValues(){}, setTargetAtTime(){},
    linearRampToValueAtTime(){}, exponentialRampToValueAtTime(){}
  })
  const node = () => ({
    gain:param(), frequency:param(), Q:param(), delayTime:param(), connect(){}, stop(){},
    start(time){if(this.type==='triangle') attacks.push([time,this.frequency.value])}
  })
  const old = globalThis.AudioContext
  globalThis.AudioContext = class {
    currentTime=0
    sampleRate=8000
    state='running'
    createGain=node
    createDelay=node
    createOscillator=node
    createBufferSource=node
    createBiquadFilter=node
    createBuffer(){return {getChannelData:()=>new Float32Array(0)}}
    async suspend(){}
  }
  t.after(()=>{
    enable(false)
    if (old === undefined) delete globalThis.AudioContext
    else globalThis.AudioContext = old
  })
  assert.equal(enable(true),true)
  const listen = id => {
    attacks.length = 0
    assert.equal(playSample(id), true)
    return attacks.map(([at,hz])=>[Number((at-attacks[0][0]).toFixed(3)),hz])
  }
  const hallway = listen('X')
  assert.deepEqual(hallway, [[0,870],[.17,870],[.91,125]])
  assert.deepEqual(clips.map((_,i)=>listen(String(i))), clips)
  assert.deepEqual(clips.filter(c=>JSON.stringify(c)===JSON.stringify(hallway)), [clips[correct('safe')]])
  assert.equal(playSample('unknown'), false)
})

test('muted investigators can compare accessible pitch traces and use the same answer path', () => {
  const element = () => ({
    setAttribute(key,value){this[key]=value}, classList:{toggle(){}}
  })
  const buttons = ['X','0','1','2'].map(clip=>({...element(),dataset:{clip}}))
  const tracks = [0,1].map(()=>{
    const items = {b:{},span:{},'.ml-wave div':element()}
    return {querySelector:sel=>items[sel]}
  })
  const submit = {}, cue = element()
  const root = {
    querySelector:sel=>({'.ml-submit':submit,'.ml-cue':cue}[sel] ?? {}),
    querySelectorAll:sel=>({'.ml-channel':tracks,'.ml-clip':buttons}[sel])
  }
  const s = fresh()
  s.page='lab'
  s.extras.lab={open:'safe'}
  lab({
    root,s,prefs:{sound:false},answered:()=>false,save(){},guide(){},hint(){},
    sample:()=>assert.fail('Muted audio was requested'),
    answer:(...args)=>commitChoice(s,...args)
  })
  assert.equal(cue['aria-pressed'],'true')
  for (const i of [0,1,1,3]) {
    buttons[i].onclick()
    assert.equal(submit.disabled,true)
  }
  const [hall, reference] = tracks.map(ch=>ch.querySelector('.ml-wave div'))
  assert.notEqual(hall['aria-label'], reference['aria-label'])
  buttons[2].onclick()
  assert.equal(submit.disabled,false)
  assert.equal(hall.role,'img')
  assert.equal(hall['aria-label'], reference['aria-label'])
  assert.equal(hall.innerHTML.split('</svg>')[0], reference.innerHTML.split('</svg>')[0])
  assert.equal(buttons[2]['aria-pressed'],'true')
  submit.onclick()
  assert.equal(s.answers.safe,correct('safe'))
  assert.deepEqual(s.lesson,{id:'safe',next:'lab'})
})

// Exercise the scene's own button callbacks in reduced-motion mode. The browser
// playthrough checks SVG sources, image decoding, seat changes and playback.
test('all 18 interview paths retain the opening question through repairs, reloads and wrong exhibits', () => {
  const element = () => Object.assign(new EventTarget(), {
    classList:{add(){},remove(){},toggle(){}}, style:{}, dataset:{},
    setAttribute(k,v){this[k]=v}, querySelector(){return {}}
  })
  for (const [who,person] of Object.entries(people)) {
    for (const [pick,reply] of person.replies.entries()) {
      for (const mismatch of [false,true]) {
        let s = fresh(), root, exhibits, controller
        s.page = 'talk'
        s.extras.interview = {seated:who,answers:{}}
        function render() {
          controller?.abort()
          controller = new AbortController()
          const nodes = {}
          exhibits = Object.fromEntries(Object.keys(people).map(id => {
            const button = element()
            button.dataset.present = id
            return [id,button]
          }))
          root = {
            querySelector:sel => nodes[sel] ??= element(),
            querySelectorAll:sel => sel==='.iv-evidence' ? Object.values(exhibits) : []
          }
          const line = root.querySelector('.iv-speech span')
          line.parentNode = root.querySelector('.iv-speech')
          // Replacing a spoken line with hidden word spans clears visible text.
          Object.defineProperty(line,'innerHTML',{set(){this.textContent=''}})
          interview({
            root,s,signal:controller.signal,prefs:{still:true},render,miss:(...args)=>recordMiss(s,...args),
            guide(){},hint(){},sfx(){},save(){},answered:id=>Object.hasOwn(s.answers,id),
            answer:(...args)=>commitChoice(s,...args)
          })
        }
        const ask = i => root.querySelector('[data-say="'+i+'"]').onclick()
        render()
        ask(pick)
        s = reload(s)
        render()
        const speech = root.querySelector('.iv-speech span')
        assert.equal(speech.textContent,reply,who+' gave a different answer on reload')
        root.querySelector('.iv-recorder').onclick()
        assert.equal(speech.textContent,reply,'Pausing must keep a complete transcript readable')
        root.querySelector('.iv-recorder').onclick()
        if(pick!==correct(person.q)){
          assert.match(root.innerHTML,/Try again for 20 points/)
          assert.equal(s.answers[person.q],undefined)
          ask(correct(person.q))
        }
        assert.match(root.innerHTML,/data-step="show"/)
        if(mismatch){
          exhibits[who==='maya'?'julian':who==='vance'?'maya':'vance'].onclick()
          assert.match(root.innerHTML,/data-step="show"/)
          assert.equal(s.lesson,undefined)
        }
        exhibits[who].onclick()
        assert.match(root.innerHTML,/data-step="record"/)
        root.querySelector('.iv-submit').onclick()
        assert.equal(initialPick(person.q,s.answers[person.q]),pick)
        assert.equal(score(s.answers),pick===correct(person.q)?40:20)
        assert.deepEqual(s.lesson,{id:person.q,next:'talk'})
        controller.abort()
      }
    }
  }
})

test('the tutorial follows its target, preserves normal actions and cleans up on scene exit', t => {
  const controller = new AbortController()
  let draw
  const viewport = {
    innerWidth:390,innerHeight:844,
    requestAnimationFrame(fn){draw=fn;return 1},
    cancelAnimationFrame(){draw=undefined}
  }
  for (const [k,v] of Object.entries(viewport)) {
    const old = globalThis[k]
    t.after(()=>{if(old===undefined)delete globalThis[k];else globalThis[k]=old})
    globalThis[k]=v
  }
  let rect = {left:130,right:260,top:610,bottom:680}
  const target = {
    isConnected:true, 'aria-describedby':'existing-help',
    getBoundingClientRect:()=>rect,
    getAttribute(k){return this[k]}, setAttribute(k,v){this[k]=v}, removeAttribute(k){delete this[k]}
  }
  const root = Object.assign(new EventTarget(),{
    // Node's removeEventListener requires an options object for capture.
    removeEventListener(type, listener, opts) {
      const options = opts === true ? {capture:true} : opts
      EventTarget.prototype.removeEventListener.call(this,type,listener,options)
    },
    getBoundingClientRect:()=>({top:60}), querySelector:()=>target
  })
  const sheet = {style:{},offsetWidth:294,offsetHeight:108}
  const host = {querySelector:sel=>sel==='.guideSheet'?sheet:{style:{}}}
  const s = fresh()
  let saved = 0
  const pointer = coach(root,host,s,{guides:true},()=>saved++,controller.signal)
  pointer.guide('wind','.film','Wind the reel','Press Enter to compare.')
  assert.equal(pointer.replay(),true)
  assert.equal(pointer.visible(),true)
  assert.match(host.innerHTML,/role="status"/)
  assert.match(host.innerHTML,/Press Enter to compare/)
  assert.equal(target['aria-describedby'],'existing-help coachLine')
  assert.ok(parseFloat(sheet.style.top) + sheet.offsetHeight < target.getBoundingClientRect().top)
  // A moving control can leave the camera briefly and then return at the top.
  rect = {left:8,right:86,top:-130,bottom:-60}
  draw()
  assert.equal(pointer.visible(),false)
  rect = {left:8,right:86,top:90,bottom:160}
  draw()
  assert.equal(pointer.visible(),true)
  assert.ok(parseFloat(sheet.style.top) > rect.bottom)
  assert.ok(parseFloat(sheet.style.left) >= 0)
  assert.ok(parseFloat(sheet.style.left) + sheet.offsetWidth <= innerWidth)
  assert.equal(root.dispatchEvent(new Event('click',{cancelable:true})),true)
  assert.equal(pointer.visible(),false)
  assert.equal(s.guided.wind,true)
  assert.equal(saved,1)
  assert.equal(target['aria-describedby'],'existing-help')
  target.disabled=true
  assert.equal(pointer.replay(),false)
  assert.equal(draw,undefined)
  target.disabled=false
  assert.equal(pointer.replay(),true)
  controller.abort()
  assert.equal(draw,undefined)
  assert.equal(target['aria-describedby'],'existing-help')
  assert.equal(pointer.replay(),false)
  assert.equal(pointer.visible(),false)
  root.dispatchEvent(new Event('input'))
  assert.equal(saved,1)
})

test('all 25 repaired decisions preserve the reason, award half once and survive reload',()=>{
 let s=fresh()
 for(const id of ids){
  recordMiss(s,id,wrong(id))
  s=reload(s)
  assert.equal(s.answers[id],undefined)
  assert.ok(s.extras.attempts[id].feedback,id)
  assert.ok(commitChoice(s,id,correct(id),'','end'))
  advance(s)
  assert.equal(commitChoice(s,id,correct(id),'','end'),false)
  assert.equal(initialPick(id,s.answers[id]),wrong(id))
  assert.equal(s.choices[id],questions[id].options[wrong(id)])
  assert.equal(s.extras.attempts[id].solution,questions[id].options[correct(id)])
 }
 assert.equal(score(s.answers),500)
 assert.equal(validate(s.answers),true)
 for(const count of ['retry:1:1','retry:9:1','retry:0:2','retry:0:1x','1',null,[]])
  assert.equal(validate({...s.answers,count}),false)
})
