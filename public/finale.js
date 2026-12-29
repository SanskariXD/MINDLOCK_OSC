import {finishedPair} from './witness.js'
import {questions as q,groups,points,score,maxScore,chapters,people} from './case.js'
import {ic,html,pad} from './ui.js'
import {model} from './model.js'
import {motes} from './motes.js'

const cast=['maya','julian','vance']
const label=(time,title,line)=>`<header><small>${time} &nbsp; / &nbsp; St. Jude’s</small><h1>${title}</h1><p>${line}</p></header>`
const head=k=>`<span class="rv-face cast-${k}"></span>`
export function mount(c){
 const show={verdict:theory,red:source,ethics:dispatch,end:ending,report:report}
 show[c.s.page](c)
}
// A tap files the same piece as a completed drag. Do not count a cancelled
// gesture as an answer or let the release click fire on the next object.
function moveTo(el,drop,accept,c){
 let start=null,block=false
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  el.setPointerCapture(e.pointerId)
  start=[e.clientX,e.clientY];block=false
 })
 el.onpointermove=e=>{
  if(!start)return
  let x=e.clientX-start[0],y=e.clientY-start[1]
  if(Math.hypot(x,y)>8)block=true
  if(block){
   el.classList.add('rv-lift')
   el.style.translate=x+'px '+y+'px'
   drop.classList.add('rv-wait')
  }
 }
 function release(){
  start=null;el.classList.remove('rv-lift');drop.classList.remove('rv-wait');el.style.translate=''
 }
 el.onpointercancel=release
 el.onpointerup=e=>{
  if(!start)return
  release()
  if(!block)return
  let b=drop.getBoundingClientRect()
  if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)accept()
  else c.toast('Drop it on the file, or tap to attach it.')
 }
 el.onclick=e=>{if(!block||!e.detail)accept();block=false}
}
function turntable(canvas,c){
 let spin=model(canvas,c),y=-.26,x=.26,down,moved=false
 if(!spin){canvas.classList.add('rv-fallback');return}
 spin(y,x)
 const surface=canvas.parentNode
 surface.onpointerdown=e=>{
  down=[e.clientX,e.clientY,y,x];moved=false
  surface.setPointerCapture(e.pointerId)
 }
 surface.onpointermove=e=>{
  if(!down)return
  let dx=(e.clientX-down[0])/surface.offsetWidth,dy=(e.clientY-down[1])/surface.offsetHeight
  if(Math.abs(dx)+Math.abs(dy)>.03)moved=true
  y=down[2]+dx*4.8;x=Math.max(-1.26,Math.min(1.26,down[3]+dy*2.2))
  spin(y,x)
 }
 surface.onpointerup=surface.onpointercancel=()=>{down=null}
 surface.onclick=e=>{
  if(moved&&e.detail)return
  y=Math.round(y/Math.PI)*Math.PI+Math.PI;x=.15;spin(y,x);c.sfx('slide')
 }
}
function theory(c){
 const {s,root}=c,a=s.extras.review??={}
 const evidence=[
  ['Access','23:14','Julian says he went back. His card was read at the lab door.'],
  ['Pressure','09:00','One interview was counted twice. Vance gave Julian until nine to explain.'],
  ['Hiding place','B-4','Julian signed the repair ticket for the unit where you found the drive.']
 ]
 if(a.first!=null && !s.extras.attempts?.verdict)c.miss('verdict',a.first)
 root.innerHTML=`<section class="rv rv-theory"><div class="rv-grid"><div class="rv-left">
 ${label('08:46','Who needed time?','Your notes are attached. Choose the account that explains both the visit and the hidden backup.')}
 <div class="rv-roll">${cast.map((k,i)=>`<button data-person="${i}">${head(k)}${people[k].name}</button>`).join('')}</div>
 <div class="rv-file">
 <small>Case 402 &nbsp; / &nbsp; Working account</small>
 <p class="rv-claim" aria-live="polite"></p><p class="rv-objection" role="status"></p>
 <button class="rv-submit" disabled>File the account ${ic('pin')}</button></div></div>
 <div class="rv-right"><div class="rv-inventory"><button class="rv-rotate" aria-label="Turn recovered drive"><canvas id="drive"></canvas></button><span><b>B-4</b>Drive recovered<br>Drag to turn</span></div>
 <div class="rv-briefing">${evidence.map(([name,time,desc])=>`<div><small>${name}<b>${time}</b></small><p>${desc}</p></div>`).join('')}</div></div></div></section>`
 const find=sel=>root.querySelector(sel)
 const bag=find('.rv-file'),submit=find('.rv-submit')
 turntable(find('#drive'),c)
 const update=()=>{
  const miss=s.extras.attempts?.verdict
  root.querySelectorAll('[data-person]').forEach((b,i)=>b.setAttribute('aria-pressed',i===a.who))
  find('.rv-claim').textContent=q.verdict.options[a.who]||'Select a portrait to read their account.'
  find('.rv-objection').textContent=miss?miss.feedback+' Try again for 20 points.':''
  submit.disabled=a.who==null||!!miss?.tried.includes(a.who)
  c.save()
  if(a.who==null)c.guide('rv-who-2','.rv-roll','Consider each account','Tap a portrait to read the theory. Only filing it counts.')
 }
 root.querySelectorAll('[data-person]').forEach((el,i)=>moveTo(el,bag,()=>{a.who=i;c.sfx('paper');update()},c))
 submit.onclick=()=>{
  if(submit.disabled)return
  if(a.who!==q.verdict.correct){c.miss('verdict',a.who);update();return}
  c.answer('verdict',a.who,q.verdict.options[a.who],'red')
 }
 c.hint('Compare who was there, who knew about B-4 and who faced a deadline.')
 update()
}
function source(c){
 const {root,s}=c, x=s.extras.source??={}
 const records=[
  ['Camera 04','A pale rectangle on a bench.','23:14'],
  ['Maya’s statement','“The porter said there was a red envelope.”','07:10']
 ]
 root.innerHTML=`<section class="rv rv-source"><div class="rv-grid">
 <div class="rv-left">${label('08:51','The red envelope','The panel’s draft calls the object red. Which source first gave us that colour?')}
 <div class="rv-rack">${records.map(([name,,t],i)=>`<button data-source="${i}"><small>${t}</small>${name}<span></span></button>`).join('')}</div>
 <p class="rv-objection" role="status"></p></div>
 <div class="rv-preview"><figure></figure><div class="rv-wind"><button aria-label="Previous record">${ic('back')}</button><span></span><button aria-label="Next record">${ic('next')}</button></div>
 <button class="rv-submit">Cite this source ${ic('pin')}</button></div>
 </div></section>`
 const submit=root.querySelector('.rv-submit')
 const show=i=>{
  x.at=i%2
  const r=records[x.at], miss=s.extras.attempts?.red
  root.querySelectorAll('[data-source]').forEach((el,j)=>el.setAttribute('aria-pressed',j===x.at))
  root.querySelector('figure').innerHTML=`<div class="rv-image rv-img${x.at}">${x.at?head('maya'):''}</div><figcaption>${r[1]}</figcaption>`
  root.querySelector('.rv-wind span').textContent=pad(x.at+1)+' / 02'
  root.querySelector('.rv-objection').textContent=miss?miss.feedback+' Try again for 20 points.':''
  submit.disabled=!!miss?.tried.includes(x.at)
  c.save()
 }
 root.querySelectorAll('[data-source]').forEach((b,i)=>b.onclick=()=>{c.sfx('paper');show(i)})
 const turn=()=>{show(x.at+1);c.sfx('shutter')}
 root.querySelectorAll('.rv-wind button').forEach(b=>b.onclick=turn)
 submit.onclick=()=>{
   if(x.at!==q.red.correct){c.miss('red',x.at);show(x.at);return}
   c.answer('red',x.at,q.red.options[x.at],'ethics')
 }
 const f=root.querySelector('figure')
 let start
 f.onpointerdown=e=>{start=e.clientX;f.setPointerCapture(e.pointerId)}
 f.onpointerup=e=>{if(Math.abs(e.clientX-start)>28)turn()}
 show(x.at||0)
 c.guide('rv-sources-2','.rv-rack','Trace the colour','Select either record to preview it. Cite the one where the colour appears.')
 c.hint('Can a black-and-white recording tell you an object’s colour?')
}
function dispatch(c){
 const {root,s}=c,x=s.extras.packet??={}
 const options=[
  ['Independent review','Keep originals sealed. Flag the duplicate. Restrict access.'],
  ['Internal revision','Replace the table quietly and send the corrected copy alone.'],
  ['Department circular','Circulate the interviews so everyone can check them.']
 ]
 root.innerHTML=`<section class="rv rv-packet"><div class="rv-grid">
 <div class="rv-left">${label('08:56','Who gets the file?','The drive holds confidential interviews. Choose an instruction and seal it in the handover.')}
 <div class="rv-dest">${options.map(([name,line],i)=>`<button data-dest="${i}"><b>${name}</b>${line}</button>`).join('')}</div></div>
 <div class="rv-package"><p class="rv-objection" role="status"></p><div class="rv-envelope"><span class="rv-address"></span><img class="rv-seal" alt="" src="./assets/title/seal.svg"></div>
 <button class="rv-stamp" disabled>Seal handover</button></div></div></section>`
 const envelope=root.querySelector('.rv-envelope'),stamp=root.querySelector('.rv-stamp')
 const destination=i=>{
  if(envelope.classList.contains('sealed'))return
  x.to=i;c.save()
  root.querySelectorAll('[data-dest]').forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
  root.querySelector('.rv-address').innerHTML=`<small>CASE 402 &nbsp; / &nbsp; SSD ML-17</small><b>${options[i][0]}</b>`
  const miss=s.extras.attempts?.ethics
  stamp.disabled=!!miss?.tried.includes(i)
  root.querySelector('.rv-objection').textContent=miss?miss.feedback+' Try again for 20 points.':''
  c.guide('rv-stamp','.rv-stamp','Seal the packet','Drag the stamp onto the envelope, or press it to seal your recommendation.')
 }
 root.querySelectorAll('[data-dest]').forEach((el,i)=>moveTo(el,envelope,()=>{c.sfx('paper');destination(i)},c))
 moveTo(stamp,envelope,()=>{
  if(stamp.disabled)return
  if(x.to!==q.ethics.correct){c.miss('ethics',x.to);destination(x.to);return}
  stamp.disabled=true;envelope.classList.add('sealed');c.sfx('stamp')
  const timer=setTimeout(()=>c.answer('ethics',x.to,q.ethics.options[x.to],'end'),c.prefs.still?30:520)
  c.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 },c)
 if(x.to==null){
  root.querySelector('.rv-address').textContent='Awaiting instructions'
  c.guide('rv-dest','.rv-dest','Address the file','Drag the instruction you choose to the envelope or tap to attach it. Consider who will see the raw interviews.')
 }else destination(x.to)
 c.hint('Preserve the originals for an independent examination. Limit access to identifiable interviews.')
}
// Timings leave room to read the testimony. The review is outside the scored run.
function ending(c){
 const {root,s,prefs,signal}=c
 const delivery=({1:'The chair stops the quiet revision.',2:'The chair stops the circular.'})[s.answers.ethics]||'Your sealed file reaches the panel.'
 const cuts=[
  ['confess','08:59','Julian Mercer','“They put the drive on the table. I knew then I’d have to tell you about last night.”',6600,'tape','50% 32%'],
  ['warning','22:49','The message','The panel wanted a plan by nine. Vance added a warning of her own. Julian could lose his fellowship.',7500,'switch','62% 32%'],
  ['proof','23:05','One voice, two numbers','“The same laugh. The same pause before the word ‘glass’. I’d counted one interview twice. My initials were on both entries.”',8200,'paper','49% 33%'],
  ['erase','23:23','Room 402','“I went back at 11:14. Nine minutes later I erased the folder myself. I thought a missing file would buy me one more night.”',8800,'click','58% 48%'],
  ['hide','23:26','The backup','“I opened the safe with the shared code. I’d signed the repair ticket for B-4. Nobody would look in a broken incubator.”',8200,'lock','50% 50%'],
  ['call','07:10','The next morning','Maya told you about a red envelope. She had already left when the porter called. The colour came from his story. The camera only showed a pale shape.',9600,'shutter','42% 38%'],
  ['confess','08:59','The admission','You found drive ML-17 in B-4. Faced with the recovered backup, Julian admitted the deletion and concealment. The shared code alone could never have identified him.',9600,'reveal','50% 30%'],
  ['dawn','09:00','The review',delivery+' The panel pauses the fellowship decision. A reviewer will check how the duplicate arose. Julian faces a separate inquiry for hiding the records.',9800,'resolve','50% 50%']
 ]
 const $=selector=>root.querySelector(selector)
 root.innerHTML=`<section class="case-film" aria-label="What happened in Room 402">
  <div class="film-gate"><div class="film-screen"></div><canvas class="cl-motes"></canvas></div>
  <header><span>402</span> What happened</header>
  <div class="film-bottom">
   <article aria-live="polite" aria-atomic="true"></article>
   <div class="film-cues">${cuts.map(([,time,label],i)=>`<button aria-label="${time} · ${label}" data-cut="${i}"><i></i></button>`).join('')}</div>
   <nav aria-label="Playback">
    <button class="film-back" aria-label="Previous shot">${ic('back')}</button>
    <button class="film-toggle"></button>
    <button class="film-next" aria-label="Next shot">${ic('next')}</button>
    <span class="film-count"></span>
    <button class="film-done">Case report ${ic('next')}</button>
   </nav>
  </div>
 </section>`
 const gate=$('.film-gate'), cues=Array.from(root.querySelectorAll('[data-cut]'))
 const toggle=$('.film-toggle'), back=$('.film-back'), next=$('.film-next')
 let n=0, elapsed=0, last=0, frame, playing=!prefs.still, finished=false, move
 const blocked=()=>document.hidden||document.querySelector('dialog[open]')
 function buttons(){
  toggle.innerHTML=finished?ic('reset')+' Replay':playing?ic('pause')+' Pause':ic('play')+' Play'
  back.disabled=n===0
  next.disabled=n===cuts.length-1
  $('.film-count').textContent=pad(n+1)+' / '+pad(cuts.length)
  $('.case-film').classList.toggle('film-over',n===cuts.length-1)
 }
 function show(i){
  n=i;elapsed=last=0;finished=false
  const [key,time,label,line,duration,sound,focus]=cuts[n]
  // Use the decoded frames. A change of focus distinguishes the return to the interview.
  const frame=document.createElement('img')
  frame.alt=''
  frame.src='./assets/hd/reel'+key+'.webp'
  frame.style.objectPosition=focus
  frame.style.transformOrigin=focus
  $('.film-screen').replaceChildren(frame)
  move=null
  if(!prefs.still && frame.animate){
    const wide='scale(1.01)',close=n===6?'scale(1.29)':'scale(1.105)'
    move=frame.animate([{transform:n%2?close:wide},{transform:n%2?wide:close}],{duration,fill:'both',easing:'ease-out'})
    move.pause()
  }
  gate.dataset.shot=key
  $('article').innerHTML=`<div><time>${time}</time> ${label}</div><p>${html(line)}</p>`
  cues.forEach((b,j)=>{
    b.setAttribute('aria-current',String(j===n))
    b.firstChild.style.transform='scaleX('+(j<i?1:0)+')'
  })
  buttons()
  c.sfx(sound)
 }
 function tick(t){
   if(signal.aborted)return
   if(playing&&!blocked()){
    if(last)elapsed+=Math.min(160,t-last)
    last=t
    const duration=cuts[n][4]
    if(move&&!prefs.still)move.currentTime=elapsed
    cues[n].firstChild.style.transform='scaleX('+Math.min(1,elapsed/duration)+')'
    if(elapsed>=duration){
      if(n+1<cuts.length)show(n+1)
      else{playing=false;finished=true;buttons()}
    }
   }else last=0
   if(playing)frame=requestAnimationFrame(tick)
 }
 function start(){
   cancelAnimationFrame(frame)
   last=0
   buttons()
   if(playing)frame=requestAnimationFrame(tick)
 }
 function seek(i){
   if(i<0||i>=cuts.length)return
   show(i);start()
 }
 toggle.onclick=()=>{
  if(finished)show(0)
  playing=!playing
  start()
 }
 back.onclick=()=>seek(n-1)
 next.onclick=()=>seek(n+1)
 cues.forEach((el,i)=>el.onclick=()=>seek(i))
 $('.film-done').onclick=()=>c.go('report')
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||blocked()||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='ArrowLeft')seek(n-1)
   else if(e.key==='ArrowRight')seek(n+1)
   else if(e.code==='Space'&&!e.target.closest('button'))toggle.click()
   else return
   e.preventDefault()
 },{signal})
 signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);move?.cancel()},{once:true})
 if(!prefs.still)motes($('.cl-motes'),signal)
 show(0);start()
}
function report(c){
 const {root,s}=c
 const total=score(s.answers)
 const corrections=Object.values(s.answers).filter(value=>typeof value==='string').length
 root.innerHTML=`<section class="rv rv-report"><div class="rv-grid">
 <div class="rv-left">${label('09:02','Case closed','Julian admitted hiding the backup. How the duplicate got into the study still needs independent review.')}
 <nav>${finishedPair(s)?`<button id="afterVerdict">${ic('pin')} Continue · Sealed exhibit</button>`:''}
 <button class="rv-next" data-act="${s.pair||s.posted?'ranks':'submit'}">${ic('trophy')} ${s.pair||s.posted?'Leaderboard':'Post score'}</button>
 <button data-act="download">${ic('save')} Save report</button>
 <button data-act="journal">${ic('book')} Review concepts</button>
 <button id="rv-replay">${ic('play')} Replay ending</button><button data-act="home">${ic('back')} Title screen</button></nav>
 </div>
 <div class="rv-file rv-results">
 <small>Research panel &nbsp; / &nbsp; Record of findings</small>
 <div class="rv-total">${total}<span> / ${maxScore}</span></div>
 ${corrections?`<p class="rv-credit">${corrections} corrected ${corrections===1?'answer':'answers'} · +${corrections*20} points included</p>`:''}
 ${groups.map((g,i)=>`<div class="rv-line"><small>${pad(i+1)}</small>${chapters[i][0]}<b>${g.reduce((n,id)=>n+points(id,s.answers[id]),0)} / ${g.length*40}</b></div>`).join('')}
 <p>${s.pair?html(s.pair.team)+' · <span data-team-sync></span>':s.posted?'Posted as '+html(s.posted):'25 decisions. Sharing your score is optional.'}</p>
 <img src="./assets/title/seal.svg" alt=""></div></div></section>`
 const after=root.querySelector('#afterVerdict')
 if(after)after.onclick=()=>{location.assign('./after.html?room='+encodeURIComponent(s.pair.room))}
 root.querySelector('#rv-replay').onclick=()=>c.go('end')
}
