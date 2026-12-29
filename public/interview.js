import {people, questions, initialPick} from './case.js'
import {ic, html, pad} from './ui.js'

const names = Object.keys(people)
const serial = who => pad(names.indexOf(who) + 1)
const photo = who => `<span class="iv-print cast-${who}" aria-hidden="true"></span>`
const seal = text => `<span class="iv-stamp">${text}</span>`
const sling = '<span class="iv-clip" aria-hidden="true"></span>'
const line = '<span class="iv-line" aria-hidden="true"></span>'
const oval = '<svg class="iv-oval" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 204 56"><path d="M147 7C78-3 13 9 5 26S44 52 93 51 199 42 200 24 163 4 142 5 70 1 21 17" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" fill="none"/></svg>'

export function mount(c) {
  const state = c.s.extras.interview ??= {open:'', answers:{}}
  // A small screen may have scrolled to the last reply. Bring the speaker back
  // into view before the next prompt appears.
  queueMicrotask(() => { if (!c.signal.aborted) c.root.scrollTop = 0 })
  if (c.s.page === 'voices') {
    if (!names.some(id => !c.answered(id))) return c.go('talk')
    if (names.includes(state.open) && !c.answered(state.open)) statement(c, state, state.open)
    else register(c, state)
  } else {
    const available = names.filter(id => !c.answered(people[id].q))
    if (!available.length) return c.go('links')
    const who = available.includes(state.seated) ? state.seated : available[0]
    const file = state.answers[who] ??= {step:'ask'}
    interview(c, state, who, file)
  }
}

// Keep a tap and a drag interchangeable. A drag must end over its actual destination.
function movable(c, node, target, drop) {
  const root = c.root
  let moving, hover, ghost
  const cleanup = () => {
    ghost?.remove()
    hover?.classList.remove('iv-over')
    node.classList.remove('iv-lifted')
    moving = hover = ghost = null
  }
  node.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    moving = {id:e.pointerId, x:e.clientX, y:e.clientY}
    node.setPointerCapture(e.pointerId)
  })
  node.addEventListener('pointermove', e => {
    if (moving?.id !== e.pointerId) return
    if (!ghost) {
      if (Math.hypot(e.clientX-moving.x,e.clientY-moving.y) < 7) return
      c.sfx('paper')
      ghost = node.cloneNode(true)
      ghost.classList.add('iv-ghost')
      ghost.setAttribute('aria-hidden','true')
      ghost.tabIndex = -1
      ghost.style.width = Math.min(180,node.offsetWidth) + 'px'
      root.append(ghost)
      node.classList.add('iv-lifted')
    }
    const r = root.getBoundingClientRect()
    ghost.style.left = (e.clientX-r.left+root.scrollLeft) + 'px'
    ghost.style.top = (e.clientY-r.top+root.scrollTop) + 'px'
    const under = document.elementFromPoint(e.clientX,e.clientY)?.closest(target)
    if (under !== hover) {
      hover?.classList.remove('iv-over')
      hover = under
      hover?.classList.add('iv-over')
    }
  })
  node.addEventListener('pointerup', e => {
    if (moving?.id !== e.pointerId || !ghost) return
    const dest = hover
    // Capture will dispatch an extra click to the source after pointerup.
    const stop = event => event.stopImmediatePropagation()
    node.addEventListener('click',stop,{capture:true,once:true})
    setTimeout(() => node.removeEventListener('click',stop,true), 0)
    cleanup()
    if (dest) drop(dest)
  })
  node.addEventListener('lostpointercapture', cleanup)
  c.signal.addEventListener('abort', cleanup, {once:true})
}

