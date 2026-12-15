import { questions, order } from './case.js'
import { ic, pad } from './ui.js'

// The first submission counts. Players can keep handling the exhibits until the
// reconstruction works. In-progress work lives independently of the score.
export function mount(c) {
  const b = c.s.extras.board ??= { first: {} }
  const root = c.root
  const one = (selector) => root.querySelector(selector)
  const all = (selector) => Array.from(root.querySelectorAll(selector))
  const later = (fn, delay) => {
    const handle = setTimeout(() => { if (!c.signal.aborted) fn() }, delay)
    c.signal.addEventListener('abort', () => clearTimeout(handle), { once:true })
  }
  function submit(id, index, label, next, failure) {
    b.first[id] ??= { index, label }
    c.save()
    if (index !== questions[id].correct) {
      c.sfx('wrong')
      failure()
      return
    }
    c.answer(id, b.first[id].index, b.first[id].label, next)
  }
  function say(text, error=false) {
    const message = one('.mbd-message')
    message.textContent = text
    message.classList.toggle('mbd-alert', error)
  }
  const page = c.s.page
  const chapter = {links: wireRoom, order: ledger, counter: objection, recover: locate}
  chapter[page]({c, b, one, all, later, submit, say})
}

const motion = c => !c.prefs.still && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
const progress = (number, name) => `<div class="mbd-kicker"><span>${pad(number)}</span> / ${name}</div>`
const message = (t='') => `<p class="mbd-message" role="status">${t}</p>`
const goButton = (label, symbol='next') => `<button class="action mbd-confirm">${label} ${ic(symbol)}</button>`
const cross = `<svg class="mbd-cross" viewBox="0 0 100 100" fill="none" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M8 7Q49 54 93 89L14 12M89 3L8 95Q59 48 91 8"/></svg>`
const oval = `<svg class="mbd-oval" viewBox="0 0 300 60" fill="none" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M260 9C180 -4 4 3 4 33S247 63 287 38S203 -1 117 6"/></svg>`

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
    if (suppress && ev.detail > 0) {
      ev.stopImmediatePropagation()
      ev.preventDefault()
    }
    suppress = false
  }, true)
}

