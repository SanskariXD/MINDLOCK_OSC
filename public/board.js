import { questions, order } from './case.js'
import { ic, pad } from './ui.js'

// The first submission counts. Players can keep handling the exhibits until the
// reconstruction works. In-progress work lives independently of the score.
export function mount(c) {
  const b = c.s.extras.board ??= { first: {} }
  const root = c.root
  const one = (selector) => root.querySelector(selector)
  const all = (selector) => Array.from(root.querySelectorAll(selector))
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
  chapter[page]({c, b, one, all, submit, say})
}

const motion = c => !c.prefs.still && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
const message = (t='') => `<p class="mbd-message" role="status">${t}</p>`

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
    if (ev.detail===0) return // keyboard activation or a drag callback
    if (suppress) {
      ev.stopImmediatePropagation()
      ev.preventDefault()
    }
    suppress = false
  }, true)
}

// This board uses the paper, clock, lamp and map from the reference set.
// The numbered evidence is a collection of loose prints above that background.
const clues = [
  ['Console log', 'Local erase', '23:23', 'The monograph folder was erased at the workstation.', 'log', 16, 20, -7],
  ['Network log', 'Cable out', '21:00', 'The workstation stayed offline until morning.', 'wire', 76, 81, -6],
  ['Inventory', 'SSD sealed', '22:48', 'E. Vance sealed the only backup in the safe.', 'ssd', 40, 15, 5],
  ['Code register', 'Safe opened', '23:26', 'Someone used the shared code. The cradle is empty.', 'safe', 20, 80, 8],
  ['Proof · p. 14', 'Double entry', '23:05', 'One interview appears under two participant numbers.', 'print', 86, 42, 7],
  ['Vance’s letter', 'Review due', '09:00', 'Explain the duplicate by morning or risk losing the fellowship.', 'vance', 13, 49, -3],
  ['Gate receipt', 'Pass returned', '19:02', 'Maya handed her pass back to the guard.', 'maya', 48, 83, -4],
  ['Camera 04', 'Trolley', '23:14', 'A trolley appears beside the glass in frame two.', 'camera', 66, 16, -9]
]
const props = {
  log:'<kbd>402 / ADMIN<br>DELETE<br>MONOGRAPH_1<br>LOCAL / 0</kbd>',
  wire:'<kbd>LINK ↓ 21:00<br>0 Kb/s<br>NO CARRIER</kbd>',
  print:'<kbd>022   17   11:34<br>023   17   11:34<br>024   18   04:23</kbd>',
  safe:'<kbd>23:26   #07<br>ACCESS OK<br>SHARED</kbd>'
}
const art = name => `<span class="mbd-art mbd-${name}" aria-hidden="true">${['maya','vance','julian'].includes(name)?`<span class="cast-${name}"></span>`:props[name]||''}</span>`
const cap = (label,title,caption) => `<header class="mbd-cap"><small>${label}</small><h1>${title}</h1>${message(caption)}</header>`
const action = (title, inactive = false) => `<button class="mbd-confirm" ${inactive?'disabled':''}><span>${title}</span> ${ic('next')}</button>`
const bound = (x,min,max) => Math.min(max, Math.max(min,x))
const center = node => {
  const {x,y,width,height}=node.getBoundingClientRect()
  return [x+width/2,y+height/2]
}

