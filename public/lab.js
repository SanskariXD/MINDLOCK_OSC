import {ic} from './ui.js'
import {questions, groups} from './case.js'

const leads = groups[1]
const clamp = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi,n))
const $ = (c,sel) => c.root.querySelector(sel)
const every = (c,sel,fn) => c.root.querySelectorAll(sel).forEach(fn)
const still = c => c.prefs.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches
function guide(c,id,sel,title,body) {
  c.hint(body)
  c.guide('lab-'+id, sel, title, body)
}
function remount(c){
  c.save()
  c.root.scrollTop=0
  c.render()
}
function delay(c,ms,fn){
  if(still(c))return fn()
  const timeout=setTimeout(fn,ms)
  c.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true})
}
function file(c,pick){
  const lab=c.s.extras.lab, id=lab.open
  if(!id || !Number.isInteger(pick) || !questions[id].options[pick])return
  lab.open=''
  c.answer(id,pick,questions[id].options[pick],leads.every(k=>k===id || c.answered(k))?'archive':'lab')
}

// All coordinates are in the 736 by 414 source. The print and ledger have
// backing paper where other props occluded them in the reference.
const frames={
  print:[165,0,442,335,'33% 0,66% 0,99.8% 12.7%,72% 99.8%,0 74%'],
  book:[0,59,249,267,'0 9%,22% 6%,30% 7%,32% 9%,88% 7%,88% 0,98% 5%,99.5% 42%,98% 94%,94% 96%,19% 99.5%,16% 97%,0 98%'],
  terminal:[53,132,80,146,'31% 2%,77% 0,83% 6%,93% 7%,99% 21%,100% 54%,94% 60%,80% 62%,84% 73%,82% 76%,86% 96%,24% 99%,19% 95%,20% 77%,24% 73%,21% 63%,7% 62%,1% 57%,6% 13%,10% 10%,31% 8%'],
  safe:[397,119,198,104,'5% 0.3%,96% 6.6%,98% 9%,99.9% 94%,98.5% 97%,2.7% 91.4%,0.3% 87%,4% 3%'],
  printA:[63,323,150,91,'3% 52%,74% 0,100% 100%,17% 100%'],
  printB:[207,343,118,71,'3% 0,99% 12%,86% 84%,28% 70%,22% 100%,14% 100%,0 54%'],
  printC:[307,348,140,66,'25% 0,99% 58%,90% 100%,0 100%']
}
function atlas(name){
  const [x,y,w,h,polygon]=frames[name]
  return `<span aria-hidden="true" class="ml-sprite ml-s-${name}" style="--cut:polygon(${polygon});--size:${73600/w}% ${41400/h}%;--pos:${100*x/(736-w)}% ${100*y/(414-h)}%"></span>`
}
const steel=`<img src="./assets/ml/clip.svg" alt="" draggable="false">`
const tag=txt=>`<span class="ml-tag">${txt}</span>`
const props=[
  {key:'print', id:'print', name:'Printer proof', hint:'Turn to the marked page in Mercer’s proof. Drag things aside or tap the photograph on the file.', desktop:[168,-1,442],phone:[-9,20,409],
    draw:()=>atlas('print')+`<span class="ml-office">J. Mercer<br><small>Room 402</small></span>${tag('Proof • p. 14')}`},
  {key:'book', id:'terminal', name:'Shift log', desktop:[-3,59,249],phone:[-4,315,247],
    draw:()=>atlas('book')+`<span class="ml-bookmark">23 &nbsp; 30<br><small>Sync log</small></span>`},
  {key:'terminal', id:'terminal', name:'Log watch',hint:'Use the watch and the shift log to work out which event happened first.',desktop:[52,132,80],phone:[41,388,80],
    draw:()=>atlas('terminal')+`<span class="ml-lcd">23:20</span>`},
  {key:'photoB', id:'drawer', name:'Second print',desktop:[195,333,132,7],phone:[235,382,143,7],
    draw:()=>contact('B')},
  {key:'photoC', id:'drawer', name:'Inventory stamp',desktop:[324,348,134,20],phone:[239,486,139,14],
    draw:()=>contact('C')},
  {key:'drawer', id:'drawer', name:'Inventory prints',hint:'Release the clip on the inventory photographs and compare both views of the backup.', desktop:[47,318,155,-22],phone:[85,495,148,-16],
    draw:()=>contact('A')},
  {key:'safe', id:'safe', name:'Corridor cassette',hint:'Compare the corridor recording against all three reference sounds. Look for the same notes in the same order.',desktop:[411,119,198],phone:[212,237,194],
    draw:()=>atlas('safe')+tag('402 &nbsp; / &nbsp; 23:26')},
  {key:'clip', id:'drawer', name:'Photo clip',desktop:[168,315,16,-15],phone:[201,485,18,-14],draw:()=>steel}
]
function contact(id){
  return `<span class="ml-contact ml-contact${id}">${atlas('print'+id)}<span>${id==='C'?'ROOM 402':id+' / 02'}</span></span>`
}
export function mount(c){
  const l=c.s.extras.lab??={}
  if(!leads.includes(l.open) || c.answered(l.open))return room(c,l)
  c.root.innerHTML=`<div class="ml-desk ml-${l.open}">
    <button class="ml-back">${ic('back')} Desk</button>
    <div class="ml-case"></div>
  </div>`
  $(c,'.ml-back').onclick=()=>{l.open='';c.sfx('slide');remount(c)}
  ;({print, terminal, drawer, safe})[l.open](c,l,$(c,'.ml-case'))
}
function room(c,l){
  l.open=''
  const next=leads.find(id=>!c.answered(id))
  if(!next)return c.go('archive')
  const target=props.find(p=>p.key===next)
  c.root.innerHTML=`<div class="ml-room">
    <div class="ml-field">
      ${props.map(p=>{
        const frame=frames[p.key], ratio=frame?frame[2]/frame[3]:p.key==='clip'?60/184:1.39
        const [x,y,w,r=0]=p.desktop, [X,Y,W,R=0]=p.phone
        const marked=c.answered(p.id)
        return `<div class="ml-item ml-obj-${p.key}" style="--x:${x/7.36}%;--y:${y/4.14}%;--w:${w/7.36}%;--r:${r}deg;--X:${X/4.08}%;--Y:${Y/6.38}%;--W:${W/4.08}%;--R:${R}deg;aspect-ratio:${ratio}">
          <button data-lab="${p.key}" aria-label="${p.name}${marked?', filed. Read notes':''}" class="ml-obj ${marked?'ml-filed':''}">
            ${p.draw()}${p.key==='print'?'<span class="ml-guidePrint"></span>':''}
            ${marked && p.key===p.id?`<span class="ml-done">${ic('check')} Filed</span>`:''}
          </button>
          <span class="ml-name">${p.name}</span>
        </div>`
      }).join('')}
    </div>
    <div class="ml-legend">ROOM 402&nbsp; <span>${leads.filter(x=>c.answered(x)).length} / 4 filed</span></div>
    <div class="ml-foot"><span>Drag to sort<br>Tap to inspect</span><button class="ml-reset" aria-label="Reset desk layout">${ic('reset')}</button></div>
  </div>`
  const surface=$(c,'.ml-field')
  const compact=window.matchMedia('(max-aspect-ratio: 1/1)')
  const key=compact.matches?'compact':'wide'
  const positions=l[key]??={}
  let depth=Object.values(positions).reduce((n,p)=>Math.max(n,p.z),1),opening=false
  compact.addEventListener('change',()=>remount(c),{signal:c.signal})
  $(c,'.ml-reset').onclick=()=>{l[key]={};c.sfx('slide');remount(c)}
  every(c,'[data-lab]',btn=>{
    const p=props.find(item=>item.key===btn.dataset.lab)
    const item=btn.parentNode
    slide(c,surface,item,btn,positions[p.key]??={x:0,y:0,z:1},()=>++depth,()=>{
      if(opening)return
      if(c.answered(p.id))return c.journal()
      c.sfx(({print:'paper',drawer:'shutter',terminal:'switch',safe:'tape'})[p.id])
      opening=true
      item.classList.add('ml-lift')
      delay(c,240,()=>{l.open=p.id;remount(c)})
    })
  })
  guide(c,'find-'+next,next==='print'?'.ml-guidePrint':`[data-lab="${next}"]`,target.name,target.hint)
}