const exhibits = [
  ['Console log', 'Local erase', '23:23', 'Monograph folder', 'lab', 'console'],
  ['Network log', 'Cable removed', '21:00', 'Offline until morning', 'lab', 'net'],
  ['Inventory', 'Backup sealed', '22:48', 'E. Vance · SSD', '', 'seal'],
  ['Register', 'Safe opened', '23:26', 'Shared code', 'safeopen', 'open'],
  ['Proof · p. 14', 'One voice, twice', '23:05', 'Duplicate ID 17', '', 'doubles'],
  ['Vance to Julian', 'Deadline', '09:00', 'Fellowship at risk', 'vance', 'letter'],
  ['Gate receipt', 'Pass returned', '19:02', 'Maya Lin', 'maya', 'gate'],
  ['Camera 04', 'Trolley appears', '23:14', 'Frame two', 'tape', 'film']
]
// Use the same corner cut, rivet spacing and participant IDs as the exhibits
// in room 402. The visual evidence should still hold up in a second room.
const facsimiles = {
  seal:`<svg viewBox="0 0 180 85" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M33 3H131L149 21V73H33Z" stroke-width="2"/>
    <path d="M33 20H127M42 28H140M42 32H140M42 36H140M42 40H140M42 44H140M33 76V84M149 76V84M33 80H149M39 77L33 80L39 83M143 77L149 80L143 83"/>
    <circle cx="42" cy="12" r="3.7"/><circle cx="112" cy="12" r="3.7"/>
    <path d="M42 12H112" stroke-dasharray="4 3" stroke="#931f17"/>
    <text x="42" y="64" fill="currentColor" stroke="none" font-size="14">ML / 17</text>
  </svg>`,
  doubles:`<svg viewBox="0 0 175 85" fill="#36281d" aria-hidden="true">
    <path fill="none" stroke="#36281d" opacity=".6" d="M0 4H175M0 25H175M0 43H175M0 61H175M0 80H175"/>
    <g font-size="14">
      <text x="3" y="20">021</text><text x="73" y="20">16</text><text x="128" y="20">09:10</text>
      <text x="3" y="39">022</text><text x="73" y="39">17</text><text x="128" y="39">11:34</text>
      <text x="3" y="57">023</text><text x="73" y="57">17</text><text x="128" y="57">11:34</text>
      <text x="3" y="76">024</text><text x="73" y="76">18</text><text x="128" y="76">04:23</text>
    </g>
    <path fill="none" stroke="#a12115" stroke-width="2.6" d="M89 24C52 17 60 68 84 64S105 18 75 24"/>
  </svg>`
}
const tasks = [
  ['Could the file have been erased remotely?', 'Pair the command with the state of the computer when it ran.', 'Match the local erase to the network log. Was the machine online?'],
  ['How could the drive leave the safe?', 'Connect the last record of the drive to a chance to remove it.', 'Find the inventory record and a later event in the safe register.'],
  ['Why ask for one more night?', 'Connect the error in the proof to a personal consequence.', 'Page 14 contains a duplicate ID. Look for Vance’s deadline.']
]
function wireRoom({c, one, all, submit, say}) {
  const i = tasks.findIndex((_,n) => !c.answered('link'+n))
  if (i < 0) return c.go('order')
  const [question, instruction, hint] = tasks[i]
  c.hint(hint)
  const pins = [6,1,2,4,3,5,0,7]
  const tilts = [-6,3,-2,5,4,-4,2,-4]
  const linked = id => id < i*2
  const name = id => exhibits[id][1]
  const sheet = (id, pos) => {
    const [source, title, time, detail, img, kind] = exhibits[id]
    return `<button type="button" class="mbd-exhibit mbd-${kind} ${linked(id)?'mbd-used':''}"
      data-clue="${id}" aria-pressed="${linked(id)}" ${linked(id)?'disabled':''} style="--tilt:${tilts[pos]}deg"
      aria-label="${source}. ${title}, ${time}. ${detail}${linked(id)?'. Linked.':''}">
      <span class="mbd-slip">
        <span class="mbd-source">${source}</span>
        ${img ? `<span class="mbd-clip" style="background-image:url(./art/${img}.webp)"></span>` :
          `<span class="mbd-clip mbd-print">${facsimiles[kind]}</span>`}
        <b>${title}</b><span class="mbd-detail">${detail}</span><time>${time}</time>
      </span>
      <span class="mbd-pin" aria-hidden="true"></span>
    </button>`
  }
  c.root.innerHTML = `
    <section class="mbd mbd-board">
      <aside class="mbd-brief">
        ${progress(1,'Threads')}
        <div class="mbd-tally">${['Access','Safe','Motive'].map((l,n)=>`<span class="${n===i?'mbd-now':''}">${n<i?'✓ ':''}${l}</span>`).join('')}</div>
        <h1>${question}</h1>
        <p class="mbd-instruction">${instruction}</p>
      </aside>
      <div class="mbd-field" role="group" aria-label="Evidence board">
        ${pins.map(sheet).join('')}
        <svg class="mbd-threads" aria-hidden="true">
          ${tasks.map((_,n)=>`<path data-wire="${n}" class="${n===i?'mbd-wirenew':''}"></path>`).join('')}
        </svg>
      </div>
      <div class="mbd-file">
        ${message('Drag a thread between exhibits or tap a pair.')}
        <div class="mbd-actions">${goButton('Test link','pin')}<button class="mbd-clear" aria-label="Undo this thread" title="Undo this thread">${ic('reset')}</button></div>
      </div>
    </section>`
  const field = one('.mbd-field'), confirm = one('.mbd-confirm'), reset = one('.mbd-clear')
  const node = id => one(`[data-clue="${id}"]`)
  const currentWire = one(`[data-wire="${i}"]`)
  let picked=[], dragging=null
  function draw(looseEnd) {
    const area = field.getBoundingClientRect()
    const center = id => {
      const p = node(id).querySelector('.mbd-pin').getBoundingClientRect()
      return [p.left + p.width/2 - area.left, p.top + p.height/2 - area.top]
    }
    function join(path,[x1,y1],[x2,y2],loose=0) {
      path.setAttribute('d', `M ${x1} ${y1} Q ${(x1+x2)/2} ${(y1+y2)/2 + 5+loose} ${x2} ${y2}`)
    }
    for (let n=0;n<i;n++) join(one(`[data-wire="${n}"]`), center(n*2), center(n*2+1))
    if (dragging) join(currentWire,center(picked[0]),[dragging.clientX-area.left,dragging.clientY-area.top],16)
    else if (picked.length===2) join(currentWire,center(picked[0]),center(picked[1]))
    else if (looseEnd && picked.length===1) join(currentWire,center(picked[0]),[looseEnd.clientX-area.left,looseEnd.clientY-area.top],12)
    else currentWire.removeAttribute('d')
  }
  function show() {
    for (const id of pins) if (!linked(id)) node(id).setAttribute('aria-pressed', picked.includes(id))
    confirm.disabled = picked.length !== 2
    reset.disabled = !picked.length
    say(picked.length===2 ? picked.map(name).join(' + ') : picked.length ? name(picked[0])+' · Choose another exhibit.' : 'Drag a thread between exhibits or tap a pair.')
    draw()
    if (picked.length===2) c.guide('boardTest','.mbd-confirm','Test the link','Check whether the thread answers the question. Only your first test earns points.')
    else if (!picked.length) {
      if (!i) c.guide('boardThread','[data-clue="0"]','Take a thread','Start with the erase command. Drag to a second record or tap one exhibit at a time.')
      else c.guide('boardThread','.mbd-now','Start a new thread',hint)
    }
  }
  const targetOf = ev => document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-clue]:not(:disabled)')
  for (const button of all('[data-clue]:not(:disabled)')) {
    const id = Number(button.dataset.clue)
    const stop = () => {
      dragging = null
      one('.mbd-catch')?.classList.remove('mbd-catch')
    }
    draggable(button, {
      start() { picked=[id]; c.sfx('pin'); show() },
      move(ev) {
        dragging = ev
        const target = targetOf(ev)
        one('.mbd-catch')?.classList.remove('mbd-catch')
        if (target && target !== button) target.classList.add('mbd-catch')
        draw()
      },
      end(ev) {
        const target = targetOf(ev)
        stop()
        if (target && target !== button) {picked.push(Number(target.dataset.clue)); c.sfx('pin')}
        show()
      },
      cancel() { stop(); show() }
    })
    button.addEventListener('click', () => {
      if (picked.includes(id)) picked = picked.filter(n => n!==id)
      else picked = picked.length===2 ? [id] : [...picked, id]
      c.sfx('pin')
      show()
    })
  }
  reset.onclick=()=>{picked=[]; c.sfx('click'); show()}
  confirm.onclick=()=>{
    if (picked.length !== 2) return
    const ok = picked.every(id=>Math.floor(id/2)===i)
    const result = picked.map(name).join(' + ')
    submit('link'+i, ok ? 0 : 1, result, i===2?'order':'links',()=>{
      const reason = picked.includes(7) ? 'The camera shows movement in the corridor. It cannot establish what happened inside.' :
        picked.includes(6) ? 'A gate receipt locates Maya, but tells us little about the events in 402.' :
          picked.some(id=>Math.floor(id/2)===i) ? 'One exhibit fits. '+instruction : hint
      picked = []
      show()
      say(reason, true)
    })
  }
  field.onpointermove=ev=>{
    if (picked.length===1 && !dragging && ev.pointerType==='mouse' && motion(c)) draw(ev)
  }
  field.onpointerleave=()=>{ if (picked.length===1 && !dragging) draw() }
  const resize = new ResizeObserver(()=>draw())
  resize.observe(field)
  c.signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
  show()
}


