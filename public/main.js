import {scenes,ready,prepare,anticipate} from './scenes.js'
import {entries,flipImage} from './notebook.js'
import {$,html,pad,ic,btn,saveText} from './ui.js'
import {chapters,chapterOf,questions,groups,points,score,maxScore,sources,isCorrection} from './case.js'
import {enable,sfx,playSample,scene} from './sound.js'
import {storageKey as key,fresh,recordMiss,commitChoice,advance,recordNote} from './progress.js'
import {intro,opening,tools,iconButton} from './cinema.js'
import {coach} from './guide.js'
import {mount as watch} from './watch.js'
import {mount as lab} from './lab.js'
import {mount as archive} from './archive.js'
import {mount as interview} from './interview.js'
import {mount as board} from './board.js'
import {mount as finale} from './finale.js'
import {session,registration,register,standingList,syncText,uploader} from './team.js'
const routes={intro,watch,lab,archive,voices:interview,talk:interview,links:board,order:board,counter:board,recover:board,verdict:finale,red:finale,ethics:finale,end:finale,report:finale}
const game=$('#game'),overlay=$('#overlay'),speech=$('#coach')
let local=true
function read(k,def){try{return JSON.parse(localStorage.getItem(k))??def}catch{local=false;return def}}
let pinned=new URLSearchParams(location.search).get('room')||''
const slot=id=>id?key+':live:'+id:key
let s=read(slot(pinned),null),prefs={sound:true,still:matchMedia('(prefers-reduced-motion:reduce)').matches,caption:false,guides:true,...read(key+':prefs',{})}
if(s&&!Object.hasOwn(routes,s.page))s=null
let home=true,timer,controller,pointers,hint='',busy=false,modal='',lastPage=''
function showSync(){
 if(s?.pair)for(const el of document.querySelectorAll('[data-team-sync]'))el.textContent=syncText(s)
}
function save(){
 showSync()
 try{localStorage.setItem(key+':prefs',JSON.stringify(prefs));if(s)localStorage.setItem(slot(s.pair?.room),JSON.stringify(s))}catch{local=false}
}
function toast(message){
 $('#alert').textContent=message
 clearTimeout(timer);timer=setTimeout(()=>$('#alert').textContent='',3400)
}
const answered=k=>Object.hasOwn(s.answers,k)
const act=(key,text,style='action',icon='')=>`<button class="${style}" data-act="${key}">${icon?ic(icon):''}${text}</button>`
function hud(){
 const i=chapterOf(s.page)
 const help=(!s.lesson&&!s.review&&!['end','report'].includes(s.page))
 return `<header class="topbar" aria-label="Investigation tools">
 <div class="hudMeta"><span class="label">Act ${pad(i+1)}</span><span class="actTitle">${chapters[i][0]}</span><div class="count"><strong>${score(s.answers)}</strong> / ${maxScore}</div></div>
 <nav>${iconButton('journal','Notebook','book')}
 ${help?iconButton('hint','Guide','hint'):''}
 ${iconButton('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'mute')}
 ${iconButton('settings','Game menu','menu')}</nav></header>`
}
function updateTools(){
 for(const name of ['sound','full']){
  const button=game.querySelector('[data-act="'+name+'"]')
  if(!button)continue
  button.title=name==='sound'?prefs.sound?'Mute sound':'Enable sound':'Toggle full screen'
  button.setAttribute('aria-label',button.title)
  button.innerHTML=ic(name==='sound'?prefs.sound?'sound':'mute':document.fullscreenElement?'exit':'full')
 }
}
const sync=uploader(()=>s,save,toast)
window.addEventListener('online',sync)
window.addEventListener('pagehide',sync)
document.addEventListener('visibilitychange',sync)
function setRoom(id){
 if(!id||pinned===id)return
 pinned=id
 const url=new URL(location.href);url.searchParams.set('room',id)
 history.replaceState(null,'',url)
}
function intake(){
 if(s?.pair?.room&&!s.pair.blocked&&s.pair.synced!==Object.keys(s.answers).length){
  sync();toast('Wait for the current team’s score to sync before starting over.');return
 }
 modal='pair'
 shell('Investigator log',registration,'pair-sheet')
 const form=$('#pair')
 register({pinned,active:()=>modal==='pair'&&form.isConnected&&overlay.open,
  restore:id=>{
   if(pinned)return false
   const previous=read(slot(id),null)
   if(!previous?.pair?.token||!Object.hasOwn(routes,previous.page))return false
   setRoom(id);s=previous;close();render();sync();toast('Saved live case found. Continue as '+s.pair.team+'.');return true
  },start:pair=>{setRoom(pair.room);beginCase(pair)}})
}
function beginCase(pair){
 const cover=game.querySelector('.cl-cover')
 if(!cover||cover.inert)return
 const launch=()=>{home=false;render()}
 close()
 s={...fresh(),pair};save()
 sfx('pin')
 if(prefs.still)return launch()
 cover.inert=true
 cover.classList.add('cl-push')
 const delay=setTimeout(launch,660)
 controller.signal.addEventListener('abort',()=>clearTimeout(delay),{once:true})
}
function go(page){s.page=page;save();render()}
function miss(id,pick,label,reason){
 const record=recordMiss(s,id,pick,label,reason)
 if(record){save();sfx('wrong')}
 return record
}
// Single-choice scenes offer a second look without replaying a solved puzzle.
function secondLook(id,next){
 const q=questions[id],attempt=s.extras.attempts[id]
 const stage=$('#stage')
 controller.abort()
 pointers=null
 stage.inert=true
 game.querySelector('.topbar').outerHTML=hud()
 game.querySelector('.correction')?.remove()
 game.insertAdjacentHTML('beforeend',`<section class="debrief correction" aria-labelledby="retryTitle" tabindex="-1">
  <article class="dbCopy"><div class="dbRow"><span>Try again</span><span>20 points available</span></div>
  <p class="dbError" role="status">${html(attempt.feedback)}</p>
  <h2 id="retryTitle">${html(q.title)}</h2>
  ${q.options.map((word,i)=>attempt.tried.includes(i)?'':`<button class="tryAnswer" data-try="${i}">${html(word)} ${ic('next')}</button>`).join('')}
  </article></section>`)
 const panel=game.querySelector('.correction')
 panel.querySelectorAll('[data-try]').forEach(el=>el.onclick=()=>{
  const i=Number(el.dataset.try)
  panel.remove()
  answer(id,i,q.options[i],next)
 })
 panel.focus({preventScroll:true})
}
function answer(id,pick,text,next){
 if(s.lesson||answered(id))return
 if(pick!==questions[id].correct){
  s.review={id,next}
  miss(id,pick,text)
  return secondLook(id,next)
 }
 delete s.review
 if(!commitChoice(s,id,pick,text,next))return
 save();sync()
 sfx('found')
 // Freeze the player's actual composition, including wheel positions, the
 // selected photograph and the person's response, under the field note.
 const stage=$('#stage')
 controller.abort()
 pointers=null
 stage.inert=true
 stage.querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=true)
 game.querySelector('.topbar').outerHTML=hud()
 lesson(game,id)
}
function sample(id){
 const ok=playSample(id)
 if(ok){prefs.sound=true;save();updateTools()}
 return ok
}
function render(){
 const panel=$('#loading')
 const page=home?'title':s.page
 const needed=s?.lesson&&!home?[backdrop(page)]:scenes[page]
 controller?.abort()
 controller=new AbortController()
 const signal=controller.signal
 function mount(){
  if(signal.aborted)return
  panel.hidden=true
  game.inert=false
  draw(signal)
  if(!signal.aborted)anticipate(page,signal,home?s?.page:s.lesson?.next)
 }
 if(home||ready(needed))return mount()
 game.inert=true
 const label=panel.querySelector('span'),bar=panel.querySelector('progress'),retry=panel.querySelector('button')
 retry.hidden=true
 bar.hidden=false
 bar.max=needed.length
 bar.value=0
 label.textContent='Loading '+(page==='lab'?'Room 402':chapters[chapterOf(page)][0])+'…'
 const timerId=setTimeout(()=>{panel.hidden=false},150)
 signal.addEventListener('abort',()=>clearTimeout(timerId),{once:true})
 prepare(needed,n=>{if(!signal.aborted)bar.value=n}).then(()=>{
  clearTimeout(timerId)
  mount()
 },()=>{
  if(signal.aborted)return
  clearTimeout(timerId)
  label.textContent='The images didn’t load. Check your connection.'
  panel.hidden=retry.hidden=false
  bar.hidden=true
  retry.onclick=render
  retry.focus()
 })
}
function backdrop(page){return ['hero','desk','bath','registry','interview','cork','brief'][chapterOf(page)]}
function draw(signal){
 const prev=$('#stage')?.scrollTop||0
 clearTimeout(timer);$('#alert').textContent=''
 pointers=null
 document.body.classList.toggle('still',prefs.still)
 if(home){
  scene('title');lastPage='title'
  opening(game,s,prefs,signal)
  if(s?.pair)game.querySelector('.titleNav').insertAdjacentHTML('beforeend',`<div class="pair-badge">${html(s.pair.team)} · <span data-team-sync>${html(syncText(s))}</span></div>`)
  game.scrollTop=0
  return
 }
 const id=s.lesson?.id
 const page=s.page
 scene(page==='intro'?'watch':page)
 const view=id||page
 game.innerHTML=hud()+`<div id="stage" tabindex="-1" class="${lastPage!==view?'arrive':''}"></div>`
 const root=$('#stage')
 hint=''
 const same=lastPage===view;lastPage=view
 pointers=coach(root,speech,s,prefs,save,signal)
 if(s.review){
  root.classList.add('db-restore')
  root.style.setProperty('--paper-bg',`url(./assets/hd/${backdrop(page)}.webp)`)
  secondLook(s.review.id,s.review.next)
 }
 else if(id){
  root.classList.add('db-restore')
  root.style.setProperty('--paper-bg',`url(./assets/hd/${backdrop(page)}.webp)`)
  lesson(game,id)
 }
 else{
  const c={root,s,prefs,go,save,render,answered,answer,miss,note:id=>{recordNote(s,id);save()},sfx,toast,
    sample,journal,guide:pointers.guide,hint:t=>hint=t,signal}
  routes[page](c)
 }
 if(signal.aborted)return
 if(same&&prev)root.scrollTop=prev
 if(document.activeElement===document.body)root.focus({preventScroll:true})
 showSync()
 if(!local)toast('Browser storage unavailable. Keep this tab open to continue.')
}
const actions={
 count:'Reconstruct the scene',shift:'Check the bench',bench:'Enter Room 402',cue:'Open the index',key:'Trace the ticket',
 tag:'Read the statements',link0:'Check the safe register',link1:'Look for a motive',link2:'Rebuild the timeline',
 order:'Challenge your theory',counter:'Request a search',recover:'Open the cabinet',verdict:'Check the final detail',red:'Prepare the handover',ethics:'Watch what happened'
}
function lesson(root,id){
 const q=questions[id],pick=s.answers[id],pts=points(id,pick)
 const corrected=isCorrection(id,pick)
 const why=corrected?'':q.pitfalls[pick]
 const extra=id==='cue'&&s.word?'Your first association was “'+html(s.word)+'”.':id==='bench'&&s.confidence?'Your confidence before the replay was '+html(s.confidence.toLowerCase())+'.':''
 const next=s.lesson.next
 const nav=actions[id]||({lab:'Back to the desk',archive:'Enter the darkroom',voices:'Check another account',talk:s.page==='voices'?'Begin the interviews':'Question another witness',links:'Connect the evidence'})[next]||'Continue'
 root.insertAdjacentHTML('beforeend',`<section class="debrief" aria-labelledby="dbTitle" tabindex="-1"><article class="dbCopy">
 <div class="dbRow"><span class="label">Field note ${pad(Object.keys(s.answers).length)}</span><span>${corrected?'Corrected · ':''}+${pts} / 40</span></div>
 <h1 id="dbTitle">${q.concept}</h1>
 ${why?`<p class="dbError">${why}</p>`:''}
 <p>${q.why}</p>${extra?`<p class="dbExtra">${extra}</p>`:''}
 <details><summary>Go deeper</summary><p>${q.deep}</p></details>
 ${act('after',nav,'action','next')}
 </article></section>`)
 root.querySelector('.debrief').focus({preventScroll:true})
}
function close(){if(modal==='pair')$('#pair')?.reset();overlay.close();modal=''}
function shell(title,body,style=''){
 overlay.className=style
 overlay.innerHTML=`<div class="panelInner"><div class="panelTop"><h2 id="dialogTitle">${title}</h2>${iconButton('close','Close','close')}</div>${body}</div>`
 if(!overlay.open)overlay.showModal()
 overlay.scrollTop=0
}
function settings(){
 modal='settings'
 const pref=(k,t)=>`<label class="toggleLine">${t}<input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}></label>`
 shell(home?'Settings':'Game menu',`
 ${s?.pair?`<div class="pair-status"><b>${html(s.pair.team)}</b><span data-team-sync>${html(syncText(s))}</span></div>${act('ranks','Leaderboard','quiet','trophy')}`:''}
 ${home?'':`<div class="panel-context"><span>${chapters[chapterOf(s.page)][0]}</span><b>${score(s.answers)} / ${maxScore}</b></div>`}
 ${document.fullscreenEnabled?act('full','Full screen','quiet','full'):''}
 ${pref('sound','Music and sound')+pref('caption','Describe sounds and footage')+pref('guides','Show tutorial pointers')+pref('still','Reduce motion')}
 <p class="sub">Use Guide to repeat a pointer. Choose it again for a hint. Press N for your notebook and Esc to close a page. Earn 40 points on the first try or 20 after a correction. You can review both choices in your notebook.</p>
 <div class="panelButtons">${act('close',home?'Back':'Resume')}${!home?act('home','Title screen','ghost'):''}${act('references','Reading list','ghost')}</div>`)
}
function journal(tab='evidence'){
 modal='journal'
 const section=(k,t)=>`<button data-act="tab-${k}" aria-pressed="${tab===k}">${t}</button>`
 shell('Field notebook',`<nav class="panelTabs">${section('evidence','Evidence')+section('lessons','Concepts')+section('notes','My notes')}</nav>
 ${entries(s,tab)}`,'journal')
}
function download(){
 saveText('MINDLOCK-report.txt',['MINDLOCK  /  The Vanished Monograph',s.pair?.team||'','Case report     '+score(s.answers)+' / '+maxScore,'',
 ...groups.flatMap((g,i)=>[chapters[i][0].toUpperCase()+'     '+g.reduce((t,id)=>t+points(id,s.answers[id]),0)+' / '+g.length*40,...g.map(id=>{const q=questions[id];return [q.concept+'  +'+points(id,s.answers[id]),'First choice — '+s.choices[id],...(isCorrection(id,s.answers[id])?[s.extras.attempts[id].reason,'Corrected — '+s.extras.attempts[id].solution]:[]),q.why,q.deep,''].join('\n')})]),
 'Confidence before replay — '+s.confidence,'First association — '+(s.word||'Skipped'),'My notes',s.notes,'',...sources.map(row=>row.join('  '))].join('\n'))
}

