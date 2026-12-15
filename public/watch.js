import { camera, questions } from './case.js'
import { html, ic, pad } from './ui.js'

// All coordinates are normalised to an 836 × 470 grid over each HD negative, never to the viewport.
const stops = ['03', '09', '16', '21']
const time = i => '23:14:' + stops[i]
const plates = ['trolley', 'person', 'umbrella', 'unseen']
const certainty = ['Low', 'Medium', 'High']
const optics = [1.5, 2, 3, 4, 6]
const asset = name => `./assets/wt/${name}.svg`
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const bits = mark => stops.filter((_, i) => mark & (1 << i)).length
const frame = (i, extra = '') => `<div aria-hidden="true" class="wt-emulsion wt-f${i} ${extra}"></div>`
const chapter = {
  survey: ['Camera 04', 'Count the frames that show a person outside Room 402.', 'Advance film'],
  tally: ['First recall', 'Mark each frame where you saw a person. The guard logged at least two.', 'Move pencil'],
  recall: ['Reconstruction', 'What appeared beside the glass between the first two frames?', 'Change slide'],
  pair: ['Comparator', 'Locate a wheel that appears only in the second frame.', 'Magnification'],
  trust: ['Witness log', 'How sure are you about what you saw on the bench?', 'Set confidence'],
  sheet: ['Contact sheet', 'Find the frame where something has been left on the bench.', 'Select frame'],
  scan: ['Enlarger', 'Move the lens over the object on the bench and take a print.', 'Magnification'],
  print: ['Exhibit 01', 'Which description can you verify from this print alone?', 'Change label']
}

function step(c, d) {
  if (!c.answered('count')) return d.closed ? 'tally' : 'survey'
  if (!c.answered('shift')) return d.memory == null ? 'recall' : 'pair'
  if (!c.s.confidence) return 'trust'
  if (d.printed) return 'print'
  return d.open == null ? 'sheet' : 'scan'
}

function gate() {
  return `<div class="wt-reels">
    ${stops.map((_,n) => `<div class="wt-frame">
      ${frame(n)}<span>CAM 04 &nbsp; ${time(n)}</span><b>${pad(n+1)}</b>
    </div>`).join('')}
  </div><div class="wt-mask" aria-hidden="true"></div>
  <button class="wt-film" aria-label="Advance film by one exposure"></button>
  <span class="wt-curtain"></span>`
}

function proof(i, blank) {
  return `<button class="wt-proof" data-index="${i}" aria-label="Frame ${i+1}, ${time(i)}">
    <span><b>CAM 04</b> ${time(i)}</span>
    <div class="wt-square">${blank ? `<b>${pad(i+1)}</b>` : frame(i)}</div>
    <span>EAST &nbsp; / &nbsp; 402 <b>${pad(i+1)}</b></span>
    <i aria-hidden="true"></i>
  </button>`
}

function proofs(blank) {
  return `<div class="wt-paper wt-sheet ${blank ? 'wt-negative' : ''}">
    <div class="wt-proofline">NIGHT SHIFT &nbsp; / &nbsp; CAM 04 <b>${blank ? 'RECALL' : 'PROOFS'}</b></div>
    <div class="wt-proofs">${stops.map((_, i) => proof(i, blank)).join('')}</div>
  </div>`
}

function reconstruction() {
  return `${frame(0)}<div class="wt-clock">01 &nbsp; ${time(0)}</div>
    <div class="wt-acetate" aria-hidden="true"></div>
    <div class="wt-slides" aria-label="Choose a slide">
      ${plates.map((p,i) => `<button class="wt-slide" data-pick="${i}" aria-label="${html(questions.shift.options[i])}">
        <img draggable="false" src="${asset(p)}" alt="">
        ${['Trolley','Person','Umbrella','Unsure'][i]}
      </button>`).join('')}
    </div>`
}

function instrument(i) {
  return `<div class="wt-pane wt-pane-${i}">
    <div class="wt-plate">${frame(i)}<span>${pad(i+1)} &nbsp; ${time(i)}</span></div>
    <div class="wt-scope" aria-hidden="true">
      <div class="wt-glass">${frame(i,'wt-optical')}</div>
      <img src="${asset('optic')}" alt="" draggable="false">
    </div>
  </div>`
}

