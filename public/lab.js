import {ic} from './ui.js'
import {questions, groups} from './case.js'

const leads = groups[1]
// Object bounds in the original illustration, expressed as percentages.
const objects = [
  ['print','Printer', 3,44,25,27, 'Pull the proof out of the printer. Someone marked a page.'],
  ['terminal','Workstation', 34,29,19,31, 'Check the green monitor against the network outage.'],
  ['drawer','Desk drawer', 34,76,31,22, 'Check the desk drawer for a picture of the backup.'],
  ['safe','Wall safe', 80,17,19,52, 'Examine the empty safe. A sound carried through the wall.'],
  ['lamp','Desk lamp', 53,24,16,40],
  ['blot','Inkblot', 68,10,7,19]
]
const clamp = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi,n))
const $ = (c,sel) => c.root.querySelector(sel)
const every = (c,sel,fn) => c.root.querySelectorAll(sel).forEach(fn)
const guide = (c,id,sel,title,body) => c.guide('lab-'+id,sel,title,body)
const still = c => c.prefs.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches
function wait(c,ms,action) {
  if(still(c))return action()
  const timer=setTimeout(action,ms)
  c.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
}
function remount(c){
  c.save()
  c.root.scrollTop=0
  c.render()
}
function file(c,pick) {
  const l=c.s.extras.lab, id=l.open
  if(!id || !Number.isInteger(pick) || !questions[id].options[pick])return
  l.open=''
  c.answer(id,pick,questions[id].options[pick],leads.every(k=>k===id || c.answered(k))?'archive':'lab')
}

// A short tap, Enter or Space also completes any physical pull.
function pull(c,handle,update,complete) {
  let start,locked=false
  handle.onpointerdown=e=>{
    if(locked || !e.isPrimary || e.button!==0)return
    start={x:e.clientX,y:e.clientY}
    handle.setPointerCapture(e.pointerId)
  }
  const motion=e=>update(e.clientX-start.x,e.clientY-start.y)
  handle.onpointermove=e=>{if(start && e.isPrimary)motion(e)}
  handle.onpointercancel=()=>{start=null;update(0,0)}
  handle.onpointerup=e=>{
    if(!start || !e.isPrimary)return
    const distance=Math.hypot(e.clientX-start.x,e.clientY-start.y)
    const valid=distance<8 || motion(e)>.35
    start=null
    if(valid){ locked=true;complete() }
    else update(0,0)
  }
  handle.onclick=e=>{if(!locked && !e.detail){locked=true;complete()}}
}
export function mount(c) {
  const l=c.s.extras.lab??={}
  if(!leads.includes(l.open) || c.answered(l.open))return room(c)
  c.root.innerHTML=`<div class="ml-desk ml-${l.open}">
    <div class="ml-controls"><button class="ghost ml-roomBack">${ic('back')} Room 402</button>
    <span>${objects.find(o=>o[0]===l.open)[1]}</span></div>
    <div class="ml-case"></div>
  </div>`
  $(c,'.ml-roomBack').onclick=()=>{l.open='';c.sfx('slide');remount(c)}
  ;({print, terminal, drawer, safe})[l.open](c,l,$(c,'.ml-case'))
}
function room(c) {
  const l=c.s.extras.lab
  l.open=''
  const next=leads.find(id=>!c.answered(id))
  if(!next){c.go('archive');return}
  const [,name,,,,,action]=objects.find(o=>o[0]===next)
  const count=leads.filter(id=>c.answered(id)).length
  c.root.innerHTML=`<div class="ml-room">
    <div class="ml-pan">
      <div class="ml-art ${l.dim?'ml-dim':''}">
        <img src="./art/lab.webp" alt="The lab at daybreak. A printer on the left, a record drawer beneath the monitor, a safe on the right." draggable="false">
        <div class="ml-weather">${Array.from({length:68},(_,i)=>
          `<i style="left:${((i*47.07)%99).toFixed(1)}%;animation-duration:${(1.4+i%9*.31).toFixed(2)}s;animation-delay:-${(i*.43).toFixed(2)}s"></i>`).join('')}</div>
        <div class="ml-monitorLight"></div>
        <div class="ml-lampLight"></div>
        ${objects.map(([id,t,x,y,w,h])=>`<button class="ml-object" data-lab="${id}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;--px:${100*x/(100-w)}%;--py:${100*y/(100-h)}%;--pw:${10000/w}%;--ph:${10000/h}%" aria-label="${t}${c.answered(id)?', filed in notebook':''}">
          <span>${ic(c.answered(id)?'check':'lens')} ${t}</span></button>`).join('')}
      </div>
    </div>
    <button class="ml-panLeft" aria-label="Look left">${ic('back')}</button>
    <button class="ml-panRight" aria-label="Look right">${ic('next')}</button>
    <div class="ml-search">
      <div><span class="label">Room 402 &nbsp; / &nbsp; ${count} of 4 filed</span>
        <p>${action}</p></div>
    </div>
    <button class="ghost ml-scan" aria-pressed="false">${ic('focus')} <span>Locate</span></button>
  </div>`
  const pan=$(c,'.ml-pan'), art=$(c,'.ml-art'), scan=$(c,'.ml-scan')
  const left=$(c,'.ml-panLeft'),right=$(c,'.ml-panRight')
  const target=`[data-lab="${next}"]`
  function arrows(){
    left.hidden=pan.scrollLeft<=2
    right.hidden=pan.scrollLeft+pan.clientWidth>=pan.scrollWidth-2
  }
  function center(){
    const goal=$(c,target)
    pan.scrollLeft=goal.offsetLeft+goal.offsetWidth/2-pan.clientWidth/2
    arrows()
  }
  center()
  const resize=new ResizeObserver(center)
  resize.observe(pan)
  c.signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
  pan.onscroll=arrows
  left.onclick=right.onclick=e=>pan.scrollBy({left:pan.clientWidth*.65*(e.currentTarget===left?-1:1),behavior:still(c)?'instant':'smooth'})
  scan.onclick=()=>{
    c.sfx('shutter')
    const reveal=art.classList.toggle('ml-located')
    scan.setAttribute('aria-pressed',String(reveal))
    scan.querySelector('span').textContent=reveal?'Hide labels':'Locate'
    if(reveal)center()
  }
  every(c,'.ml-object',b=>{
    b.onclick=()=>{
      const id=b.dataset.lab
      if(id==='lamp'){
        l.dim=art.classList.toggle('ml-dim')
        c.sfx('switch')
        c.save()
        c.toast('The technician turned the lamp on this morning. It tells us little about last night.')
        return
      }
      if(id==='blot'){
        c.sfx('paper')
        c.toast('A butterfly? A face? Two people can see different things in the very same inkblot.')
        return
      }
      if(c.answered(id)){c.journal();return}
      if(l.open)return
      c.sfx(({drawer:'slide',print:'paper',safe:'lock',terminal:'switch'})[id])
      l.open=id
      art.style.transformOrigin=`${b.offsetLeft+b.offsetWidth/2}px ${b.offsetTop+b.offsetHeight/2}px`
      art.classList.add('ml-enter')
      wait(c,290,()=>remount(c))
    }
  })
  c.hint(action+' Use Locate to show labels. Swipe or use the arrows to pan across the room.')
  guide(c,'find-'+next,target,name,action)
}

