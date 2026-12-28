import {questions as q,groups,points,score,maxScore,chapters,people} from './case.js'
import {ic,html,pad} from './ui.js'
import {model} from './model.js'
import {motes} from './motes.js'

const cast=['maya','julian','vance']
const label=(time,title,line)=>`<header><small>${time} &nbsp; / &nbsp; St. Jude’s</small><h1>${title}</h1><p>${line}</p></header>`
const head=k=>`<span class="rv-face cast-${k}"></span>`
const archive=[
 ['Gate receipt','19:02','Maya left the building. She heard about the bench later.', 'maya'],
 ['Proof clipping','23:05','Julian’s initials sit beside the same interview counted twice.','14'],
 ['Review brief','22:49','Vance warns Julian that a repeat could cost him his fellowship.','vance'],
 ['Repair ticket','16:30','Mercer signed for B-4. He knew it would stay empty.','B-4'],
 ['Card reader','23:14','Mercer’s pass entered twelve minutes before the safe opened.','julian'],
 ['Safe register','23:26','A shared code opened the safe. Four people knew it.','402']
]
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
 const {s,root}=c, a=s.extras.review??={attached:[]}
 root.innerHTML=`<section class="rv rv-theory">
 <div class="rv-grid"><div class="rv-left">
 ${label('08:46','Who needed time?','Pick an account. Attach one record of access and one that gives a reason to delay the review.')}
 <div class="rv-roll">${cast.map((k,i)=>`<button data-person="${i}">${head(k)}${people[k].name}</button>`).join('')}</div>
 <div class="rv-file">
 <small>Case 402 &nbsp; / &nbsp; Working account</small>
 <p class="rv-claim" aria-live="polite"></p><div class="rv-tags"></div>
 <button class="rv-submit" disabled>File the account ${ic('pin')}</button></div></div>
 <div class="rv-right"><div class="rv-inventory"><button class="rv-rotate" aria-label="Turn recovered drive"><canvas id="drive"></canvas></button><span><b>B-4</b>Drive recovered<br>Drag to turn</span></div>
 <div class="rv-memos">${archive.map(([name,time,desc,art],i)=>`<button data-ex="${i}"><small>${time}</small>${cast.includes(art)?head(art):`<strong>${art}</strong>`}<b>${name}</b><span>${desc}</span></button>`).join('')}</div></div></div></section>`
 const find=sel=>root.querySelector(sel)
 const bag=find('.rv-file'),submit=find('.rv-submit')
 turntable(find('#drive'),c)
 const update=()=>{
  root.querySelectorAll('[data-person]').forEach((b,i)=>b.setAttribute('aria-pressed',i===a.who))
  root.querySelectorAll('[data-ex]').forEach((b,i)=>b.setAttribute('aria-pressed',a.attached.includes(i)))
  find('.rv-claim').textContent=q.verdict.options[a.who]||'Select a portrait to examine the account.'
  find('.rv-tags').innerHTML=a.attached.map(i=>`<button data-remove="${i}">${archive[i][0]} ${ic('close')}</button>`).join('')+ (a.attached.length<2?`<span>${2-a.attached.length} open clip${a.attached.length?'':'s'}</span>`:'')
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>attach(Number(b.dataset.remove)))
  submit.disabled=a.who==null||a.attached.length!==2
  c.save()
  if(a.who==null)c.guide('rv-who','.rv-roll','Compare the accounts','Tap a portrait to read the proposed account. Change your mind freely until you file it.')
  else if(a.attached.length<2)c.guide('rv-ex','.rv-memos','Choose two exhibits','Drag a record to the case file or tap to attach it. Tap it again to remove it.')
  else c.guide('rv-save','.rv-submit','Challenge your theory','File when your exhibits explain both the visit and a motive. Your first filing counts.')
 }
 function attach(i){
  if(a.attached.includes(i))a.attached=a.attached.filter(j=>j!==i)
  else if(a.attached.length<2)a.attached.push(i)
  else {c.toast('Unclip a record before replacing it.');return}
  c.sfx('pin');update()
 }
 root.querySelectorAll('[data-person]').forEach((el,i)=>moveTo(el,bag,()=>{a.who=i;c.sfx('paper');update()},c))
 root.querySelectorAll('[data-ex]').forEach((el,i)=>moveTo(el,bag,()=>attach(i),c))
 submit.onclick=()=>{
  if(submit.disabled)return
  const access=a.attached.some(i=>i===3||i===4),motive=a.attached.some(i=>i===1||i===2)
  a.first??=a.who
  a.exhibits??=a.attached.map(i=>archive[i][0]).join(' + ')
  c.save()
  let error
  if(a.who!==1)error=a.who===0?'The console was offline. Whose pass entered at 23:14?':'A supervisor’s warning could give someone else a motive. Who returned to 402?'
  else if(!access)error='Which named record puts the visitor near the drive or its hiding place?'
  else if(!motive)error='Access alone leaves a gap. What would an extra night buy the visitor?'
  if(error){c.sfx('wrong');c.toast(error);return}
  c.answer('verdict',a.first,q.verdict.options[a.first]+' ('+a.exhibits+')','red')
 }
 c.hint('Check the service ticket or reader for access. See whose work or funding was at stake in the duplicate count.')
 update()
}
function source(c){
 const {root,s}=c, x=s.extras.source??={at:0,read:0}
 const records=[
  ['Camera 04','A pale rectangle on a bench.','23:14'],
  ['Telephone statement','“The porter said there was a red envelope.”','07:10'],
  ['Appendix B','“I only need one more night.”','23:05'],
  ['Inventory ML-17','Two rivets and a cut corner.','22:48']
 ]
 root.innerHTML=`<section class="rv rv-source"><div class="rv-grid">
 <div class="rv-left">${label('08:51','The red envelope','One detail has made it into the panel’s draft as fact. Find the first source of the word “red”.')}
 <div class="rv-rack">${records.map(([name,,t],i)=>`<button data-source="${i}"><small>${t}</small>${name}<span></span></button>`).join('')}</div></div>
 <div class="rv-preview"><figure></figure><div class="rv-wind"><button aria-label="Previous record">${ic('back')}</button><span></span><button aria-label="Next record">${ic('next')}</button></div>
 <button class="rv-submit">Cite this source ${ic('pin')}</button></div>
 </div></section>`
 const show=i=>{
  x.at=(i+4)%4;x.read|=1<<x.at
  const r=records[x.at]
  root.querySelectorAll('[data-source]').forEach((el,j)=>{
   el.setAttribute('aria-pressed',j===x.at)
   el.lastElementChild.textContent=x.read&(1<<j)?'✓':''
  })
  root.querySelector('figure').innerHTML=`<div class="rv-image rv-img${x.at}">${[ '',head('maya'),'<b>II &nbsp; 017 &nbsp; 04:23<br>II &nbsp; 017 &nbsp; 04:23</b>','<img src="./assets/hd/drive.webp" alt="Notched drive with two rivets">'][x.at]}</div><figcaption>${r[1]}</figcaption>`
  root.querySelector('.rv-wind span').textContent=pad(x.at+1)+' / 04'
  const submit=root.querySelector('.rv-submit');submit.disabled=x.read!==15
  if(!submit.disabled)c.guide('rv-cite','.rv-submit','Identify the source','Use the arrows to return to the first record of the colour. File that record.')
  c.save()
 }
 root.querySelectorAll('[data-source]').forEach((b,i)=>b.onclick=()=>{c.sfx('paper');show(i)})
 root.querySelectorAll('.rv-wind button').forEach((b,i)=>b.onclick=()=>{c.sfx('shutter');show(x.at+(i?1:3))})
 root.querySelector('.rv-submit').onclick=()=>c.answer('red',x.at,q.red.options[x.at],'ethics')
 const f=root.querySelector('figure')
 let start
 f.onpointerdown=e=>{start=e.clientX;f.setPointerCapture(e.pointerId)}
 f.onpointerup=e=>{if(Math.abs(e.clientX-start)>28){show(x.at+(e.clientX<start?1:3));c.sfx('slide')}}
 show(x.at)
 if(x.read!==15)c.guide('rv-rewind','.rv-wind','Compare all four records','Swipe the photograph or use the arrows. Check all four, then return to the one you want to cite.')
 c.hint('The footage records brightness. Check who first spoke about colour, and how they learned it.')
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
 <div class="rv-package"><div class="rv-envelope"><span class="rv-address"></span><img class="rv-seal" alt="" src="./assets/title/seal.svg"></div>
 <button class="rv-stamp" disabled>Seal handover</button></div></div></section>`
 const envelope=root.querySelector('.rv-envelope'),stamp=root.querySelector('.rv-stamp')
 const destination=i=>{
  if(envelope.classList.contains('sealed'))return
  x.to=i;c.save()
  root.querySelectorAll('[data-dest]').forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
  root.querySelector('.rv-address').innerHTML=`<small>CASE 402 &nbsp; / &nbsp; SSD ML-17</small><b>${options[i][0]}</b>`
  stamp.disabled=false
  c.guide('rv-stamp','.rv-stamp','Seal the packet','Drag the stamp onto the envelope, or press it to seal your recommendation.')
 }
 root.querySelectorAll('[data-dest]').forEach((el,i)=>moveTo(el,envelope,()=>{c.sfx('paper');destination(i)},c))
 moveTo(stamp,envelope,()=>{
  if(stamp.disabled)return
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
function ending(c){
 const {s,root}=c
 const outcome=[
  'Your packet stays sealed. An independent reviewer confirms the repeat and pauses the fellowship decision.',
  'The chair stops the revision. Replacing the table would hide the error. The originals go to an independent reviewer.',
  'The chair intercepts the circular before it exposes the participants. The originals go to a restricted review.'
 ][s.answers.ethics]
 const scenes=[
  ['08:59','Julian Mercer','“The same laugh. The same pause before the word glass. Two participant numbers. My initials on both.”','Ask about the drive'],
  ['08:59','One more night','“I erased the folder. Then I took the drive from the safe. I knew nobody would open B-4. I thought I could put it all back before nine.”','Deliver the statement'],
  ['09:00','The panel adjourns',outcome+' The decision to conceal the drive gets a separate inquiry.','Read the case report']
 ]
 let n=s.extras.last??0
 const row=scenes[n]
 root.innerHTML=`<section class="rv rv-end rv-end${n}">
 <canvas class="cl-motes"></canvas>
 ${n===0?'<img class="rv-witness" src="./assets/hd/julian.webp" alt="Julian Mercer at the review">':n===1?'<button class="rv-rotate" aria-label="Examine recovered drive"><canvas id="drive"></canvas></button>':''}
 <div class="rv-speaker">${label(...row)}<button class="rv-next">${row[3]} ${ic('next')}</button></div>
 </section>`
 if(n===1)turntable(root.querySelector('#drive'),c)
 if(!c.prefs.still)motes(root.querySelector('.cl-motes'),c.signal)
 c.sfx(n===2?'resolve':'reveal')
 root.querySelector('.rv-next').onclick=()=>{
  s.extras.last=(n+1)%3;c.go(n===2?'report':'end')
 }
}
function report(c){
 const {root,s}=c
 const total=score(s.answers)
 const first=Object.keys(s.answers).find(id=>points(id,s.answers[id])<40)
 root.innerHTML=`<section class="rv rv-report"><div class="rv-grid">
 <div class="rv-left">${label('09:02','Case closed',first?'Return to your decision about '+q[first].concept.toLowerCase()+'. Which clue would change your answer?':'The drive is back. Which part of the statement still needs an independent check?')}
 <nav><button class="rv-next" data-act="${s.pair||s.posted?'ranks':'submit'}">${ic('trophy')} ${s.pair||s.posted?'Leaderboard':'Post score'}</button>
 <button data-act="download">${ic('save')} Save report</button>
 <button data-act="journal">${ic('book')} Review concepts</button>
 <button id="rv-replay">${ic('play')} Replay ending</button><button data-act="home">${ic('back')} Title screen</button></nav>
 </div>
 <div class="rv-file rv-results">
 <small>Research panel &nbsp; / &nbsp; Record of findings</small>
 <div class="rv-total">${total}<span> / ${maxScore}</span></div>
 ${groups.map((g,i)=>`<div class="rv-line"><small>${pad(i+1)}</small>${chapters[i][0]}<b>${g.reduce((n,id)=>n+points(id,s.answers[id]),0)} / ${g.length*40}</b></div>`).join('')}
 <p>${s.pair?html(s.pair.team)+' · <span data-team-sync></span>':s.posted?'Posted as '+html(s.posted):'25 first decisions. Sharing your score is optional.'}</p>
 <img src="./assets/title/seal.svg" alt=""></div></div></section>`
 root.querySelector('#rv-replay').onclick=()=>c.go('end')
}
