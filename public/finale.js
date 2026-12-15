import {questions,groups,points,score,maxScore,chapters} from './case.js'
import {ic,html,pad} from './ui.js'
import {floatDust} from './cinema.js'

export function mount(c){
 const stage=c.s.page
 if(stage==='end')return ending(c)
 if(stage==='report')return report(c)
 if(stage==='verdict')return argument(c)
 if(stage==='red')return source(c)
 return release(c)
}
const witnesses=['maya','julian','vance']
const peopleName=['Maya Lin','Julian Mercer','Eleanor Vance']
const q=questions
const slip=(id,heading,caption)=>`<div class="fn-intro"><div class="label">08:${id} &nbsp; / &nbsp; Review committee</div><h1>${heading}</h1><p>${caption}</p></div>`
const primary=(text,icon='next',off=true)=>`<button class="action fn-submit" ${off?'disabled':''}>${ic(icon)}${text}</button>`
function argument(c){
 const {root,s}=c
 const a=s.extras.casefile??={proof:[]}
 const memos=[
 ['01','A receipt','Maya left at 19:02. The porter later told her about the bench.'],
 ['02','Page 14','The duplicate appears in the proof. Julian kept a clipping.'],
 ['03','Review brief','Vance warned Julian his fellowship was at risk.'],
 ['04','Service ticket','Mercer signed the maintenance order for B-4.'],
 ['05','Card reader','Mercer returned at 23:14. The safe opened at 23:26.'],
 ['06','Safe register','Four staff members knew the shared code.']
 ]
 root.innerHTML=`<section class="fn-stage fn-case">
 <div class="fn-stack">
 ${slip(46,'Make your case','Pick the account you can defend. Attach one record for access and one for motive.')}
 <div class="fn-roll">${witnesses.map((k,i)=>`<button data-person="${i}" aria-pressed="${i===a.who}"><span style="background-image:url(./art/${k}.webp)"></span>${peopleName[i]}</button>`).join('')}</div>
 <div class="fn-claim" aria-live="polite">${q.verdict.options[a.who]||'Select a portrait to read the proposed account.'}</div>
 ${primary('File theory','pin')}
 </div>
 <div class="fn-exhibits"><p class="label">Exhibits &nbsp; / &nbsp; <span id="attached">${a.proof.length}</span> of 2 attached</p>
 ${memos.map(([n,h,t],i)=>`<button class="fn-exhibit" aria-pressed="${a.proof.includes(i)}" data-ex="${i}"><span>${n}</span><b>${h}</b>${t}</button>`).join('')}</div>
 </section>`
 const submit=root.querySelector('.fn-submit')
 function paint(){
  root.querySelectorAll('[data-person]').forEach((b,i)=>b.setAttribute('aria-pressed',a.who===i))
  root.querySelector('.fn-claim').textContent=q.verdict.options[a.who]||'Select a portrait to read the proposed account.'
  root.querySelectorAll('[data-ex]').forEach((b,i)=>b.setAttribute('aria-pressed',a.proof.includes(i)))
  root.querySelector('#attached').textContent=a.proof.length
  submit.disabled=a.who==null||a.proof.length!==2
  c.save()
 }
 function teach(){
   if(a.who==null)c.guide('fn-pick','.fn-roll','Consider each account','Select a face to read the theory attached to it. You can switch before filing.')
   else if(a.proof.length<2)c.guide('fn-ex','.fn-exhibit','Attach two exhibits','Select a record of access and a second record showing pressure to delay the review.')
   else c.guide('fn-submit','.fn-submit','File the theory','Check the person and both records. Filing commits your first account.')
 }
 paint();teach()
 c.hint('The ticket and card reader bear on access. The message and the proof bear on motive. A shared code alone cannot place a particular person.')
 root.querySelectorAll('[data-person]').forEach((b,i)=>b.onclick=()=>{a.who=i;paint();c.sfx('paper');teach()})
 root.querySelectorAll('[data-ex]').forEach((b,i)=>b.onclick=()=>{
  if(a.proof.includes(i))a.proof.splice(a.proof.indexOf(i),1)
  else if(a.proof.length<2)a.proof.push(i)
  else{c.toast('Remove one exhibit to attach another.');return}
  paint();c.sfx('pin');teach()
 })
 submit.onclick=()=>{
   if(submit.disabled)return
   a.first??=a.who
   c.save()
   const access=a.proof.some(i=>[3,4].includes(i)),motive=a.proof.some(i=>[1,2].includes(i))
   if(!access||!motive){
    c.sfx('wrong')
    c.toast(!access?'Which named record puts someone near the drive or its hiding place?':'What was at stake if the panel found the duplicate?')
    return
   }
   if(a.who!==q.verdict.correct){
    c.sfx('wrong')
    c.toast(a.who===0?'The workstation was offline. Whose card was read at 23:14?':'A threat gives someone else a motive. Check the visitor named on those records.')
    return
   }
   const exhibits=a.proof.map(i=>memos[i][1]).join(' + ')
   c.answer('verdict',a.first,q.verdict.options[a.first]+'  (Final exhibits — '+exhibits+')','red')
 }
}
function source(c){
 const {root,s}=c
 const records=[
 ['Camera 04','23:14','A pale rectangle rests on the bench.','tape'],
 ['Gate interview','07:10','“The night porter said there was a red envelope on the bench.”','maya'],
 ['Appendix B','23:05','ID 17. Year 2. Please check the count.','lab'],
 ['Inventory','22:48','Black case with two rivets, one notched corner.','safeopen']]
 const a=s.extras.source??={pos:0,seen:[]}
 root.innerHTML=`<section class="fn-stage fn-source">
 <div>${slip(51,'A red envelope?','One detail has travelled through the file. Find the first source of the word “red”.')}
 <p class="fn-recall">Your original observation<br><strong>“${html(s.choices.bench)}”</strong></p>
 <div class="fn-wind"><button aria-label="Previous record">${ic('back')}</button><span class="label"></span><button aria-label="Next record">${ic('next')}</button></div>
 ${primary('Mark this source','pin')}</div>
 <figure class="fn-proof" aria-live="polite"></figure>
 </section>`
 const plate=root.querySelector('figure'),select=root.querySelector('.fn-submit')
 function display(){
  const [title,time,line,img]=records[a.pos]
  if(!a.seen.includes(a.pos))a.seen.push(a.pos)
  c.save()
  plate.innerHTML=`<div class="fn-plate ${img}" style="background-image:url(./art/${img}.webp)"></div><figcaption><span class="label">${title} &nbsp; / &nbsp; ${time}</span><p>${line}</p></figcaption>`
  root.querySelector('.fn-wind span').textContent=pad(a.pos+1)+' / 04'
  select.disabled=a.seen.length<4
  if(!select.disabled)c.guide('fn-origin','.fn-submit','Return to the first source','Use the arrows to bring the original record back and mark it.')
 }
 root.querySelectorAll('.fn-wind button').forEach((b,i)=>b.onclick=()=>{a.pos=(a.pos+(i?1:3))%4;c.sfx('shutter');display()})
 select.onclick=()=>c.answer('red',a.pos,q.red.options[a.pos],'ethics')
 display()
 if(select.disabled)c.guide('fn-wind','.fn-wind','Leaf through the records','Read all four. Return to the one where the colour was first mentioned.')
 c.hint('The camera records brightness. Go back to the witness who attributed the colour to someone else.')
}
function release(c){
 const {root}=c
 const targets=[['Independent panel','Seal originals. Flag the duplicate. Restrict access.'],['Internal revision','Replace the table and send the revised copy alone.'],['Department circular','Attach the interviews and invite everyone to check them.']]
 root.innerHTML=`<section class="fn-stage fn-release"><div>
 ${slip(56,'Sign the handover','The drive contains confidential interviews. Your recommendation decides what the review panel receives.')}
 <div class="fn-pouches">${targets.map(([name,blurb],i)=>`<button data-dest="${i}" aria-pressed="false"><b>${name}</b><span>${blurb}</span></button>`).join('')}</div></div>
 <div class="fn-envelope"><span class="label">Case 402 &nbsp; / &nbsp; Restricted</span>
 <h2>Evidence transfer</h2><p>1 storage device · ML-17<br>1 query · Appendix B, p. 14</p>
 <div class="fn-stamp" aria-live="polite">Unsigned</div>
 <button class="action" disabled>${ic('lock')}Seal and send</button>
 </div></section>`
 let dest
 const seal=root.querySelector('.fn-envelope button'),stamp=root.querySelector('.fn-stamp')
 const buttons=root.querySelectorAll('[data-dest]')
 buttons.forEach((el,i)=>el.onclick=()=>{
   dest=i;buttons.forEach(b=>b.setAttribute('aria-pressed',el===b))
   c.sfx('paper');stamp.textContent=targets[i][0];stamp.classList.add('inked')
   seal.disabled=false;c.guide('fn-seal','.fn-envelope button','Seal your recommendation','Check the destination stamped on the packet before sending it.')
 })
 seal.onclick=()=>{
  seal.disabled=true;c.sfx('stamp')
  stamp.textContent='RECEIVED';stamp.classList.add('stamped')
  buttons.forEach(b=>b.disabled=true)
  const t=setTimeout(()=>c.answer('ethics',dest,q.ethics.options[dest],'end'),510)
  c.signal.addEventListener('abort',()=>clearTimeout(t),{once:true})
 }
 c.guide('fn-dest','.fn-pouches','Address the packet','Choose a handling instruction. Check who would see the interviews and whether the originals would survive.')
 c.hint('Preserve the original evidence for a check by someone outside the lab. Protect participants’ privacy.')
}