const entries=[['021','16','09:10'],['022','17','11:34'],['023','17','11:34'],['024','18','04:23']]
const supplies=[
  ['Intake register & reel 17','Recordings','tape'],
  ['Julian’s previous review','Video archive','film'],
  ['Maya’s prior error reports','Personnel','file']
]
const paperRule=`<div class="ml-rule"><b>St. Jude’s</b><span>PROOF &nbsp; / &nbsp; 23:05</span></div>`
const exhibit=(title,subtitle)=>`<div class="ml-prompt"><h2>${title}</h2><p>${subtitle}</p></div>`

function print(c,l,host) {
  host.innerHTML=`<div class="ml-manuscript ${l.marked?'ml-compared':''}">
    <div class="ml-stack">
      <div class="ml-page ml-paper" ${l.unfolded?'':'inert'}>
        ${paperRule}
        <h2>Participant index</h2>
        <p>Appendix B &nbsp; · &nbsp; Year 2</p>
        <div class="ml-list">
          <div class="ml-row"><span>Subject</span><span>Reel</span><span>Time</span></div>
          ${entries.map(([a,b,d],i)=>`<button class="ml-row" aria-pressed="${l.marked && b==='17'?'true':'false'}" ${l.marked?'disabled':''} data-row="${i}" aria-label="Subject ${a}, reel ${b}, duration ${d}"><span>${a}</span><span>${b}</span><span>${d}</span></button>`).join('')}
        </div>
        <div class="ml-marginal" aria-live="polite">${l.marked?'One reel. Two participants.':'Mark the two rows that share a recording.'}</div>
        <div class="ml-foot"><span>JOB 907</span> <span>14 / 42</span></div>
      </div>
      ${!l.unfolded?`<button class="ml-front ml-paper" aria-label="Turn to page 14">
        ${paperRule}
        <strong>The memory<br>study</strong>
        <span>Four years of interviews on the reliability of delayed recall</span>
        <span class="ml-stamp">Research copy</span>
        <span class="ml-source">J. Mercer’s office<br>Room 402 &nbsp; / &nbsp; 42 pages</span>
        <span class="ml-pageTab">← &nbsp; p. 14</span>
        <span class="ml-corner"></span>
      </button>`:''}
    </div>
    ${l.marked?`<div class="ml-requests">
      ${exhibit('A counting error?','Before reporting a deliberate repeat, request one record to check how it happened.')}
      <div class="ml-slips">${supplies.map(([title,dept,type],i)=>`<button aria-pressed="false" class="ml-paper ml-slip" data-request="${i}"><i class="ml-printIcon ml-icon-${type}">${type==='file'?ic('file'):''}</i><span><small>${dept}</small>${title}</span>${ic('check')}</button>`).join('')}</div>
      <button class="action ml-submit" disabled>Send request ${ic('next')}</button>
    </div>`:''}
  </div>`
  const stack=$(c,'.ml-stack')
  if(!l.unfolded){
    c.hint('Draw the proof to the left from the folded corner, or tap once to turn to the marked page.')
    guide(c,'fold','.ml-pageTab','A folded corner','Drag the red tab left or tap it to turn to page 14.')
    const front=$(c,'.ml-front')
    pull(c,front,(dx,dy)=>{
      const amount=clamp((-dx-dy*.33)/stack.clientWidth)
      front.style.setProperty('--turn',-amount*130+'deg')
      return amount
    },()=>{
      c.sfx('paper')
      front.classList.add('ml-turned')
      l.unfolded=true
      wait(c,380,()=>remount(c))
    })
    return
  }
  if(!l.marked){
    c.hint('Read the reel column. Mark the two subjects whose recordings have the same reel number and duration.')
    guide(c,'proof','.ml-list','Find a repeat','Mark two rows that use the same interview. Check both the reel number and duration.')
    let chosen=[]
    const msg=$(c,'.ml-marginal')
    every(c,'button.ml-row',b=>b.onclick=()=>{
      c.sfx('pin')
      chosen=chosen.includes(b)?[]:[...chosen,b]
      b.setAttribute('aria-pressed',String(chosen.includes(b)))
      if(chosen.length<2){
        msg.textContent=chosen.length?'Now mark the matching row.':'Mark two rows that share a recording.'
        return
      }
      if(chosen.every(x=>entries[x.dataset.row][1]==='17')){
        c.sfx('found')
        l.marked=true
        remount(c)
      }else{
        c.sfx('wrong')
        msg.textContent='Different reels. Try matching the middle column.'
        chosen.forEach(x=>x.setAttribute('aria-pressed','false'))
        chosen=[]
      }
    })
    return
  }
  c.hint('A repeated number could come from copying a line. Which source could check the table directly?')
  guide(c,'request','.ml-slips','Request one record','Select the record that can test your explanation, then send the request.')
  choose(c,'.ml-slip',b=>+b.dataset.request)
}