// Use fractional desk positions for resize-safe persistence. Props inherit
// the release velocity, lose energy on contact with a rail, then settle.
function slide(c,field,item,btn,pos,raise,onTap){
  let hand, dragged=false, raf=0, vx=0, vy=0
  function paint(){
    item.style.translate=`${pos.x*field.clientWidth}px ${pos.y*field.clientHeight}px`
    item.style.zIndex=pos.z
    item.style.setProperty('--tilt',still(c)?'0deg':clamp(vx/180,-6,6)+'deg')
  }
  function move(x,y){
    const x0=item.offsetLeft, y0=item.offsetTop, w=item.offsetWidth, h=item.offsetHeight
    const X=clamp(x,-(x0+.28*w)/field.clientWidth,1-(x0+.72*w)/field.clientWidth)
    const Y=clamp(y,-(y0+.36*h)/field.clientHeight,1-(y0+.64*h)/field.clientHeight)
    if(X!==x)vx*=-.26
    if(Y!==y)vy*=-.26
    pos.x=X;pos.y=Y
    paint()
  }
  function end(){
    vx=vy=0
    item.classList.remove('ml-held')
    paint()
    c.save()
  }
  function coast(last){
    raf=requestAnimationFrame(t=>{
      const dt=clamp((t-last)/1000,0,.042)
      vx*=Math.exp(-13*dt);vy*=Math.exp(-13*dt)
      move(pos.x+vx*dt/field.clientWidth,pos.y+vy*dt/field.clientHeight)
      if(Math.hypot(vx,vy)<7)return end()
      coast(t)
    })
  }
  paint()
  window.addEventListener('resize',paint,{signal:c.signal})
  c.signal.addEventListener('abort',()=>cancelAnimationFrame(raf),{once:true})
  btn.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    cancelAnimationFrame(raf)
    dragged=false
    hand={x:e.clientX,y:e.clientY,t:e.timeStamp,sx:pos.x,sy:pos.y}
    btn.setPointerCapture(e.pointerId)
  }
  btn.onpointermove=e=>{
    if(!hand || !e.isPrimary)return
    const dx=e.clientX-hand.x, dy=e.clientY-hand.y
    if(!dragged){
      if(Math.hypot(dx,dy)<6)return
      dragged=true;pos.z=raise()
      item.classList.add('ml-held')
      c.sfx('slide')
    }
    const dt=Math.max(.011,(e.timeStamp-hand.t)/1000)
    hand.t=e.timeStamp
    vx=clamp(.42*vx+.58*(dx-(pos.x-hand.sx)*field.clientWidth)/dt,-1120,1120)
    vy=clamp(.42*vy+.58*(dy-(pos.y-hand.sy)*field.clientHeight)/dt,-1120,1120)
    move(hand.sx+dx/field.clientWidth,hand.sy+dy/field.clientHeight)
  }
  btn.onpointercancel=()=>{hand=null;end()}
  btn.onpointerup=e=>{
    if(!hand)return
    if(dragged){
      c.sfx('pin')
      if(still(c) || e.timeStamp-hand.t>80)end()
      else coast(performance.now())
    }
    hand=null
  }
  btn.onclick=e=>{if(!dragged || !e.detail)onTap()}
  btn.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    cancelAnimationFrame(raf)
    pos.z=raise()
    move(pos.x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.04,
      pos.y+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.04)
    end()
  }
}


