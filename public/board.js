import { questions, order } from './case.js'
import { ic, pad } from './ui.js'

export function mount(c) {
  const b = c.s.extras.board ??= { first: {} }
  const root = c.root
  const one = (selector) => root.querySelector(selector)
  const all = (selector) => Array.from(root.querySelectorAll(selector))
  function submit(id, index, label, next, failure, reason) {
    b.first[id] ??= { index, label }
    c.save()
    if (index !== questions[id].correct) {
      c.miss(id,index,label,reason)
      failure()
      return
    }
    const old=b.first[id]
    if(old.index!==index && !c.s.extras.attempts?.[id])c.miss(id,old.index,old.label,reason)
    c.answer(id,index,label,next)
  }
  function say(text, error=false) {
    const message = one('.mbd-message')
    message.textContent = text
    message.classList.toggle('mbd-alert', error)
  }
  const page = c.s.page
  const chapter = {links: wireRoom, order: ledger, counter: objection, recover: locate}
  chapter[page]({c, b, one, all, submit, say})
}

const motion = c => !c.prefs.still && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
const message = (t='') => `<p class="mbd-message" role="status">${t}</p>`

// Drag mechanics share the same endpoints as native button clicks. A stationary
// pointer stays a tap, so keyboard, switch controls and drag can coexist.
function draggable(el, {start, move, end, cancel}) {
  let grab, suppress = false
  el.addEventListener('pointerdown', ev => {
    if (grab || ev.button !== 0 || !ev.isPrimary || el.disabled) return
    suppress = false
    grab = { id:ev.pointerId, x:ev.clientX, y:ev.clientY, moved:false }
    el.setPointerCapture(grab.id)
  })
  el.addEventListener('pointermove', ev => {
    if (!grab || ev.pointerId !== grab.id) return
    const dx = ev.clientX - grab.x, dy = ev.clientY - grab.y
    if (!grab.moved && Math.hypot(dx,dy) < 7) return
    if (!grab.moved) { grab.moved = true; start?.(ev) }
    move?.(ev, dx, dy)
  })
  el.addEventListener('pointerup', ev => {
    if (ev.pointerId !== grab?.id) return
    const { moved, x, y } = grab
    grab = null
    if (!moved) return
    suppress = true
    end?.(ev, ev.clientX - x, ev.clientY - y)
  })
  el.addEventListener('lostpointercapture', ev => {
    if (ev.pointerId !== grab?.id) return
    if (grab.moved) cancel?.()
    grab = null
  })
  el.addEventListener('click', ev => {
    if (ev.detail===0) return // keyboard activation or a drag callback
    if (suppress) {
      ev.stopImmediatePropagation()
      ev.preventDefault()
    }
    suppress = false
  }, true)
}

const props = {
  log:'<kbd>402 / ADMIN<br>DELETE<br>MONOGRAPH_1<br>LOCAL / 0</kbd>',
  router:'<kbd>HALL / ROUTER<br>23:30 RESTART<br>LINK RESTORED</kbd>',
  wire:'<kbd>LINK ↓ 21:00<br>0 Kb/s<br>NO CARRIER</kbd>',
  print:'<kbd>022   17   11:34<br>023   17   11:34<br>024   18   04:23</kbd>',
  safe:'<kbd>23:26   #07<br>ACCESS OK<br>SHARED</kbd>'
}
const art = name => `<span class="mbd-art mbd-${name}" aria-hidden="true">${['maya','vance','julian'].includes(name)?`<span class="cast-${name}"></span>`:props[name]||''}</span>`
const cap = (label,title,caption) => `<header class="mbd-cap"><small>${label}</small><h1>${title}</h1>${message(caption)}</header>`
const action = (title, inactive = false) => `<button class="mbd-confirm" ${inactive?'disabled':''}><span>${title}</span> ${ic('next')}</button>`
const bound = (x,min,max) => Math.min(max, Math.max(min,x))
const center = node => {
  const {x,y,width,height}=node.getBoundingClientRect()
  return [x+width/2,y+height/2]
}

