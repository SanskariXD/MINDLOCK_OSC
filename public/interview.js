import {people, questions} from './case.js'
import {ic, html, pad} from './ui.js'

const names = Object.keys(people)
const serial = who => pad(names.indexOf(who) + 1)
const photo = who => `<span class="iv-print cast-${who}" aria-hidden="true"></span>`
const seal = text => `<span class="iv-stamp">${text}</span>`
const sling = '<span class="iv-clip" aria-hidden="true"></span>'
const line = '<span class="iv-line" aria-hidden="true"></span>'
const oval = '<svg class="iv-oval" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 204 56"><path d="M147 7C78-3 13 9 5 26S44 52 93 51 199 42 200 24 163 4 142 5 70 1 21 17" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" fill="none"/></svg>'

export function mount(c) {
  const state = c.s.extras.interview ??= {open:'', answers:{}, sources:[null,null,null]}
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
    task: 'Where did each detail come from?',
    hint: 'Read the words after “the night porter called”. Which detail did Maya hear? Which was never mentioned?'
  },
  vance: {
    quote: 'I put the backup away at 22:48. I’ve done that every evening for four years. Yesterday the seal snagged my sleeve. I sent Julian a message a minute later. I said the panel wanted an explanation by nine. That was the gist of it.',
    task: 'Which record could verify her exact words?',
    hint: 'You need her wording at the time. A new recollection can preserve the gist and lose a crucial detail.'
  },
  julian: {
    quote: 'I went back for a proof at about quarter past eleven. The trolley was already there, by the glass. It’s always there. I know that corridor by heart. The vending machine, the light over the door… I couldn’t swear which night that picture is from.',
    task: 'Mark the detail you need to check for this particular night.',
    hint: 'Look for something that could change from one visit to the next. Which object did the camera catch in a new position?'
  }
}
const scraps = ['A red envelope','Who left it','Signing twice']
const sources = ['Saw it herself','Heard by phone','Unknown']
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
const labels = {maya:'Check sources',vance:'Request record',julian:'Flag for review'}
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
    <div class="iv-bins">${sources.map((s,i) => `<button type="button" class="iv-bin" data-bin="${i}"><b>${s}</b><span></span></button>`).join('')}</div>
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
  if (who === 'maya') {
    const bins = state.sources
    const parts = [...c.root.querySelectorAll('.iv-scrap')]
    const targets = [...c.root.querySelectorAll('.iv-bin')]
    const refresh = () => {
      parts.forEach((item,i) => {
        item.setAttribute('aria-pressed', String(i===pick))
        item.classList.toggle('iv-used', bins.includes(i))
      })
      targets.forEach((item,i) => {
        item.classList.toggle('iv-filled', bins[i] != null)
        item.querySelector('span').textContent = scraps[bins[i]] ?? 'Place here'
      })
      file.disabled = bins.includes(null)
      note.textContent = pick != null ? 'Now choose a source for “' + scraps[pick] + '”.' :
        file.disabled ? 'Drag each slip to its source, or tap a slip and then a source.' : 'Tap a source to lift its slip. Check all three when ready.'
    }
    const place = (id,target) => {
      const from = bins.indexOf(id)
      if (from >= 0) bins[from] = bins[target]
      bins[target] = id
      pick = undefined
      c.sfx('pin')
      c.save()
      refresh()
    }
    parts.forEach((item,i) => {
      item.onclick = () => {
        pick = pick===i ? undefined : i
        c.sfx('paper')
        refresh()
        if (pick!=null) c.guide('iv-place','.iv-bins','Choose the source','Match the selected slip to what Maya experienced, heard or could not know.')
      }
      movable(c,item,'.iv-bin',dest => place(i,Number(dest.dataset.bin)))
    })
    targets.forEach((item,i) => item.onclick = () => {
      if (pick != null) place(pick,i)
      else if (bins[i] != null) {
        pick = bins[i]
        bins[i] = null
        c.sfx('paper')
        c.save()
        refresh()
      } else if (file.disabled) note.textContent = 'Pick up a written slip first.'
    })
    refresh()
    if (bins.includes(null)) c.guide('iv-sort','.iv-tray','Sort Maya’s account','Drag a slip down to its source, or select a slip and then the matching source.')
  } else {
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
    note.textContent = film ? 'Circle one detail on the camera print.' : 'Circle one source to request.'
    items.forEach((item,i) => {
      item.setAttribute('aria-pressed','false')
      item.onclick = () => {
        pick = i
        c.sfx(film?'shutter':'paper')
        items.forEach((other,j) => other.setAttribute('aria-pressed', String(j===i)))
        file.disabled = false
        note.textContent = (film?checks:requests)[i]
      }
    })
    c.guide('iv-'+who,film?'.iv-camera':'.iv-documents',film?'Mark the print':'Check her wording',film?'Select a detail that might belong to an earlier visit.':'Select a source, then request it to verify Dr Vance’s statement.')
  }
  file.onclick = () => {
    if (who === 'maya') {
      if (state.sources.includes(null)) return
      state.first ??= state.sources[0]
      if (state.sources.join() !== '2,0,1') {
        c.sfx('wrong')
        note.textContent = state.sources[0]!==2 ? 'Maya was there when the guard asked her to sign. Place that slip under “Saw it herself”.' : 'The porter described the envelope. He never named the person who left it. Swap those two slips.'
        c.save()
        return
      }
      pick = state.first
    }
    if (pick==null) return
    const next = names.some(k => k!==who && !c.answered(k)) ? 'voices' : 'talk'
    state.open = ''
    c.answer(who,pick,questions[who].options[pick],next)
  }
  c.hint(details.hint)
}