// Corners of the eight original contact prints, in their photographic plane.
// Unlike a rotated grid, each slip keeps the foreshortening of the photographed sheet.
const corners = [
  [84,106,192,88,237,217,125,240], [207,86,310,69,360,194,253,216],
  [324,66,422,49,479,171,376,192], [436,46,530,31,593,149,494,167],
  [128,248,241,227,293,373,172,400], [257,223,366,202,424,345,310,371],
  [380,199,485,179,549,318,441,342], [498,176,598,156,668,292,565,313]
]
function perspective([x,y,X,Y,r,s,u,v]) {
  const a=X-r,b=u-r,d=x-X+r-u,e=Y-s,f=v-s,h=y-Y+s-v
  const det=a*f-b*e,g=(d*f-b*h)/det,k=(a*h-d*e)/det
  return 'matrix3d('+[(X-x+g*X)/120,(Y-y+g*Y)/120,0,g/120,
    (u-x+k*u)/150,(v-y+k*v)/150,0,k/150,0,0,1,0,x,y,0,1].join(',')+')'
}
const archive = [
  ['camera','Frame 02','23:14','A trolley blocks part of the glass. Look at the earlier frame before deciding when it got there.'],
  ['gate','Gate register','19:02','The guard logged two signatures from M. Lin. Her return slip is still missing from the file.'],
  ['message','Message log','22:49','Outgoing message from E. Vance to J. Mercer. Only the subject line is on file. You can still request the full text.'],
  ['proof','Appendix B','p. 14','Two rows have the same participant number. Someone tore a narrow strip from the margin.'],
  ['tape','Original tape','402','A duplicate row is worth checking against the original recording. It cannot show intent on its own.']
]
function contactPrint(key, label, index, face, done=false) {
  return `<button class="iv-pass ${index<3?'iv-person':'iv-context'}" ${index<3&&!done?'data-open':'data-index'}="${key}" style="--plane:${perspective(corners[index])}" aria-label="${done?'Filed statement from':index<3?'Read statement from':'Inspect'} ${label}">
    <span class="iv-strip"><span>${index<3?'WITNESS':'EXHIBIT'} &nbsp; ${pad(index+1)}</span><i></i></span>
    <span class="iv-window">${face}${done?seal('Filed'):''}</span>
    <span class="iv-caption">${label}</span>
  </button>`
}
function register(c, state) {
  const num = names.filter(id => c.answered(id)).length
  const peopleCards=names.map((id,i)=>contactPrint(id,people[id].name,i,photo(id),c.answered(id))).join('')
  const exhibits=archive.map(([id,caption,code],i)=>contactPrint(id,caption,i+3,visual(id,code))).join('')
  c.root.innerHTML = `<section class="iv-desk iv-reg-scene">
    <div class="iv-film">
      <div class="iv-register">
        <div class="iv-plate">${corners.map(quad=>`<span class="iv-under" aria-hidden="true" style="--plane:${perspective(quad)}"></span>`).join('')}${peopleCards}${exhibits}</div>
      </div>
    </div>
    <header class="iv-tag"><h1>Witness register</h1><p>${pad(num)} / 03 filed</p></header>
    <p class="iv-labelling">Pull a portrait to open the statement.</p>
    <div class="iv-memo" hidden></div>
  </section>`
  const $ = sel => c.root.querySelector(sel)
  // Use the exact original photograph at all desktop aspect ratios. Narrow
  // phones use two columns of the same individual negatives on top of the stock.
  const frame = $('.iv-register')
  const resize = () => frame.style.setProperty('--ratio',frame.clientWidth/736)
  const observer=new ResizeObserver(resize)
  observer.observe(frame)
  c.signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  resize()
  for (const button of c.root.querySelectorAll('[data-open]')) {
    const open = () => {
      state.open = button.dataset.open
      c.sfx('paper')
      c.save()
      c.render()
    }
    button.onclick = open
    movable(c,button,'.iv-desk',open)
  }
  const memo=$('.iv-memo')
  for (const button of c.root.querySelectorAll('[data-index]')) button.onclick = () => {
    const key=button.dataset.index, p=people[key]
    const [,caption,code,fact]=p?[key,p.name,p.time,statements[key].quote]:archive.find(([id])=>id===key)
    c.sfx('paper')
    memo.hidden=false
    $('.iv-plate').inert=true
    memo.innerHTML=`<article class="iv-paper iv-see">
      <div class="iv-specimen">${p?photo(key):visual(key,code)}${sling}</div>
      <p class="iv-micro">${p?'Filed statement':'Exhibit'} &nbsp; / &nbsp; ${code}</p>
      <h2>${caption}</h2><p>${fact}</p>
      <button class="iv-back">${ic('back')} Return to sheet</button>
    </article>`
    $('.iv-back').focus({preventScroll:true})
    const close=()=>{
      c.sfx('paper')
      memo.hidden=true
      $('.iv-plate').inert=false
      button.focus({preventScroll:true})
    }
    $('.iv-back').onclick=close
    memo.onclick=e=>{if(e.target===memo) close()}
    memo.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}}
  }
  c.hint('Read each first account, then separate personal recollection from information that came later.')
  c.guide('iv-register','.iv-person[data-open]','Pull a photograph','Drag or select a portrait to unfold that witness’s statement. The other prints hold supporting evidence.')
}