function optical(d, dual) {
  const name = dual ? 'Compare the two shots. Mark a wheel in frame two.' : 'Mark the item on the bench.'
  return `<div class="wt-optics">
    ${dual ? instrument(0)+instrument(1) : instrument(d.open)}
    <button class="wt-focus" aria-label="${name} Move with the arrow keys, then press Enter."></button>
    <span class="wt-register" hidden>${dual ? 'MATCH' : 'IN FOCUS'}</span>
  </div>`
}

function confidence() {
  return `<div class="wt-pad">
    <div class="wt-divider"></div>
    <div class="wt-report">
      <div class="wt-id">EAST WING &nbsp; / &nbsp; 23:14</div>
      <h2>The bench</h2>
      <p>The night porter says something was left here.</p>
      <div class="wt-rating">${certainty.map((s,i) => `<button data-pick="${i}">${s}</button>`).join('')}</div>
      <small>Personal record · Unscored</small>
    </div>
  </div>`
}

function report() {
  return `<div class="wt-output">
    <div class="wt-photo">
      <div class="wt-detail">${frame(3)}</div>
      <span>04 &nbsp; / &nbsp; ${time(3)} &nbsp; ×6</span>
    </div>
    <div class="wt-tags">
      ${questions.bench.options.map((label,i) => `<button data-pick="${i}"><i>${'ABC'[i]}</i>${html(label)}</button>`).join('')}
    </div>
  </div>`
}

function aperture(mode, d) {
  switch (mode) {
    case 'survey': return gate()
    case 'tally': return proofs(true)
    case 'recall': return reconstruction()
    case 'pair': return optical(d,true)
    case 'trust': return confidence()
    case 'sheet': return proofs(false)
    case 'scan': return optical(d,false)
    case 'print': return report()
  }
}

function viewer(mode, d) {
  const [title,task,knob] = chapter[mode]
  return `<section class="wt-room wt-${mode}" aria-label="Film bench">
    <div class="wt-spare" aria-hidden="true"></div>
    <div class="wt-proofbook" aria-hidden="true"></div>
    <div class="wt-unit">
      <i class="wt-bolt"></i><i class="wt-bolt"></i><i class="wt-bolt"></i><i class="wt-bolt"></i>
      <header class="wt-instructions">
        <b>${title}</b><h1>${task}</h1>
      </header>
      <div class="wt-projector">
        <div class="wt-track"></div>
        <div class="wt-window">${aperture(mode,d)}</div>
        <div class="wt-track"></div>
      </div>
      <div class="wt-motor">
        <div class="wt-serial" aria-hidden="true">MK. IV &nbsp; • &nbsp; 402</div>
        <div class="wt-indicator">
          <output class="wt-number" aria-live="polite"></output>
          <span>${knob}</span>
        </div>
        <button class="wt-wheel" aria-label="${knob}. Turn clockwise, tap, or use the arrow keys.">
          <img src="${asset('wheel')}" alt="" draggable="false">
        </button>
        <button class="wt-pedal" hidden></button>
        <button class="wt-latch"></button>
      </div>
      <output class="wt-status" aria-live="polite"></output>
    </div>
  </section>`
}

// A single ratchet for touch, mouse and keys. Integrate wrapped angle changes
// across the ±π seam. One quarter turn advances exactly one film perforation.
function handwheel(node, initial, advance) {
  let angle = initial * 90, grab, turned = false
  const set = value => node.style.setProperty('--turn', value+'deg')
  const polar = e => {
    const r = node.getBoundingClientRect()
    return Math.atan2(e.clientY-r.top-r.height/2, e.clientX-r.left-r.width/2) * 180 / Math.PI
  }
  const move = sign => {
    if (advance(sign) !== false) angle += sign * 90
    set(angle)
  }
  set(angle)
  node.onpointerdown = e => {
    if (e.button !== 0 || grab) return
    turned = false
    grab = {id:e.pointerId, last:polar(e), travel:0}
    node.setPointerCapture(e.pointerId)
    node.classList.add('wt-turning')
  }
  node.onpointermove = e => {
    if (e.pointerId !== grab?.id) return
    const now = polar(e)
    grab.travel += (now - grab.last + 540) % 360 - 180
    grab.last = now
    if (Math.abs(grab.travel) > 8) turned = true
    // Keep the unspent angle. Dropping it here would advance two frames
    // on one slow quarter-turn, depending on the device’s event rate.
    while (Math.abs(grab.travel) >= 50) {
      const sign = Math.sign(grab.travel)
      move(sign)
      grab.travel -= sign * 90
    }
    set(angle + grab.travel)
  }
  node.onpointerup = node.onpointercancel = node.onlostpointercapture = e => {
    if (e.pointerId !== grab?.id) return
    if (e.type === 'pointerup' && Math.abs(grab.travel) >= 45) move(Math.sign(grab.travel))
    grab = null
    node.classList.remove('wt-turning')
    set(angle)
  }
  node.onclick = e => {
    if (!e.detail || !turned) move(1)
    turned = false
  }
  node.onkeydown = e => {
    const step = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]
    if (step) { e.preventDefault(); move(step) }
  }
  return move
}