// Physical pull with a one-tap or keyboard equivalent.
function pull(c,el,axis,distance,done){
  let start, locked=false
  const progress=e=>clamp((e[axis]-start)/distance)
  el.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || locked)return
    start=e[axis]
    el.setPointerCapture(e.pointerId)
  }
  el.onpointermove=e=>{
    if(start!=null)el.style.setProperty('--t',progress(e))
  }
  el.onpointercancel=()=>{start=null;el.style.setProperty('--t',0)}
  function finish(){
    if(locked)return
    locked=true
    el.classList.add('ml-pulled')
    c.sfx('paper')
    delay(c,310,done)
  }
  el.onpointerup=e=>{
    if(start==null)return
    if(Math.abs(e[axis]-start)<7 || progress(e)>.32)finish()
    el.onpointercancel()
  }
  el.onclick=e=>{if(!e.detail)finish()}
}
function form(title,name,options,label){
  return `<section class="ml-form ml-paper">
    <small>St. Jude’s &nbsp; / &nbsp; Case 402</small>
    <h2>${title}</h2>
    <div class="ml-choices">${options.map((a,i)=>`<button data-${name}="${i}" aria-pressed="false"><span>${ic('check')}</span>${a}</button>`).join('')}</div>
    <button class="ml-submit" disabled>${label} ${ic('next')}</button>
  </section>`
}
function choose(c,name,change=()=>{}){
  let pick
  const submit=$(c,'.ml-submit')
  every(c,`[data-${name}]`,b=>b.onclick=()=>{
    pick=+b.dataset[name]
    every(c,`[data-${name}]`,other=>other.setAttribute('aria-pressed',String(other===b)))
    c.sfx('pin')
    change(pick)
    submit.disabled=false
  })
  submit.onclick=()=>file(c,pick)
}
const entries=[['021','16','09:10'],['022','17','11:34'],['023','17','11:34'],['024','18','04:23']]
function print(c,l,host){
  host.innerHTML=`<div class="ml-manuscript ml-split">
    <div class="ml-stack">
      <div class="ml-page ml-paper" ${l.unfolded?'':'inert'}>
        <small>J. Mercer &nbsp; / &nbsp; 23:05 &nbsp; / &nbsp; p. 14</small>
        <h2>Participant index</h2>
        <span>Year 2 &nbsp; &nbsp; Appendix B</span>
        <div class="ml-table">
          <div class="ml-row"><span>Subject</span><span>Reel</span><span>Duration</span></div>
          ${entries.map(([a,b,d],i)=>`<button class="ml-row" aria-pressed="${Boolean(l.marked && b==='17')}" ${l.marked?'disabled':''} data-row="${i}" aria-label="Subject ${a}, reel ${b}, duration ${d}"><span>${a}</span><span>${b}</span><span>${d}</span></button>`).join('')}
        </div>
        <p class="ml-margin" aria-live="polite">${l.marked?'“Give me time to check this.”':'Mark both rows that use the same recording.'}</p>
      </div>
      ${l.unfolded?'':`<button class="ml-front ml-paper" aria-label="Turn to page 14">
        <small>St. Jude’s &nbsp;&nbsp; / &nbsp;&nbsp; Print job 907</small>
        <strong>The memory<br>study</strong>
        <span>Four years of interviews on the reliability of delayed recall</span>
        <span class="ml-stamp">Research copy</span>
        <span>J. Mercer &nbsp; / &nbsp; Room 402<br>23:05 &nbsp; · &nbsp; 42 pages</span>
        <span class="ml-pageTab">← &nbsp; p. 14</span>
      </button>`}
    </div>
    ${l.marked?form('Which source could explain the repeat?','request',['Intake register & reel 17','Julian’s previous review','Maya’s prior error reports'],'Request record'):''}
  </div>`
  if(!l.unfolded){
    const el=$(c,'.ml-front')
    pull(c,el,'clientX',-el.clientWidth,()=>{l.unfolded=true;remount(c)})
    guide(c,'fold','.ml-pageTab','Printer proof','Pull the tab to the left or tap the cover to open page 14.')
    return
  }
  if(l.marked){
    choose(c,'request')
    guide(c,'request','.ml-choices','An error or a deliberate repeat?','Select one source that could test how it happened. Send your request.')
    return
  }
  let first=null
  const note=$(c,'.ml-margin')
  every(c,'[data-row]',b=>b.onclick=()=>{
    c.sfx('pin')
    if(!first){
      first=b
      b.setAttribute('aria-pressed','true')
      note.textContent='Now mark the matching row.'
      return
    }
    if(first!==b && [first,b].every(x=>entries[x.dataset.row][1]==='17')){
      c.sfx('found')
      l.marked=true
      remount(c)
      return
    }
    if(first!==b)c.sfx('wrong')
    first.setAttribute('aria-pressed','false')
    note.textContent=first===b?'Mark both matching rows.':'Different reels. Compare both number and duration.'
    first=null
  })
  guide(c,'proof','.ml-table','Mark the duplicate','Tap two rows with the same reel number and interview length.')
}