function visual(key,code) {
  if(key==='tape')return '<span class="iv-cassette" aria-hidden="true"></span>'
  if(key==='camera')return '<span class="iv-still" aria-hidden="true"></span>'
  return parcel(key,code,{gate:'M. LIN',proof:'APP. B',message:'EV → JM'}[key])
}

const statements = {
  maya: {
    quote: 'At the gate I had to go back for my umbrella. The guard made me sign twice. It was just after seven. Later, the night porter called. He said there was a red envelope on the bench. Now I can almost see it myself.',
    task: 'Which detail did Maya experience herself?',
    hint: 'Look for an action Maya took before the porter called.'
  },
  vance: {
    quote: 'I locked the backup away at 22:48. A minute later I wrote to Julian. I said the panel wanted an explanation by nine. That was the gist of it.',
    task: 'Which record could verify her exact words?',
    hint: 'You need her wording at the time. A new recollection can preserve the gist and lose a crucial detail.'
  },
  julian: {
    quote: 'I went back for a proof around 11:15. The trolley was already by the glass. It’s always there. Come to think of it, I couldn’t swear which night I remember.',
    task: 'Mark the detail you need to check for this particular night.',
    hint: 'Look for something that could change from one visit to the next. Which object did the camera catch in a new position?'
  }
}
const scraps = ['A red envelope','Who left it','Signing twice']
const documents = ['Saved message','Repeat interview','Julian’s opinion']
const cameraParts = ['Vending machine','Trolley','Hall layout']
const requests = [
  'Retrieve Dr Vance’s original message from her sent folder.',
  'Ask Dr Vance to repeat her instructions from memory.',
  'Ask Julian how strict Dr Vance usually is.'
]
const checks = [
  'Check whether the hall has a vending machine.',
  'Check whether the trolley was there when Julian arrived.',
  'Check whether Julian knows the layout of the hall.'
]
const labels = {maya:'Check detail',vance:'Request record',julian:'Flag for review'}
const parcel = (name,index,caption) => `<span class="iv-document iv-doc-${name}" aria-hidden="true">
  <span>${index}</span><strong>${caption}</strong><i></i></span>`
const forms = [
  parcel('message','22:49','EV → JM'),
  visual('tape'),
  `<span class="iv-mug" aria-hidden="true">${photo('julian')}</span>`
]

function worktable(who) {
  if (who === 'maya') return `<div class="iv-source">
    <div class="iv-tray">${scraps.map((s,i) => `<button type="button" class="iv-scrap" data-part="${i}">${s}</button>`).join('')}</div>
  </div>`
  if (who === 'vance') return `<div class="iv-documents">${documents.map((d,i) => `<button type="button" class="iv-request" data-part="${i}">${forms[i]}<span>${d}</span>${oval}</button>`).join('')}</div>`
  return `<div class="iv-frame" role="group" aria-label="Camera 04, frame two. A trolley in front of the glass door, a vending machine at the far end of the corridor and a bench on the right.">
    <div class="iv-camera">${cameraParts.map((d,i) => `<button type="button" class="iv-detail" data-part="${i}"><span>${d}</span>${oval}</button>`).join('')}</div>
    <div class="iv-camera-caption"><span>Cam 04 &nbsp; / &nbsp; Frame 02</span><button class="iv-compare" aria-pressed="false">Compare frame 01</button></div>
  </div>`
}