// Simulate a length of string using a constrained Verlet chain. Every red
// thread has two fixed ends. The free end follows the hand while unspooling.
function cords(c, svg, heads) {
  const count = 15, ns='http://www.w3.org/2000/svg'
  let lines=[], frame, ticks=0
  function draw() {
    const {left,top} = svg.getBoundingClientRect()
    const position = a => {
      const [x,y] = typeof a==='number'?center(heads[a]):a
      return {x:x-left,y:y-top}
    }
    for (const line of lines) {
      const a=position(line.a), b=position(line.b)
      const length = Math.hypot(b.x-a.x,b.y-a.y)
      const step=(length+1.4)/count
      const pts=line.pts??=Array.from({length:count+1},(_,i)=>{
        const t=i/count, x=a.x*(1-t)+b.x*t, y=a.y*(1-t)+b.y*t+Math.sin(Math.PI*t)*5
        return {x,y,px:x,py:y-.65}
      })
      pts[0]=a
      pts[count]=b
      for (let i=1;i<count;i++){
        const p=pts[i], {x,y}=p
        p.x+=(x-p.px)*.84
        p.y+=(y-p.py)*.84+.22
        p.px=x
        p.py=y
      }
      for (let pass=0;pass<12;pass++){
        for (let i=0;i<count;i++){
          const p=pts[i], q=pts[i+1], x=q.x-p.x, y=q.y-p.y
          const force=(1-step/(Math.hypot(x,y)||1))*(i===0||i===count-1?1:.5)
          if (i) { p.x+=x*force; p.y+=y*force }
          if (i+1<count) { q.x-=x*force; q.y-=y*force }
        }
      }
      line.path.setAttribute('d',motion(c)?'M'+pts.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join('L'):`M${a.x} ${a.y}L${b.x} ${b.y}`)
    }
    if (--ticks>0 && lines.length && motion(c)) frame=requestAnimationFrame(draw)
  }
  function wake() {
    cancelAnimationFrame(frame)
    ticks=45
    draw()
  }
  const measure=new ResizeObserver(()=>{lines.forEach(l=>l.pts=null);wake()})
  measure.observe(svg)
  c.signal.addEventListener('abort',()=>{ measure.disconnect();cancelAnimationFrame(frame) },{once:true})
  return (pairs,hand) => {
    const links=hand ? [...pairs,hand] : pairs
    while (lines.length>links.length) lines.pop().path.remove()
    links.forEach(([a,b],i)=>{
      if (!lines[i]) {
        const path=document.createElementNS(ns,'path')
        svg.append(path)
        lines[i]={path}
      }
      const l=lines[i]
      if (a!==l.a) l.pts=null
      l.a=a
      l.b=b
      l.path.classList.toggle('mbd-loose',i>=pairs.length)
    })
    wake()
  }
}