const events={
  23:'Local console • MONOGRAPH erased',
  30:'Corridor router • outage began'
}
function terminal(c,l,host){
  const tuned=l.tuned??=[], ready=tuned.includes(23)&&tuned.includes(30)
  const minute=l.minute??20
  const keypad=[20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35]
  host.innerHTML=`<div class="ml-split ml-watchscene">
    <div class="ml-logbook ml-paper">
      <small>Room 402 &nbsp; / &nbsp; Shift log</small>
      <h2>Night events</h2>
      <div class="ml-entry"><b>21:00</b><p>Network cable out. Terminal offline until 06:31.</p></div>
      ${[23,30].map(n=>`<div class="ml-entry ${tuned.includes(n)?'':'ml-blank'}"><b>23:${n}</b><p>${tuned.includes(n)?events[n]:'Awaiting sync'}</p></div>`).join('')}
      ${ready?'':`<div class="ml-dial">
        <label for="ml-time">Slide to a logged minute or use the watch.</label>
        <div class="ml-scale">${keypad.map(n=>`<span class="${events[n]?'ml-event':''}">${[20,23,30,35].includes(n)?n:''}</span>`).join('')}</div>
        <input id="ml-time" class="ml-range" type="range" aria-label="Log minute" min="20" max="35" value="${minute}">
      </div>
      <p aria-live="polite" class="ml-readout"></p>
      <button class="ml-store" disabled>Sync minute</button>`}
    </div>
    ${ready?form('What happened to the folder?','log',questions.terminal.options,'File sequence'):`<div class="ml-instrument">
      <div class="ml-watch">
        ${atlas('terminal')}
        <button class="ml-lcd" aria-label="Turn the watch over">23:<output>${minute}</output></button>
        <div class="ml-keys">${keypad.map(n=>`<button aria-label="Set to 23:${n}" data-minute="${n}">${n}</button>`).join('')}</div>
        <button class="ml-inscription" aria-label="Return to watch face">
          <span>ROOM 402<br>LOG SYNC<br>––––<br>HOUR 23<br>20 → 35</span>
          ${ic('swap')}
        </button>
      </div>
    </div>`}
  </div>`
  if(ready){
    guide(c,'log','.ml-choices','Check the order','Compare the logged times and network status. Select and file the account they support.')
    choose(c,'log')
    return
  }
  const range=$(c,'.ml-range'), store=$(c,'.ml-store'), readout=$(c,'.ml-readout')
  let value
  function tune(n){
    if(value===n)return
    if(value)c.sfx('tick')
    value=n;range.value=String(n)
    $(c,'.ml-lcd output').textContent=n
    every(c,'[data-minute]',b=>b.setAttribute('aria-pressed',String(+b.dataset.minute===n)))
    range.setAttribute('aria-valuetext',`23:${n} ${events[n]||'no data'}`)
    readout.textContent=`23:${n}   ${events[n]||'No entry recorded'}`
    store.disabled=!events[n]||tuned.includes(n)
    store.textContent=tuned.includes(n)?'In log':`Sync 23:${n}`
    if(!store.disabled)guide(c,'store','.ml-store','Entry found','Sync the entry to copy its time and description into the log.')
  }
  range.oninput=()=>tune(+range.value)
  every(c,'[data-minute]',b=>b.onclick=()=>tune(+b.dataset.minute))
  every(c,'.ml-lcd,.ml-inscription',b=>b.onclick=()=>{
    c.sfx('switch')
    const flipped=$(c,'.ml-watch').classList.toggle('ml-turned')
    $(c,'.ml-inscription').inert=!flipped
    $(c,'.ml-keys').inert=$(c,'.ml-lcd').inert=flipped
  })
  $(c,'.ml-inscription').inert=true
  store.onclick=()=>{
    if(!events[value] || tuned.includes(value))return
    c.sfx('switch')
    l.minute=value;tuned.push(value);remount(c)
  }
  tune(minute)
  guide(c,'sync'+tuned.length,'.ml-range','Recover the log',`Set the watch to ${[23,30].filter(n=>!tuned.includes(n)).map(n=>'23:'+n).join(' and ')}. Sync each entry. You can also press the minute on the watch.`)
}