const events = [
  ['Backup sealed','Vance locks up before the proof prints.', 'safeopen'],
  ['Proof printed','Nine minutes before entry.', 'folders'],
  ['Card in','Reader stamp at 23:14.', 'tape'],
  ['Local erase','Nine minutes after entry.', 'lab'],
  ['Safe opened','Three minutes after the erase.', 'safeopen'],
  ['Card out','28 minutes after entry.', 'julian']
]
function ledger({c,b,one,all,submit,say}) {
  if (c.answered('order')) return c.go('counter')
  c.hint('The entry reader shows 23:14. Count back nine minutes for the printout, then forward nine from entry for the deletion. The safe opens three minutes later.')
  const cards = b.cards ??= [4,1,5,0,3,2,-1,-1,-1,-1,-1,-1]
  const stock = cards.map((_,i)=>i).slice(0,6)
  const cell = n => `<button class="mbd-slot" data-cell="${n}"></button>`
  c.root.innerHTML = `<section class="mbd mbd-desk mbd-ledger">
    <div class="mbd-heading">
      <div>${progress(2,'Time log')}<h1>Rebuild the night</h1></div>
      ${message('Move each item to its time. Tap two places to swap them.')}
      ${goButton('Check log','check')}
    </div>
    <div class="mbd-book">
      <div class="mbd-stock"><h2>Loose slips</h2>${stock.map(cell).join('')}</div>
      <div class="mbd-register"><h2>Night shift <span>402</span></h2>${stock.map(n=>`<div><time>${order[n][0]}</time>${cell(n+6)}</div>`).join('')}</div>
    </div>
  </section>`
  const slots=all('.mbd-slot')
  const confirm=one('.mbd-confirm')
  let selected=-1, ghost
  const fixed = n=> b.checked && n>=6 && cards[n]===n-6
  const slotName = n=>n>=6 ? order[n-6][0] : 'Loose slip '+(n+1)
  function draw() {
    slots.forEach((slot,n) => {
      const entry = events[cards[n]]
      slot.setAttribute('aria-label', slotName(n)+(entry?', '+entry[0]+'. '+entry[1]:', empty'))
      slot.setAttribute('aria-pressed', selected===n)
      slot.disabled = !!fixed(n)
      slot.innerHTML = entry ?
        `<span class="mbd-strip" style="--tilt:${n>=6?0:(n%2?1:-1)}deg"><i data-photo="${entry[2]}" style="background-image:url(./art/${entry[2]}.webp)"></i><span><b>${entry[0]}</b><small>${entry[1]}</small></span>${fixed(n)?ic('check'):''}</span>`
        : `<span class="mbd-empty">${n>=6 || selected>=0 ? '+':''}</span>`
    })
    const left = cards.slice(0,6).filter(n=>n>=0).length
    confirm.disabled=left!==0
    if (b.checked && !confirm.disabled && cards.slice(6).some((value,index)=>index!==value))
      c.guide('ledgerReview','.mbd-register .mbd-slot:not(:disabled)','Check these times','The marked slips are in place. Swap the others, then check your revised log.')
    else if (!left) c.guide('ledgerConfirm','.mbd-confirm','Verify the sequence','Check each slip against its timestamp, then file your first sequence for points.')
  }
  const swap = (a,z) => {
    if (z<0 || a===z || fixed(z) || fixed(a) || cards[a]===-1) { selected=-1; draw(); return }
    const rects = slots.map(slot=>slot.getBoundingClientRect())
    ;[cards[a],cards[z]]=[cards[z],cards[a]]
    selected=-1
    c.save()
    c.sfx('paper')
    draw()
    if (motion(c)) for(const [l,r] of [[a,z],[z,a]]) {
      slots[l].querySelector('.mbd-strip')?.animate([
        {transform:`translate(${rects[r].left-rects[l].left}px,${rects[r].top-rects[l].top}px) rotate(3deg)`},
        {transform:'none'}],{duration:270,easing:'cubic-bezier(.25,.75,.3,1)'})
    }
    say(confirm.disabled?'Move each item to its time. Tap two places to swap them.':'All six events placed. Check the sequence or swap slips.')
  }
  const hit=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.mbd-slot:not(:disabled)')
  const release=()=>{
    ghost?.remove()
    ghost=null
    one('.mbd-hover')?.classList.remove('mbd-hover')
  }
  slots.forEach((slot,n)=>{
    draggable(slot,{
      start(){
        if(cards[n]<0) return
        selected=n
        draw()
        const rect=slot.getBoundingClientRect()
        ghost=slot.querySelector('.mbd-strip').cloneNode(true)
        ghost.classList.add('mbd-ghost')
        ghost.style.width=rect.width+'px'
        ghost.style.height=rect.height+'px'
        one('.mbd-ledger').append(ghost)
        c.sfx('slide')
      },
      move(ev){
        if (!ghost) return
        const target=hit(ev)
        one('.mbd-hover')?.classList.remove('mbd-hover')
        target?.classList.add('mbd-hover')
        ghost.style.left=ev.clientX+'px'
        ghost.style.top=ev.clientY+'px'
      },
      end(ev){
        if (!ghost) return
        release()
        swap(n,slots.indexOf(hit(ev)))
      },
      cancel(){release(); selected=-1; draw()}
    })
    slot.addEventListener('click',()=>{
      if(selected>=0){swap(selected,n);return}
      if(cards[n]===-1){say('Pick up a slip first.');return}
      selected=n
      c.sfx('slide')
      draw()
      say(events[cards[n]][0]+' · Tap a time or another slip to swap.')
    })
  })
  confirm.onclick=()=>{
    if (confirm.disabled) return
    const seq=cards.slice(6)
    const wrong=seq.findIndex((id,n)=>n!==id)
    submit('order', wrong<0?0:1, seq.map(id=>order[id][1]).join(' → '), 'counter', ()=>{
      b.checked=true
      c.save()
      selected=-1
      draw()
      const fact=events[seq[wrong]]
      say('Review '+order[wrong][0]+'. '+fact[0]+' — '+fact[1],true)
      slots[wrong+6].focus()
    })
  }
  draw()
  if (confirm.disabled) c.guide('ledgerPlace','.mbd-stock .mbd-slot:has(.mbd-strip)','Date the slips','Drag a slip to the right time or tap the slip and its destination. Use the clues on each strip.')
}

