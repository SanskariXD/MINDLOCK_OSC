import { camera, questions } from './case.js'
import { ic, pad } from './ui.js'

const times = ['03', '09', '16', '21']
const confidence = ['Low', 'Medium', 'High']
const file = ['Trolley', 'Person', 'Umbrella']
const stencils = ['Sealed research notes', 'Drive with cable', 'Flat, pale rectangle']
const brief = {
  play: ['The last visitor', 'The camera caught four frames. Keep a running count of the shots that show someone outside Room 402.'],
  count: ['The first count', 'Security logged at least two sightings. How many of the four frames showed a person in the hall?'],
  place: ['A second change', 'Something appeared by the glass between shots 1 and 2. Place what you remember on the earlier image.'],
  compare: ['Check the glass', 'Pull the divider left to develop the second shot. Compare it with your reconstruction.'],
  trust: ['Before you look', 'A porter reported an object on the bench. How sure are you of what you saw there? This is unscored.'],
  inspect: ['Find the object', 'Wind to the last exposure. Tap the item on the bench to examine it.'],
  trace: ['Trace the outline', 'Lay a tracing over the enlargement. File only the details you can verify from this frame.']
}

// Original line drawings for the reconstruction pieces, also used on the frozen image.
const drawings = [
  '<path d="M11 41V13q0-4 4-4h20q3 0 3 4v28M11 17h27M11 20h27M11 35h27M11 32h27M38 13l5-4h3"/><circle cx="13" cy="42" r="3"/><circle cx="36" cy="42" r="3"/>',
  '<circle cx="24" cy="8" r="5"/><path d="M14 29l1-10q0-5 5-5h8q5 0 5 5l2 10m-16-9v9l-1 15h4l2-14 2 14h4l-1-15v-9"/>',
  '<path d="M24 3v4m0 16v17q0 8-6 4l-1-4M3 25q1-16 21-18 19 1 21 18-5-6-10 0-11-6-21 0-6-6-11 0zM14 25q2-15 10-18 8 3 11 18"/>'
]
// The four corners are measured on the 5× crop of frame 4.
const traces = [
  '<path d="M16 36L51 32 87 60 46 67Z M16 36l35 14V32M16 42l29 31 42-7"/><circle cx="51" cy="50" r="5"/>',
  '<path d="M16 36L51 32 87 60 46 67Z M16 36v6l30 31 41-7v-6M71 48l7-3C112 44 90 21 89 14H76"/><rect x="69" y="12" width="9" height="6"/>',
  '<path d="M16 36L51 32 87 60 46 67Z"/>'
]
const sketch = i => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">${drawings[i]}</svg>`
const shot = (i, extra='') => `<div class="wt-shot wt-f${i} ${extra}" aria-hidden="true"></div>`
const timecode = i => '23:14:' + times[i]
const transport = (title, icon, disabled=false) =>
  `<button class="wt-key" ${disabled ? 'disabled' : ''}>${ic(icon)}<span>${title}</span></button>`
const readout = text => `<output class="wt-out" aria-live="polite">${text}</output>`
const reels = `<div class="wt-tape" aria-hidden="true"><div class="wt-window"><i></i><b></b><i></i></div><span>402 &nbsp; / &nbsp; NIGHT SHIFT</span></div>`

function screen(mode) {
  if (mode === 'count' || mode === 'trust') return `
    <div class="wt-hold" aria-hidden="true">
      <div class="wt-format">CAM 04 &nbsp; / &nbsp; END OF TAPE</div>
      <strong>––</strong>${mode === 'count' ? 'Frames with a person' : 'Your confidence'}
    </div>`
  const i = { play:0, place:0, compare:0, inspect:1, trace:3 }[mode]
  const peek = mode === 'compare'
  const zoom = mode === 'trace'
  return `${shot(i)}
    ${peek ? shot(1, 'wt-after') + '<div class="wt-split" aria-hidden="true"><i class="wt-grip">‹ ›</i></div>' : ''}
    ${mode === 'inspect' ? '<span class="wt-bench" aria-hidden="true"></span>' : ''}
    ${['play','inspect'].includes(mode) ? '<span class="wt-tracking" aria-hidden="true"></span>' : ''}
    ${zoom ? '<div class="wt-crop" aria-hidden="true"></div><svg class="wt-trace" viewBox="0 0 100 100" aria-hidden="true"></svg><button class="wt-lift" aria-label="Hold to view the original image" disabled></button>' : ''}
    <div class="wt-cam" aria-hidden="true"><span>CAM 04 &nbsp; ${zoom ? '×5' : 'EAST'}</span><span class="wt-time">${peek ? '01 / 02' : timecode(i)}</span></div>
    <div class="wt-foot" aria-hidden="true"><span class="wt-state">${zoom ? 'ENLARGEMENT' : peek ? 'COMPARE' : 'STILL'}</span>
      <span class="wt-index">${peek ? '' : pad(i + 1) + ' / 04'}</span></div>
    <span class="wt-selection" hidden aria-hidden="true"></span>
    ${['inspect','place'].includes(mode) ? `<button class="wt-field" aria-label="${mode === 'place' ? 'Mark a location on the first frame' : 'Examine the current frame'}"><i hidden></i></button>` : ''}
    ${peek ? '<input class="wt-wipe" type="range" min="0" max="100" value="93" aria-label="Drag divider left to reveal frame two">' : ''}`
}

