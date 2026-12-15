import { questions } from './case.js'
import { ic, html } from './ui.js'

const REEL = [
 ['00:01', 'Skate',  'Ice'],
 ['00:03', 'Cold',   'Glass'],
 ['00:05', 'Season', 'Winter']
]
const CLUES = ['Piano','Map','Lock']
const DRAWERS = ['A – B','C – D','E – F','G – H','I – J','K – L','M – N','O – P','Q – R','S – T','U – W','X – Z']
const clamp = (n,min,max) => Math.max(min,Math.min(n,max))
const width = 1485, height = 835
const clip = (id,d) => '<clipPath id="ar-'+id+'"><path clip-rule="evenodd" d="'+d+'"/></clipPath>'

// All masks are in original print coordinates. The rim has a hole in it.
// The lettering under the glass is reduced on the page, then enlarged optically.
function lightTable(index, found) {
 const paper = `
  <path d="M347 184 L795 73 972 610 532 723 Z" fill="url(#ar-paper)" stroke="#1e1019" stroke-width="5"/>
  <use href="#ar-source" clip-path="url(#ar-letter)"/>
  <g transform="translate(264.5 202.5) scale(.5)">
   <use href="#ar-source" clip-path="url(#ar-writing)"/>
  </g>
  <path d="M415 280L638 226 M441 483L655 431 M537 688L689 646" stroke="#964f52" stroke-width="1.25" opacity=".3"/>`
 const register = `
  <g transform="rotate(-6 586 402)">
   <path d="M340 107H827V682H340Z" fill="url(#ar-paper)" stroke="#30161b" stroke-width="4"/>
   <image href="./grain.svg" preserveAspectRatio="none" x="342" y="109" width="483" height="571"/>
   <g fill="#33111b" font-family="Mono,monospace">
    <text x="382" y="162" font-size="20" letter-spacing="3">CROSS INDEX   /   YEAR 2</text>
    <text x="382" y="215" font-family="Lora,serif" font-weight="700" font-size="47">Glass</text>
    <text x="751" y="215" font-size="57" text-anchor="end" fill="#922d31">17</text>
    <path d="M382 236H785M382 240H785M382 597H785" stroke="#571923" stroke-width="2"/>
    <text x="382" y="641" font-size="23">ONE WORD FITS ALL THREE</text>
    ${CLUES.map((clue,i)=>`
     <g transform="translate(0 ${301+117*i})">
      <text x="384" y="7" font-size="23">0${i+1}</text>
      <path d="M450 0H493M667 0H735M384 53H784" stroke="#601c27" stroke-opacity=".6" stroke-dasharray="4 4"/>
      <path d="M521 -18v-7h17 M647 -18v-7h-17 M521 18v7h17 M647 18v7h-17" stroke="#4b1926" stroke-width="2" fill="none"/>
      <text text-anchor="middle" x="584" y="6" font-size="17" letter-spacing="3" fill="#973b42">${clue.toUpperCase()}</text>
      <g class="ar-seal" data-seal="${i}" opacity="${found.includes(i)?1:0}" transform="translate(750 0) rotate(-11)">
       <circle r="19" fill="none" stroke="#912227" stroke-width="3"/><path d="M-10 -2l8 9 13-14" fill="none" stroke="#912227" stroke-width="4"/>
      </g>
     </g>`).join('')}
   </g>
  </g>`
 return `<svg class="ar-optics" viewBox="0 0 1485 835" aria-hidden="true">
  <defs>
   <image id="ar-source" width="1485" height="835" href="./assets/source/darkroom.webp"/>
   ${clip('print','M641 112L1093 78 1161 707 710 741Z')}
   ${clip('letter','M347 184L795 73 804 101 641 112 662 300 A166 161 0 0 0 394 312Z M531 560Q627 557 680 466L703 678 532 721 509 650Z')}
   ${clip('writing','M386 400a143 132 0 1 0 286 0a143 132 0 1 0 -286 0')}
   ${clip('frame','M370 400a163 157 0 1 0 326 0a163 157 0 1 0 -326 0 M384 406a145 139 0 1 0 290 0a145 139 0 1 0 -290 0')}
   ${clip('stem','M470 544L531 556 524 577 514 586 508 611 514 653 501 668 465 835 397 835 442 657 438 642 464 602Z')}
   <clipPath id="ar-glass"><ellipse rx="149" ry="143" cx="530" cy="405"/></clipPath>
   <linearGradient id="ar-paper" x1="0" y1=".12" x2="1" y2=".78">
    <stop stop-color="#956269"/><stop offset=".44" stop-color="#f9bcb0"/><stop offset=".84" stop-color="#dd968e"/><stop offset="1" stop-color="#9d6967"/>
   </linearGradient>
   <radialGradient id="ar-reflection" cx=".36" cy=".42" r=".7">
    <stop stop-color="#fff5de" stop-opacity=".12"/><stop offset=".76" stop-color="#ec9287" stop-opacity=".05"/>
    <stop offset="1" stop-color="#260c1a" stop-opacity=".42"/>
   </radialGradient>
   <g id="ar-still-life">
    ${index?register:paper}
    <g transform="${index?'translate(169 8)':'translate(0 0)'}">
     <g id="ar-photo-face"><use href="#ar-source" clip-path="url(#ar-print)"/></g>
    </g>
   </g>
   <pattern id="ar-halftone" width="5" height="4" patternUnits="userSpaceOnUse">
    <path d="M0 0H3V2H0ZM3 2H5V3H3Z" fill="#7d292e"/>
   </pattern>
  </defs>
  <use href="#ar-still-life" class="ar-original"/>
  ${index?`<g transform="rotate(-6 586 402)">
   ${CLUES.map((_,i)=>`<rect data-screen="${i}" x="531" y="${290+117*i}" width="106" height="22" fill="url(#ar-halftone)" opacity="${found.includes(i)?0:.78}"/>`).join('')}
  </g>`:''}
  <g id="ar-lens-position">
   <use href="#ar-source" clip-path="url(#ar-stem)"/>
   <g clip-path="url(#ar-glass)">
    <g id="ar-focus">
     <image href="./assets/room/bath.webp" width="1485" height="835"/>
     <use href="#ar-still-life"/>
    </g>
    <ellipse cx="530" cy="405" rx="148" ry="142" fill="url(#ar-reflection)"/>
   </g>
   <use href="#ar-source" clip-path="url(#ar-frame)"/>
  </g>
 </svg>`
}