function exposure(far){
  return `<figure class="ml-print ml-paper ${far?'ml-far':'ml-near'}">
    <div class="ml-negative">
      <div class="ml-device">
        <img src="./assets/mbd/drive.svg" draggable="false" alt="${far?'Small light case at an angle':'Large dark case straight on'}, with a clipped upper right corner and two rivets">
        <svg viewBox="0 0 360 214" aria-hidden="true">
          <path class="ml-fit" d="M290 2H309L358 45V70M24 22H291" stroke-dasharray="8 5"/>
          <circle class="ml-fit" cx="24" cy="22" r="15"/><circle class="ml-fit" cx="291" cy="22" r="15"/>
          <path class="ml-measure" d="M1 208V241M359 208V241M1 230H359M14 219L1 230L14 241M346 219L359 230L346 241"/>
          <path class="ml-colour" d="M75 90V65h44M119 144H75v-25M241 144h44v-25M241 65h44v25"/>
        </svg>
      </div>
    </div>
    <figcaption>${far?'02 / Safe &nbsp; · &nbsp; 22:48':'01 / ML-17 &nbsp; · &nbsp; Intake'}</figcaption>
    ${far?'<button class="ml-photoPull" aria-label="Drag right to align the far drive, or tap to toggle alignment"></button>':''}
  </figure>`
}
function drawer(c,l,host){
  if(!l.opened){
    host.innerHTML=`<div class="ml-packet">
      <div class="ml-envelope ml-paper"><small>St. Jude’s &nbsp; / &nbsp; Media inventory</small>
      <h2>Backup drive</h2><div class="ml-photoFaces">${contact('A')}${contact('B')}</div>
      <div class="ml-envelopeFoot">22:48 &nbsp; E. Vance<br>Safe deposit &nbsp; / &nbsp; 2 prints</div>
      </div>
      <button class="ml-handle" aria-label="Remove paper clip">${steel}</button>
      <p>Pull the clip up to take out the prints.</p>
    </div>`
    pull(c,$(c,'.ml-handle'),'clientY',-115,()=>{l.opened=true;remount(c)})
    guide(c,'clip','.ml-handle','Inventory photographs','Pull the clip upwards or tap it to examine the photographs.')
    return
  }
  host.innerHTML=`<div class="ml-split ml-compare">
    <div class="ml-lightbox">
      ${exposure(false)}${exposure(true)}
      <div class="ml-alignbar"><input class="ml-rectify" aria-label="Correct distance and angle" type="range" min="0" max="100" value="${l.aligned?100:0}">
      <button class="ml-align">${ic('focus')} Align</button></div>
    </div>
    <div>
      <div class="ml-detail ml-paper">
        <small>Safe deposit &nbsp; / &nbsp; E. Vance</small>
        <p>Sole offline backup. The safe is empty now. Which details can we use to find the drive?</p>
        <span class="ml-methodNote" aria-live="polite"></span>
      </div>
      ${form('What would you compare?','method',questions.drawer.options,'File comparison')}
    </div>
  </div>`
  const slider=$(c,'.ml-rectify'), btn=$(c,'.ml-align'), field=$(c,'.ml-lightbox')
  const formEl=$(c,'.ml-form'), detail=$(c,'.ml-methodNote')
  let selected
  function compare(pick){
    selected=pick
    field.dataset.analysis=pick
    detail.textContent=[
      'Measured width on each original print · 93 mm / 53 mm',
      'Surface in each original print · dark grey / light grey',
      'Notch at upper right. The rivets line up.'
    ][pick]
  }
  function adjust(amount){
    const t=amount/100
    slider.value=amount
    const device=$(c,'.ml-far .ml-device')
    device.style.transform=`scale(${.63+.37*t}) rotate(${-12*(1-t)}deg) skewX(${-14*(1-t)}deg) scaleX(${.905+.095*t})`
    btn.innerHTML=ic('focus')+(t===1?' Original':' Align')
    btn.setAttribute('aria-pressed',String(t===1))
    if(t===1 && !l.aligned){
      l.aligned=true
      c.sfx('found')
      c.save()
      guide(c,'compare','.ml-choices','Test the comparison','Try each method to see what changes. File the one you would rely on.')
    }
    formEl.hidden=!l.aligned
    if(selected==null)detail.textContent=l.aligned?'Tap the lower photo to switch views.':'Drag the lower photo right to correct the angle.'
  }
  const image=$(c,'.ml-photoPull')
  let origin=null,moved=false
  image.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    moved=false
    origin={x:e.clientX,amount:+slider.value}
    image.setPointerCapture(e.pointerId)
  }
  image.onpointermove=e=>{
    if(!origin || !e.isPrimary)return
    const dx=e.clientX-origin.x
    if(!moved && Math.abs(dx)<6)return
    moved=true
    adjust(clamp(Math.round(origin.amount+dx*265/image.clientWidth),0,100))
  }
  image.onpointercancel=()=>{origin=null}
  image.onpointerup=()=>{
    if(moved && +slider.value>84)adjust(100)
    origin=null
  }
  image.onclick=e=>{if(!moved || !e.detail)btn.onclick()}
  slider.oninput=()=>adjust(+slider.value)
  btn.onclick=()=>{c.sfx('shutter');adjust(+slider.value===100?0:100)}
  adjust(l.aligned?100:0)
  choose(c,'method',compare)
  if(!l.aligned)guide(c,'align','.ml-alignbar','Check the two prints','Drag the slider fully right or tap Align to correct for angle and distance.')
  else guide(c,'compare','.ml-choices','Test the comparison','Try each method. File the one you would rely on.')
}