function choose(c,sel,index,change=()=>{}) {
  let pick=null
  const submit=$(c,'.ml-submit')
  every(c,sel,b=>b.onclick=()=>{
    pick=index(b)
    every(c,sel,n=>n.setAttribute('aria-pressed',String(n===b)))
    c.sfx('click')
    change(pick)
    submit.disabled=false
  })
  submit.onclick=()=>file(c,pick)
}

const logs=[
  [30,'Router outage','Corridor link lost. Service restored at 23:34.'],
  [23,'Local erase','The console deleted MONOGRAPH on this workstation.'],
  [30,'Remote erase','An unsigned help ticket suggests a remote command.']
]
function terminal(c,l,host){
  const tuned=l.tuned??=[]
  const ready=tuned.includes(23)&&tuned.includes(30)
  const ticks=Array.from({length:16},(_,i)=>i+20)
  host.innerHTML=`<div class="ml-monitor">
    <div class="ml-crt">
      <div class="ml-status"><span>402 / Read only</span><span>23:<output class="ml-time">20</output></span></div>
      <p class="ml-offline">21:00 &nbsp; Cable disconnected · Offline until 06:31</p>
      ${ready?`<div class="ml-decision">
        <p>Which event explains the missing folder?</p>
        ${[2,1,0].map(i=>`<button class="ml-log" data-log="${i}" aria-pressed="false">
          <span>23:${logs[i][0]} &nbsp; ${logs[i][1]}</span><small>${logs[i][2]}</small>
        </button>`).join('')}
      </div>`:`<div class="ml-tuning">
        <div class="ml-graph">
          ${ticks.map(n=>`<i style="left:${(n-20)*100/15}%" class="${[23,30].includes(n)?'ml-spike':''} ${tuned.includes(n)?'ml-read':''}"><b>${n}</b></i>`).join('')}
          <div class="ml-head"></div>
          <input aria-label="Review log by minute. Signal peaks at 23 and 30." class="ml-range" type="range" min="20" max="35" step="1" value="${l.minute??20}">
        </div>
        <div class="ml-readout" aria-live="polite"></div>
        <div class="ml-captured">${[23,30].map(n=>`<span class="${tuned.includes(n)?'ml-has':''}">${tuned.includes(n)?`${ic('check')} 23:${n} &nbsp; ${n===23?'LOCAL':'WI-FI'}`:'– – : – –'}</span>`).join('')}</div>
      </div>`}
    </div>
    <div class="ml-hardware">
      <div class="ml-model"><strong>SJ</strong><span>AT-402</span></div>
      ${ready?`<button class="ml-key ml-submit" disabled>File event ${ic('next')}</button>`:`
        <div class="ml-wheel">
          <button class="ml-key" data-move="-1" aria-label="Previous minute">−</button>
          <div class="ml-knob" aria-hidden="true"><i></i></div>
          <button class="ml-key" data-move="1" aria-label="Next minute">+</button>
        </div>
        <button class="ml-key ml-store" disabled>Capture</button>
      `}
    </div>
  </div>`
  if(ready){
    $(c,'.ml-time').textContent=l.minute
    c.hint('The workstation spent the entire night offline. Check the time of the local command against the corridor restart.')
    guide(c,'route','.ml-decision','Test the incident report','Compare the sources and times. Choose one explanation, then file the event.')
    choose(c,'.ml-log',b=>+b.dataset.log,pick=>$(c,'.ml-time').textContent=logs[pick][0])
    return
  }
  const range=$(c,'.ml-range'), knob=$(c,'.ml-knob'), readout=$(c,'.ml-readout'), store=$(c,'.ml-store')
  const remaining=[23,30].filter(n=>!tuned.includes(n))
  let last=0, point=false
  const scanGuide=()=>guide(c,'timeline','.ml-graph','Scan the log','Drag the vertical line to a tall peak. Use + and − to fine-tune by one minute.')
  function tune(value){
    const n=clamp(Math.round(value),20,35)
    if(n===last)return
    if(last)c.sfx('tick')
    last=n
    range.value=n
    range.setAttribute('aria-valuetext',`23:${n} ${n===23?'local console':n===30?'router restart':'no signal'}`)
    $(c,'.ml-time').textContent=n
    $(c,'.ml-head').style.left=(n-20)*100/15+'%'
    knob.style.setProperty('--angle',(n-20)*18-135+'deg')
    const event=n===23?'Local console · MONOGRAPH erased':n===30?'Corridor · Router restarted':'Tune to a peak and press Capture.'
    readout.textContent=event
    store.disabled=!remaining.includes(n)
    store.textContent=tuned.includes(n)?'Stored':'Capture'
    if(store.disabled && point){
      point=false
      scanGuide()
    }else if(!store.disabled && !point){
      point=true
      guide(c,'capture','.ml-store','Signal locked','Capture this entry to hold it on screen, then tune to the remaining peak.')
    }
  }
  range.oninput=()=>tune(+range.value)
  every(c,'[data-move]',b=>b.onclick=()=>tune(last+Number(b.dataset.move)))
  knob.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    knob.setPointerCapture(e.pointerId)
    const start=last
    knob.onpointermove=m=>tune(start+(m.clientX-e.clientX-m.clientY+e.clientY)/9)
    knob.onlostpointercapture=()=>{knob.onpointermove=null}
  }
  store.onclick=()=>{
    if(!remaining.includes(last))return
    c.sfx('switch')
    tuned.push(last)
    l.minute=last
    remount(c)
  }
  c.hint(`Tune to ${remaining.map(n=>'23:'+n).join(' and ')} using the graph or + and −. Press Capture at each peak.`)
  scanGuide()
  tune(l.minute??20)
}