// The proposed route and the proposed time need separate checks. Evidence
// about Maya can be true without doing either job.
const lines = [
  ['Gate register','Maya signed out at 19:02 and returned her pass.'],
  ['Terminal','The workstation was offline from 21:00 until morning.'],
  ['Statement','Maya felt certain she could picture the red envelope.'],
  ['Activity log','The local erase command ran at 23:23.']
]
function objection({c,b,one,all,submit,say}) {
  if(c.answered('counter')) return c.go('recover')
  c.hint('A remote session needs a connection. A deletion during the outage must fall within the printed outage window.')
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-counter">
    <aside class="mbd-brief">
      ${progress(3,'Rival account')}
      <h1>Try to prove it wrong.</h1>
      <blockquote>“Maya erased the folder from home during the outage.”</blockquote>
      <p class="mbd-instruction">Find a problem with the route and a problem with the time.</p>
    </aside>
    <div class="mbd-report">
      <i class="mbd-staple"></i>
      <div class="mbd-id"><div><span>St. Jude’s Institute</span><h2>Lin, Maya</h2><div>Witness / 01</div></div><i></i></div>
      <div class="mbd-outage">Corridor outage &nbsp; 23:30 – 23:34</div>
      ${lines.map(([source,entry])=>`<button aria-pressed="false"><small>${source}</small><span>${entry}</span>${oval}</button>`).join('')}
    </div>
    <div class="mbd-file">${message('Circle two entries in the file.')} ${goButton('Test objection','check')}</div>
  </section>`
  const marks=b.marks??=[]
  const entries=all('.mbd-report button')
  const confirm=one('.mbd-confirm')
  const draw=()=>{
    entries.forEach((e,i)=>e.setAttribute('aria-pressed',marks.includes(i)))
    confirm.disabled=marks.length!==2
    say(marks.length===2?'Tap a mark to remove it or test your objection.':marks.length===1?'One more entry.':'Circle two entries in the file.')
  }
  entries.forEach((el,i)=>el.onclick=()=>{
    if(marks.includes(i)) marks.splice(marks.indexOf(i),1)
    else if(marks.length<2) marks.push(i)
    else {say('Remove one mark before adding another.');return}
    c.sfx('slide')
    c.save()
    draw()
  })
  confirm.onclick=()=>{
    if(confirm.disabled) return
    const index=marks.includes(0)?0:marks.includes(2)?2:1
    submit('counter',index,marks.map(id=>lines[id][0]).join(' + '),'recover',()=>{
      marks.splice(marks.indexOf(index),1)
      c.save()
      draw()
      say(questions.counter.pitfalls[index]+' Check the logs.',true)
    })
  }
  draw()
  c.guide('boardPencil','.mbd-report button','Mark the record','Tap two lines that challenge the theory. A second tap erases a pencil mark.')
}

const places=[
  ['402 / Printer','Paper tray','Loaded at 22:30. Used for the 23:05 proof.','lab'],
  ['Archive / Index','Card drawer','Staff use this drawer every morning.','folders'],
  ['Archive / B-4','Incubator','J. Mercer signed off. Unplugged until Friday.','archive']
]
function locate(api) {
  const {c,b,one,all,submit,say}=api
  if(c.answered('recover')) return b.drive ? verify(api) : cabinet(api)
  c.hint('A hiding place must stay undisturbed. Ticket 884 records the item Julian knew would be idle.')
  const out = b.out ??= []
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-locate">
    <div class="mbd-heading"><div>${progress(4,'Search request')}<h1>Where would it stay hidden?</h1></div>
    ${message()} ${goButton('Send request','file')}</div>
    <div class="mbd-photos">${places.map(([loc,name,detail,img],id)=>`<button class="mbd-photo" style="--tilt:${[-4,3,-2][id]}deg">
      <span class="mbd-location" style="background-image:url(./art/${img}.webp)">${cross}</span>
      <span><small>${loc}</small><b>${name}</b><span>${detail}</span></span>
    </button>`).join('')}</div>
  </section>`
  const photos=all('.mbd-photo')
  const confirm=one('.mbd-confirm')
  const choice=()=>places.findIndex((_,id)=>!out.includes(id))
  const draw=()=>{
    photos.forEach((el,n)=>{
      el.setAttribute('aria-pressed',out.includes(n))
      el.setAttribute('aria-label',(out.includes(n)?'Restore ':'Rule out ')+places[n][1]+'. '+places[n][2])
    })
    confirm.disabled=out.length!==2
    say(confirm.disabled?'Cross out two places that are likely to be used. The drive needs to stay hidden.':'Ask facilities to check the '+places[choice()][1].toLowerCase()+'?')
  }
  photos.forEach((el,n)=>el.onclick=()=>{
    if(out.includes(n)) out.splice(out.indexOf(n),1)
    else if(out.length<2) out.push(n)
    else {say('Tap a crossed photo to restore it first.');return}
    c.sfx('slide')
    c.save()
    draw()
  })
  confirm.onclick=()=>{
    if(confirm.disabled) return
    const id=choice()
    submit('recover',id,questions.recover.options[id],'recover',()=>{
      out.length=0
      c.save()
      draw()
      say(questions.recover.pitfalls[id]+' Rule out both active locations.',true)
    })
  }
  draw()
  c.guide('boardSearch','.mbd-photo','Rule places out','Cross out two photos. The remaining location goes to facilities for a search.')
}