function ending(c){
 const {root,s}=c
 const letters=[
  'Your packet stays sealed. An independent reviewer confirms the repeated entry and pauses the fellowship decision.',
  'The chair stops the replacement. Quietly rewriting the table would hide the error. A reviewer secures the originals.',
  'The chair intercepts the circular before it can expose participants. The originals go into restricted review.'
 ]
 const cut=[
  ['afterhours','08:59  /  Statement of Julian Mercer','“I heard the same voice twice.”','“Same laugh. Same pause before the word glass. Two participant numbers. My signature on both.”'],
  ['hiding','23:26  /  Reconstruction','“I thought I could buy one night.”','“I erased the local folder. I took the backup from the safe and slid it behind the rolls in B-4. I knew it was out of service. I signed the ticket.”'],
  ['dawn','09:00  /  The panel adjourns','The work survives.',letters[s.answers.ethics]+' Julian’s decision to hide the drive is investigated separately.']
 ]
 let n=s.extras.ending??0
 const next=()=>{if(n===2){s.extras.ending=0;c.go('report');return}
  n++;s.extras.ending=n;c.save();show()}
 function show(){
  const [image,time,heading,line]=cut[n]
  root.innerHTML=`<section class="fn-cut fn-c${n}"><div class="fn-picture" style="background-image:url(./art/${image}.webp)"></div><div class="dust"></div>
  <div class="fn-voice" aria-live="polite"><div class="label">${time}</div><h1>${heading}</h1><p>${line}</p><button class="action">${n===2?'Read the case report':'Continue'} ${ic('next')}</button></div></section>`
  floatDust(root)
  c.sfx(n===2?'resolve':'reveal')
  root.querySelector('.fn-voice button').onclick=next
  root.scrollTop=0
 }
 show()
}
function report(c){
 const {root,s}=c
 const total=score(s.answers)
 const result=(id)=>points(id,s.answers[id])
 const first=Object.keys(s.answers).find(id=>result(id)<40)
 root.innerHTML=`<div class="fn-stage fn-report">
 <div class="fn-last"><span class="label">Case 01 &nbsp; / &nbsp; Drive recovered</span>
 <h1>Investigation<br>complete</h1>
 <p>${first?'Review your first decision about <strong>'+q[first].concept.toLowerCase()+'</strong> with your team. Which clue would change your answer?':'You earned full credit on every decision. Which fact would you still want independently verified?'} </p>
 <div class="fn-controls">
 <button class="action" data-act="${s.posted?'ranks':'submit'}">${ic('trophy')}${s.posted?'Leaderboard':'Post score'}</button>
 <button class="ghost" data-act="download">${ic('save')}Save report</button>
 <button data-act="journal">Review concepts</button>
 <button id="fn-replay">Replay ending</button><button data-act="home">Title screen</button>
 </div></div>
 <div class="fn-results">
 <p class="label">St. Jude’s &nbsp; / &nbsp; Record of findings</p>
 <div class="fn-total">${total}<small> / ${maxScore}</small></div>
 ${groups.map((group,i)=>{
  const pts=group.reduce((a,k)=>a+result(k),0)
  return `<div class="fn-result"><span>${pad(i+1)}</span> ${chapters[i][0]}<b>${pts} / ${group.length*40}</b><i style="width:${pts/(group.length*40)*100}%;animation-delay:${i*.09}s"></i></div>`
 }).join('')}
 <p class="fn-resultNote">${s.posted?'Posted as '+html(s.posted):'25 first decisions · Sharing your score is optional.'}</p></div></div>`
 root.querySelector('#fn-replay').onclick=()=>c.go('end')
}