function tools(mode) {
  if (mode === 'trust' || mode === 'count') {
    const values = mode === 'trust' ? confidence : ['02', '03', '04']
    return `<div class="wt-dial">
      ${values.map((v,i)=>`<button class="wt-stop" data-value="${i}" aria-pressed="false">${v}</button>`).join('')}
      <div class="wt-rotary" role="slider" tabindex="0" aria-label="${mode === 'trust' ? 'Confidence dial' : 'Frame count dial'}" aria-valuemin="0" aria-valuemax="2" aria-valuenow="0" aria-valuetext="Unset"><i></i></div>
    </div>`
  }
  if (mode === 'place') return `<div class="wt-pieces">
    ${file.map((name,i)=>`<button class="wt-piece" data-value="${i}" aria-pressed="false">${sketch(i)}${name}</button>`).join('')}
    <button class="wt-pass">I didn’t notice a change</button></div>`
  if (mode === 'trace') return `<div class="wt-stencils">${stencils.map((title,i)=>
    `<button data-value="${i}" aria-pressed="false"><svg viewBox="0 0 100 100" aria-hidden="true">${traces[i]}</svg>${title}</button>`).join('')}</div>`
  return reels
}

function deck(mode) {
  const rail = '<div class="wt-track" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
  switch (mode) {
    case 'play': return transport('Play','play') + rail + readout('01 / 04')
    case 'count': return transport('Log count','check',true) + readout('Select count')
    case 'trust': return transport('Rewind','reset',true) + readout('Set confidence')
    case 'place': return transport('Compare','swap',true) + readout('Place a piece')
    case 'compare': return transport('Log change','note',true) + readout('Pull divider left')
    case 'inspect': return `<button class="wt-step" aria-label="Previous frame">${ic('back')}</button>
      <div class="wt-shuttle">${rail}<input class="wt-seek" type="range" aria-label="Wind to frame" min="1" max="4" step="1" value="2"></div>
      <button class="wt-step" aria-label="Next frame">${ic('next')}</button>${readout('02 / 04')}`
    case 'trace': return transport('File finding','note',true) + readout('Choose a tracing')
  }
}