// A drag moves the prop. A tap, Enter or Space performs its equivalent action.
// Pointer capture keeps the interaction working outside the prop on touchscreens.
function gesture(el, {tap, move, end, start}) {
 let last, dragged = false
 el.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0 || el.disabled) return
  dragged = false
  last = {x:e.clientX, y:e.clientY, pointer:e.pointerId}
  el.setPointerCapture(e.pointerId)
  start?.()
 }
 el.onpointermove = e => {
  if (last?.pointer !== e.pointerId) return
  const dx = e.clientX-last.x, dy = e.clientY-last.y
  if (!dragged && Math.hypot(dx,dy)<5) return
  dragged = true
  move(dx,dy,e)
 }
 el.onlostpointercapture = el.onpointerup = el.onpointercancel = e => {
  if (last?.pointer !== e.pointerId) return
  last = null
  if (dragged) end?.(e,e.type !== 'pointerup')
 }
 el.onclick = e => { if (!dragged || !e.detail) tap() }
}

export function mount(c) {
 const { root, s, signal } = c
 const state = s.extras.archive ??= {}
 const id = ['cue','key','tag'].find(key=>!c.answered(key))
 if (!id) return c.go('voices')
 const q = questions[id], found = state.rows ??= []
 const $ = sel => root.querySelector(sel)
 const all = sel => [...root.querySelectorAll(sel)]
 const quiet = c.prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches
 const guide = (key, sel, title, copy) => c.guide('ar-'+key,sel,title,copy)
 const after = (delay,fn) => {
  const timer = setTimeout(fn,delay)
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 }
 function change(data, sound='paper') {
  if (sound) c.sfx(sound)
  Object.assign(state,data)
  c.save()
  c.render()
 }
 function message(line,wrong=false) {
  const text = $('.ar-feedback')
  text.textContent = line
  text.classList.toggle('ar-miss',wrong)
 }
 function decide(n) {
  const first = state[id+'Pick'] ??= n
  if (n !== q.correct) {
   c.save()
   c.sfx('wrong')
   message(q.pitfalls[n]+' Try again.',true)
   return
  }
  c.answer(id,first,q.options[first],id==='tag'?'voices':'archive')
 }
 function show(mode, title, content, direction) {
  root.innerHTML = `<section class="ar ar-${mode}" aria-label="The photographic archive">
   <div class="ar-room" aria-hidden="true"></div>
   <div class="ar-location"><span>Photo archive</span><b>${title}</b></div>
   <div class="ar-stage">${content}</div>
   <p class="ar-feedback" role="status">${direction}</p>
  </section>`
 }

 function inspection(index) {
  show(index?'index':'cover',index?'Card 17':'Reel 17',`
   <div class="ar-table">
    ${lightTable(index,found)}
    ${index?`
      ${CLUES.map((word,i)=>`<button class="ar-line" style="--i:${i}" data-find="${i}"></button>`).join('')}
     `:`<button class="ar-portrait" aria-label="Turn over the portrait"></button>
       <form class="ar-first ar-stock" hidden>
        <div class="ar-first-head">Year 2 &nbsp; / &nbsp; 17 <button type="button" class="ar-close" aria-label="See portrait">${ic('swap')}</button></div>
        <label for="ar-word"><small>Cue</small>“Cold.”</label>
        <p>What word came to mind?</p>
        <input id="ar-word" maxlength="25" autocomplete="off" placeholder="Your first thought" value="${html(s.word)}">
        <div><button type="submit" class="ar-ink">Set aside ${ic('next')}</button><button type="button" class="ar-skip">Skip</button></div>
        <small>Practice only · No points</small>
       </form>`}
    <button class="ar-loupe" aria-label="${index?'Inspect next mark':'Magnify print'}. Use arrow keys to move the glass and plus or minus to zoom."><i></i></button>
   </div>
   ${index?`<div class="ar-dial" tabindex="0" aria-label="Word wheel" hidden>
    <div class="ar-type"><button aria-label="Previous word">${ic('back')}</button><output aria-live="polite">— — —</output><button aria-label="Next word">${ic('next')}</button></div>
    <button class="ar-test ar-ink" disabled>Test word ${ic('lock')}</button>
   </div>`:''}
   `,index?'Move the glass over each of the three marks.':'Turn the portrait over to check the reel number.')
  const table = $('.ar-table'), lens = $('.ar-loupe'), face = $('.ar-portrait')
  const lines = all('[data-find]')
  const scale = () => table.getBoundingClientRect().width/width
  const marks = index ? [[574,302],[586,418],[599,535]] : [[529,405],[859,360],[933,492],[588,205]]
  let x=index?(root.clientWidth<root.clientHeight?853:929):529, y=index?420:405, sx, sy, tour=0, frame=0, dwell, target=-1
  let zoom=index?2.45:2
  const done = () => index && found.length===3
  function update() {
   lines.forEach((line,i)=>{
    const read = found.includes(i)
    line.classList.toggle('ar-read',read)
    line.setAttribute('aria-label',read?CLUES[i]:'Inspect mark '+(i+1))
   })
   if (done()) {
    $('.ar-dial').hidden = false
    message(CLUES.join('   ·   ')+'   —   Which word fits all three?')
    c.hint('Try each candidate against all three words. How do you read a map legend?')
    guide('wheel','.ar-type','One word in common','Turn the wheel. Fit your word to the piano, the map and the lock, then test it.')
   } else if (index && found.length) {
    message('Read '+found.map(i=>CLUES[i]).join(' and ')+'.   '+(3-found.length)+' more to inspect.')
   }
  }
  function inspect(i) {
   if (i<0 || found.includes(i)) return
   found.push(i)
   c.save()
   c.sfx('found')
   $('[data-seal="'+i+'"]').setAttribute('opacity','1')
   $('[data-screen="'+i+'"]').setAttribute('opacity','0')
   update()
  }
  function position(nx,ny) {
   const ratio = scale()
   const visible = $('.ar-stage').clientWidth / ratio
   const inset = Math.max((width-visible)/2,0)
   x=clamp(nx,Math.max(inset+80,157),Math.min(width-inset-80,width-157))
   y=clamp(ny,157,height-157)
   lens.style.left=(x/width*100)+'%'
   lens.style.top=(y/height*100)+'%'
   $('#ar-lens-position').setAttribute('transform',`translate(${x-530} ${y-405})`)
   $('#ar-focus').setAttribute('transform',`translate(530 405) scale(${zoom}) translate(${-x} ${-y})`)
   if (!index || done()) return
   const hit = marks.findIndex(([cx,cy])=>Math.abs(x-cx)<64 && Math.abs(y-cy)<45)
   if (hit!==target) {
    target=hit
    clearTimeout(dwell)
    if (hit>=0 && !found.includes(hit)) dwell=setTimeout(()=>inspect(hit),quiet?0:255)
   }
  }
  function jump(i) {
   if (i<0) i=(tour+1)%marks.length
   tour=i
   cancelAnimationFrame(frame)
   const [tx,ty]=marks[i], ox=x, oy=y, t=performance.now()
   function ease(now) {
    const k=quiet?1:clamp((now-t)/325,0,1)
    const a=1-(1-k)**3
    position(ox+(tx-ox)*a,oy+(ty-oy)*a)
    if (k<1) frame=requestAnimationFrame(ease)
   }
   c.sfx('slide')
   ease(t)
  }
  gesture(lens,{
   tap:()=>jump(index?marks.findIndex((_,i)=>!found.includes(i)):-1),
   start:()=>{cancelAnimationFrame(frame);sx=x;sy=y},
   move:(dx,dy)=>position(sx+dx/scale(),sy+dy/scale())
  })
  function focus(delta) {
   zoom=clamp(zoom+delta,1.4,3.25)
   position(x,y)
  }
  lens.addEventListener('wheel',e=>{
   if(e.ctrlKey || e.metaKey) return
   e.preventDefault()
   focus(-Math.sign(e.deltaY)*.13)
  },{passive:false,signal})
  lens.onkeydown = e => {
   if (e.key==='+' || e.key==='=' || e.key==='-') return focus(e.key==='-'?-.2:.2)
   const move = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
   if (!move) return
   e.preventDefault()
   cancelAnimationFrame(frame)
   position(x+move[0]*30,y+move[1]*30)
  }
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);clearTimeout(dwell)},{once:true})
  window.addEventListener('resize',()=>position(x,y),{signal})
  position(x,y)
  if (!index) {
   const form = $('.ar-first'), photo=$('#ar-photo-face')
   function flip(open) {
    if (form.hidden!==open) return
    c.sfx('paper')
    form.hidden=!open
    photo.setAttribute('visibility',open?'hidden':'visible')
    lens.hidden=open
    face.hidden=open
    table.classList.toggle('ar-turned',open)
    if (open) {
     c.hint('Your own association is optional. Set it aside so you can compare it with the response on reel 17.')
     guide('word','#ar-word','First association','Type one word, or skip. Now find what the participant actually said.')
     message('Keep your response separate from the recording.')
    } else {
     message('Turn the portrait over to check the reel number.')
     c.hint('Flip over the portrait for the entry on reel 17.')
     face.focus({preventScroll:true})
    }
   }
   gesture(face,{
    tap:()=>flip(true),
    move:(dx,dy)=>{
     const u=clamp(dx/scale(),-245,245), v=clamp(dy/scale(),-65,65)
     photo.setAttribute('transform',`translate(${u*.5} ${v*.5}) rotate(${u/20} 901 409)`)
    },
    end:(e,cancel)=>{photo.removeAttribute('transform'); if (!cancel) flip(true)}
   })
   $('.ar-close').onclick=()=>flip(false)
   form.onsubmit=e=>{ e.preventDefault();s.word=$('#ar-word').value.trim();change({primed:true}) }
   $('.ar-skip').onclick=()=>change({primed:true})
   c.hint('The duplicate in the proof is interview 17. Turn the print over to check its number.')
   guide('portrait','.ar-portrait','Trace interview 17','Tap or swipe the portrait to turn it over. You can also drag the glass to examine the print.')
   return
  }
  lines.forEach((line,i)=>line.onclick=()=>jump(i))
  wheel()
  c.hint('Drag the glass over each faded mark. Hold it steady to read. Tapping a mark or pressing Enter on the glass also works.')
  guide('lens','.ar-loupe','Read the microprint','Drag the glass onto each mark and hold it still. Tap the glass to move to the next mark.')
  update()
 }

 function tape() {
  const played = !!state.played
  show('tape','Reel 17',`<div class="ar-drying">
    <div class="ar-wire">
    ${REEL.map(([time,word,reply],i)=>`
     <button data-tape="${i}" class="ar-negative" style="--tilt:${[-4,2,-3][i]}deg" disabled>
      <i class="ar-peg"></i><small>17 &nbsp; / &nbsp; ${time}</small>
      <span><small>Prompt</small><b>${played?word:'···'}</b></span>
      <span><small>Reply</small><strong>${played?reply:'···'}</strong></span>
     </button>`).join('')}
    </div>
    <div class="ar-sort">
     <div class="ar-deck"><div class="ar-tape-window"><i></i><i></i></div>
      <button class="ar-transport">${ic(played?'reset':'play')} ${played?'Replay':'Run reel'}</button>
     </div>
     <button class="ar-splice" disabled>
      <small>File under “Cold”</small><span>Drop a print</span>
     </button>
    </div>
   </div>`,played?'Which reply followed “Cold”?':'Run the reel to develop its transcript.')
  const prints=all('[data-tape]'), play=$('.ar-transport'), drop=$('.ar-splice')
  let chosen=-1, running=false
  const select = i => {
   c.sfx('paper')
   chosen=i
   prints.forEach((p,n)=>p.setAttribute('aria-pressed',String(n===i)))
   drop.disabled=false
   drop.querySelector('span').innerHTML='File '+REEL[i][2]+' '+ic('next')
   message('Check which reply followed “Cold” before filing it.')
  }
  function ready() {
   prints.forEach(p=>p.disabled=false)
   $('.ar-drying').classList.remove('ar-running')
   play.disabled=false
   play.innerHTML=ic('reset')+' Replay'
   message('Which reply followed “Cold”?'+(s.word?' You wrote “'+s.word+'”.':''))
   c.hint('File the second word of the pair that begins with “Cold”. Drag it to the envelope, or select it and press File.')
   guide('file','.ar-wire','File the recorded reply','Drag a print to the envelope. Or tap a print, then the envelope. Use the participant’s reply to “Cold”.')
  }
  prints.forEach((print,i)=>{
   const inside = e => {
    const rect=drop.getBoundingClientRect()
    return e.clientX>=rect.left-10 && e.clientX<=rect.right+10 && e.clientY>=rect.top-10 && e.clientY<=rect.bottom+10
   }
   gesture(print,{
    tap:()=>{
     select(i)
     guide('drop','.ar-splice','Check your selection','Tap the envelope to file the reply. Tap another print to change your selection.')
    },
    move:(dx,dy,e)=>{
     if (!print.classList.contains('ar-lifted')) {
      select(i)
      print.classList.add('ar-lifted')
     }
     print.style.transform='translate('+dx+'px,'+dy+'px) scale(.83) rotate(-7deg)'
     drop.classList.toggle('ar-drop',inside(e))
    },
    end:(e,cancel)=>{
     print.style.transform=''
     print.classList.remove('ar-lifted')
     drop.classList.remove('ar-drop')
     if (!cancel && inside(e)) decide(i)
    }
   })
  })
  drop.onclick=()=>{if(chosen>=0) decide(chosen)}
  if (played) ready()
  else {
   c.hint('Start reel 17 to read the three exchanges. The archive files recordings by the reply to “Cold”.')
   guide('run','.ar-transport','Run reel 17','Watch the transcript appear, one exchange at a time. Find what the participant said after “Cold”.')
  }
  signal.addEventListener('abort',()=>{if(running)c.sfx('reel-stop')},{once:true})
  play.onclick=()=>{
   if (running) return
   c.sfx('reel')
   running=true
   drop.disabled=play.disabled=true
   chosen=-1
   drop.querySelector('span').textContent='Drop a print'
   play.textContent='Running…'
   $('.ar-drying').classList.add('ar-running')
   message('Developing the transcript…')
   prints.forEach((p,i)=>{
    p.disabled=true
    p.removeAttribute('aria-pressed')
    p.querySelector('b').textContent=p.querySelector('strong').textContent='···'
    after(140+1310*i,()=>{
     p.classList.add('ar-exposing')
     p.querySelector('b').textContent=REEL[i][1]
    })
    after(770+1310*i,()=>{
     p.querySelector('strong').textContent=REEL[i][2]
     c.sfx('tick')
    })
    after(1300+1310*i,()=>p.classList.remove('ar-exposing'))
   })
   after(4080,()=>{
    running=false
    state.played=true
    c.save()
    ready()
   })
  }
 }

 function drawers() {
  show('files','Card index',`<div class="ar-cabinet">
   <h2>Research archive <em>Year 2</em></h2>
   <div class="ar-drawers">
    ${DRAWERS.map((v,i)=>`<button data-range="${i}" aria-label="Drawer ${v}"><span>${v}</span><i></i></button>`).join('')}
   </div>
  </div>`,'Pull the drawer for “Glass”.')
  let busy=false
  all('[data-range]').forEach((btn,i)=>{
   const attempt = () => {
    if (busy) return
    busy=true
    btn.classList.add('ar-pulled')
    c.sfx('slide')
    if (i===3) return after(quiet?0:460,()=>change({pulled:true}))
    message('No entry for Glass. Find G on the brass plates.')
    after(quiet?0:530,()=>{btn.classList.remove('ar-pulled');busy=false})
   }
   gesture(btn,{
    tap:attempt,
    move:(dx,dy)=>{if (!busy) btn.style.setProperty('--ar-pull',clamp(dy,0,22)+'px')},
    end:(e,cancel)=>{btn.style.removeProperty('--ar-pull');if (!cancel) attempt()}
   })
  })
  c.hint('The archive filed this interview under Glass. Find the drawer labelled G – H.')
  guide('pull','.ar-drawers','Alphabetical index','Tap or pull down on the drawer for the word you found on reel 17.')
 }

 function wheel() {
  const dial=$('.ar-dial'), out=dial.querySelector('output'), test=$('.ar-test')
  const order = [1,3,2,0]
  let pos=-1
  function turn(n) {
   c.sfx('tick')
   pos=((pos<0?(n<0?0:-1):pos)+n+4)%4
   out.textContent=q.options[order[pos]]
   test.disabled=false
   if (!quiet) out.animate([{opacity:.3,transform:'translateY('+n*7+'px)'},{opacity:1,transform:'none'}],{duration:150})
   message('Piano   ·   Map   ·   Lock   —   Which word fits all three?')
  }
  all('.ar-type button').forEach((btn,i)=>btn.onclick=()=>turn(i?1:-1))
  dial.onkeydown=e=>{
   if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
    e.preventDefault()
    turn(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
   } else if (e.key==='Enter' && e.target===dial && pos>=0) test.click()
  }
  let ticks=0
  gesture(out,{
   tap:()=>turn(1),start:()=>ticks=0,
   move:(dx,dy)=>{
    const step=Math.trunc((Math.abs(dx)>Math.abs(dy)?dx:-dy)/29)
    if (step!==ticks) {turn(Math.sign(step-ticks));ticks=step}
   }
  })
  test.onclick=()=>{if(pos>=0) decide(order[pos])}
 }

 function ticket() {
  const out=!!state.detached, plan=!!state.plan
  if (plan) return blueprint()
  show('ticket','Card 17',`<div class="ar-packet ${out?'ar-extracted':''}">
   <article class="ar-recount ar-stock">
    <header><b>Glass</b> &nbsp; / &nbsp; Year 2</header>
    <p>Count these interviews again before the fellowship review. I have two entries for 17.</p>
    <footer>Enclosed &nbsp; / &nbsp; 884</footer>
   </article>
   <button class="ar-hang ${out?'ar-flipped':''}" ${out?'tabindex="-1" disabled':''}>
    <b>884</b><small>Maintenance</small>
    <span>Thermal incubator</span>
    <strong>B-4</strong>
    <em>Out of service</em>
    <span>Unplugged until Friday.<br>Facilities holds the key.</span>
    <small>16:30 &nbsp; / &nbsp; Countersigned</small>
    <span>J. Mercer</span>
   </button>
   ${out?`<button class="ar-plan ar-ink">Turn ticket over ${ic('swap')}</button>`:''}
  </div>`,out?'What else could an idle incubator be used for?':'Pull the maintenance ticket out from behind the card.')
  const slip=$('.ar-hang')
  if (!out) {
   const pull=()=>change({detached:true},'slide')
   gesture(slip,{
    tap:pull,
    move:(dx,dy)=>slip.style.setProperty('--ar-slip',clamp(Math.max(dx,-dy),0,135)+'px'),
    end:(e,cancel)=>{slip.style.removeProperty('--ar-slip');if(!cancel)pull()}
   })
   c.hint('A maintenance ticket is folded behind card 17. Pull on the corner marked 884.')
   guide('ticket','.ar-hang b','A second document','Pull up on the ticket to read who countersigned it.')
  } else {
   $('.ar-plan').onclick=()=>change({plan:true})
   c.hint('Turn over the ticket for a drawing of the unplugged incubator.')
   guide('reverse','.ar-plan','Check the reverse','Turn the ticket over. Look for a way to use this unit while the power is off.')
  }
 }

 function blueprint() {
  const parts=['Heater','Steel door','Empty shelf']
  const labels=['Heat would erase it.','Nobody could find it.','Use B-4 as a cupboard.']
  show('diagram','Ticket 884',`<div class="ar-schematic ar-stock">
   <header><button class="ar-return">${ic('back')} 884</button><b>Thermal incubator B-4</b></header>
   <div class="ar-sketch">
    <img src="./assets/ar/plan.svg" alt="Cabinet with a disconnected heater, open door and vacant shelves." draggable="false">
    ${parts.map((part,i)=>`<button data-part="${i}" aria-label="${part}. ${html(q.options[i])}"><b>${part}</b><small>${labels[i]}</small></button>`).join('')}
   </div>
   <footer><span>Disconnected &nbsp; / &nbsp; 16:30</span>
    <button class="ar-ssd" aria-label="Move a model of the missing drive"><span>SSD</span></button>
   </footer>
  </div>`,'Why hide the drive in B-4? Drag it onto the plan or select a label.')
  $('.ar-return').onclick=()=>change({plan:false})
  all('[data-part]').forEach((p,i)=>p.onclick=()=>decide(i))
  const drive=$('.ar-ssd'), sketch=$('.ar-sketch img')
  function over(e) {
   const label=all('[data-part]').find(button=>{
    const box=button.getBoundingClientRect()
    return e.clientX>=box.left && e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom
   })
   if (label) return +label.dataset.part
   const r=sketch.getBoundingClientRect()
   const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height
   if(x<.28 || y<.06 || x>.84 || y>.94) return -1
   return x>.63?1:y>.72?0:2
  }
  const mark=hit=>all('[data-part]').forEach((p,i)=>p.classList.toggle('ar-mark',hit===i))
  gesture(drive,{
   tap:()=>{ message('Choose the part that could hold a drive without power.');$('[data-part]').focus({preventScroll:true}) },
   move:(dx,dy,e)=>{
    drive.style.transform='translate('+dx+'px,'+dy+'px) rotate(-7deg)'
    mark(over(e))
   },
   end:(e,cancel)=>{
    const hit=over(e)
    drive.style.transform=''
    mark(-1)
    if (!cancel && hit>=0) decide(hit)
   }
  })
  c.hint('The cabinet has been unplugged. What can it still do for someone who wants to put a drive out of sight?')
  guide('plan','.ar-ssd','Test a hiding place','Drag this model onto the drawing, or tap the best explanation. The real drive is still missing.')
 }
 if (id==='cue') return state.primed?tape():inspection(false)
 if (id==='key') return state.pulled?inspection(true):drawers()
 ticket()
}