export function mount(c) {
  const d = c.s.extras.watch ??= {}
  d.frame ??= 0
  d.marks ??= 0
  const mode = step(c, d)
  c.root.innerHTML = viewer(mode, d)
  const at = selector => c.root.querySelector(selector)
  const all = selector => [...c.root.querySelectorAll(selector)]
  const press = (el, label, icon, fn) => {
    el.hidden = false
    el.disabled = !fn
    el.innerHTML = ic(icon) + `<span>${label}</span>`
    el.onclick = fn ?? null
  }
  const ui = {
    c, d, mode, at, all,
    next(sound = 'paper') { c.sfx(sound); c.save(); c.render() },
    guide(id, target, title, line) {
      c.hint(line)
      c.guide('wt-' + id, target, title, line)
    },
    latch(...args) { press(at('.wt-latch'), ...args) },
    pedal(...args) { press(at('.wt-pedal'), ...args) },
    number(text) { at('.wt-number').textContent = text },
    status(text) { at('.wt-status').textContent = text },
    crank(i, fn) { return handwheel(at('.wt-wheel'), i, fn) },
    submit(id, pick) { c.answer(id,pick,questions[id].options[pick],id === 'bench' ? 'lab' : 'watch') }
  }
  if (mode === 'survey') survey(ui)
  else if (mode === 'tally' || mode === 'sheet') contactSheet(ui)
  else if (mode === 'pair' || mode === 'scan') comparator(ui)
  else selector(ui)
}

function survey({c, d, at, guide, next, latch, pedal, number, status, crank}) {
  let timer = 0
  const stop = () => { clearTimeout(timer); timer = 0 }
  c.signal.addEventListener('abort', stop, {once:true})
  const finish = () => {
    stop()
    d.closed = true
    next('shutter')
  }
  function show() {
    const last = d.frame === 3
    at('.wt-reels').style.setProperty('--offset', -100 * d.frame + '%')
    at('.wt-track').parentElement.style.setProperty('--feed', -17.5 * d.frame + 'vw')
    number(pad(d.frame+1)+' / 04')
    status(c.prefs.caption ? camera[d.frame] : last ? 'End of roll. Close the gate to record your count.' : 'Turn the wheel or tap the film. Count each frame once.')
    at('.wt-film').setAttribute('aria-label',camera[d.frame] + (last ? ' Return one frame.' : ' Advance one frame.'))
    if (last) {
      pedal('Reverse','back', () => wind(-1))
      latch('Close gate','lock', finish)
      guide('eject','.wt-latch','End of roll','Hold the count in mind. Close the gate to cover the film.')
    } else {
      pedal('Reverse','back', d.frame > 0 && !timer ? () => wind(-1) : null)
      latch(timer ? 'Pause' : 'Run motor',timer ? 'pause' : 'play', toggle)
    }
  }
  const wind = crank(d.frame, sign => {
    stop()
    const target = clamp(d.frame+sign,0,3)
    if (target === d.frame) { show(); return false }
    d.frame = target
    c.sfx('tape')
    c.save()
    show()
  })
  function run() {
    timer = setTimeout(() => {
      if (c.signal.aborted) return
      // Never run through unobserved exposures while the menu is open.
      if (document.hidden || document.querySelector('dialog[open]')) { stop(); show(); return }
      wind(1)
      if (d.frame !== 3) { run(); show() }
    }, 2850)
  }
  function toggle() {
    c.sfx('switch')
    if (timer) stop()
    else run()
    show()
  }
  const film = at('.wt-film')
  let start, swipe
  film.onpointerdown = e => {
    if (e.button !== 0) return
    start = e.clientX
    swipe = false
    film.setPointerCapture(e.pointerId)
  }
  film.onpointerup = e => {
    if (Math.abs(e.clientX - start) > 34) {
      swipe = true
      wind(Math.sign(start - e.clientX))
    }
  }
  film.onclick = e => { if (!swipe || !e.detail) wind(d.frame === 3 ? -1 : 1) }
  show()
  if (d.frame !== 3) guide('wind','.wt-wheel','Count sightings','Tap or turn the wheel to advance one frame. Keep count of the frames with a person.')
}

