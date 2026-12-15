import {people, questions} from './case.js'
import {ic, html, pad, art} from './ui.js'

const names = Object.keys(people)
const serial = who => pad(names.indexOf(who) + 1)
const photo = (who, mood = 0) => `<span class="iv-print iv-${who}" style="--photo:url('${art(who)}');--pose:${mood * 50}%" aria-hidden="true"></span>`
const seal = text => `<span class="iv-stamp">${text}</span>`
const sling = '<span class="iv-clip" aria-hidden="true"></span>'
const line = '<svg class="iv-line" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 5"><path d="M1 3L22 1.5 68 2 117 1 209 1.8 301 1 355 2 394 1 400 3 394 4 366 3 326 4 252 3.2 153 3.5 82 3 51 4 3 4Z" fill="currentColor"/></svg>'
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

function register(c, state) {
  const num = names.filter(id => c.answered(id)).length
  c.root.innerHTML = `<section class="iv-desk">
    <div class="iv-register iv-paper">
      <header class="iv-letterhead"><div><p class="iv-micro">St. Jude’s Research Institute &nbsp; / &nbsp; 402</p>
        <h1>Witness register</h1></div>
        <div class="iv-reg-code">INT &nbsp; 04 – A<span></span></div>
      </header>
      <div class="iv-film">
        ${names.map(id => {
          const p=people[id], done=c.answered(id)
          return `<button class="iv-pass" data-open="${id}" ${done?'disabled':''} aria-label="${done?'Filed':'Open statement from'} ${p.name}">
            <span class="iv-strip"><span>W—${serial(id)}</span> <span>${p.time} &nbsp; ▣</span></span>
            <span class="iv-window">${photo(id)}${done?seal('Filed'):''}</span>
            <span class="iv-caption"><b>${p.name}</b><span>${p.role}</span></span>
          </button>`
        }).join('')}
      </div>
      <footer class="iv-reg-foot"><b>Pull a photograph to read the statement.</b><span class="iv-micro">${pad(num)} / 03 filed</span></footer>
      <span class="iv-measure"></span>${sling}
    </div>
  </section>`
  for (const button of c.root.querySelectorAll('.iv-pass:enabled')) {
    const open = () => {
      state.open = button.dataset.open
      c.sfx('paper')
      c.save()
      c.render()
    }
    button.onclick = open
    button.onpointermove = event => {
      if (event.pointerType !== 'mouse' || c.prefs.still) return
      const r = button.getBoundingClientRect()
      button.style.setProperty('--glint', ((event.clientX - r.left) / r.width * 100) + '%')
    }
    movable(c, button, '.iv-desk', open)
  }
  c.hint('Read each first account, then separate personal recollection from information that came later.')
  c.guide('iv-register','.iv-pass:enabled','Pull a photograph','Drag or select any unfiled portrait to unfold the witness statement.')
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
  '<span class="iv-tape" aria-hidden="true"><i></i><i></i></span>',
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
    <div class="iv-camera-caption">Cam 04 &nbsp; / &nbsp; Frame 02</div>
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
  <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 100"><path d="M4 4L103 3 202 4 213 3 319 4 395 3 396 9 395 29 397 85 395 96 305 96 242 95 83 97 6 96 5 91 4 45 5 36Z" stroke="#eee" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill="#050505"/></svg>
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
      guide = ['iv-ask','.iv-choices','Question the witness','Pick the words you would use. Your opening question shapes the reply and counts toward your score.']
      q.options.forEach((option,i) => ask(option.replace(/^[“]|[”]$/g,''),() => jump('reply',{pick:i,said:choices[i][0]})))
      break
    case 'reply':
      mood = engaged?2:focused?0:1
      response = person.replies[pick]
      heading = engaged?'Follow the account':focused?'Go beyond the record':'Ask again'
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
      hint = 'File the statement to see how your opening question shaped the interview.'
      break
  }
  const exhibitMode = step==='show', end = step==='record'
  const switching = names.map(k => {
    const done = c.answered(people[k].q), active = who===k
    return `<button class="iv-seat" data-seat="${k}" ${active?'aria-current="true"':''} ${active||done?'disabled':''} title="${people[k].name}" aria-label="${people[k].name}${done?', filed':''}">${photo(k)}${done?ic('check'):''}</button>`
  }).join('')
  const tray = `<div class="iv-exhibits">${['julian','maya','vance'].map(k => {
    const [name,time,caption] = exhibits[k]
    return `<button class="iv-evidence" data-present="${k}" aria-label="Present ${name}">${parcel(k,time,caption)}<span>${name}</span></button>`
  }).join('')}</div><p class="iv-tray-note">Slide an exhibit to ${who==='vance'?'Dr Vance':person.name.split(' ')[0]} or tap to present it.</p>`
  c.root.innerHTML = `<section class="iv-room">
    <div class="iv-view">
      <div class="iv-actor" role="img" aria-label="${person.name} ${['listening','pulling back','leaning forward'][mood]} at the interview table">${photo(who,mood)}</div>
      <div class="iv-soundhead">${clock(elapsed)}${bars}</div>
      <div class="iv-dialogue" aria-live="polite">
        ${cue?`<em>${cue}</em>`:''}${balloon(response,true)}
      </div>
      <nav class="iv-seats" aria-label="Switch witnesses">${switching}</nav>
    </div>
    <div class="iv-console">
      <header><h1>${person.name}</h1><p class="iv-micro">${person.role}</p></header>
      ${end?'':balloon(exhibitMode?(miss?'What about this '+exhibits[miss][0].toLowerCase()+'?':scene.present):file.said || scene.start,false)}
      <h2>${heading}</h2>
      ${end?record(who,scene.receipt)+`<button class="iv-submit">File statement ${ic('next')}</button>`:exhibitMode?tray:
        `<div class="iv-choices">${line}${choices.map(([wording],i) => `<button data-say="${i}">${html(wording)}${line}</button>`).join('')}</div>`}
    </div>
  </section>`
  for (const seat of c.root.querySelectorAll('.iv-seat:enabled')) seat.onclick = () => {
    state.seated = seat.dataset.seat
    c.sfx('switch')
    c.save()
    c.render()
  }
  choices.forEach(([,fn],i) => {$(`[data-say="${i}"]`).onclick = fn})
  if (exhibitMode) for (const item of c.root.querySelectorAll('.iv-evidence')) {
    const present = () => item.dataset.present === who ? jump('record',{},'found') : jump('show',{miss:item.dataset.present},'slide')
    item.onclick = present
    movable(c,item,'.iv-view',present)
  }
  if (end) $('.iv-submit').onclick = () => {
    const next = names.some(k => k!==who && !c.answered(people[k].q)) ? 'talk' : 'links'
    state.seated = ''
    c.answer(person.q,pick,q.options[pick],next)
  }
  c.hint(hint)
  if (guide) c.guide(...guide)
}