function statement(c, state, who) {
  const p = people[who], details = statements[who]
  const $ = selector => c.root.querySelector(selector)
  c.root.innerHTML = `<section class="iv-desk iv-close">
    <div class="iv-folder">
      <aside class="iv-id">
        <div class="iv-portrait">${photo(who)}${sling}<span>W—${serial(who)} &nbsp; / &nbsp; ${p.time}</span></div>
        <div><p class="iv-micro">Statement ${serial(who)}</p><h1>${p.name}</h1><p>${p.role}</p></div>
      </aside>
      <article class="iv-sheet iv-paper">
        <header class="iv-sheet-head iv-micro"><span>Interview record</span><span>${p.time} &nbsp; / &nbsp; W—${serial(who)}</span></header>
        <blockquote>“${details.quote}”</blockquote>
        <h2>${details.task}</h2>
        ${worktable(who)}
        <p class="iv-notice" role="status"></p>
        <footer>
          <button class="iv-back">${ic('back')} Register</button>
          <button class="iv-file" disabled>${labels[who]} ${ic('next')}</button>
        </footer>
      </article>
    </div>
  </section>`
  const file = $('.iv-file'), note = $('.iv-notice')
  let pick
  $('.iv-back').onclick = () => {
    state.open = ''
    c.sfx('paper')
    c.save()
    c.render()
  }
  {
    const maya=who==='maya'
    const items = [...c.root.querySelectorAll('[data-part]')]
    const film = who === 'julian'
    if(film) {
      const toggle=$('.iv-compare')
      toggle.onclick=()=>{
        const first=$('.iv-camera').classList.toggle('iv-first')
        $('.iv-camera-caption span').textContent='Cam 04 / Frame 0'+(first?'1':'2')
        toggle.textContent=first?'Mark frame 02':'Compare frame 01'
        toggle.setAttribute('aria-pressed',String(first))
        items.forEach(item=>item.hidden=first)
        note.textContent=first?'This is the earlier still. Return to frame 02 to flag the detail.':pick==null?'Circle one detail on the camera print.':checks[pick]
        c.sfx('shutter')
      }
    }
    note.textContent = film ? 'Circle one detail on the camera print.' : maya?'Select the detail she remembers doing.':'Circle one source to request.'
    items.forEach((item,i) => {
      item.setAttribute('aria-pressed','false')
      item.onclick = () => {
        pick = i
        c.sfx(film?'shutter':'paper')
        items.forEach((other,j) => other.setAttribute('aria-pressed', String(j===i)))
        file.disabled = false
        note.textContent = (film?checks:maya?questions.maya.options:requests)[i]
      }
    })
    if(maya)c.guide('iv-maya','.iv-tray','One firsthand detail','Tap the slip describing something Maya did herself, then check it.')
    else c.guide('iv-'+who,film?'.iv-camera':'.iv-documents',film?'Mark the print':'Check her wording',film?'Select a detail that might belong to an earlier visit.':'Select a source, then request it to verify Dr Vance’s statement.')
  }
  file.onclick = () => {
    if(who==='maya' && state.first!=null && !c.s.extras.attempts?.maya)c.miss('maya',state.first)
    if (pick==null) return
    const next = names.some(k => k!==who && !c.answered(k)) ? 'voices' : 'talk'
    state.open = ''
    c.answer(who,pick,questions[who].options[pick],next)
  }
  c.hint(details.hint)
}


// One neutral opening, one independent check, one fact for the case.
const dialogue = {
  maya:{
    goal:'Let Maya describe her departure without suggesting what she saw.',
    task:'Which record can confirm when Maya left?',
    mismatch:{vance:'That was sent hours after I left. I can show you what I kept from the gate.',julian:'I didn’t collect the proof. What I kept was the little slip the guard gave me.'},
    final:'That’s my second signature. Here’s my half of the receipt. The note on the back is my bus number.',
    receipt:['Gate receipt','19:02','Pass returned · M. Lin','Matches the guard’s register.']
  },
  vance:{
    goal:'Ask why Vance wrote to Julian, without guessing her motive.',
    task:'Which record shows Vance’s exact words?',
    mismatch:{maya:'That’s the guard’s register. I didn’t write it.',julian:'The proof shows the error. You asked about my instructions to Julian.'},
    final:'There. The deadline came from them. The sentence about the fellowship was mine.',
    receipt:['Panel brief','09:00','Submit a correction plan.','No reference to his funding.']
  },
  julian:{
    goal:'Acknowledge the pressure. Let Julian explain what he found.',
    task:'Which document fits Julian’s torn margin?',
    mismatch:{maya:'I wasn’t at the gate with Maya. I was in my office, checking the counts.',vance:'I remember her message. I wrote my own note on the proof.'},
    final:'That missing strip is in my pocket. See how it fits? I wrote those words after I checked the second row.',
    receipt:['Torn margin','p. 14','“I only need one more night.”','The tear fits Appendix B.']
  }
}