// Simulate a length of string using a constrained Verlet chain. Every red
// thread has two fixed ends. The free end follows the hand while unspooling.
function cords(c, svg, heads) {
  const count = 15, ns='http://www.w3.org/2000/svg'
  let lines=[], frame, ticks=0
  function draw() {
    const {left,top} = svg.getBoundingClientRect()
    const position = a => {
      const [x,y] = typeof a==='number'?center(heads[a]):a
      return {x:x-left,y:y-top}
    }
    for (const line of lines) {
      const a=position(line.a), b=position(line.b)
      const length = Math.hypot(b.x-a.x,b.y-a.y)
      const step=(length+1.4)/count
      const pts=line.pts??=Array.from({length:count+1},(_,i)=>{
        const t=i/count, x=a.x*(1-t)+b.x*t, y=a.y*(1-t)+b.y*t+Math.sin(Math.PI*t)*5
        return {x,y,px:x,py:y-.65}
      })
      pts[0]=a
      pts[count]=b
      for (let i=1;i<count;i++){
        const p=pts[i], {x,y}=p
        p.x+=(x-p.px)*.84
        p.y+=(y-p.py)*.84+.22
        p.px=x
        p.py=y
      }
      for (let pass=0;pass<12;pass++){
        for (let i=0;i<count;i++){
          const p=pts[i], q=pts[i+1], x=q.x-p.x, y=q.y-p.y
          const force=(1-step/(Math.hypot(x,y)||1))*(i===0||i===count-1?1:.5)
          if (i) { p.x+=x*force; p.y+=y*force }
          if (i+1<count) { q.x-=x*force; q.y-=y*force }
        }
      }
      line.path.setAttribute('d',motion(c)?'M'+pts.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join('L'):`M${a.x} ${a.y}L${b.x} ${b.y}`)
    }
    if (--ticks>0 && lines.length && motion(c)) frame=requestAnimationFrame(draw)
  }
  function wake() {
    cancelAnimationFrame(frame)
    ticks=45
    draw()
  }
  const measure=new ResizeObserver(()=>{lines.forEach(l=>l.pts=null);wake()})
  measure.observe(svg)
  c.signal.addEventListener('abort',()=>{ measure.disconnect();cancelAnimationFrame(frame) },{once:true})
  return (pairs,hand) => {
    const links=hand ? [...pairs,hand] : pairs
    while (lines.length>links.length) lines.pop().path.remove()
    links.forEach(([a,b],i)=>{
      if (!lines[i]) {
        const path=document.createElementNS(ns,'path')
        svg.append(path)
        lines[i]={path}
      }
      const l=lines[i]
      if (a!==l.a) l.pts=null
      l.a=a
      l.b=b
      l.path.classList.toggle('mbd-loose',i>=pairs.length)
    })
    wake()
  }
}