// Keep the record under discussion pinned. Only the two comparison records move.
const matches=[
 {ask:'Could someone erase the file from home?',lead:'Find the record that shows whether the computer was online at 23:23.',
  base:['Console log','23:23','Someone erased the file at the lab computer.','log'],
  options:[['Hall router','23:30','The corridor router restarted seven minutes later.','router'],['Network log','21:00','The computer was offline until morning.','wire']],
  right:1,why:'The restart happened after the deletion. Check the computer’s own connection at 23:23.'},
 {ask:'When could the backup have been taken?',lead:'The computer was offline. Now find a way into the safe after the backup went in.',
  base:['Inventory','22:48','Vance locked the only backup in the safe.','ssd'],
  options:[['Safe register','23:26','Someone opened the safe using a shared code.','safe'],['Door reader','23:14','Julian’s card opened the lab door.','julian']],
  right:0,why:'Entering the lab gives someone a chance to try the safe. Only the safe’s own log shows it opened.'},
 {ask:'Why did Julian want more time?',lead:'The safe opened three minutes after the deletion. What did Julian stand to lose?',
  base:['Proof · p. 14','23:05','The same interview appeared twice under different numbers.','print'],
  options:[['Gate register','19:02','Maya handed in her lab pass before leaving.','maya'],['Vance’s warning','22:49','Explain the duplicate by nine or risk losing funding.','vance']],
  right:1,why:'Maya’s receipt explains where she was. Look for a consequence Julian faced if the count was wrong.'}
]
function wireRoom({c,b,one,all,say,submit}){
 const turn=matches.findIndex((_,i)=>!c.answered('link'+i))
 if(turn<0)return c.go('order')
 const id='link'+turn, m=matches[turn], last=c.s.extras.attempts?.[id]
 const card=([title,time,body,kind],i)=>`<button class="pin-slip" data-card="${i}"
   ${i===0?'aria-label="Start a thread. '+title+'. '+body+'"':'aria-pressed="false"'}>
   <i class="pin-head"></i><span class="pin-stock"><b>${title}</b><time>${time}</time></span>
   ${art(kind)}<span class="pin-caption">${body}</span></button>`
 c.root.innerHTML=`<section class="mbd pin-room">
    <div class="mbd-wall"></div>
    <div class="mbd-copy">${cap('Connection  '+pad(turn+1)+' / 03',m.ask,m.lead)}
     ${action('Check link',true)}
    </div>
    <div class="pin-table" role="group" aria-label="Match the pinned record">
     ${[m.base,...m.options].map(card).join('')}
     <svg class="mbd-threads" aria-hidden="true"></svg>
    </div>
    <button class="mbd-lamp" aria-label="Desk lamp" aria-pressed="true" title="Toggle desk lamp"></button>
    <button class="mbd-file" aria-label="Open case notes" title="Open case notes"></button>
   </section>`
 const cards=all('[data-card]'), draw=cords(c,one('.mbd-threads'),all('.pin-head'))
 const file=one('.mbd-confirm'),lamp=one('.mbd-lamp')
 let active=0
 const restore=()=>draw(active?[[0,active]]:[])
 const choose=i=>{
  if(i===0){if(!c.s.extras.attempts?.[id])say('Now tap the record you want to connect.');return}
  active=i
  cards.slice(1).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j+1)))
  restore()
  file.disabled=false
  c.sfx('pin')
  c.guide('mbd-check-2','.mbd-confirm','Check your reasoning','Tap here when the records fit.')
 }
 const wrong=()=>{
  const i=m.right===1?1:2
  cards[i].classList.add('rejected')
  say(m.why+' Try again for 20 points.',true)
  active=0
  file.disabled=true
  cards[i].disabled=true
  cards[i].setAttribute('aria-pressed','false')
  restore()
 }
 if(last)wrong()
 cards.forEach((el,i)=>{
   el.onclick=()=>choose(i)
   draggable(el,{
    move:e=>draw([], [i,[e.clientX,e.clientY]]),
    cancel:restore,
    end:e=>{
      const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-card]')
      const n=Number(dest?.dataset.card)
      if(dest&&!dest.disabled&&i!==n&&(i===0||n===0))choose(i||n)
      else restore()
    }
   })
 })
 file.onclick=()=>{
  if(!active)return
  const option=m.options[active-1]
  submit(id,active-1===m.right?0:1,m.base[0]+' + '+option[0],turn===2?'order':'links',wrong,m.why)
 }
 lamp.onclick=()=>{
   const off=one('.mbd-wall').classList.toggle('mbd-night')
   lamp.setAttribute('aria-pressed',String(!off))
   c.sfx('switch')
 }
 one('.mbd-file').onclick=()=>c.journal()
 c.hint(m.lead)
 c.guide('mbd-link-2',matchMedia('(max-width:580px)').matches?'.pin-table':'.pin-slip[data-card="0"]','Connect one record','Tap either white record or drag a thread to it.')
}