const contents = [
  ['Charts',12,10,38,26,'Rolls of blank chart paper. The drive has a flat case.'],
  ['Bottles',60,9,24,28,'Empty reagent bottles. Check the wire shelf below.'],
  ['Black case',28,42,36,18],
  ['Spare cable',65,42,21,17,'A loose cable. What was it connected to?'],
  ['Parts box',12,63,29,26,'A box of spare hinges. Check the shelf above.'],
  ['Spare rolls',41,66,43,23,'More blank paper. No black case here.']
]
function cabinet({c,b,one,all,say,later}) {
  c.hint('Swing the door open. The black case with a red label sits on the middle shelf.')
  c.root.innerHTML=`<section class="mbd mbd-unit">
    <div class="mbd-brief">
      ${progress(5,'Unit B-4')}
      <h1>Behind the glass</h1>
      <p class="mbd-instruction">Facilities has unlocked B-4. Compare the contents with Vance’s inventory.</p>
    </div>
    <div class="mbd-machine">
      <div class="mbd-shelves" role="group" aria-label="Contents of B-4">
        <img src="./art/inside.webp" draggable="false" alt="An open incubator under the inspection lamp. Paper rolls and bottles above, a black case and a loose cable in the middle, spare parts below.">
        ${contents.map(([name,x,y,w,h])=>`<button type="button" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${name}" disabled><span>${name}</span></button>`).join('')}
      </div>
      <div class="mbd-door"><button aria-label="Pull the handle to open B-4"><span>Pull ${ic('next')}</span></button></div>
    </div>
    <div class="mbd-file">${message('Pull the handle to the right or tap to open.')}</div>
  </section>`
  const machine=one('.mbd-machine'), door=one('.mbd-door'), handle=one('.mbd-door button')
  const shelf=one('.mbd-shelves')
  const open=(animate=true)=>{
    if (handle.disabled) return
    handle.disabled=true
    b.open=true
    c.save()
    if(animate)c.sfx('lock')
    const reduce = !animate || !motion(c)
    if(reduce) door.style.transition='none'
    door.style.removeProperty('transform')
    machine.classList.add('mbd-open')
    say('Inspect the shelves. Which object could be the missing backup?')
    later(()=>{
      all('.mbd-shelves button').forEach(btn=>btn.disabled=false)
      c.guide('boardShelf','.mbd-shelves','Search B-4','Inspect the objects on each shelf. Look for a small, flat case.')
    },reduce?0:540)
  }
  if(b.open)open(false)
  else {
    const reset=()=>door.style.removeProperty('transform')
    draggable(handle,{
      start(){c.sfx('slide')},
      move(ev,dx){door.style.transform='rotateY('+Math.min(84,Math.max(0,dx/machine.offsetWidth*145))+'deg)'},
      end(ev,dx){if(dx>25)open();else reset()},
      cancel:reset
    })
    handle.onclick=()=>open()
    c.guide('boardDoor','.mbd-door button','Pull the handle','Drag to the right to open B-4. You can tap the handle, too.')
  }
  if(motion(c)) shelf.onpointermove=ev=>{
    const rect=shelf.getBoundingClientRect()
    shelf.style.setProperty('--torch-x',ev.clientX-rect.left+'px')
    shelf.style.setProperty('--torch-y',ev.clientY-rect.top+'px')
  }
  all('.mbd-shelves button').forEach((button,n)=>button.onclick=()=>{
    if (n!==2){c.sfx('click'); say(contents[n][5]);return}
    c.sfx('found')
    b.drive=true
    c.save()
    c.render()
  })
}

function verify({c,b,one,say}) {
  c.hint(b.sealed?'The drive is in safe hands. Submit your finding to the panel.':'Turn the device over and compare its mark with the inventory. Record the last two digits of its serial.')
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-check">
    <div class="mbd-brief">
      ${progress(6,'Custody')}
      <h1>${b.sealed?'The backup survives.':'Is it the same drive?'}</h1>
      <p class="mbd-instruction">${b.sealed?'The technician opens a verified copy. Two entries point to one interview. The original recording is intact.':'Vance logged a notched black case with two rivets. Turn it over and copy the serial onto the receipt.'}</p>
    </div>
    <div class="mbd-bag ${b.sealed?'mbd-sealed':''}">
      <button class="mbd-drive" aria-label="Turn over the drive" aria-pressed="${!!b.flipped}" ${b.sealed?'disabled':''}>
        <span class="mbd-front"><span></span></span>
        <span class="mbd-back">
          <i></i><i></i>
          <span><small>PROPERTY OF ST. JUDE’S</small><b>ML-17</b><em></em></span>
        </span>
      </button>
      <form class="mbd-receipt">
        <small>St. Jude’s · Chain of custody</small>
        <h2>Transfer receipt</h2>
        <span>Facilities &nbsp; → &nbsp; Technician</span>
        <label for="mbd-numbers">Serial number</label>
        <div>ML-<input id="mbd-numbers" autocomplete="off" inputmode="numeric" maxlength="2" pattern="[0-9]{2}" placeholder="__" aria-label="Serial number, last two digits" ${b.sealed?'value="17" readonly':''}></div>
        ${b.sealed?'<strong>Received</strong>':''}
      </form>
    </div>
    <div class="mbd-file">${message(b.sealed?'ML-17 matches the inventory. Transfer logged.':b.flipped?'Check the digits against the serial label.':'Tap the drive to turn it over.')}
      ${goButton(b.sealed?'Give your finding':'Seal evidence', b.sealed?'next':'lock')}
    </div>
  </section>`
  const drive=one('.mbd-drive'), confirm=one('.mbd-confirm'), field=one('#mbd-numbers')
  const update=()=>{
    confirm.disabled=!b.sealed && (!b.flipped || field.value.length!==2)
    field.disabled=!b.flipped
  }
  if(!b.sealed){
    drive.onclick=()=>{
      c.sfx('slide')
      b.flipped=!b.flipped
      c.save()
      drive.setAttribute('aria-pressed',b.flipped)
      update()
      say(b.flipped?'Check the digits against the serial label.':'Tap the drive to turn it over.')
      if(b.flipped)c.guide('boardSerial','#mbd-numbers','Copy the serial','Enter the two digits on the drive. Seal the bag when the numbers match.')
    }
    if(!b.flipped)c.guide('boardFlip','.mbd-drive','Check the underside','Tap the drive to turn it over. Look for its identification label.')
    field.oninput=()=>{field.value=field.value.replace(/[^0-9]/g,'').slice(0,2);update()}
  }
  update()
  one('.mbd-receipt').onsubmit=ev=>{ev.preventDefault();confirm.click()}
  confirm.onclick=()=>{
    if(b.sealed) return c.go('verdict')
    if (confirm.disabled) return
    if (field.value!=='17') {
      c.sfx('wrong')
      say('The number on the label differs. Check both digits before sealing.',true)
      field.select()
      return
    }
    c.sfx('lock')
    b.sealed=true
    c.note('drive')
    c.save()
    c.render()
  }
}