export function mount(c) {
  const a = c.s.extras.watch ??= {}
  if (c.answered('bench')) return c.go('lab')
  const mode = !c.answered('count') ? (a.watched ? 'count' : 'play')
    : !c.answered('shift') ? (a.sealed ? 'compare' : 'place')
    : !c.s.confidence ? 'trust' : a.zoom ? 'trace' : 'inspect'
  const [title, copy] = brief[mode]
  const root = c.root
  root.innerHTML = `<section class="wt-stage">
    <div class="wt-kit wt-mode-${mode}">
      <section class="wt-unit" aria-label="Video recorder">
        <div class="wt-rim"><div class="wt-screen">${screen(mode)}</div></div>
        <div class="wt-deck">${deck(mode)}</div>
      </section>
      <section class="wt-side">
        <div class="wt-sheet">
          <div class="wt-tag">SECURITY &nbsp; / &nbsp; ROOM 402</div>
          <h1>${title}</h1><p>${copy}</p>
          ${['play', 'inspect', 'compare', 'trace'].includes(mode) ? `<p class="wt-cc${c.prefs.caption ? '' : ' wt-reader'}" aria-live="polite" aria-atomic="true"></p>` : ''}
        </div>
        ${tools(mode)}
      </section>
      <i class="wt-sc"></i><i class="wt-sc"></i><i class="wt-sc"></i><i class="wt-sc"></i>
    </div>
  </section>`
  const $ = sel => root.querySelector(sel)
  const all = sel => [...root.querySelectorAll(sel)]
  const glass = $('.wt-screen'), key = $('.wt-key'), output = $('.wt-out')
  const marker = $('.wt-selection')
  const describe = text => {
    if ($('.wt-cc')) $('.wt-cc').textContent = text
    if ($('.wt-shot')) {
      $('.wt-shot').setAttribute('role','img')
      $('.wt-shot').removeAttribute('aria-hidden')
      $('.wt-shot').setAttribute('aria-label',text)
    }
  }
  const guide = (selector, title, detail, suffix='') =>
    c.guide('watch-' + mode + suffix, '.wt-' + selector, title, detail)
  const answer = (id, i, next='watch') => c.answer(id, i, questions[id].options[i], next)
  function frame(i) {
    $('.wt-shot').className = 'wt-shot wt-f' + i
    $('.wt-time').textContent = timecode(i)
    $('.wt-index').textContent = output.textContent = pad(i+1) + ' / 04'
    all('.wt-track i').forEach((el,n)=>el.classList.toggle('on', n<=i))
    describe(camera[i])
    if (!c.prefs.still && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('.wt-tracking').animate?.([{transform:'translateY(-110%)'}, {transform:'translateY(550%)'}], {duration:230})
    }
  }
  function mark(pin) {
    if (pin.i === 3) return
    marker.innerHTML = sketch(pin.i)
    marker.hidden = false
    marker.style.left = pin.x + '%'
    marker.style.top = pin.y + '%'
  }
  if (mode === 'play') {
    c.hint('Press Play and count frames, even when the same person appears more than once. Pause if you need extra time.')
    guide('key','Start the tape','Count the frames that show a person in the hall. You can pause on any shot.')
    let i = a.frame ?? 0, playing = false, timer
    frame(i)
    const pause = () => {
      clearTimeout(timer)
      playing = false
      $('.wt-kit').classList.remove('wt-running')
      $('.wt-state').textContent='STILL'
      key.innerHTML=ic('play')+'<span>Play</span>'
      a.frame = i
      c.save()
    }
    const advance = () => {
      if (!playing || c.signal.aborted) return
      if (document.hidden || document.querySelector('dialog[open]')) return pause()
      if (++i === 4) {
        c.sfx('switch')
        a.watched = true
        c.save()
        c.render()
        return
      }
      frame(i)
      c.sfx('shutter')
      timer = setTimeout(advance, c.prefs.caption ? 5100 : 2450)
    }
    key.onclick = () => {
      c.sfx(playing ? 'click' : 'tape')
      if (playing) return pause()
      playing = true
      $('.wt-kit').classList.add('wt-running')
      $('.wt-state').textContent='▶ PLAY'
      key.innerHTML=ic('pause')+'<span>Pause</span>'
      timer = setTimeout(advance, c.prefs.caption ? 5100 : 2450)
    }
    document.addEventListener('visibilitychange',()=>{ if (document.hidden && playing) pause() },{signal:c.signal})
    c.signal.addEventListener('abort',()=>clearTimeout(timer), {once:true})
    return
  }

  if (mode === 'count' || mode === 'trust') {
    const trust = mode === 'trust'
    c.hint(trust ? 'Choose your own confidence level before inspecting the bench. This choice earns no points.' : 'Count every appearance, including repeat sightings. Turn the dial or tap its numbers.')
    guide('dial', trust ? 'Set your confidence' : 'Set the frame count', trust ? 'Choose Low, Medium or High, then press Rewind.' : 'Turn the dial or tap a number, then log your count.')
    const knob = $('.wt-rotary'), stops = all('.wt-stop')
    let value = -1
    const set = i => {
      if (value === i) return
      value = i
      const label = stops[i].textContent
      stops.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
      knob.style.setProperty('--turn', (i-1)*70 + 'deg')
      knob.setAttribute('aria-valuenow', i)
      knob.setAttribute('aria-valuetext', label)
      key.disabled = false
      output.textContent = trust ? 'Ready to review' : 'Ready to log'
      $('.wt-hold strong').textContent = label
      c.sfx('tick')
      guide('key', trust ? 'Back to the tape' : 'Lock your count', trust ? 'Rewind for a closer look at the bench.' : 'Log this value to keep it in your case notes.', '-confirm')
    }
    stops.forEach((el,i)=>el.onclick=e=>{
      set(i)
      if(e.detail===0) key.focus()
    })
    const spin = e => {
      const b=knob.getBoundingClientRect(), dx=e.clientX-b.left-b.width/2, dy=e.clientY-b.top-b.height/2
      if (Math.hypot(dx,dy)<6) return
      set(Math.min(2,Math.max(0,1+Math.round(Math.atan2(dx,-dy)*180/Math.PI/70))))
    }
    knob.onpointerdown=e=>{knob.setPointerCapture(e.pointerId); spin(e)}
    knob.onpointermove=e=>{if(knob.hasPointerCapture(e.pointerId)) spin(e)}
    knob.onkeydown=e=>{
      if(e.key==='Enter' && !key.disabled) return key.click()
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return
      e.preventDefault()
      set(e.key==='Home' ? 0 : e.key==='End' ? 2 : Math.min(2,Math.max(0,value+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1))))
    }
    key.onclick = () => {
      if (value<0) return
      if (!trust) return answer('count',value)
      c.s.confidence=confidence[value]
      c.sfx('tape')
      c.save()
      c.render()
    }
    return
  }


  const position = e => {
    const b=glass.getBoundingClientRect()
    return { x:(e.clientX-b.left)*100/b.width, y:(e.clientY-b.top)*100/b.height }
  }
  // The camera is a two-dimensional control. Arrow keys give it a movable reticle.
  function aim(onChoose) {
    const field=$('.wt-field'), crosshair=$('.wt-field i')
    let x=50,y=50
    field.onclick = e => onChoose(e.detail ? position(e) : {x,y})
    field.onkeydown = e => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      const step=e.shiftKey?1:5
      x=Math.min(98,Math.max(2,x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))))
      y=Math.min(98,Math.max(2,y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))))
      crosshair.hidden=false
      crosshair.style.left=x+'%'
      crosshair.style.top=y+'%'
      field.setAttribute('aria-label',`Crosshair ${x} percent across, ${y} percent down. Press Enter to mark.`)
    }
    field.onpointermove=()=>{crosshair.hidden=true}
  }
  if (mode === 'place') {
    describe(camera[0])
    c.hint('Choose the object you remember, then tap its old location near the glass on the left. Use the arrow keys and Enter to place it with a keyboard. A gap in memory is a valid answer.')
    guide('pieces','Rebuild the shot','Drag a piece onto the picture or select it and tap where you remember it.')
    const pieces=all('.wt-piece')
    let selected = -1, pin = null, drag = null
    const place = ({x,y}) => {
      if (selected < 0) return c.toast('Pick a piece first or report that you missed the change.')
      pin={i:selected,x,y}
      mark(pin)
      c.sfx('pin')
      key.disabled=false
      output.textContent=file[selected]+' marked'
      guide('key','Compare exposures','Press Compare to check your memory against the second shot.', '-compare')
    }
    const select = i => {
      if(selected!==i) {
        selected=i
        pin=null
        marker.hidden=true
        key.disabled=true
        pieces.forEach((piece,j)=>piece.setAttribute('aria-pressed',j===selected))
        output.textContent='Tap the picture'
        c.sfx('paper')
      }
    }
    const compare = () => {
      if (!pin) return
      a.sealed=pin
      c.sfx('slide')
      c.save()
      c.render()
    }
    pieces.forEach((piece,i)=>{
      piece.onpointerdown = e => {
        if (!e.isPrimary || e.button!==0) return
        piece.setPointerCapture(e.pointerId)
        drag={id:e.pointerId,x:e.clientX,y:e.clientY}
        select(i)
      }
      piece.onpointermove = e => {
        if (drag?.id!==e.pointerId) return
        const {x,y}=position(e)
        if (Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<6) return
        const glyph=piece.querySelector('svg')
        if (x>=0 && x<=100 && y>=0 && y<=100) {
          glyph.style.transform=''
          mark({i,x,y})
        } else {
          glyph.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px) scale(1.6)`
          marker.hidden=true
        }
      }
      const stop = e => {
        if (drag?.id!==e.pointerId) return
        const {x,y}=position(e)
        piece.querySelector('svg').style.transform=''
        if (e.type==='pointerup' && x>=0 && x<=100 && y>=0 && y<=100) place({x,y})
        else if (pin) mark(pin)
        else marker.hidden=true
        drag=null
      }
      piece.onpointerup=stop
      piece.onpointercancel=stop
      piece.onclick=e=>{
        select(i)
        if(e.detail===0) $('.wt-field').focus()
        if (!pin) guide('field','Mark the location','Tap the spot where you remember the object appearing.', '-spot')
      }
    })
    aim(place)
    $('.wt-pass').onclick=()=>{pin={i:3};compare()}
    key.onclick=compare
    return
  }

  if (mode === 'compare') {
    const pin=a.sealed, slider=$('.wt-wipe')
    c.hint('Slide the divider all the way left. Look near the lower edge of the glass partition, then log the change.')
    guide('grip','Reveal frame two','Pull the divider all the way left, or press Home to jump to the start.')
    describe(camera[0])
    mark(pin)
    const update = () => {
      const pct=Number(slider.value)
      glass.style.setProperty('--split',pct+'%')
      slider.setAttribute('aria-valuetext', (100-pct)+' percent of frame two visible')
      if (pct<=10 && key.disabled) {
        c.sfx('found')
        key.disabled=false
        const accurate = pin.i===0 && pin.x>=8 && pin.x<=35 && pin.y>=41 && pin.y<=98
        const message = accurate ? 'Position matched' : pin.i===0 ? 'Off target' : 'Check trolley'
        output.textContent=message
        $('.wt-sheet h1').textContent='A trolley appears'
        $('.wt-sheet p').textContent = accurate ? 'Your mark lands on the trolley. The gap between frames hides how it got there.'
          : pin.i===0 ? 'You remembered the trolley. It sits lower left, beside the glass. Your mark fell elsewhere.'
          : 'A trolley now stands by the glass. Neither shot shows who moved it.'
        glass.classList.add('wt-found')
        describe(camera[1])
        guide('key','Add the change','Log both your first impression and the recorded evidence.', '-submit')
      }
    }
    slider.oninput=update
    slider.onpointerdown=()=>c.sfx('slide')
    key.onclick=()=>answer('shift',pin.i)
    return
  }

  if (mode === 'inspect') {
    c.hint('Wind the tape to shot 4. The bench sits just left of the open door. The item is about three quarters across the picture and halfway down. Tap it or use the arrow keys and Enter.')
    const seek=$('.wt-seek'), [prev,next]=all('.wt-step')
    let index=1
    const seekTo = i => {
      index=Math.min(3,Math.max(0,i))
      seek.value=index+1
      seek.setAttribute('aria-valuetext','Frame ' + (index+1))
      prev.disabled = index===0
      next.disabled = index===3
      frame(index)
      if (index===3) guide('bench','Freeze frame','Tap the object on the bench to enlarge it.', '-find')
    }
    seekTo(index)
    guide('shuttle','Wind to shot four','Drag the tape handle right or use the right arrow to step through the frames.')
    const wind = i => {c.sfx('shutter'); seekTo(i)}
    seek.oninput=()=>wind(Number(seek.value)-1)
    prev.onclick=()=>wind(index-1)
    next.onclick=e=>{
      wind(index+1)
      if(e.detail===0 && index===3) $('.wt-field').focus()
    }
    aim(({x,y})=>{
      if (index!==3) return c.toast('Wind to the fourth frame first.')
      if (x<67 || x>84 || y<42 || y>68) return c.toast(x<67?'Look farther right, on the bench.':'Aim for the pale object on the seat.')
      c.sfx('shutter')
      a.zoom=true
      c.save()
      c.render()
    })
    return
  }

  describe('Five times enlargement of the object on the seat. ' + camera[3])
  c.hint('Try a tracing and hold the image to lift it away. Which details can you support without opening the item?')
  guide('stencils','Test each tracing','Tap a tracing to project its details onto the object. File the one the picture supports.')
  const buttons=all('.wt-stencils button')
  let active=-1
  buttons.forEach((button,i)=>button.onclick=e=>{
    active=i
    buttons.forEach((item,j)=>item.setAttribute('aria-pressed',i===j))
    $('.wt-trace').innerHTML=traces[i]
    $('.wt-lift').disabled=false
    $('.wt-state').textContent='HOLD FOR ORIGINAL'
    key.disabled=false
    if(e.detail===0) key.focus()
    output.textContent='Tracing '+pad(i+1)
    c.sfx('slide')
    guide('key','Save your finding','Hold the picture to see the original. File the tracing you can support.', '-submit')
  })
  key.onclick=()=>{if(active>=0) answer('bench',active,'lab')}
}