const small=text=>"<div class=kicker>"+text+"</div>"
async function request(body){
 const r=await fetch('/api/standings',{method:body?'POST':'GET',...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{}),cache:'no-store',signal:AbortSignal.timeout(14000)})
 const result=await r.json().catch(()=>({}))
 if(!r.ok||!Array.isArray(result.rows))throw Error(result.message||'The leaderboard is unavailable. Your case is still saved here.')
 return result
}
async function ranks(data){
 modal='ranks'
 if(!data)shell('Leaderboard','<p role="status">Reading workshop scores…</p>')
 try{
  if(!data){
   sync()
   const live=await session(null,true)
   if(modal!=='ranks')return
   if(live.open&&(!pinned||live.room===pinned)){
    shell('Live standings',standingList(live.rows,s))
    return
   }
   if(pinned||s?.pair||!s){
    shell('Leaderboard','<p>'+ (pinned?'This workshop session is closed. Only the organisers can see past standings.':'Live team standings appear here when OSC opens MINDLOCK. Practice scores stay on this device.')+'</p>'+btn('ranks','Refresh','quiet','reset'))
    return
   }
  }
  const {rows,count}=data||await request()
  if(modal!=='ranks')return
  shell('Leaderboard',`${small('Workshop &nbsp; / &nbsp; '+count+' posted')}${s?.posted?'<p class="record">Your score was posted as '+html(s.posted)+'.</p>':''}
   ${rows.length?`<ol class="standings">${rows.map((r,i)=>`<li><span>${pad(i+1)}</span><b>${html(r.alias)}</b><strong>${r.score}</strong></li>`).join('')}</ol><p class="sub">Top 25 by case score. Ties appear in submission order.</p>`:'<p class="empty">No scores yet. Complete the investigation to post yours.</p>'}
   ${btn('ranks','Refresh','quiet','reset')}`)
 }catch(e){if(modal==='ranks')shell('Leaderboard','<p>'+html(e.message)+'</p>'+btn('ranks','Retry','quiet','reset'))}
}
function submitScore(){
 if(s.posted)return ranks()
 modal='submit'
 shell('Post your score',`<p>Choose a team alias. Anyone with the game link can see the alias and score. Avoid real names and student IDs.</p>
 <form id="posting"><label for="alias">Team alias</label><input required id="alias" maxlength="24" minlength="2" placeholder="Night shift" autocomplete="off"><p class="sub">Your answer numbers are sent for scoring. The workshop stores your alias, points, chapter totals, submission time and a random case ID. Notes and personal reflections stay here.</p><p id="postMsg" role="status"></p><button class="primary" type="submit">Post ${score(s.answers)} points</button></form>`)
 $('#alias').focus()
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='posting')return
 e.preventDefault()
 if(busy||s.posted)return
 const prev=s,alias=$('#alias').value.trim()
 prev.runId??=crypto.randomUUID()
 save();busy=true
 $('#posting button').disabled=true;$('#postMsg').textContent='Saving score…'
 try{
  const response=await request({id:prev.runId,alias,answers:prev.answers})
  prev.posted=response.alias||alias;save()
  if(prev===s&&!home&&s.page==='report')render()
  if(modal==='submit'&&prev===s)ranks(response)
 }catch(err){
  if($('#postMsg')){$('#postMsg').textContent=err.message;$('#posting button').disabled=false}
 }finally{busy=false}
})
function showHint(){
 if(s.lesson)return
 if(!pointers?.visible()&&pointers?.replay())return
 if(hint){modal='hint';shell('Next move','<p>'+html(hint)+'</p>')}
}
function settingsChange(k,v){
 prefs[k]=v
 if(k==='sound'){enable(v);updateTools();if(v)sfx('switch')}
 else if(k==='still')document.body.classList.toggle('still',v)
 else if(k==='guides')v?pointers?.replay():pointers?.dismiss()
 if((k==='caption'||k==='sound')&&!home&&!s.lesson&&s.page==='lab'&&s.extras.lab?.open==='safe')render()
 else if(k==='caption'&&!home&&s.page==='watch'&&!s.lesson)render()
 save()
}
overlay.addEventListener('change',e=>{if(e.target.dataset.pref)settingsChange(e.target.dataset.pref,e.target.checked)})
overlay.addEventListener('input',e=>{if(e.target.id==='notes'){s.notes=e.target.value;save()}})
overlay.addEventListener('cancel',()=>{if(modal==='pair')$('#pair')?.reset();modal=''})
overlay.addEventListener('click',e=>{
 if(e.target===overlay)close()
 const print=e.target.closest('[data-photo]')
 if(print){sfx('paper');flipImage(print)}
})
document.addEventListener('fullscreenchange',updateTools)
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act],[data-do]')
 if(!b||b.disabled)return
 const a=b.dataset.act||b.dataset.do
 if(a!=='sound'&&prefs.sound)enable(true)
 switch(a){
  case 'full':if(overlay.open)close();(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Full screen unavailable'));break
  case 'sound':settingsChange('sound',!prefs.sound);break
  case 'settings':settings();break
  case 'references':
    modal='references';shell('Reading list','<p>The institute and its records are fictional. These exercises explore psychology concepts and cannot assess an individual.</p>'+sources.map(([title,url])=>`<p><a href="${url}" target="_blank" rel="noopener">${html(title)} ↗</a></p>`).join(''));break
  case 'restart':modal='restart';shell('Start over?','<p>This replaces the case and private notes on this device. Live results already received by OSC are kept.</p><div class="panelButtons">'+act('start','New investigation')+act('close','Cancel','ghost')+'</div>');break
  case 'start':intake();break
  case 'resume':sync();sfx('paper');home=false;render();break
  case 'home':close();home=true;save();render();break
  case 'hint':showHint();break
  case 'after':if(advance(s)){save();sfx('paper');render()}break
  case 'close':close();break
  case 'journal':sfx('paper');journal(s.page==='report'||s.lesson?'lessons':'evidence');break
  case 'ranks':ranks();break
  case 'submit':submitScore();break
  case 'download':download();break
  default:if(a.startsWith('tab-'))journal(a.slice(4))
 }
})
document.addEventListener('keydown',e=>{
 if(game.inert||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||overlay.open||e.target.closest('input,textarea,select,[contenteditable]'))return
 if(e.key==='Escape'&&!home){if(pointers?.visible())pointers.dismiss();else settings()}
 if(e.key.toLowerCase()==='h'&&!home&&!s.lesson)showHint()
 if(e.key.toLowerCase()==='n'&&!home)journal()
 if(e.target.closest('button,summary,a,[role=slider]'))return
 if(e.key==='Enter'){
  if(home)game.querySelector('.titleNav button').click()
  else if(s.lesson)game.querySelector('[data-act=after]').click()
 }
})
render()
sync()
if(!pinned){
 // Players opening the bare game URL can find an existing workshop save.
 session().then(r=>{
  if(!r.open||!home||modal||pinned)return
  const live=read(slot(r.room),null)
  if(live?.pair?.token&&Object.hasOwn(routes,live.page)){s=live;setRoom(r.room);render();sync()}
  else if(s){s=null;setRoom(r.room);render()}
 }).catch(()=>{})
}