const exhibits = {
  maya:['Gate register','19:02','M. Lin'],
  vance:['Sent message','22:49','E. Vance'],
  julian:['Marked proof','23:05','Appendix B']
}
const record = (who, items) => `<div class="iv-record iv-paper iv-${who}-record">
  <p class="iv-micro">Exhibit &nbsp; W—${serial(who)}B</p>
  <h2>${items[0]}</h2>
  <span class="iv-record-time">${items[1]}</span>
  <p>${items[2]}</p><p>${items[3]}</p>
</div>`
const balloon = (text, speech) => `<div class="iv-balloon ${speech?'iv-speech':'iv-said'}">

  <svg class="iv-tail" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 36 50"><path d="M2 1Q17 10 15 42Q32 23 31 1" fill="#050505" stroke="#eee" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>
  <span>${html(text)}</span>
</div>`
const bars = '<span class="iv-waves" aria-hidden="true">'+[7,11,18,25,11,7,21,16,33,42,15,21,12,7,6,10,11,27,38,19,8,5,8,17,11,7].map((h,i) => `<i style="height:${h}px;animation-delay:-${(i%7)*.07}s"></i>`).join('')+'</span>'
const segments = ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
function clock(minutes) {
  const time = '08:' + pad(minutes)
  const paths = ['3,2 13,2','15,4 15,13','15,17 15,26','13,28 3,28','1,26 1,17','1,13 1,4','3,15 13,15']
  return `<time class="iv-clock" datetime="${time}" aria-label="${time}"><svg viewBox="0 0 90 30" aria-hidden="true">${[...time].map((digit,j) =>
    digit === ':'?'<path d="M45 10v2M45 19v2"/>':
    `<g transform="translate(${[2,22,0,52,72][j]} 0)">${paths.map((pair,i) => `<polyline points="${pair}" opacity="${segments[+digit].includes('abcdefg'[i])?1:.14}"/>`).join('')}</g>`
  ).join('')}</svg></time>`
}

// The actor is a single waist-up plate. Expressions and body share a local
// coordinate system, including during breathing, recoil and seat changes.
function ceiling() {
  return '<img class="iv-wall iv-light" src="./assets/hd/interview.webp" alt="" draggable="false">'
}
const faces = {
  maya:{eyes:[[121,84,10],[163,81,10]],mouth:[146,126,14]},
  vance:{eyes:[[117,93,9],[163,90,9]],mouth:[142,137,14]},
  julian:{eyes:[[118,93,9],[159,91,9]],mouth:[141,134,14]}
}
function face(who){
  const {eyes,mouth:[mx,my,mw]}=faces[who]
  return `${eyes.map(([x,y,w],i)=>`<g class="iv-eye" transform="translate(${x} ${y})">
    <g class="iv-lid"><path d="M-${w} 1Q0 -10 ${w} 1Q0 5 -${w} 1Z" fill="${i?'#756e6c':'#b9b5b2'}"/>
      <path d="M-${w} -1Q0 5 ${w} -1" stroke="#1b1817" stroke-width="2" fill="none"/></g>
    <g class="iv-gaze"><ellipse rx="3.5" ry="3" fill="#211f1f"/><circle cx="-1" cy="-1" r=".8" fill="#d6d3cf"/></g>
    <path class="iv-brow" d="M-${w} -12Q0 -17 ${w} -10" fill="none" stroke="#181818" stroke-width="2.8" stroke-linecap="round" transform="scale(${i?-1:1} 1)"/>
  </g>`).join('')}
  <g transform="translate(${mx} ${my})"><g class="iv-lip"><path d="M-${mw} 0Q0 -5 ${mw} 0Q0 8 -${mw} 0" fill="#100f10"/><path d="M-8 0Q0 -1 8 0Q0 2 -8 0Z" fill="#ddd8d2" opacity=".32"/></g></g>`
}
function actor(who) {
  return `<svg class="iv-actor" role="img" aria-label="${people[who].name} at the interview table" viewBox="0 0 920 835" preserveAspectRatio="none">
    <defs><clipPath id="iv-edge"><rect width="920" height="682"/></clipPath></defs>
    <g clip-path="url(#iv-edge)">
      <g class="iv-shift">
        <g transform="translate(330 310)">
         <image href="./assets/hd/${who}.webp" width="280" height="420" preserveAspectRatio="none"/>
         <g class="iv-face">${face(who)}</g>
        </g>
      </g>
    </g>
  </svg>`
}
function props(){
  return `<button class="iv-folder-prop" aria-expanded="false" aria-label="Read first statement" title="Read first statement">
      <img src="./assets/hd/folder.webp" draggable="false" class="iv-folder-art" alt="">
      <span>Statement</span>
    </button>
    <button class="iv-recorder" aria-pressed="false" aria-label="Pause testimony" title="Pause testimony">
      <img src="./assets/hd/recorder.webp" draggable="false" class="iv-machine" alt="">
      <span>${ic('pause')} Pause</span>
    </button>
    <button class="iv-replay" title="Replay last line" aria-label="Replay last line">${ic('reset')} Replay</button>`
}