function contactSheet({c, d, mode, all, guide, next, latch, pedal, number, status, crank, submit}) {
  const blank = mode === 'tally'
  let cursor = blank ? d.pencil ?? 0 : d.inspected ?? -1
  const prints = all('.wt-proof')
  function select(i) {
    cursor = i
    if (blank) {
      d.marks ^= 1 << i
    }
    c.sfx(blank ? 'pin' : 'paper')
    show()
  }
  function show() {
    if (blank) d.pencil = cursor
    else d.inspected = cursor
    c.save()
    const marked = !!(d.marks & 1 << cursor)
    const total = bits(d.marks)
    for (const [i, print] of prints.entries()) {
      const pressed = blank ? !!(d.marks & 1 << i) : i === cursor
      print.classList.toggle('wt-cursor', i === cursor)
      print.setAttribute('aria-pressed',String(pressed))
      if (!blank) print.setAttribute('aria-label','Frame ' + (i+1) + '. ' + camera[i])
    }
    if (blank) {
      number(pad(total))
      status(`${total} marked. Tap a number to add or erase a mark.`)
      pedal((marked ? 'Erase ' : 'Mark ') + pad(cursor+1),marked ? 'reset' : 'pin',() => select(cursor))
      latch('File total','save',total >= 2 ? () => submit('count', total-2) : null)
    } else {
      number(cursor < 0 ? '––' : pad(cursor+1))
      status(c.prefs.caption && cursor >= 0 ? camera[cursor] : 'Select a print to place it under the lens.')
      latch('Enlarge','lens', cursor < 0 ? null : () => {
        d.open = cursor
        next('switch')
      })
    }
  }
  prints.forEach((el,i) => { el.onclick = () => select(i) })
  crank(Math.max(0,cursor), sign => {
    cursor = cursor < 0 ? (sign === 1 ? 0 : 3) : (cursor + sign + 4) % 4
    c.sfx('tick')
    show()
  })
  show()
  guide(mode, '.wt-proof', blank ? 'On the covered film' : 'Choose an exposure',
    blank ? 'Tap each number where you remember seeing a person. File the total when ready.' :
      'Select a frame, then press Enlarge. Look for a change on the seat.')
}

// The physical plate follows the finger. An aborted drag returns to the
// rack. Taps and keyboard activation insert the same plate directly.
function transfer(el, receiver, insert) {
  let start, moved = false
  el.onpointerdown = e => {
    if (e.button !== 0 || start) return
    moved = false
    start = {id:e.pointerId, x:e.clientX, y:e.clientY}
    el.setPointerCapture(e.pointerId)
  }
  el.onpointermove = e => {
    if (start?.id !== e.pointerId) return
    const x = e.clientX-start.x, y = e.clientY-start.y
    if (Math.hypot(x,y) < 7 && !moved) return
    moved = true
    el.classList.add('wt-lift')
    el.style.translate = x+'px '+y+'px'
  }
  el.onpointerup = el.onlostpointercapture = el.onpointercancel = e => {
    if (start?.id !== e.pointerId) return
    const box = receiver.getBoundingClientRect()
    start = null
    el.classList.remove('wt-lift')
    el.style.translate = ''
    if (e.type === 'pointerup' && moved && e.clientX >= box.left && e.clientX <= box.right &&
        e.clientY >= box.top && e.clientY <= box.bottom) insert()
  }
  el.onclick = e => { if (!e.detail || !moved) insert() }
}