// Both prints share one drawing. Camera distance, tilt and exposure change independently.
const tools=[
  ['Measure width','93 mm &nbsp; / &nbsp; 53 mm on paper'],
  ['Sample shade','Dark grey &nbsp; / &nbsp; Light grey'],
  ['Trace fittings','Cut corner &nbsp; / &nbsp; Two rivets']
]
function photo(i){
  return `<figure class="ml-snapshot ml-paper">
    <div class="ml-printBed">
      <div class="ml-drive" role="img" aria-label="${i?'A smaller, tilted pale drive, top right corner cut, with two rivets':'A large dark drive, top right corner cut, with two rivets'}">
        <div class="ml-chassis"><span>ML / 17</span><b></b><b></b></div>
        <svg viewBox="0 0 280 170" class="ml-trace" aria-hidden="true">
          <g class="ml-width"><path d="M0 183v25M280 183v25M0 197H280M9 190l-9 7 9 7M271 190l9 7-9 7"/></g>
          <g class="ml-cut"><path d="M204 0h32l44 44v32M22 21H190" stroke-dasharray="10 6"/><circle cx="22" cy="21" r="16"/><circle cx="190" cy="21" r="16"/></g>
        </svg>
        <span class="ml-shade"></span>
      </div>
    </div>
    <figcaption>${i?'02 &nbsp; Far':'01 &nbsp; ML-17 / Near'}${i?'<button class="ml-align" aria-label="Align the far case with the near view" aria-pressed="false">Align</button>':''}</figcaption>
  </figure>`
}
function drawer(c,l,host){
  if(!l.opened){
    host.innerHTML=`<div class="ml-drawerScene">
      <div class="ml-drawerBox">
        <div class="ml-drawerInside"></div>
        <div class="ml-drawerPanel">
          <button class="ml-handle" aria-label="Pull the brass drawer handle"></button>
        </div>
      </div>
      <p>Pull down on the brass handle.</p>
    </div>`
    const box=$(c,'.ml-drawerBox')
    c.hint('Pull the brass handle down or tap it to uncover what’s tucked behind the folders.')
    guide(c,'open-drawer','.ml-handle','Look behind the files','Pull this handle down or tap it to open the drawer.')
    pull(c,$(c,'.ml-handle'),(dx,dy)=>{
      const n=clamp(dy/(box.clientHeight*.5))
      box.style.setProperty('--open',String(n))
      return n
    },()=>{
      c.sfx('slide')
      box.classList.add('ml-pulled')
      l.opened=true
      wait(c,640,()=>{c.sfx('paper');remount(c)})
    })
    return
  }
  host.innerHTML=`<div class="ml-inventory">
    <div class="ml-prints">
      <div class="ml-intake ml-paper"><span>22:48 / E. Vance</span><span>Sole offline backup · Safe</span></div>
      ${photo(0)}${photo(1)}
    </div>
    ${exhibit('Is it the same case?','The second shot was taken from farther away, at an angle. Which comparison holds up?')}
    <div class="ml-methods">${tools.map(([name],i)=>`<button class="ml-method" data-method="${i}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div class="ml-findings"><p aria-live="polite">Try a tool on both prints.</p><button class="action ml-submit" disabled>File comparison ${ic('next')}</button></div>
  </div>`
  c.hint('Distance changes the width on a print. Light changes the shade. Look for features that stay in the same relative positions.')
  const align=$(c,'.ml-align')
  align.onclick=()=>{
    const applied=$(c,'.ml-prints').classList.toggle('ml-aligned')
    align.setAttribute('aria-pressed',String(applied))
    align.textContent=applied?'Restore':'Align'
    c.sfx('shutter')
  }
  guide(c,'prints','.ml-methods','Compare the photographs','Test the tools on the prints. File the comparison you would rely on.')
  choose(c,'.ml-method',b=>+b.dataset.method,i=>{
    $(c,'.ml-prints').dataset.compare=i
    $(c,'.ml-findings p').innerHTML=tools[i][1]
  })
}

const samples=[
  ['X','Hallway · 23:26','High, high … low'],
  ['0','Printer feed','Low, low … high'],
  ['1','Safe latch','High, high … low'],
  ['2','Door chime','Low … high, high']
]
function trace(id){
  const pattern={
    0:[[0,0],[.18,0],[.8,1]],
    1:[[0,1],[.17,1],[.91,0]],
    2:[[0,0],[.54,1],[.73,1]]
  }[id==='X'?1:id]
  // The two horizontal tracks show relative pitch. The pulse width shows decay.
  const notes=pattern.map(([t,h])=>{
    const start=t*260+12,y=h?17:53
    const d=Array.from({length:140},(_,i)=>{
      const amp=Math.sin(i*(h?1.05:.42))*14*Math.exp(-i/54)
      return `${i?'L':'M'}${(start+i*(h?.27:.45)).toFixed(1)} ${(y+amp).toFixed(1)}`
    }).join('')
    return `<path d="${d}"/>`
  })
  return `<svg viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true"><path opacity=".25" d="M0 17H360M0 53H360" stroke-dasharray="3 4"/>${notes.join('')}</svg>`
}
function safe(c,l,host){
  const played=l.played??=[]
  const cues=c.prefs.caption || !c.prefs.sound
  host.innerHTML=`<div class="ml-safeCompare">
    <div class="ml-vault">
      <img src="./art/safeopen.webp" alt="An empty foam recess in the open wall safe.">
      <div class="ml-receipt ml-paper"><b>Access register</b><span>23:26 · Code accepted<br>Shared staff access</span></div>
    </div>
    <div class="ml-audio">
      ${exhibit('A sound through the wall','Play the hallway clip and test the three reference sounds. Leave the matching one selected.')}
      <div class="ml-deck">
        <div class="ml-channels">
          ${['Hallway','Reference'].map((name,i)=>`<div class="ml-channel">
            <div><b>${name}</b><span></span></div>
            <div class="ml-wave">
              <span>HI<br>LO</span><div></div>
            </div>
          </div>`).join('')}
        </div>
        <div class="ml-playBar">${samples.map(([id,name])=>`<button class="ml-key ml-clip" data-clip="${id}" aria-pressed="false" aria-label="Play ${name}">${ic('play')} <span>${name}</span><i>${ic('check')}</i></button>`).join('')}</div>
      </div>
      <div class="ml-audioFoot">
        <button class="ghost ml-cue" aria-pressed="${cues}"></button>
        <button class="action ml-submit" disabled>Match sound ${ic('next')}</button>
      </div>
    </div>
  </div>`
  const submit=$(c,'.ml-submit'), cue=$(c,'.ml-cue')
  const channels=c.root.querySelectorAll('.ml-channel')
  let selected=l.selected??'', captions=cues, unavailable=false
  function update(playing){
    cue.textContent=captions?'Hide sound cues':'Show sound cues'
    cue.setAttribute('aria-pressed',String(captions))
    every(c,'.ml-clip',b=>{
      const id=b.dataset.clip
      b.setAttribute('aria-pressed',String(id===selected))
      b.classList.toggle('ml-tried',played.includes(id))
    })
    channels.forEach((ch,i)=>{
      const id=i?selected:'X'
      if(!played.includes(id))return
      const [,name,label]=samples.find(s=>s[0]===id)
      ch.querySelector('b').textContent=name
      ch.querySelector('span').textContent=captions?label:''
      const wave=ch.querySelector('.ml-wave div')
      wave.setAttribute('role','img')
      wave.setAttribute('aria-label',label)
      if(playing===id || !wave.childElementCount)wave.innerHTML=trace(id)+(playing===id?'<i></i>':'')
    })
    submit.disabled=played.length<4 || !selected
  }
  update()
  cue.onclick=()=>{captions=!captions;update()}
  every(c,'.ml-clip',b=>b.onclick=()=>{
    const id=b.dataset.clip
    if(c.prefs.sound && !unavailable){
      if(c.sample(id)===false){captions=true;unavailable=true;c.toast('Audio unavailable. Compare the sound tracks instead.')}
    }
    if(!played.includes(id))played.push(id)
    if(id!=='X')selected=l.selected=id
    c.save()
    update(id)
    if(played.length===1)guide(c,'refs','.ml-playBar','Compare pitch and timing','Play the other clips. The upper track shows high notes and the lower track shows low ones.')
  })
  submit.onclick=()=>file(c,Number(selected))
  c.hint('Two high clicks, a pause, then a low sound. Play all four clips. Replay the matching reference to select it before filing.')
  if(!played.length)guide(c,'audio','[data-clip="X"]','Listen to the corridor',c.prefs.sound?'Play the original clip. Listen for pitch and spacing, or read the two tracks.':'Sound is off. Play the clip to see its rhythm and pitch, or enable audio in the menu.')
  else guide(c,'refs','.ml-playBar','Compare pitch and timing','Play the clips, then select the reference with the same sequence as the corridor.')
}