function transcribe(who, pick) {
  const person=people[who], filed=pick!=null
  const retried=typeof pick==='string'
  pick=initialPick(person.q,pick)
  return `<h2>${person.name}</h2>
    <p class="iv-micro">${filed?'Filed interview':'First account'} &nbsp; / &nbsp; ${person.time}</p>
    ${filed ? `<blockquote><strong>You</strong> ${html(questions[person.q].options[pick])}
      <br><br><strong>${person.name}</strong> “${html(person.replies[pick])}”</blockquote>
      ${retried?`<p><strong>Follow-up</strong> ${html(questions[person.q].options[questions[person.q].correct])}</p>`:''}
      <p class="iv-check-record">${html(person.record)}</p>`
      : `<blockquote>“${statements[who].quote}”</blockquote>`}`
}
function controls(c, who, response) {
  const $=sel=>c.root.querySelector(sel)
  const room=$('.iv-room'), wordbox=$('.iv-speech span')
  const recorder=$('.iv-recorder'), folder=$('.iv-folder-prop')
  const replay=$('.iv-replay')
  const reduced=c.prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches
  let paused=false, tick=0, playhead=0
  const words=response.match(/\S+\s*/g)
  const finish=()=>{
    clearTimeout(tick)
    room.classList.remove('iv-talking')
    wordbox.textContent=response
    playhead=words.length
  }
  function advance(){
    clearTimeout(tick)
    if(paused) return
    if(playhead>=words.length) return finish()
    if(reduced) return finish()
    room.classList.add('iv-talking')
    wordbox.children[playhead].style.visibility='visible'
    const word=words[playhead++].trim()
    tick=setTimeout(playhead>=words.length?finish:advance,/[.?…!]$/.test(word)?205:100)
  }
  function setPause(value){
    paused=value
    room.classList.toggle('iv-paused',value)
    recorder.setAttribute('aria-pressed',String(value))
    recorder.title=value?'Resume testimony':'Pause testimony'
    recorder.setAttribute('aria-label',recorder.title)
    recorder.querySelector('span').innerHTML=value?ic('play')+' Resume':ic('pause')+' Pause'
    if(value) clearTimeout(tick)
    else advance()
  }
  function play(){
    playhead=0
    wordbox.innerHTML=words.map(w=>'<span style="visibility:hidden">'+html(w)+'</span>').join('')
    setPause(false)
  }
  play()
  const live=wordbox.parentNode
  live.setAttribute('role','button')
  live.setAttribute('aria-label','Reveal the whole reply. '+response)
  live.tabIndex=0
  live.onclick=finish
  live.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();finish()}}
  recorder.onclick=()=>{
    c.sfx('tape')
    if(paused&&playhead>=words.length) return play()
    setPause(!paused)
  }
  replay.onclick=()=>{ c.sfx('tape');play() }
  const fold=$('.iv-transcript')
  let returnTo=folder, reading
  const close=()=>{
    fold.hidden=true
    folder.setAttribute('aria-expanded','false')
    folder.title='Read first statement'
    folder.setAttribute('aria-label',folder.title)
    c.sfx('paper')
    returnTo.focus({preventScroll:true})
  }
  const open=(key,trigger)=>{
    if(!fold.hidden && reading===key) return close()
    returnTo=trigger
    reading=key
    $('.iv-entry').innerHTML=transcribe(key,c.s.answers[people[key].q])
    folder.setAttribute('aria-expanded','true')
    folder.title='Put statement away'
    folder.setAttribute('aria-label',folder.title)
    fold.hidden=false
    fold.scrollTop=0
    c.sfx('paper')
    finish()
    $('.iv-tuck').focus({preventScroll:true})
  }
  folder.onclick=()=>fold.hidden?open(who,folder):close()
  $('.iv-tuck').onclick=close
  $('.iv-transcript').onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}}
  const selected=$('.iv-seat[aria-current]')
  selected.onclick=()=>open(who,selected)
  c.signal.addEventListener('abort',()=>clearTimeout(tick),{once:true})
  if(!reduced) {
    // Shift the witness's gaze briefly toward the item the player is holding.
    let timer=0
    room.onpointermove=e=>{
      const {left,width}=room.getBoundingClientRect()
      room.style.setProperty('--eye-x',(Math.max(-1,Math.min(1,(e.clientX-left)/width*3-2))*1.55)+'px')
      clearTimeout(timer)
      timer=setTimeout(()=>room.style.setProperty('--eye-x','0px'),1800)
    }
    c.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
  }
  return open
}