// A question changes what the witness volunteers. The first question stays on file
// even when the player changes seats, reloads, repairs a leading prompt or checks a record.
const dialogue = {
  maya:{
    start:'You mentioned the envelope.',
    correct:'Which detail did the porter mention first?',
    detail:'The colour. He said “red” before he even said “envelope”. By my stop, I could picture it.',
    repair:'Let me start again. What happened as you left?',
    press:'But you remember seeing it. You’re sure?',
    stop:'I’ve told you what I can picture. Are you asking about the picture, or where I was?',
    present:'Can we check where you were at seven?',
    task:'Show Maya a record of her departure.',
    mismatch:{vance:'That was sent hours after I left. I can show you what I kept from the gate.',julian:'I didn’t collect the proof. What I kept was the little slip the guard gave me.'},
    final:'That’s my second signature. Here’s my half of the receipt. The note on the back is my bus number.',
    receipt:['Gate receipt','19:02','Pass returned · M. Lin','Matches the guard’s register.']
  },
  vance:{
    start:'Tell me about the repeat in the table.',
    correct:'What did the panel actually ask you for?',
    detail:'A correction plan. I was the one who said Julian might lose his funding. I wanted him to take it seriously.',
    repair:'Let’s leave the rules aside. What concerned you that night?',
    press:'So the committee told you to threaten Julian?',
    stop:'You’re asking me to agree to a version of events I never gave you.',
    present:'Can we check exactly what you sent him?',
    task:'Put her words beside the panel’s instructions.',
    mismatch:{maya:'That’s the guard’s register. I didn’t write it.',julian:'The proof shows the error. You asked about my instructions to Julian.'},
    final:'There. The deadline came from them. The sentence about the fellowship was mine.',
    receipt:['Panel brief','09:00','Submit a correction plan.','No reference to his funding.']
  },
  julian:{
    start:'Why did you want the panel to wait?',
    correct:'What did you hope would happen at nine?',
    detail:'That they’d have to put it off. One night would be enough to trace both entries back to the recording.',
    repair:'I’ll set that aside. Tell me what you noticed on the page.',
    press:'You knew you’d lose the fellowship. Admit it.',
    stop:'I knew there was a problem with the figures. The rest is what you think happened.',
    present:'Can you show me where you marked it?',
    task:'Find the document that matches the torn edge.',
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

// Keep all measurements in the artwork’s native 1510×835 coordinate system.
// The body, head, brows, eyelids and lower lip move separately from the background.
const frame = './assets/source/questioning.png'
const layer = (path, cls, box) =>
  `<svg class="${cls}" aria-hidden="true" viewBox="${box}" preserveAspectRatio="none"><clipPath id="iv-${cls}"><path d="${path}"/></clipPath><image clip-path="url(#iv-${cls})" href="${frame}" width="1510" height="835"/></svg>`

function ceiling() {
  return `<svg class="iv-wall" aria-hidden="true" viewBox="590 0 920 835" preserveAspectRatio="none">
    <defs>
      <image id="iv-source" href="${frame}" width="1510" height="835"/>
      <clipPath id="iv-west"><path d="M590 0H1065V687H590Z"/></clipPath>
      <clipPath id="iv-east"><path d="M1065 0H1510V687H1065Z"/></clipPath>
      <clipPath id="iv-table"><path d="M590 686H1510V835H590Z"/></clipPath>
      <radialGradient id="iv-beam">
        <stop stop-color="#fffbef" stop-opacity=".32"/><stop offset=".48" stop-color="#f9f5e7" stop-opacity=".08"/><stop offset="1" stop-color="#f4f3ec" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="iv-bulb"><stop stop-color="#fff"/><stop offset=".2" stop-color="#fffbef" stop-opacity=".7"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
      <linearGradient id="iv-shade"><stop stop-color="#232324"/><stop offset=".5" stop-color="#131314"/><stop offset="1" stop-color="#070708"/></linearGradient>
    </defs>
    <g clip-path="url(#iv-west)"><use href="#iv-source" transform="translate(-255 0) scale(1.42 1)"/></g>
    <g clip-path="url(#iv-east)"><use href="#iv-source" transform="translate(2385 0) scale(-1.42 1)"/></g>
    <path d="M1065 110V472" stroke="#030303" opacity=".56" stroke-width="3"/>
    <path d="M1055 119H1056M1074 119H1075M1055 280H1056M1074 280H1075M1055 302H1056M1074 302H1075" stroke="#171717" stroke-linecap="round" stroke-width="6"/>
    <path d="M1055 120H1056M1074 120H1075M1055 281H1056M1074 281H1075M1055 303H1056M1074 303H1075" stroke="#8b8b8b" opacity=".25" stroke-width="2"/>
    <use href="#iv-source" clip-path="url(#iv-table)"/>
    <path d="M1000 600V481L1184 473V600Z" fill="#111114" stroke="#242424" stroke-width="6"/>
    <path d="M598 0H1510V110H598Z" fill="#000"/>
    <g class="iv-pendant">
      <path d="M1048 53V144" stroke="#111" stroke-width="5"/>
      <path d="M983 181Q997 163 1036 135L1038 129H1058L1060 135Q1096 158 1111 181Z" fill="url(#iv-shade)" stroke="#080808" stroke-width="3"/>
      <ellipse cx="1047" cy="182" rx="63" ry="14" fill="#e5e1da"/>
      <ellipse class="iv-light" cx="1047" cy="216" rx="88" ry="90" fill="url(#iv-bulb)"/>
    </g>
    <ellipse class="iv-light" cx="1052" cy="242" rx="325" ry="370" fill="url(#iv-beam)"/>
  </svg>`
}
const faces = {
  maya:{eyes:[[1063,395,10],[1105,394,11]],mouth:[1084,434,16]},
  vance:{eyes:[[1074,397,10],[1115,397,10]],mouth:[1095,442,15]},
  julian:{eyes:[[1071,396,10],[1111,396,10]],mouth:[1091,438,15]}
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
  const maya = who==='maya'
  const body = maya?`<use href="#iv-source" clip-path="url(#iv-maya-body)"/>`:
    `<image href="./assets/cast/${who}.webp" x="951" y="306" width="280" height="420" preserveAspectRatio="xMidYMin meet"/>`
  return `<svg class="iv-actor" role="img" aria-label="${people[who].name} at the interview table" viewBox="590 0 920 835" preserveAspectRatio="none">
    <defs>
      <clipPath id="iv-edge"><rect x="840" y="263" width="480" height="423"/></clipPath>
      <clipPath id="iv-maya-body"><path d="M1060 446L1119 446L1122 471C1186 502 1205 482 1210 572Q1216 679 1201 685H982C967 598 962 524 985 504Q994 497 1058 471Z"/></clipPath>
      <clipPath id="iv-maya-head"><path d="M1040 396C1028 297 1134 298 1149 362Q1153 399 1137 429L1130 425Q1112 455 1087 461C1078 463 1054 451 1048 426L1043 427Z"/></clipPath>
    </defs>
    <g clip-path="url(#iv-edge)">
      <g class="iv-shift">
        ${body}
        <g class="iv-face">
          ${maya?'<use href="#iv-source" clip-path="url(#iv-maya-head)"/>':''}
          ${face(who)}
        </g>
      </g>
    </g>
  </svg>`
}
function props(){
  return `<button class="iv-folder-prop" aria-expanded="false" aria-label="Read first statement" title="Read first statement">
      ${layer('M682 734L798 706L810 705L835 726L832 733L874 778L870 783L738 813Z','iv-folder-art','678 701 201 117')}
      <span>Statement</span>
    </button>
    <button class="iv-recorder" aria-pressed="false" aria-label="Pause testimony" title="Pause testimony">
      ${layer('M1243 726L1246 721L1360 704L1410 734L1404 750L1252 782Z','iv-machine','1240 701 179 85')}
      <span>${ic('pause')} Pause</span>
    </button>
    <button class="iv-replay" title="Replay last line" aria-label="Replay last line">${ic('reset')} Replay</button>`
}

function transcribe(who, pick) {
  const person=people[who], filed=Number.isInteger(pick)
  return `<h2>${person.name}</h2>
    <p class="iv-micro">${filed?'Filed interview':'First account'} &nbsp; / &nbsp; ${person.time}</p>
    ${filed ? `<blockquote><strong>You</strong> ${html(questions[person.q].options[pick])}
      <br><br><strong>${person.name}</strong> “${html(person.replies[pick])}”</blockquote>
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
  const {step,pick,miss} = file
  const person = people[who], q = questions[person.q], scene = dialogue[who]
  const engaged = pick === q.correct, focused = pick === q.half
  const clockSteps = {ask:0, reply:2, stop:3, probe:5, show:7, record:9}
  const elapsed = names.reduce((n,k)=>n+(c.answered(people[k].q)?12:clockSteps[state.answers[k]?.step]||0),0)
  const choices = [], $ = sel => c.root.querySelector(sel)
  const jump = (next, updates = {}, effect='click') => {
    state.seated = who
    Object.assign(file,updates,{step:next})
    c.sfx(effect)
    c.save()
    c.render()
  }
  const ask = (wording, action) => choices.push([wording,action])
  const show = () => jump('show',{},'paper')
  const repair = () => jump('probe',{said:scene.repair})
  let mood = 0, response, heading, cue, hint, guide
  switch(step) {
    case 'ask':
      response = person.opening
      heading = 'What do you ask?'
      hint = 'Give them room to recall the sequence without adding facts. Your first question counts even if you switch seats.'
      guide = ['iv-ask','.iv-choices','Question the witness','Choose an opening question. It changes the response and counts toward your score.']
      q.options.forEach((option,i) => ask(option.replace(/^[“]|[”]$/g,''),() => jump('reply',{pick:i,said:choices[i][0]})))
      break
    case 'reply':
      mood = engaged?2:focused?0:1
      response = person.replies[pick]
      heading = engaged?'Follow the account':focused?'Go beyond the record':'Ask again'
      guide=['iv-listen','.iv-recorder','Catch a detail','Use the recorder to pause or replay. The folder holds their first account.']
      cue = engaged?'They lean forward.':focused?'A pause.':'They draw back.'
      if (engaged) {
        ask(scene.correct, () => jump('probe',{said:scene.correct}))
        ask(scene.present,show)
      } else {
        ask(scene.press,() => jump('stop',{said:scene.press}))
        ask(scene.repair,repair)
      }
      hint = engaged?'You can ask for one more detail or move straight to checking a record.':'Try asking about one detail in their words. A gesture alone cannot tell you if someone is being honest.'
      break
    case 'stop':
      mood = 1
      response = scene.stop
      heading = 'Take a step back'
      hint = 'Start again without supplying your own account.'
      ask(scene.repair,repair)
      break
    case 'probe':
      mood = engaged?2:0
      response = engaged?scene.detail:person.repair
      heading = 'Check the record'
      ask(scene.present,show)
      hint = 'Ask for evidence that could check their words.'
      break
    case 'show':
      mood = miss?1:0
      response = miss ? scene.mismatch[miss] : {maya:'Show me the time and I’ll check it against the receipt.',vance:'I have the panel brief here. Let’s compare it with what I wrote.',julian:'I’ve got a piece of the page. Do you have the rest?'}[who]
      heading = scene.task
      hint = 'Drag the matching exhibit to the witness or select the exhibit. A mismatch can be checked again.'
      guide = ['iv-show','.iv-exhibits','Present evidence',hint]
      break
    case 'record':
      mood = 2
      response = scene.final
      heading = 'Added to the record'
      hint = 'Drag the exhibit onto the folder or file it below. Select a checked portrait to revisit your question and their answer.'
      guide=['iv-file-return','.iv-record','File the comparison','Drag the returned slip to the folder, or use File statement below.']
      break
  }
  const exhibitMode = step==='show', end = step==='record'
  const switching = names.map(k => {
    const done = c.answered(people[k].q), active = who===k
    return `<button class="iv-seat" data-seat="${k}" ${active?'aria-current="true"':''} ${done?'data-filed':''} title="${people[k].name}${active?' · read statement':done?' · reread interview':''}" aria-label="${people[k].name}${done?', filed':''}">${photo(k)}${done?ic('check'):''}</button>`
  }).join('')
  const tray = `<div class="iv-exhibits">${['julian','maya','vance'].map(k => {
    const [name,time,caption] = exhibits[k]
    return `<button class="iv-evidence" data-present="${k}" aria-label="Present ${name}">${parcel(k,time,caption)}<span>${name}</span></button>`
  }).join('')}</div><p class="iv-tray-note">Slide an exhibit to ${who==='vance'?'Dr Vance':person.name.split(' ')[0]} or tap to present it.</p>`
  c.root.innerHTML = `<section class="iv-room" data-mood="${mood}" data-who="${who}" data-step="${step}">
    <div class="iv-view">
      <div class="iv-camera-rig">${ceiling()}${actor(who)}${props()}</div>
      <div class="iv-soundhead">${clock(elapsed)}${bars}</div>
      <div class="iv-dialogue" aria-live="polite" aria-label="${html(response)}">
        ${cue?`<em>${cue}</em>`:''}${balloon(response,true)}
      </div>
      <nav class="iv-seats" aria-label="Switch witnesses">${switching}</nav>
      <article class="iv-transcript iv-paper" hidden>
        <div class="iv-entry"></div>
        <button class="iv-tuck">${ic('back')} Put away</button>${sling}
      </article>
    </div>
    <div class="iv-console">
      <header><h1>${person.name}</h1><span>${person.role}</span></header>
      ${end?'':balloon(exhibitMode?(miss?'What about this '+exhibits[miss][0].toLowerCase()+'?':scene.present):file.said || scene.start,false)}
      <h2>${heading}</h2>
      ${end?record(who,scene.receipt)+`<button class="iv-submit">File statement ${ic('next')}</button>`:exhibitMode?tray:
        `<div class="iv-choices">${choices.map(([wording],i) => `<button data-say="${i}">${html(wording)}${line}</button>`).join('')}</div>`}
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
  choices.forEach(([,fn],i) => {$(`[data-say="${i}"]`).onclick = fn})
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
      slip.animate([{transform:'rotate(-5deg)'},{transform:'translate('+x+'px,'+y+'px) rotate(-12deg) scale(.74)'}],
        {duration:310,fill:'forwards',easing:'ease-out'}).onfinish=send
    }
    item.onclick = present
    movable(c,item,'.iv-view',present)
  }
  if (end) {
    const submit=()=>{
      const next = names.some(k => k!==who && !c.answered(people[k].q)) ? 'talk' : 'links'
      state.seated = ''
      c.sfx('paper')
      c.answer(person.q,pick,q.options[pick],next)
    }
    $('.iv-submit').onclick=submit
    movable(c,$('.iv-record'),'.iv-folder-prop',submit)
  }
  c.hint(hint)
  if (guide) c.guide(...guide)
}