function selector({c,d,mode,at,all,guide,next,latch,number,status,crank,submit}) {
  const keys = all('[data-pick]')
  const [lines, location, button, title, text] = {
    recall: [questions.shift.options,'.wt-slides','Compare','Rebuild the scene','Tap a slide or drag it onto the glass. Compare records your choice before revealing frame two.'],
    trust: [certainty,'.wt-rating','File rating','Before you check','Set how sure you are now. Your rating is unscored.'],
    print: [questions.bench.options,'.wt-tags','File exhibit','Label the print','Tap a label or drag it onto the print. File only what is visible.']
  }[mode]
  let choice = -1
  function commit() {
    if (mode === 'print') return submit('bench',choice)
    if (mode === 'trust') c.s.confidence = certainty[choice]
    else d.memory = choice
    next('slide')
  }
  function select(i, restoring = false) {
    choice = i
    d[mode] = i
    keys.forEach((el,n) => el.setAttribute('aria-pressed',String(i === n)))
    number(pad(i+1))
    status(lines[i])
    if (mode === 'recall') {
      at('.wt-acetate').innerHTML = `<img src="${asset(plates[i])}" alt="" draggable="false">`
    }
    if (!restoring) {
      c.save()
      c.sfx(mode === 'recall' ? 'slide' : 'pin')
    }
    latch(button,mode === 'recall' ? 'swap' : 'check',commit)
  }
  keys.forEach((el,i) => {
    if (mode === 'trust') el.onclick = () => select(i)
    else transfer(el,at(mode === 'recall' ? '.wt-window' : '.wt-photo'), () => select(i))
  })
  crank(d[mode] ?? 0,sign => {
    select(choice < 0 ? (sign > 0 ? 0 : keys.length-1) : (choice+sign+keys.length) % keys.length)
  })
  number('––')
  status({
    recall:'Fit a slide over frame 01, then compare it with frame 02.',
    trust:'You’ll see your rating alongside the evidence after the replay.',
    print:'Pick a label for your case file.'
  }[mode])
  latch(button,mode === 'recall' ? 'swap' : 'check')
  if (Number.isInteger(d[mode]) && keys[d[mode]]) select(d[mode],true)
  guide(mode,location,title,text)
}

// The two comparator panes crop precisely the same section of the negative.
// Keeping the lenses in film coordinates makes the plate registration invariant
// under phone rotation, desktop resizing and changes of optical power.
const full = {x:0, y:0, w:1, h:1}
const left = {x:.04, y:.28, w:.36, h:.72}
const casters = [[.160,.912],[.245,.918],[.311,.801]]
const packet = [[.769,.539]]

