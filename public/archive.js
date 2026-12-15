import { questions, notes } from './case.js'
import { ic, html } from './ui.js'

// Object bounds in the uncropped archive illustration, in percent.
const props = [
 ['cue', 'Reel 17',  4,33,25,38, 'Find the recorder and check the response on reel 17.'],
 ['key', 'Card index', 36,46,27,27, 'Find the drawer for the recorded response.'],
 ['tag', 'Service tag', 70,21,27,58, 'Match the service slip to the cabinet.']
]
const associations = [
 ['00:01', 'Skate', 'Ice'],
 ['00:03', 'Cold', 'Glass'],
 ['00:05', 'Season', 'Winter']
]

export function mount(c) {
 const { root, s, signal } = c
 const state = s.extras.archive ??= {}
 const target = props.find(([id]) => !c.answered(id))
 if (!target) return c.go('voices')
 const [id, title] = target
 const q = questions[id]
 const $ = sel => root.querySelector(sel)
 const all = sel => [...root.querySelectorAll(sel)]
 const quiet = c.prefs.still || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const guide = (key, sel, name, line) => c.guide('ar-' + key, sel, name, line)
 const after = (ms,fn) => {
  const timer = setTimeout(fn,ms)
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 }
 function change(data, sound='paper') {
  if (sound) c.sfx(sound)
  Object.assign(state,data)
  c.save()
  c.render()
 }
 function decide(n) {
  // Keep the initial deduction even if the player later corrects the puzzle.
  const first = state[id + 'Pick'] ??= n
  if (n !== q.correct) {
   c.save()
   c.sfx('wrong')
   const line = $('.ar-feedback')
   line.textContent = q.pitfalls[n] + ' Try again.'
   line.classList.add('ar-miss')
   return false
  }
  state.open = ''
  c.answer(id, first, q.options[first], id === 'tag' ? 'voices' : 'archive')
  return true
 }
 function shot(body, section) {
  root.innerHTML = `<section aria-label="${title}" class="ar ar-close ar-${section}">
   <div class="ar-backdrop" style="--ar-focal:${target[2]+target[4]/2}%"></div>
   <div class="ar-floor">
    <button class="ar-back">${ic('back')} Archive</button>
    ${body}
   </div>
  </section>`
  $('.ar-back').onclick = () => change({open:''}, 'slide')
 }
 function room() {
  root.innerHTML = `<section class="ar ar-room" aria-label="Photographic archive">
   <div class="ar-viewport"><div class="ar-world">
    <img draggable="false" src="./art/archive.webp" alt="A photo archive under red safelights. Reel recorder on the left, card catalogue in the middle, and a tall cabinet on the right.">
    ${props.map(([p, name, x,y,w,h])=>`<button class="ar-object" data-archive="${p}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${name}">${p==='tag'?'<i class="ar-paper-tag"></i>':''}<span>${ic('lens')} ${name}</span></button>`).join('')}
   </div></div>
   <div class="ar-direct"><span class="label">Photo archive &nbsp; / &nbsp; 0${props.indexOf(target)+1}</span><p aria-live="polite">${target[6]}</p></div>
  </section>`
  const locator = id==='tag' ? '.ar-paper-tag' : '[data-archive="'+id+'"]'
  const active = $(locator)
  const view = $('.ar-viewport')
  function pan() {
   const centre = active.getBoundingClientRect().left + active.offsetWidth/2
   view.scrollLeft += centre - view.getBoundingClientRect().left - view.clientWidth/2
  }
  pan()
  window.addEventListener('resize',pan,{signal})
  all('.ar-object').forEach(el => {
   el.onclick = () => {
    const selected = el.dataset.archive
    if (selected === id) return change({open:id},'slide')
    $('.ar-direct p').textContent = c.answered(selected) ? notes[selected][1] :
     id==='cue' ? 'The files are indexed by the recorded response. Check the recorder on the left.' :
      'You need the other half of this ticket. Check the card index first.'
    c.sfx('click')
   }
  })
  c.hint(target[6])
  guide('visit-'+id,locator,title,target[6])
 }
 function reel() {
  const ready = !!state.primed
  const played = !!state.played
  shot(`<div class="ar-deck-grid">
   <div class="ar-deck">
    <div class="ar-machine" role="img" aria-label="A reel-to-reel tape deck with silver spools and two level meters">
     <b></b><b></b>
    </div>
    <button class="ar-transport" ${ready?'':'disabled'}>${ic(played?'reset':'play')} ${played?'Replay':'Play reel'}</button>
   </div>
   <div class="ar-leaf ar-paper">
    <div class="ar-heading"><span>St. Jude’s<br>Audio archive</span><strong>17</strong></div>
    ${ready ? `
     <h2>Cut the response to “cold”</h2>
     <div class="ar-strip" aria-live="polite">${associations.map(([stamp,word,answer],i)=>`
       <button data-tape="${i}" ${played?'':'disabled'}><small>${stamp}</small><span>${played?word:'···'}</span><b>${played?answer:'···'}</b></button>`).join('')}
     </div>
     <div class="ar-rewind">
      <label for="ar-seek"><span>Tape position</span><output>${played?'00:05':'00:00'}</output></label>
      <input type="range" min="0" max="2" value="2" id="ar-seek" ${played?'':'disabled'}>
     </div>
     <button class="ar-ink ar-splice" ${played?'':'disabled'}>Cut strip ${ic('next')}</button>
    ` : `<form class="ar-first">
     <label for="ar-word"><small>Before playback · Unscored</small>“Cold.”</label>
     <p>What came to mind first?</p>
     <input id="ar-word" autocomplete="off" maxlength="25" placeholder="Your word" value="${html(s.word)}">
     <div><button type="submit" class="ar-ink">Set aside ${ic('next')}</button>
     <button type="button" class="ar-skip">Skip</button></div>
    </form>`}
   </div>
  </div>
  <p class="ar-feedback" aria-live="polite">${!ready?'Keep your own response separate from the recording.':played?'Move the tape back to the right line. Cut out the word the participant gave.':'Start the deck to print the transcript.'}</p>`, 'tape')
  if (!ready) {
   c.hint('Write a word that the word “cold” brings to mind, or skip this unscored step.')
   guide('first','.ar-first input','Your first thought','Type any association, then set it aside before checking the tape.')
   $('.ar-first').onsubmit = e => {
    e.preventDefault()
    s.word = $('#ar-word').value.trim()
    change({primed:true})
   }
   $('.ar-skip').onclick = () => change({primed:true})
   return
  }
  const rows = all('[data-tape]')
  const track = $('#ar-seek')
  const cut = $('.ar-splice')
  const play = $('.ar-transport')
  const deck = $('.ar-deck')
  const update = index => {
   track.value = index
   $('.ar-rewind output').textContent = associations[index][0]
   track.setAttribute('aria-valuetext',associations[index].join(' '))
   rows.forEach((r,i)=>r.setAttribute('aria-pressed', i===index))
   cut.textContent = 'Cut strip · '+associations[index][2]
   deck.style.setProperty('--ar-angle',(index-2)*110+'deg')
  }
  function move(index) {
   cut.disabled = false
   $('.ar-feedback').textContent = 'Check the word paired with “cold” before you cut.'
   $('.ar-feedback').classList.remove('ar-miss')
   update(index)
   c.sfx('tick')
  }
  c.hint('The first word on each line is the examiner’s prompt. The second word is the participant’s response.')
  function readyToCut() {
   update(2)
   cut.disabled = true
   guide('scrub','.ar-rewind','Find the exchange','Scrub back or tap a transcript line. Cut the response paired with “cold”.')
  }
  if (played) readyToCut()
  else guide('play','.ar-transport','Start the recorder','Play reel 17. Watch which response follows the prompt “cold”.')
  track.oninput = () => move(+track.value)
  rows.forEach((row,i)=>row.onclick=()=>move(i))
  cut.onclick = () => decide(+track.value)
  let running = false
  signal.addEventListener('abort',()=>{if (running) c.sfx('reel-stop')},{once:true})
  play.onclick = () => {
   if (running) return
   running = true
   play.disabled = true
   play.textContent = 'Running…'
   $('.ar-rewind output').textContent='00:00'
   cut.textContent = 'Cut strip'
   cut.disabled = true
   track.disabled = true
   deck.classList.add('ar-playing')
   $('.ar-feedback').textContent = 'Transcribing reel 17…'
   $('.ar-feedback').classList.remove('ar-miss')
   c.sfx('reel')
   rows.forEach((row,i)=>{
    row.disabled = true
    row.removeAttribute('aria-pressed')
    row.querySelector('span').textContent = '···'
    row.querySelector('b').textContent = '···'
    after(200+i*1320,()=>{
     row.querySelector('span').textContent = associations[i][1]
     $('.ar-rewind output').textContent = associations[i][0]
     track.value = i
    })
    after(790+i*1320,()=>{
     row.querySelector('b').textContent = associations[i][2]
     c.sfx('tick')
    })
   })
   after(4200,()=>{
    running = false
    state.played = true
    c.save()
    deck.classList.remove('ar-playing')
    play.innerHTML = ic('reset')+' Replay'
    track.disabled = play.disabled = false
    rows.forEach(row=>{row.disabled=false})
    $('.ar-feedback').textContent = 'Move the tape back to the right line. Cut out the word the participant gave.'
    readyToCut()
   })
  }
 }
 function drawers() {
  const labels = ['A – B','C – D','E – F','G – H','I – J','K – L','M – N','O – P','Q – R','S – T','U – W','X – Z']
  shot(`<div class="ar-index"><h2>Pull the drawer for <em>Glass</em></h2>
   <div class="ar-catalogue">${labels.map((label,i)=>`<button data-range="${i}" aria-label="Drawer ${label}"><span>${label}</span><i></i></button>`).join('')}</div></div>
   <p class="ar-feedback" aria-live="polite">Archive cards are filed alphabetically by the response.</p>`, 'cabinet')
  let moving = false
  all('[data-range]').forEach(drawer => {
   drawer.onclick = () => {
    if (moving) return
    moving = true
    drawer.classList.add('ar-pull')
    c.sfx('slide')
    if (drawer.dataset.range==='3') return after(quiet?0:440,()=>change({pulled:true}))
    $('.ar-feedback').textContent = 'No card for Glass. Look for the first letter G on the brass plate.'
    after(quiet?0:550,()=>{moving=false;drawer.classList.remove('ar-pull')})
   }
  })
  c.hint('Look for G, the first letter of GLASS. The drawer is labelled G – H.')
  guide('pull','.ar-catalogue','Filing order','Pull the drawer whose label includes the first letter of GLASS.')
 }
 function catalogue() {
  const clues = ['Piano','Map','Lock']
  const found = state.rows ??= []
  const complete = () => found.length === clues.length
  function stack(copy=false) {
   return `<div class="ar-plate"><div class="ar-photo"></div><small>J. MERCER &nbsp; / &nbsp; RESEARCH FELLOW</small></div>
    <div class="ar-index-card ar-paper">
     <div class="ar-heading"><span>Cross-index<br><b>Glass</b></span><strong>17</strong></div>
     <p>One word fits all three.</p>
     ${clues.map((clue,i)=>`<${copy?'div':'button'} class="ar-micro ${found.includes(i)?'ar-read':''}" ${copy?'':`data-find="${i}" aria-label="${found.includes(i)?clue:'Examine line '+(i+1)}"`}>
      <small>0${i+1}</small><b>${clue}</b><span></span>
     </${copy?'div':'button'}>`).join('')}
     <small>Enclosure &nbsp; / &nbsp; Service slip 884</small>
    </div>`
  }
  shot(`<div class="ar-docs">
   <div class="ar-original">${stack()}</div>
   <button aria-label="Move magnifier with arrow keys, or press Enter to inspect next line" class="ar-loupe">
    <i class="ar-stem" aria-hidden="true"></i>
    <span class="ar-glass" aria-hidden="true"><span class="ar-copy">${stack(true)}</span></span>
   </button>
  </div>
  <div class="ar-dial" hidden>
   <div class="ar-dial-face"><button aria-label="Previous word">${ic('back')}</button>
   <output aria-live="polite">— — —</output><button aria-label="Next word">${ic('next')}</button></div>
   <button class="ar-test" disabled>Test word ${ic('lock')}</button>
  </div>
  <p class="ar-feedback" aria-live="polite">Inspect the three faded lines with the magnifier.</p>`, 'card')
  const docs = $('.ar-docs')
  const lens = $('.ar-loupe')
  const zoom = $('.ar-copy')
  const lines = all('[data-find]')
  const test = $('.ar-test')
  const words = [1,2,3,0]
  let slot = -1
  let x = .31, y = docs.clientWidth < 490 ? .34 : .29
  function arrange() {
   const area = docs.getBoundingClientRect()
   if (!area.width || !area.height) return
   const scale = area.width < 550 ? 1.8 : 2.08
   lens.style.left = x*100+'%'
   lens.style.top = y*100+'%'
   zoom.style.width = area.width+'px'
   zoom.style.height = area.height+'px'
   // The copy uses the exact same paper transforms. Bring the texel under
   // the glass to its centre before scaling it, including on rotated lines.
   zoom.style.transform = `scale(${scale}) translate(${-100*x}%,${-100*y}%)`
  }
  function revealDial(focus=false) {
   lens.hidden = true
   docs.classList.add('ar-exposed')
   $('.ar-dial').hidden = false
   lines.forEach(el=>{el.disabled=true})
   $('.ar-feedback').textContent = 'Turn the dial to try one word in all three spaces.'
   c.hint('What can you press on a piano, read on a map and insert in a lock?')
   guide('dial','.ar-dial-face','Test a shared word','Use the arrows to put the same word on every line. Test it when all three fit.')
   if (focus) $('.ar-dial-face button').focus({preventScroll:true})
  }
  function read(i) {
   if (found.includes(i)) return
   found.push(i)
   c.save()
   c.sfx(complete()?'found':'pin')
   const row = lines[i]
   row.classList.add('ar-read')
   row.setAttribute('aria-label',clues[i])
   $('.ar-feedback').textContent = clues[i]+' · '+found.length+' of 3 lines restored.'
   if (complete()) after(quiet?0:550,()=>revealDial(docs.contains(document.activeElement)))
  }
  function move(cx,cy) {
   if (complete()) return
   const area = docs.getBoundingClientRect()
   x = Math.max(.08, Math.min(.92,(cx-area.left)/area.width))
   y = Math.max(.07, Math.min(.94,(cy-area.top)/area.height))
   arrange()
   const px = area.left+area.width*x, py = area.top+area.height*y
   lines.forEach((line,i)=>{
    const rect = line.querySelector('b').getBoundingClientRect()
    if (Math.abs(px - rect.left - rect.width/2) <= area.width*.13 &&
        Math.abs(py - rect.top - rect.height/2) <= area.height*.057) read(i)
   })
  }
  function centre(line) {
   if (!line) return
   const rect = line.querySelector('b').getBoundingClientRect()
   move(rect.left+rect.width/2, rect.top+rect.height/2)
  }
  let handleOffset = [0,0]
  docs.onpointerdown = e => {
   if (!e.isPrimary || e.button!==0 || complete()) return
   docs.setPointerCapture(e.pointerId)
   handleOffset = [0,0]
   if (e.target.closest('.ar-stem')) {
    const box = lens.getBoundingClientRect()
    handleOffset = [e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2]
    return
   }
   const row = e.target.closest('[data-find]')
   if (row) centre(row)
   else move(e.clientX,e.clientY)
  }
  docs.onpointermove = e => {
   if (docs.hasPointerCapture(e.pointerId)) move(e.clientX-handleOffset[0],e.clientY-handleOffset[1])
  }
  lens.onkeydown = e => {
   const arrows = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
   if (!arrows[e.key]) return
   e.preventDefault()
   const box = docs.getBoundingClientRect()
   const [dx,dy] = arrows[e.key]
   move(box.left+(x+dx*.045)*box.width,box.top+(y+dy*.045)*box.height)
  }
  lens.onclick = e => {if (!e.detail) centre(lines.find((_,i)=>!found.includes(i)))}
  lines.forEach(line=>line.onclick=()=>centre(line))
  function select(delta) {
   c.sfx('tick')
   slot = slot < 0 ? (delta>0?0:words.length-1) : (slot+delta+words.length)%words.length
   const word = q.options[words[slot]]
   $('.ar-feedback').textContent = 'Does “'+word.toLowerCase()+'” work in every context?'
   $('.ar-feedback').classList.remove('ar-miss')
   $('.ar-dial output').textContent = word
   lines.forEach(line=>line.querySelector('span').textContent = word)
   test.disabled = false
  }
  all('.ar-dial-face button').forEach((b,i)=>b.onclick=()=>select(i?1:-1))
  $('.ar-dial').onkeydown = e => {
   if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
    e.preventDefault()
    select(e.key==='ArrowLeft'?-1:1)
   }
  }
  test.onclick = () => {if (slot>=0) decide(words[slot])}
  if (complete()) return revealDial()
  const observer = new ResizeObserver(arrange)
  observer.observe(docs)
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  arrange()
  c.hint('Inspect each faded line with the glass. Tap a line, drag over the smudge or use the arrow keys and Enter.')
  guide('lens','.ar-loupe','Read the faded ink','Drag the lens over each smudge on the left. Tap a line or press Enter to focus it.')
 }

 function ticket() {
  shot(`<div class="ar-tag-pair">
   <article class="ar-slip ar-paper">
    <div class="ar-heading"><span>Card 17<br>Enclosure</span><strong>884</strong></div>
    <p>“Count the Year 2 interviews again before my fellowship review.”</p><small>J. Mercer</small>
    <div class="ar-stub"><span>Facilities</span><b>884</b></div>
   </article>
   <button class="ar-hang" aria-label="Turn over service tag 884">
    <span class="ar-tag ar-tag-front"><b>Facilities · 884</b><strong>B-4</strong>Thermal incubator<em>Out of order</em><small>${ic('swap')} Turn over</small></span>
    <span class="ar-tag ar-tag-back" aria-hidden="true"><b>Service log · 884</b><strong>16:30</strong>Power disconnected until Friday.<em>J. Mercer</em><small>Facilities holds the key</small></span>
   </button>
  </div>
  <button class="ar-plan" hidden>Check the cutaway ${ic('next')}</button>
  <p class="ar-feedback" aria-live="polite">The ticket numbers match. Who knew this unit was idle?</p>`, 'ticket')
  c.hint('Turn over the tag to check the names and power status.')
  guide('flip','.ar-hang','A matching ticket','Turn the tag over to see who signed for the outage.')
  const tag = $('.ar-hang')
  tag.onclick = () => {
   c.sfx('paper')
   const back = tag.classList.toggle('ar-flipped')
   $('.ar-tag-back').setAttribute('aria-hidden',!back)
   $('.ar-tag-front').setAttribute('aria-hidden',back)
   tag.setAttribute('aria-label',back?'16:30. J. Mercer signed the disconnection until Friday. Facilities holds the key. Turn to front.':'Turn over service tag 884')
   if (back) {
    $('.ar-plan').hidden=false
    $('.ar-feedback').textContent = 'With the power off, what could the unit still do?'
   }
  }
  $('.ar-plan').onclick = () => change({diagram:true})
 }

 function schematic() {
  // A maintenance drawing, not a view of the real contents of the locked unit.
  const parts = ['Heating coil','Metal door','Vacant shelf']
  shot(`<div class="ar-plan-sheet">
   <div class="ar-heading"><span>Facilities · Service 884<br>B-4 / Power disconnected</span><strong>16:30</strong></div>
   <h2>Which part could help hide a drive?</h2>
   <div class="ar-sketch">
    <svg viewBox="0 0 600 330" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
     <defs>
      <pattern id="ar-hatch" width="5" height="8" patternUnits="userSpaceOnUse"><path d="M0 5 5 0M0 10 5 5" stroke-width=".55"/></pattern>
      <pattern id="ar-slots" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M2 1V8"/></pattern>
     </defs>
     <path d="M85 34 135 6H412L365 34ZM365 34 412 6V263L365 301ZM85 34H365V301H85Z" fill="url(#ar-hatch)"/>
     <path d="M100 48H350V286H100Z" fill="#122b37"/>
     <path d="M100 286 138 252V48M138 252H350M103 211H349M103 215H349M103 210 138 188H350M103 118H349"/>
     <path d="M113 58H338V110H113ZM120 67H330V100H120Z" fill="url(#ar-slots)"/>
     <path d="M130 218H325V245H130ZM138 221H170V241H138ZM103 304V315H143V304M325 304V315H358V304" fill="url(#ar-hatch)"/>
     <g stroke-width="1">${Array.from({length:15},(_,i)=>`<path d="M${112+i*16} 210l${34-i*2} -22"/>`).join('')}</g>
     <path d="M365 34 563 68V325L365 301Z" fill="#122b37"/>
     <path d="M376 46 549 80V312L376 292ZM386 59 533 88V301L386 280Z" fill="url(#ar-hatch)"/>
     <path d="M529 139 555 143V229L529 226Z M536 147 548 149V223L536 220Z" fill="#122b37"/>
     <path d="M71 34H25M71 301H25M39 34V301M33 44 45 25M33 310 45 292M40 15V321" stroke-width=".8"/>
    </svg>
    ${parts.map((part,i)=>`<button data-part="${i}">${part}</button>`).join('')}
   </div>
   <button class="ar-model" aria-label="Drive template. Drag it onto a part or select a part directly."><i></i>SSD</button>
   <small>Scale model only &nbsp; / &nbsp; Cabinet locked</small>
  </div>
  <p class="ar-feedback" aria-live="polite">Drag the drive template to a feature, or select one directly.</p>`, 'planview')
  const model = $('.ar-model')
  const choose = n => {
   if (!decide(n)) {
    const line = $('.ar-feedback')
    line.textContent = n===0 ? 'The coil has no power. It cannot heat the drive. Look at what remains useful.' : 'Metal alone cannot keep a drive from being found. What could hold it out of use?'
   }
  }
  const zones = all('[data-part]')
  zones.forEach(zone=>zone.onclick=()=>choose(+zone.dataset.part))
  let start, over
  function reset() {
   model.style.transform=''
   start=null
   over=null
   zones.forEach(el=>el.classList.remove('ar-hover'))
  }
  model.onpointerdown = e=>{
   if (!e.isPrimary || e.button!==0) return
   model.setPointerCapture(e.pointerId)
   start=[e.clientX,e.clientY]
  }
  function drag(e) {
   if (!start || !model.hasPointerCapture(e.pointerId)) return
   model.style.transform = 'translate('+(e.clientX-start[0])+'px,'+(e.clientY-start[1])+'px)'
   over = zones.find(el=>{
    const b = el.getBoundingClientRect()
    return e.clientX>=b.left && e.clientX<=b.right && e.clientY>=b.top && e.clientY<=b.bottom
   })
   zones.forEach(el=>el.classList.toggle('ar-hover',over===el))
  }
  model.onpointermove = drag
  model.onpointerup = e=>{
   drag(e)
   const selected = over
   reset()
   if (selected) choose(+selected.dataset.part)
   else $('.ar-feedback').textContent = 'Choose the feature that still works with the power disconnected.'
  }
  model.onpointercancel = reset
  model.onclick = e => { if (!e.detail) zones[0].focus() }
  c.hint('The unit is no longer powered. Treat it as ordinary furniture and look for a place that supports an object.')
  guide('template','.ar-model','Try the shape','Drag this paper drive onto the feature that could still help conceal it. You can also tap a label.')
 }
 if (state.open !== id) return room()
 if (id==='cue') return reel()
 if (id==='key') return state.pulled ? catalogue() : drawers()
 return state.diagram ? schematic() : ticket()
}