function interview(c, state, who, file) {
  const person=people[who], q=questions[person.q], scene=dialogue[who]
  const {pick,miss}=file
  if(pick!=null && pick!==q.correct && !c.s.extras.attempts?.[q.id])c.miss(q.id,pick)
  const attempt=c.s.extras.attempts?.[q.id]
  const step=pick!==q.correct?'ask':file.step==='record'?'record':'show'
  const exhibitMode=step==='show', end=step==='record'
  const done=names.filter(k=>c.answered(people[k].q)).length
  const elapsed=done*12+({ask:0,show:5,record:9})[step]
  const choices=[], $=sel=>c.root.querySelector(sel)
  const jump=(next,updates={},effect='click')=>{
    state.seated=who
    Object.assign(file,updates,{step:next})
    if(effect)c.sfx(effect)
    c.save()
    c.render()
  }
  let mood=0, response, heading, hint, guide
  if(step==='ask'){
    mood=attempt&&pick!==q.half?1:0
    response=attempt?person.replies[pick]:person.opening
    heading=hint=scene.goal
    if(!attempt)guide=['iv-ask-2','.iv-choices','Start with their story','Choose an open question. A first try earns 40 points. A correction earns 20.']
    q.options.forEach((option,i)=>{
      if(attempt?.tried.includes(i))return
      choices.push([option.slice(1,-1),()=>{
        if(i!==q.correct){
          c.miss(q.id,i)
          return jump('ask',{pick:i},null)
        }
        jump('show',{pick:i,miss:null})
      },i])
    })
  }else if(exhibitMode){
    mood=miss?1:2
    response=miss?scene.mismatch[miss]:person.replies[q.correct]
    heading=scene.task
    hint='Tap a record or slide it to the witness. You can compare both records freely.'
    guide=['iv-show-2','.iv-exhibits','Check their account',hint]
  }else{
    mood=2
    response=scene.final
    heading='What we can verify'
    hint='File this slip to keep the finding in your notebook.'
    guide=['iv-file-2','.iv-record','Keep this finding','Slide the slip to the folder or tap File statement.']
  }
  const switching = names.map(k => {
    const done = c.answered(people[k].q), active = who===k
    return `<button class="iv-seat" data-seat="${k}" ${active?'aria-current="true"':''} ${done?'data-filed':''} title="${people[k].name}${active?' · read statement':done?' · reread interview':''}" aria-label="${people[k].name}${done?', filed':''}">${photo(k)}${done?ic('check'):''}</button>`
  }).join('')
  const tray = `<div class="iv-exhibits">${({maya:['julian','maya'],vance:['vance','maya'],julian:['vance','julian']})[who].map(k => {
    const [name,time,caption] = exhibits[k]
    return `<button class="iv-evidence" data-present="${k}" aria-label="Present ${name}">${parcel(k,time,caption)}<span>${name}</span></button>`
  }).join('')}</div><p class="iv-tray-note">Tap or drag a record to the witness.</p>`
  c.root.innerHTML = `<section class="iv-room" data-mood="${mood}" data-who="${who}" data-step="${step}">
    <div class="iv-view">
      <div class="iv-camera-rig">${ceiling()}${actor(who)}${props()}</div>
      <div class="iv-soundhead">${clock(elapsed)}${bars}</div>
      <div class="iv-dialogue" aria-live="polite" aria-label="${html(response)}">
        ${balloon(response,true)}
      </div>
      <nav class="iv-seats" aria-label="Switch witnesses">${switching}</nav>
      <article class="iv-transcript iv-paper" hidden>
        <div class="iv-entry"></div>
        <button class="iv-tuck">${ic('back')} Put away</button>${sling}
      </article>
    </div>
    <div class="iv-console">
      <header><h1>${person.name}</h1><span>${person.role} · ${done+1} / 3</span></header>
      ${step==='ask'&&attempt?`<div class="iv-coaching" role="status">${html(attempt.feedback)}<strong>Try again for 20 points</strong></div>`:''}
      ${exhibitMode?balloon(q.options[q.correct].slice(1,-1),false):''}
      <h2>${heading}</h2>
      ${end?record(who,scene.receipt)+`<button class="iv-submit">File statement ${ic('next')}</button>`:exhibitMode?tray:
        `<div class="iv-choices">${choices.map(([wording,,i]) => `<button data-say="${i}">${html(wording)}${line}</button>`).join('')}</div>`}
    </div>
  </section>`
  const review=controls(c, who, response)
  for (const seat of c.root.querySelectorAll('.iv-seat:enabled:not([aria-current])')) seat.onclick = () => {
    if(c.answered(people[seat.dataset.seat].q)) return review(seat.dataset.seat,seat)
    state.seated = seat.dataset.seat
    c.sfx('switch')
    c.save()
    c.render()
  }
  choices.forEach(([,fn,i]) => {$(`[data-say="${i}"]`).onclick = fn})
  if (exhibitMode) for (const item of c.root.querySelectorAll('.iv-evidence')) {
    const present = () => {
      if ($('.iv-exhibits').dataset.sliding) return
      $('.iv-exhibits').dataset.sliding='1'
      const send=()=> {
        if (c.signal.aborted) return
        if (item.dataset.present===who) jump('record',{},'found')
        else jump('show',{miss:item.dataset.present},'slide')
      }
      if(c.prefs.still || !item.animate) return send()
      const target=$('.iv-folder-prop').getBoundingClientRect()
      const slip=item.querySelector('.iv-document')
      const origin=slip.getBoundingClientRect()
      c.sfx('paper')
      const x=target.left+target.width/2-origin.left-origin.width/2
      const y=target.top+target.height/2-origin.top-origin.height/2
      let sent=false
      const finish=()=>{if(sent||c.signal.aborted)return;sent=true;send()}
      const safety=setTimeout(finish,360)
      c.signal.addEventListener('abort',()=>clearTimeout(safety),{once:true})
      slip.animate([{transform:'rotate(-5deg)'},{transform:'translate('+x+'px,'+y+'px) rotate(-12deg) scale(.74)'}],
        {duration:250,fill:'forwards',easing:'ease-out'}).onfinish=finish
    }
    item.onclick = present
    movable(c,item,'.iv-view',present)
  }
  if (end) {
    const submit=()=>{
      const next = names.some(k => k!==who && !c.answered(people[k].q)) ? 'talk' : 'links'
      state.seated = ''
      c.sfx('paper')
      c.answer(person.q,q.correct,q.options[q.correct],next)
    }
    $('.iv-submit').onclick=submit
    movable(c,$('.iv-record'),'.iv-folder-prop',submit)
  }
  c.hint(hint)
  if (guide) c.guide(...guide)
}