function comparator({c,d,mode,at,all,guide,next,latch,pedal,number,status,crank,submit}) {
  const twin = mode === 'pair'
  const bounds = twin ? left : full
  const targets = twin ? casters : d.open === 3 ? packet : []
  const stage = at('.wt-optics')
  const field = at('.wt-focus')
  const planes = all('.wt-pane')
  const caption = twin ? 'Sight on one wheel in the second frame.' : 'Drag the glass to focus. Release on the object.'
  const last = d.optic?.mode === mode ? d.optic : null
  let zoom = last?.zoom ?? (twin ? 1 : 2)
  let x = twin ? .48 : .4, y = .46
  let locked = false, misses = 0, id
  const readout = () => {
    stage.style.setProperty('--power',optics[zoom])
    number('×' + optics[zoom])
  }
  function opticalMove(u,v) {
    x = clamp(u,0,1)
    y = clamp(v,0,1)
    stage.style.setProperty('--u', x*100+'%')
    stage.style.setProperty('--v', y*100+'%')
    stage.style.setProperty('--film-x', -(bounds.x+x*bounds.w)*100+'%')
    stage.style.setProperty('--film-y', -(bounds.y+y*bounds.h)*100+'%')
  }
  function look(e) {
    const r = planes[0].getBoundingClientRect()
    const side = twin && e.clientX > r.right ? 1 : 0
    const p = planes[side].getBoundingClientRect()
    opticalMove((e.clientX - p.left)/p.width,(e.clientY - p.top)/p.height)
  }
  function develop() {
    if (!locked) return
    if (twin) return submit('shift',d.memory)
    d.printed = true
    next('shutter')
  }
  function mark(restoring = false) {
    if (locked) return
    const cx = bounds.x + x * bounds.w, cy = bounds.y + y * bounds.h
    const width = planes[0].getBoundingClientRect().width
    const radius = Math.max(twin ? 16 : 24, 14 * 836 * bounds.w / Math.max(width,1))
    const found = targets.find(([tx,ty]) => Math.hypot((tx-cx)*836,(ty-cy)*470) < radius)
    if (found) {
      locked = true
      opticalMove((found[0] - bounds.x)/bounds.w,(found[1] - bounds.y)/bounds.h)
      at('.wt-register').hidden = false
      stage.classList.add('wt-locked')
      if (!restoring) {
        d.optic = {mode,zoom,x,y}
        c.save()
        c.sfx('lock')
      }
      status(twin ? 'A trolley appears. The camera missed how it got there.' : 'The bench detail is in focus. Take the print.')
      latch(twin ? 'File match' : 'Take print',twin ? 'check' : 'camera',develop)
      guide(mode + '-locked','.wt-latch',twin ? 'Wheel registered' : 'Focus locked',
        twin ? 'File this match. Only your original choice counts.' : 'Take a print to examine the detail at six times its size.')
    } else {
      c.sfx('wrong')
      ++misses
      if (!targets.length) {
        status('Nothing rests on the bench here. Try another frame.')
        guide('other','.wt-pedal','Try a different exposure','Return to the contact sheet. Look at the bench when the door opens.')
      } else {
        status(twin ? 'Try the small wheels beneath the bottom shelf.' : 'Try the pale spot on the bench beside the open door.')
        if (misses === 2) guide(mode+'-aim','.wt-spot','Guide the lens here',
          twin ? 'Mark the bottom of one upright in the right image.' : 'Release the lens over the small pale object.')
      }
    }
  }
  // A precise fallback for keyboard and screen-reader play. It requires the
  // same comparison or observation to be filed, without fine pointer control.
  function nudge(direction) {
    const [dx,dy] = direction
    const s = 1 / (10 * optics[zoom])
    opticalMove(x + dx*s, y + dy*s)
  }
  field.onpointerdown = e => {
    if (locked || e.button !== 0 || id != null) return
    id = e.pointerId
    field.setPointerCapture(id)
    look(e)
  }
  field.onpointermove = e => {
    if (!locked && (e.pointerId === id || (id == null && e.pointerType === 'mouse'))) look(e)
  }
  field.onpointerup = e => {
    if (locked || id !== e.pointerId) return
    id = null
    look(e)
    mark()
  }
  field.onpointercancel = field.onlostpointercapture = () => { id = null }
  // Keyboard activation supplies a synthetic click. Pointer marks happen on
  // release, so ignore their subsequent compatibility clicks.
  field.onclick = e => {
    if (!e.detail) {
      if (!locked && targets.length && c.prefs.caption) {
        const [tx,ty] = targets[0]
        opticalMove((tx-bounds.x)/bounds.w,(ty-bounds.y)/bounds.h)
      }
      mark()
    }
  }
  field.onkeydown = e => {
    const v = {ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1]}[e.key]
    if (v && !locked) { e.preventDefault(); nudge(v) }
  }
  crank(zoom, sign => {
    zoom = (zoom+sign+optics.length) % optics.length
    d.optic = locked ? {mode,zoom,x,y} : {mode,zoom}
    c.save()
    readout()
    c.sfx('tick')
  })
  if (!twin) pedal('All frames','back',() => {
    d.inspected = d.open
    delete d.open
    delete d.optic
    next('paper')
  })
  // Keep a guide anchor on the actual target, even as the viewport changes.
  const target = targets[0]
  if (target) {
    const u = (target[0]-bounds.x)/bounds.w, v = (target[1]-bounds.y)/bounds.h
    planes.at(-1).insertAdjacentHTML('beforeend',`<i class="wt-spot" style="left:${u*100}%;top:${v*100}%"></i>`)
  }
  readout()
  opticalMove(x,y)
  status(c.prefs.caption ? twin ? 'A trolley appears in the right image. Press Enter on the lens to register the wheel.' : camera[d.open] : caption)
  latch(twin ? 'File match' : 'Take print',twin ? 'check' : 'camera')
  if (last?.x != null && targets.length) {
    opticalMove(last.x,last.y)
    mark(true)
    if (locked) return
  }
  guide(mode, twin ? '.wt-pane-1' : '.wt-scope',twin ? 'Two lenses, one position' : 'Find the detail',
    twin ? 'Move either lens to compare the same spot. Release over a wheel on the right. Turn the dial to zoom.' :
      'Tap or drag over the item on the bench. Turn the wheel to magnify. Use All frames to switch shots.')
}