const samples=[
  ['X','Hallway','High, high … low'],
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
  const notes=pattern.map(([t,h])=>{
    const start=t*260+12,y=h?17:53
    const d=Array.from({length:140},(_,i)=>{
      const amp=Math.sin(i*(h?1.05:.42))*14*Math.exp(-i/54)
      return `${i?'L':'M'} ${(start+i*(h?.27:.45)).toFixed(1)} ${(y+amp).toFixed(1)}`
    }).join('')
    return `<path d="${d}"/>`
  })
  return `<svg viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true"><path opacity=".32" d="M0 17H360M0 53H360" stroke-dasharray="3 4"/>${notes.join('')}</svg>`
}
function safe(c,l,host){
  const played=l.played??=[]
  let selected=l.selected??'', captions=c.prefs.caption || !c.prefs.sound, unavailable=false
  host.innerHTML=`<div class="ml-split ml-listen">
    <div class="ml-reel">
      <button class="ml-cassette" aria-label="Flip the cassette to inspect the other side" aria-pressed="false">
        ${['A &nbsp; / &nbsp; Hallway · 23:26','B &nbsp; / &nbsp; Reference library'].map((s,i)=>`<span class="ml-side ml-side${i}">${atlas('safe')}${tag(s)}<i></i><i></i></span>`).join('')}
      </button>
      <button class="ml-flip">${ic('swap')} Turn tape</button>
      <div class="ml-register ml-paper">
        <small>Safe register &nbsp; / &nbsp; 23:26</small>
        <h2>Shared code accepted</h2>
        <p>Something carried through the wall. Play all four clips. Select the reference that matches the hallway.</p>
      </div>
    </div>
    <div class="ml-deck">
      <div class="ml-channels">
        ${['Hallway','Reference'].map(name=>`<div class="ml-channel">
          <div><b>${name}</b><span></span></div>
          <div class="ml-wave"><span>HI<br>LO</span><div></div></div>
        </div>`).join('')}
      </div>
      <div class="ml-playBar">${samples.map(([id,name])=>`<button class="ml-clip" data-clip="${id}" aria-pressed="false" aria-label="Play ${name}">${ic('play')}<span>${name}</span><i>${ic('check')}</i></button>`).join('')}</div>
      <div class="ml-audioFoot">
        <button class="ml-cue" aria-pressed="${captions}"></button>
        <button class="ml-submit" disabled>Match sound ${ic('next')}</button>
      </div>
    </div>
  </div>`
  const submit=$(c,'.ml-submit'), cue=$(c,'.ml-cue'), cassette=$(c,'.ml-cassette')
  const channels=c.root.querySelectorAll('.ml-channel')
  function update(playing){
    cue.textContent=captions?'Hide cues':'Show cues'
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
  let back=false
  function flip(to){
    back=to
    cassette.setAttribute('aria-pressed',String(back))
  }
  $(c,'.ml-flip').onclick=cassette.onclick=()=>{c.sfx('tape');flip(!back)}
  cue.onclick=()=>{captions=!captions;update()}
  every(c,'.ml-clip',b=>b.onclick=()=>{
    const id=b.dataset.clip
    if(c.prefs.sound && !unavailable && c.sample(id)===false){
      captions=true;unavailable=true;c.toast('Audio unavailable. Compare the sound tracks instead.')
    }
    if(!played.includes(id))played.push(id)
    if(id!=='X')selected=l.selected=id
    c.save()
    update(id)
    if(cassette.setAttribute)flip(id!=='X')
    if(cassette.animate && !still(c)){
      cassette.querySelectorAll('i').forEach(reel=>reel.animate({transform:['rotate(0)','rotate(245deg)']},1300))
    }
    if(played.length===1)guide(c,'refs','.ml-playBar','Compare pitch and timing','Play the other clips. The upper track shows high notes and the lower track shows low ones.')
  })
  submit.onclick=()=>file(c,Number(selected))
  if(!played.length)guide(c,'audio','[data-clip="X"]','Listen to the corridor',c.prefs.sound?'Play the hallway clip. Listen for pitch and timing, or read the two tracks.':'Sound is off. Play the clip to see its rhythm and pitch, or enable audio in the menu.')
  else guide(c,'refs','.ml-playBar','Compare pitch and timing','Play each clip. Select the reference with the same sequence as the corridor.')
}

// Reuse the same physical objects in the field notebook and lesson screen.
// An enclosing frame determines size. No new bitmaps or offscreen canvas.
export function labArt(id){
  if(!leads.includes(id))return ''
  const prop=(key,markup,dimensions)=>{
    const [, ,w,h]=frames[key]||[0,0,360,214]
    return `<span class="ml-obj-${key} ml-picture" style="aspect-ratio:${w}/${h};${dimensions}">
      <span class="ml-obj">${markup}</span>
    </span>`
  }
  const scene={
    print:()=>prop('print',props.find(p=>p.key==='print').draw(),'width:min(107cqw,126cqh);rotate:-11deg'),
    terminal:()=>prop('book',props.find(p=>p.key==='book').draw(),'width:min(92cqw,86cqh);rotate:7deg')+
      prop('terminal',atlas('terminal')+`<span class="ml-lcd">23:23</span>`,'width:min(42cqw,48cqh);rotate:-8deg;left:43%'),
    drawer:()=>prop('drawer',`<img src="./assets/mbd/drive.svg" alt="" draggable="false">`,'width:min(79cqw,116cqh);rotate:-13deg'),
    safe:()=>prop('safe',props.find(p=>p.key==='safe').draw(),'width:min(88cqw,136cqh);rotate:13deg')
  }
  return `<span aria-hidden="true" class="ml-still">${scene[id]()}</span>`
}