function wireRoom({c,b,one,all,say,submit}) {
  const turn=[0,1,2].find(i=>!c.answered('link'+i))
  if (turn==null) return c.go('order')
  const id='link'+turn
  const done = [[0,1],[2,3],[4,5]].slice(0,turn)
  const initial=clues.map(item=>item.slice(5,7))
  b.tacks=initial.map(([x,y],i)=>[
    bound(Number(b.tacks?.[i]?.[0])||x,12.5,87.5),
    bound(Number(b.tacks?.[i]?.[1])||y,13,87)
  ])
  let picked=[], held=false, high=2
  const intro='Run thread between two records. Drag a print to move it.'
  const place=(i)=>`left:${b.tacks[i][0]}%;top:${b.tacks[i][1]}%;--tilt:${clues[i][7]}deg`
  c.root.innerHTML=`<section class="mbd mbd-room">
    <div class="mbd-copy">${cap('Deduction  /  '+pad(turn+1)+' of 03',questions[id].title,intro)}
      <div class="mbd-test">${action('Test link',true)}<button class="mbd-reset" aria-label="Reset print positions" title="Reset print positions">${ic('reset')}</button></div>
    </div>
    <div class="mbd-wall">
      <div class="mbd-board" role="group" aria-label="Pinboard. Choose two prints, drag thread or use arrow keys to reposition.">
        ${clues.map(([label,title,time,detail,type],i)=>`
          <button data-clue="${i}" class="mbd-printout" style="${place(i)}" aria-label="${label}, ${time}. ${detail}" aria-pressed="false">
            <span class="mbd-tack"></span>${art(type)}
            <span class="mbd-tag"><time>${time}</time><b>${title}</b></span>
          </button>`).join('')}
        <svg class="mbd-threads" aria-hidden="true"></svg>
      </div>
      <button class="mbd-lamp" title="Toggle desk lamp" aria-label="Desk lamp" aria-pressed="true"></button>
      <button class="mbd-file" title="Open case notes" aria-label="Open case notes"></button>
    </div>
  </section>`
  const table=one('.mbd-board'), nodes=all('[data-clue]'), test=one('.mbd-confirm')
  const wire=cords(c,one('.mbd-threads'),all('.mbd-tack'))
  const redraw=hand=>wire(done,hand||picked.length===2&&picked)
  const examine=i=>say(clues[i][0]+' · '+clues[i][3])
  function describe(){
    if (picked.length===2) say(picked.map(i=>clues[i][0]).join('  +  ')+'. Does the evidence fit?')
    else if (picked.length===1) examine(picked[0])
    else say(intro)
  }
  function choose(values){
    picked=values
    nodes.forEach((el,i)=>el.setAttribute('aria-pressed',String(picked.includes(i))))
    test.disabled=picked.length!==2
    describe()
    redraw()
    if (!test.disabled) c.guide('mbd-test','.mbd-confirm','Test your link','The first test counts. Swap either print if this pair leaves a gap.')
  }
  function placeAt(i,x,y) {
    const p=nodes[i]
    b.tacks[i]=[bound(x,12.5,87.5),bound(y,13,87)]
    p.style.left=b.tacks[i][0]+'%'
    p.style.top=b.tacks[i][1]+'%'
    p.style.zIndex=++high
    redraw()
  }
  nodes.forEach((el,i)=>{
    let start
    el.onmouseenter=el.onfocus=()=>{if (!held) examine(i)}
    el.onmouseleave=el.onblur=()=>{if (!held) describe()}
    el.onclick=()=>{
      c.sfx('pin')
      choose(picked.includes(i)?picked.filter(n=>n!==i):[...picked.slice(0,1),i])
    }
    el.onkeydown=ev=>{
      const delta={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[ev.key]
      if (!delta) return
      ev.preventDefault()
      placeAt(i,...b.tacks[i].map((v,j)=>v+delta[j]))
      c.save()
    }
    el.addEventListener('pointerdown',ev=>{
      if (ev.isPrimary) start={ from:b.tacks[i], rect:table.getBoundingClientRect(), pin:!!ev.target.closest('.mbd-tack') }
    })
    function drop(ev){
      held=false
      el.classList.remove('mbd-moving')
      const target=ev && document.elementsFromPoint(ev.clientX,ev.clientY).find(node=>node!==el && nodes.includes(node))
      if (target || !ev) placeAt(i,...start.from)
      if (target) choose([i,nodes.indexOf(target)])
      else if (start.pin && ev) choose([i])
      else {describe();redraw()}
      c.sfx('pin')
      c.save()
    }
    draggable(el,{
      start:()=>{
        held=true
        c.sfx('paper')
        if (!start.pin) el.classList.add('mbd-moving')
      },
      move:(ev,dx,dy)=>{
        if (!start.pin) placeAt(i,start.from[0]+100*dx/start.rect.width,start.from[1]+100*dy/start.rect.height)
        else redraw([i,[ev.clientX,ev.clientY]])
      },
      end:drop, cancel:()=>drop()
    })
  })
  // While aiming with a mouse, let the loose end follow the hand. A second
  // tap anchors it the same way on touch screens and keyboards.
  table.onpointermove=ev=>{
    if (held || ev.buttons || picked.length!==1 || ev.pointerType!=='mouse' || !motion(c)) return
    const over=nodes.indexOf(ev.target.closest('[data-clue]'))
    if (over===picked[0]) redraw()
    else redraw([picked[0],over===-1?[ev.clientX,ev.clientY]:over])
  }
  table.onpointerleave=()=>{ if (!held && picked.length===1) redraw() }
  one('.mbd-lamp').onclick=ev=>{
    b.lightsOff=!b.lightsOff
    c.sfx('switch')
    one('.mbd-wall').classList.toggle('mbd-night',b.lightsOff)
    ev.currentTarget.setAttribute('aria-pressed',String(!b.lightsOff))
    c.save()
  }
  one('.mbd-wall').classList.toggle('mbd-night',!!b.lightsOff)
  one('.mbd-lamp').setAttribute('aria-pressed',String(!b.lightsOff))
  one('.mbd-file').onclick=()=>c.journal()
  one('.mbd-reset').onclick=()=>{
    initial.forEach(([x,y],i)=>placeAt(i,x,y))
    choose([])
    c.sfx('slide')
    c.save()
  }
  test.onclick=()=>{
    const correct=picked.includes(turn*2)&&picked.includes(turn*2+1)
    submit(id,correct?0:1,picked.map(i=>clues[i][0]).join(' + '),turn===2?'order':'links',()=>{
      choose([])
      say(['The location of a command and the connection at that moment both matter.','Find the record of the deposit and the record of access afterwards.','What went wrong with the proof, and what would happen at review?'][turn],true)
    })
  }
  redraw()
  c.guide('mbd-pin','[data-clue="0"]','Pull a thread','Tap two prints or pull a red tack onto another record. Drag the paper itself to rearrange the board.')
  c.hint(['Read the console entry and check whether the machine could receive commands.','Who put the backup away? When could someone have retrieved it?','Consider the repeated interview and the terms of the review.'][turn])
}

const stills=['ssd','print','camera','log','safe','julian']
function ledger({c,b,one,all,say,submit}){
  const reel=b.reel??=[3,5,2,0,4,1]
  let from=-1
  const directions='Swap frames into time order, earliest first. Drag a frame or tap two.'
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-chronology">
    <div class="mbd-copy">${cap('Contact sheet  /  402','Rebuild the night',b.light?directions:'Switch on the light table to read the exposures.')}${action('Splice sequence',!b.light)}</div>
    <div class="mbd-rig">
      <div class="mbd-holder"><div class="mbd-reel">${reel.map((_,i)=>`<button class="mbd-frame" data-cell="${i}"></button>`).join('')}</div></div>
      <div class="mbd-controls"><span>402–B   /   35 mm</span><button class="mbd-toggle" aria-pressed="false"><span></span> Light table</button></div>
    </div></section>`
  const frames=all('.mbd-frame')
  function refresh(){
    one('.mbd-toggle').setAttribute('aria-pressed',String(!!b.light))
    one('.mbd-holder').classList.toggle('mbd-light',!!b.light)
    one('.mbd-confirm').disabled=!b.light
    frames.forEach((el,i)=>{
      const n=reel[i], [time,title]=order[n]
      el.setAttribute('aria-pressed',String(from===i))
      el.setAttribute('aria-label',`Position ${i+1}, ${title} ${b.light?time:''}`)
      el.disabled=!b.light
      el.innerHTML=`<span class="mbd-no">${pad(i+1)}</span>${art(stills[n])}<time>${time}</time><b>${title}</b>`
    })
  }
  function exchange(i,j){
    const first=frames[i], last=frames[j]
    const a=center(first), z=center(last)
    const current=reel[i]
    reel[i]=reel[j]
    reel[j]=current
    c.save()
    from=-1
    c.sfx('shutter')
    refresh()
    if (motion(c)) [first,last].forEach((el,k)=>{
      const sign=k===0?1:-1
      el.animate([{transform:`translate(${sign*(z[0]-a[0])}px,${sign*(z[1]-a[1])}px) rotate(3deg)`},{transform:'none'}],{duration:320,easing:'cubic-bezier(.15,.66,.18,1)'})
    })
    say('Frame '+pad(j+1)+' · '+order[current][1]+' at '+order[current][0]+'.')
  }
  frames.forEach((el,i)=>{
    el.onclick=()=>{
      if (from!==-1 && from!==i) return exchange(from,i)
      from=from===i?-1:i
      c.sfx('paper')
      say(from===-1?directions:'Now choose the frame that belongs here.')
      refresh()
    }
    function drop(ev){
      const target=ev && document.elementsFromPoint(ev.clientX,ev.clientY).find(node=>node!==el&&frames.includes(node))
      el.classList.remove('mbd-floating')
      el.style.transform=''
      if (target) exchange(i,frames.indexOf(target))
      else {from=-1;refresh()}
    }
    draggable(el,{start:()=>{el.classList.add('mbd-floating');c.sfx('paper')},
      move:(_,x,y)=>{el.style.transform=`translate(${x}px,${y}px) rotate(-4deg)`},
      end:drop,cancel:()=>drop()})
  })
  one('.mbd-toggle').onclick=()=>{
    b.light=!b.light
    from=-1
    c.save()
    c.sfx('switch')
    refresh()
    say(b.light?directions:'Switch on the light table to read the exposures.')
    if (b.light) c.guide('mbd-frame','[data-cell="0"]','Exchange frames','Read the times. The top row plays first, from left to right. Tap any two frames to swap them.')
  }
  one('.mbd-confirm').onclick=()=>{
    const wrong=reel.findIndex((n,i)=>i && n<reel[i-1])
    submit('order',wrong===-1?0:1,reel.map(n=>order[n][0]).join(' → '),'counter',()=>{
      say('The clock runs backwards between frames '+pad(wrong)+' and '+pad(wrong+1)+'. Try another splice.',true)
    })
  }
  refresh()
  if (!b.light) c.guide('mbd-table','.mbd-toggle','Backlight the film','Flip this switch to see the time printed on each frame.')
  c.hint('The backup was sealed before the proof printed. Entry and exit by the same card bracket the erase and safe opening.')
}

const records=[
  ['Gate book', '19:02','Maya hands her pass to the guard.'],
  ['Workstation', '21:00','The cable stays out until morning.'],
  ['Interview','LATER','Maya sounds certain the envelope was red.'],
  ['Activity log','23:23','The erase precedes the 23:30 corridor outage.']
]
const stroke=`<svg aria-hidden="true" viewBox="0 0 300 60" preserveAspectRatio="none"><path pathLength="1" d="M260 8C180 -3 4 4 4 33S247 63 287 39S203 -1 117 6"/></svg>`
function objection({c,one,all,say,submit}){
  let marked=[]
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-counter">
    <div class="mbd-copy">${cap('Rival account  /  02','Try to break it','Circle two facts that weaken the theory on the file.')}${action('File objection',true)}</div>
    <div class="mbd-open">
      <div class="mbd-report">
        <span class="mbd-clip"></span>
        <div class="mbd-proposal">${art('maya')}<small>THEORY   /   M. LIN</small>
        <blockquote>“Maya erased the folder from home during the outage.”</blockquote></div>
        ${records.map(([title,time,body],i)=>`<button aria-pressed="false" data-fact="${i}"><span><b>${time}</b> ${title}</span><span>${body}</span>${stroke}</button>`).join('')}
        <div class="mbd-imprint">REVIEW   /   FILE 402</div>
      </div>
    </div></section>`
  const rows=all('[data-fact]'), file=one('.mbd-confirm')
  rows.forEach((el,i)=>{
    el.onclick=()=>{
      marked=marked.includes(i)?marked.filter(n=>n!==i):[...marked.slice(-1),i]
      c.sfx('paper')
      rows.forEach((row,n)=>row.setAttribute('aria-pressed',String(marked.includes(n))))
      file.disabled=marked.length!==2
      say(file.disabled?'Circle two facts that weaken the theory on the file.':'Compare the route and the timing before you file.')
    }
    draggable(el,{
      move:(_,dx,dy)=>{
        const k=(Math.abs(dx)+Math.abs(dy))/el.clientWidth
        el.style.setProperty('--mark',bound(1-k*2,0,1))
      },
      end:()=>{el.style.removeProperty('--mark');el.click()},
      cancel:()=>el.style.removeProperty('--mark')
    })
  })
  file.onclick=()=>{
    const pick=marked.includes(0)?0:marked.includes(2)?2:1
    submit('counter',pick,marked.map(i=>records[i][0]).join(' + '),'recover',()=>{
      say((pick===0?'Leaving the building fits a claim about acting from home.':'Confidence about an envelope tells us little about a command.')+' Check the connection and the clock.',true)
    })
  }
  c.guide('mbd-pen','[data-fact="0"]','Cross-check the account','Tap or draw across a line to circle it. Pick two findings that contradict the claim. Tap again to erase.')
  c.hint('Could a command have reached that computer from home? Had the outage begun when the folder vanished?')
}

// Inspect each location before choosing where to send the facilities team.
// The machine face, latch, rack, interior and drive are independent props.
const places = [
  ['Printer tray','P–2','Print queue','The 42-page proof ran at 23:05. The morning run is queued.','printer'],
  ['Archive drawer','A–7','Check-out slip','The archive staff return index cards to these drawers each morning.','index'],
  ['Incubator','B–4','Ticket 884','16:30 · J. Mercer countersigned. Unplugged until Friday. Facilities holds the key.','cabinet']
]
const handle=`<span class="mbd-latch"></span>`
const caseFace=`<span class="mbd-face"><b>B-4</b>${handle}</span>`
function locate(ctx){
  const {c,b,one,say,submit}=ctx
  if (c.answered('recover')) return cabinet(ctx)
  b.unit??=0
  const prompt='Find a space Julian knew would stay unused. Lift the label on each unit.'
  c.root.innerHTML=`<section class="mbd mbd-locations">
    <div class="mbd-copy">${cap('Facilities  /  03','Where is the drive?',prompt)}${action('Request search',true)}</div>
    <div class="mbd-workbench">
      <div class="mbd-appliance"></div>
      <div class="mbd-crank"><button data-turn="-1" aria-label="Previous unit">${ic('back')}</button><span aria-live="polite"></span><button data-turn="1" aria-label="Next unit">${ic('next')}</button></div>
    </div></section>`
  const slot=one('.mbd-appliance'), file=one('.mbd-confirm')
  function station(){
    const [name,code,title,body,type]=places[b.unit]
    one('.mbd-crank span').textContent=`${pad(b.unit+1)} / 03   ${name}`
    slot.innerHTML=`<div class="mbd-shell">${type==='cabinet'?caseFace:`<img alt="" draggable="false" src="./assets/mbd/${type}.svg">`}</div>
      <button class="mbd-ticket" aria-label="Inspect ${name} record" aria-expanded="false">
       <small>${code} / ${title}</small><b>${body}</b><span>Lift label   ↑</span>
      </button>`
    const tag=one('.mbd-ticket')
    file.disabled=true
    say(prompt)
    function inspect(open){
      tag.setAttribute('aria-expanded',String(open))
      c.sfx('paper')
      file.disabled=!open
      say(open?'Would a drive be left here without anyone noticing?':'Lift the label to inspect the service record.')
      c.save()
    }
    tag.onpointerdown=e=>e.stopPropagation()
    tag.onclick=()=>inspect(tag.getAttribute('aria-expanded')==='false')
    draggable(tag,{
      move:(_,dx,dy)=>{
        const lift=bound(-dy/tag.offsetWidth,-.24,.32)
        tag.style.transform=`translate(${bound(dx,-20,20)}px,${-lift*tag.offsetWidth}px) rotate(${-4+lift*18}deg)`
      },
      end:(_,dx,dy)=>{tag.style.transform='';inspect(dy<0)},
      cancel:()=>{tag.style.transform=''}
    })
  }
  function scroll(n){
    b.unit=(b.unit+n+3)%3
    c.sfx('slide')
    c.save()
    station()
  }
  for(const el of ctx.all('[data-turn]')) el.onclick=()=>scroll(Number(el.dataset.turn))
  draggable(slot,{end:(_,dx)=>{if (Math.abs(dx)>38) scroll(dx>0?-1:1)}})
  station()
  file.onclick=()=>{
    submit('recover',b.unit,places[b.unit][0],'recover',()=>{
      say(questions.recover.pitfalls[b.unit]+' Find a unit signed out of service.',true)
    })
  }
  c.guide('mbd-ticket','.mbd-ticket','Lift the service label','Read the ticket, then use the two arrows below to inspect other units. Request a search when the location fits.')
  c.hint('The visitor knew one location would stay out of use. Check the signatures on the service tickets.')
}

function cabinet(ctx){
  const {c,b,one,say}=ctx
  if (b.lifted) return inspectDrive(ctx)
  c.root.innerHTML=`<section class="mbd mbd-locations">
    <div class="mbd-copy">${cap('Facilities  /  B–4','Inside the unit','Facilities released the lock. Pull the handle towards you.')}</div>
    <div class="mbd-workbench">
      <div class="mbd-housing">
        <button class="mbd-extract" aria-label="Take black drive" disabled></button>
        <button class="mbd-racks" aria-label="Slide the empty rack aside" disabled></button>
        <button class="mbd-door" aria-label="Open incubator door">${caseFace}</button>
      </div>
    </div></section>`
  const door=one('.mbd-door'), rack=one('.mbd-racks'), drive=one('.mbd-extract')
  function reveal(){
    door.classList.toggle('mbd-ajar',!!b.open)
    door.disabled=!!b.open
    rack.disabled=!b.open||b.aside
    rack.classList.toggle('mbd-aside',!!b.aside)
    drive.disabled=!b.aside
    if (!b.open) c.guide('mbd-door','.mbd-latch','Open B–4','Drag the handle left or tap it to swing the door open.')
    else if (!b.aside) {
      say('An empty rack sits on the bottom shelf. Look behind it.')
      c.guide('mbd-rack','.mbd-racks','Move the rack','Slide the empty rack out of the way or tap it.')
    } else {
      say('A black case. Look at the notch and the rivets.')
      c.guide('mbd-take','.mbd-extract','Retrieve the case','Pull it out or tap it to check both sides against the inventory.')
    }
    c.save()
  }
  function pull(el,act){
    el.onclick=act
    draggable(el,{move:(_,dx,dy)=>{
      if (el===door) el.style.transform=`rotateY(${bound(dx/el.offsetWidth*130,-95,3)}deg)`
      else el.style.transform=`translate(${bound(dx,-120,120)}px,${bound(dy,-50,90)}px)`
    },end:()=>{el.style.transform='';act()},cancel:()=>{el.style.transform=''}})
  }
  pull(door,()=>{b.open=true;c.sfx('lock');reveal()})
  pull(rack,()=>{b.aside=true;c.sfx('slide');reveal()})
  pull(drive,()=>{b.lifted=true;c.sfx('found');c.save();c.render()})
  reveal()
  c.hint('Behind the empty rack, look for a clipped corner and two rivets.')
}

function inspectDrive({c,b,one,say}){
  c.root.innerHTML=`<section class="mbd mbd-desk mbd-evidence">
    <div class="mbd-copy">${cap('Custody  /  B–4','Check the seal','Flip the drive and enter its inventory number on the transfer slip.')}${action('Seal evidence',!b.sealed)}</div>
    <div class="mbd-transfer">
      <div class="mbd-bag">
        <button aria-label="Flip black drive" class="mbd-drive" aria-pressed="false">
          <canvas id="mbd-model" aria-hidden="true"></canvas>
          <span class="mbd-front"></span><span class="mbd-back"><b>ML-17</b></span>
        </button>
        <div class="mbd-tamper">EVIDENCE   /   SEALED</div>
      </div>
      <form class="mbd-slip">
        <small>Institute   /   Transfer 01</small>
        <p>Recovered from B–4</p>
        <label>Inventory   ML–<input id="mbd-numbers" inputmode="numeric" pattern="[0-9]{2}" autocomplete="off" maxlength="2" placeholder="__" aria-label="Inventory number"></label>
        <strong>RECEIVED</strong>
      </form>
    </div></section>`
  const drive=one('.mbd-drive'), digits=one('#mbd-numbers'), file=one('.mbd-confirm')
  const canvas=one('#mbd-model')
  let turn=null
  canvas.hidden=true
  import('./model.js').then(({model})=>{
    if (c.signal.aborted) return
    canvas.hidden=false
    turn=model(canvas,c)||null
    if (turn) {
      turn(b.flipped?Math.PI:0)
      one('.mbd-front').hidden=one('.mbd-back').hidden=true
    } else canvas.hidden=true
  }).catch(()=>{
    // The fixed two-sided model remains operable when 3D is unavailable.
    turn=null
    canvas.hidden=true
  })
  function refresh(){
    drive.setAttribute('aria-pressed',String(!!b.flipped))
    drive.setAttribute('aria-label',b.flipped?'Inventory ML-17. Turn case over.':'Flip black drive')
    digits.disabled=drive.disabled=!!b.sealed
    if (b.sealed) {
      one('.mbd-transfer').classList.add('mbd-sealed')
      digits.value='17'
      say('The institute logged the transfer. Take your findings to the review panel.')
      file.firstElementChild.textContent='Go to review'
      file.disabled=false
    } else {
      digits.disabled=!b.flipped
      file.disabled=!b.flipped||digits.value.length!==2
    }
  }
  drive.onclick=()=>{
    b.flipped=!b.flipped
    turn?.(b.flipped?Math.PI:0)
    c.sfx('slide')
    c.save()
    refresh()
    if (b.flipped) c.guide('mbd-code','#mbd-numbers','Copy the two digits','Read the white label on the back. Match the serial before sealing the bag.')
  }
  draggable(drive,{
    move:(_,dx)=>{
      if (motion(c)) turn?.(Math.PI*(b.flipped?1:0)+bound(dx/drive.offsetWidth,-1,1)*Math.PI)
    },
    end:()=>drive.click(),
    cancel:()=>turn?.(b.flipped?Math.PI:0)
  })
  one('.mbd-slip').onsubmit=ev=>{ev.preventDefault();file.click()}
  digits.oninput=()=>{
    digits.value=digits.value.replace(/\D/g,'').slice(0,2)
    c.sfx('tick')
    refresh()
  }
  file.onclick=()=>{
    if (b.sealed) return c.go('verdict')
    if (digits.value!=='17'){
      c.sfx('wrong')
      say('The number differs from the label. Read the digits after ML and try again.',true)
      digits.select()
      return
    }
    b.sealed=true
    c.note('drive')
    c.sfx('lock')
    c.save()
    refresh()
  }
  refresh()
  if (!b.flipped) c.guide('mbd-flip','.mbd-drive','Turn over the drive','Tap or swipe across the case to reveal its inventory number.')
  c.hint('Two rivets, one notch. Compare the shell with the inventory photographs. The two-digit number is on the back.')
}