// The door reader gives both ends of the visit. Place the two middle events.
function ledger({c,one,all,say,submit}){
 const entries=[order[4],order[3]], names=['safe','log']
 const prompt='Julian’s card went in at 23:14 and out at 23:42. Put the two events inside that visit in order.'
 const reason='23:23 comes before 23:26. The file was erased three minutes before the safe opened.'
 c.root.innerHTML=`<section class="mbd mbd-desk mbd-chronology">
   <div class="mbd-copy">${cap('Timeline  /  Room 402','Which came first?',prompt)}${action('Check order',true)}</div>
   <div class="strip-box">
    <div class="strip-end"><b>23:14</b> Julian’s card enters</div>
    <div class="strip-middle">${entries.map(([time,label],i)=>`<button data-clip="${i}" aria-pressed="false">
     ${art(names[i])}<span><b>${time}</b>${label}</span><em>Set first</em></button>`).join('')}</div>
    <div class="strip-end"><b>23:42</b> Julian’s card exits</div>
   </div></section>`
 const file=one('.mbd-confirm'), clips=all('[data-clip]')
 let early
 function arrange(i){
  early=i
  clips.forEach((el,n)=>{
    el.style.order=Number(n!==i)
    el.setAttribute('aria-pressed',String(n===i))
    el.querySelector('em').textContent=n===i?'First':'Second'
  })
  c.sfx('shutter')
  file.disabled=false
 }
 clips.forEach((el,i)=>{
  el.onclick=()=>arrange(i)
  draggable(el,{end:(_,dx,dy)=>{if(Math.abs(dy)>15)arrange(dy<0?i:1-i)}})
 })
 const wrong=()=>{say(reason+' Put the earlier time first for 20 points.',true);file.disabled=true}
 if(c.s.extras.attempts?.order)wrong()
 file.onclick=()=>submit('order',early===1?0:1,entries[early][0]+' → '+entries[1-early][0],'counter',wrong,reason)
 c.hint('The smaller minute belongs at the top. Select it to place both events.')
 c.guide('mbd-order-2','.strip-middle','Set the earlier event','Tap whichever happened first, or drag it above the other. Check the sequence when ready.')
}
const records=[
 ['Message','22:49','Vance warned Julian about his funding.'],
 ['Access list','Code 07','Four people knew the same code.'],
 ['Door reader','23:14','Julian’s card entered the lab.']
]
const stroke=`<svg aria-hidden="true" viewBox="0 0 300 60" preserveAspectRatio="none"><path pathLength="1" d="M260 8C180 -3 4 4 4 33S247 63 287 39S203 -1 117 6"/></svg>`
function objection({c,one,all,say,submit}){
  let marked
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-counter">
    <div class="mbd-copy">${cap('Cross-check  /  Room 402','What weakens this claim?','Before naming anyone, circle one fact that makes the claim less certain.')}${action('File objection',true)}</div>
    <div class="mbd-open">
      <div class="mbd-report">
        <span class="mbd-clip"></span>
        <div class="mbd-proposal">${art('julian')}<small>CLAIM   /   J. MERCER</small>
        <blockquote>“The safe code proves Julian opened it.”</blockquote></div>
        ${records.map(([title,time,body],i)=>`<button aria-pressed="false" data-fact="${i}"><span><b>${time}</b> ${title}</span><span>${body}</span>${stroke}</button>`).join('')}
        <div class="mbd-imprint">REVIEW   /   FILE 402</div>
      </div>
    </div></section>`
  const rows=all('[data-fact]'), file=one('.mbd-confirm')
  rows.forEach((el,i)=>{
    el.onclick=()=>{
      marked=i
      rows.forEach((row,n)=>row.setAttribute('aria-pressed',String(i===n)))
      c.sfx('paper')
      file.disabled=false
    }
  })
  const wrong=i=>{
   rows[i].disabled=true
   say(questions.counter.pitfalls[i]+' Try again for 20 points.',true)
   file.disabled=true
  }
  if(c.s.extras.attempts?.counter)for(const i of c.s.extras.attempts.counter.tried)wrong(i)
  file.onclick=()=>submit('counter',marked,records[marked][2],'recover',()=>wrong(marked))
  c.guide('mbd-counter-2','.mbd-proposal','Look for doubt','Tap the line below that weakens the claim. A clue can fit a story without proving it.')
  c.hint('Ask yourself whether a different person could have used the same code.')
}

// Inspect each location before choosing where to send the facilities team.
// The machine face, latch, rack, interior and drive are independent props.
const places = [
  ['Printer tray','P–2','Print queue','The 42-page proof ran at 23:05. The morning run is queued.','printer'],
  ['Archive drawer','A–7','Check-out slip','The archive staff return index cards to these drawers each morning.','index'],
  ['Incubator','B–4','Ticket 884','16:30 · J. Mercer countersigned. Unplugged until Friday. Facilities holds the key.','cabinet']
]
const handle=`<span class="mbd-latch"></span>`
const caseFace=`<span class="mbd-face"><b>B-4</b>${handle}</span>`
function locate(ctx){
  const {c,b,one,say,submit}=ctx
  if (c.answered('recover')) return cabinet(ctx)
  b.unit??=0
  const prompt='Julian signed a repair ticket. Find the unit he knew would stay unused.'
  c.root.innerHTML=`<section class="mbd mbd-locations">
    <div class="mbd-copy">${cap('Facilities  /  03','Where is the drive?',prompt)}${action('Request search',true)}</div>
    <div class="mbd-workbench">
      <div class="mbd-appliance"></div>
      <div class="mbd-crank"><button data-turn="-1" aria-label="Previous unit">${ic('back')}</button><span aria-live="polite"></span><button data-turn="1" aria-label="Next unit">${ic('next')}</button></div>
    </div></section>`
  const slot=one('.mbd-appliance'), file=one('.mbd-confirm')
  function station(){
    const [name,code,title,body,type]=places[b.unit]
    one('.mbd-crank span').textContent=`${pad(b.unit+1)} / 03   ${name}`
    slot.innerHTML=`<div class="mbd-shell">${type==='cabinet'?caseFace:`<img alt="" draggable="false" src="./assets/mbd/${type}.svg">`}</div>
      <button class="mbd-ticket" aria-label="Inspect ${name} record" aria-expanded="false">
       <small>${code} / ${title}</small><b>${body}</b><span>Lift label   ↑</span>
      </button>`
    const tag=one('.mbd-ticket')
    file.disabled=true
    say(prompt)
    function inspect(open){
      tag.setAttribute('aria-expanded',String(open))
      c.sfx('paper')
      file.disabled=!open
      say(open?'Would a drive be left here without anyone noticing?':'Lift the label to inspect the service record.')
      c.save()
    }
    tag.onpointerdown=e=>e.stopPropagation()
    tag.onclick=()=>inspect(tag.getAttribute('aria-expanded')==='false')
    draggable(tag,{
      move:(_,dx,dy)=>{
        const lift=bound(-dy/tag.offsetWidth,-.24,.32)
        tag.style.transform=`translate(${bound(dx,-20,20)}px,${-lift*tag.offsetWidth}px) rotate(${-4+lift*18}deg)`
      },
      end:(_,dx,dy)=>{tag.style.transform='';inspect(dy<0)},
      cancel:()=>{tag.style.transform=''}
    })
  }
  function scroll(n){
    b.unit=(b.unit+n+3)%3
    c.sfx('slide')
    c.save()
    station()
  }
  for(const el of ctx.all('[data-turn]')) el.onclick=()=>scroll(Number(el.dataset.turn))
  draggable(slot,{end:(_,dx)=>{if (Math.abs(dx)>38) scroll(dx>0?-1:1)}})
  station()
  file.onclick=()=>{
    submit('recover',b.unit,places[b.unit][0],'recover',()=>{
      say(questions.recover.pitfalls[b.unit]+' Check for an unused unit. Try again for 20 points.',true)
    })
  }
  c.guide('mbd-ticket','.mbd-ticket','Lift the service label','Read the ticket, then use the two arrows below to inspect other units. Request a search when the location fits.')
  c.hint('The visitor knew one location would stay out of use. Check the signatures on the service tickets.')
}

function cabinet(ctx){
  const {c,b,one,say}=ctx
  if (b.lifted) return inspectDrive(ctx)
  c.root.innerHTML=`<section class="mbd mbd-locations">
    <div class="mbd-copy">${cap('Facilities  /  B–4','Inside the unit','Facilities released the lock. Pull the handle towards you.')}</div>
    <div class="mbd-workbench">
      <div class="mbd-housing">
        <button class="mbd-extract" aria-label="Take black drive" disabled></button>
        <button class="mbd-racks" aria-label="Slide the empty rack aside" disabled></button>
        <button class="mbd-door" aria-label="Open incubator door">${caseFace}</button>
      </div>
    </div></section>`
  const door=one('.mbd-door'), rack=one('.mbd-racks'), drive=one('.mbd-extract')
  function reveal(){
    door.classList.toggle('mbd-ajar',!!b.open)
    door.disabled=!!b.open
    rack.disabled=!b.open||b.aside
    rack.classList.toggle('mbd-aside',!!b.aside)
    drive.disabled=!b.aside
    if (!b.open) c.guide('mbd-door','.mbd-latch','Open B–4','Drag the handle left or tap it to swing the door open.')
    else if (!b.aside) {
      say('An empty rack sits on the bottom shelf. Look behind it.')
      c.guide('mbd-rack','.mbd-racks','Move the rack','Slide the empty rack out of the way or tap it.')
    } else {
      say('A black case. Look at the notch and the rivets.')
      c.guide('mbd-take','.mbd-extract','Retrieve the case','Pull it out or tap it to check both sides against the inventory.')
    }
    c.save()
  }
  function pull(el,act){
    el.onclick=act
    draggable(el,{move:(_,dx,dy)=>{
      if (el===door) el.style.transform=`rotateY(${bound(dx/el.offsetWidth*130,-95,3)}deg)`
      else el.style.transform=`translate(${bound(dx,-120,120)}px,${bound(dy,-50,90)}px)`
    },end:()=>{el.style.transform='';act()},cancel:()=>{el.style.transform=''}})
  }
  pull(door,()=>{b.open=true;c.sfx('lock');reveal()})
  pull(rack,()=>{b.aside=true;c.sfx('slide');reveal()})
  pull(drive,()=>{b.lifted=true;c.sfx('found');c.save();c.render()})
  reveal()
  c.hint('Behind the empty rack, look for a clipped corner and two rivets.')
}

function inspectDrive({c,b,one,say}){
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-evidence">
    <div class="mbd-copy">${cap('Custody  /  B–4','Check the seal','Flip the drive and enter its inventory number on the transfer slip.')}${action('Seal evidence',!b.sealed)}</div>
    <div class="mbd-transfer">
      <div class="mbd-bag">
        <button aria-label="Flip black drive" class="mbd-drive" aria-pressed="false">
          <canvas id="mbd-model" aria-hidden="true"></canvas>
          <span class="mbd-front"></span><span class="mbd-back"><b>ML-17</b></span>
        </button>
        <div class="mbd-tamper">EVIDENCE   /   SEALED</div>
      </div>
      <form class="mbd-slip">
        <small>Institute   /   Transfer 01</small>
        <p>Recovered from B–4</p>
        <label>Inventory   ML–<input id="mbd-numbers" inputmode="numeric" pattern="[0-9]{2}" autocomplete="off" maxlength="2" placeholder="__" aria-label="Inventory number"></label>
        <strong>RECEIVED</strong>
      </form>
    </div></section>`
  const drive=one('.mbd-drive'), digits=one('#mbd-numbers'), file=one('.mbd-confirm')
  const canvas=one('#mbd-model')
  let turn=null
  canvas.hidden=true
  import('./model.js').then(({model})=>{
    if (c.signal.aborted) return
    canvas.hidden=false
    turn=model(canvas,c)||null
    if (turn) {
      turn(b.flipped?Math.PI:0)
      one('.mbd-front').hidden=one('.mbd-back').hidden=true
    } else canvas.hidden=true
  }).catch(()=>{
    // The fixed two-sided model remains operable when 3D is unavailable.
    turn=null
    canvas.hidden=true
  })
  function refresh(){
    drive.setAttribute('aria-pressed',String(!!b.flipped))
    drive.setAttribute('aria-label',b.flipped?'Inventory ML-17. Turn case over.':'Flip black drive')
    digits.disabled=drive.disabled=!!b.sealed
    if (b.sealed) {
      one('.mbd-transfer').classList.add('mbd-sealed')
      digits.value='17'
      say('The institute logged the transfer. Take your findings to the review panel.')
      file.firstElementChild.textContent='Go to review'
      file.disabled=false
    } else {
      digits.disabled=!b.flipped
      file.disabled=!b.flipped||digits.value.length!==2
    }
  }
  drive.onclick=()=>{
    b.flipped=!b.flipped
    turn?.(b.flipped?Math.PI:0)
    c.sfx('slide')
    c.save()
    refresh()
    if (b.flipped) c.guide('mbd-code','#mbd-numbers','Copy the two digits','Read the white label on the back. Match the serial before sealing the bag.')
  }
  draggable(drive,{
    move:(_,dx)=>{
      if (motion(c)) turn?.(Math.PI*(b.flipped?1:0)+bound(dx/drive.offsetWidth,-1,1)*Math.PI)
    },
    end:()=>drive.click(),
    cancel:()=>turn?.(b.flipped?Math.PI:0)
  })
  one('.mbd-slip').onsubmit=ev=>{ev.preventDefault();file.click()}
  digits.oninput=()=>{
    digits.value=digits.value.replace(/\D/g,'').slice(0,2)
    c.sfx('tick')
    refresh()
  }
  file.onclick=()=>{
    if (b.sealed) return c.go('verdict')
    if (digits.value!=='17'){
      c.sfx('wrong')
      say('The number differs from the label. Read the digits after ML and try again.',true)
      digits.select()
      return
    }
    b.sealed=true
    c.note('drive')
    c.sfx('lock')
    c.save()
    refresh()
  }
  refresh()
  if (!b.flipped) c.guide('mbd-flip','.mbd-drive','Turn over the drive','Tap or swipe across the case to reveal its inventory number.')
  c.hint('Two rivets, one notch. Compare the shell with the inventory photographs. The two-digit number is on the back.')
}
