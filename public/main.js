import {$,html,pad,ic,btn,tool,start,brand,art,frame,face,saveText} from './ui.js'
import {chapters,chapterOf,camera,notes,questions,people,pairs,order,groups,ids,points,score,maxScore,sources} from './case.js'
import {enable,sfx,playSample} from './sound.js'

const root=$('#game'), overlay=$('#overlay'), key='mindlock:402:v1'
let local=true
function read(k,def){
 try{return JSON.parse(localStorage.getItem(k))??def}catch{local=false;return def}
}
const fresh=()=>({page:'brief',answers:{},notes:'',evidence:[],confidence:'',feedback:'',who:'',frame:0,hints:0,word:'',path:[],timeline:[4,1,5,0,3,2],started:Date.now()})
let s=read(key,null), prefs=read(key+':prefs',{sound:true,still:false,caption:false}),home=true
let detail='', modal='', picked=null, swap=null, toastTimer, timer, playing=false, sheet=0, busy=false, lastPage='', fit=false
let state={}
function save(){
 try{localStorage.setItem(key+':prefs',JSON.stringify(prefs));if(s)localStorage.setItem(key,JSON.stringify(s))}catch{local=false}
}
function toast(message){
 $('#alert').textContent=message
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#alert').textContent='',3300)
}
function putNote(id){if(notes[id]&&!s.evidence.includes(id))s.evidence.push(id)}
const answered=k=>Object.hasOwn(s.answers,k)
const nextIn=i=>groups[i].find(k=>!answered(k))
const small=(text)=>`<div class="kicker">${text}</div>`
const bg=name=>`<div class="scene bg-${name}" style="background-image:url(${art(name)})"></div>`
const info=()=>`<div class="row tools">${tool('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'mute')}${document.fullscreenEnabled?tool('full','Toggle full screen',document.fullscreenElement?'exit':'full'):''}${tool('options','Settings','gear')}</div>`
function menu(){
 return `${bg('cover')}<div class="home-shade"></div><header class="mast">${brand}${info()}</header>
 <section class="menu">
 <div class="edition"><span></span> Case file &nbsp; 01</div>
 <h1 class="wordmark" aria-label="Mindlock">MINDL<span>O<i></i></span>CK</h1>
 <div class="subtitle">The Vanished Monograph</div>
 <div class="nav-stack">
 ${start(s?'continue':'new',s?(s.finished?'View case report':'Continue investigation'):'Begin investigation',s?'play':'file')}
 ${s?btn('restart','New investigation','menu-link','reset'):''}
 ${btn('guide','How to play','menu-link','book')}${btn('ranks','Leaderboard','menu-link','trophy')}
 </div></section>
 <footer class="home-foot"><span>${ic('clock')} 30–40 min <b>/</b> 7 chapters</span>${btn('credits','Credits','bare')}</footer>`
}
function head(){
 const c=chapterOf(s.page)
 return `<header class="top"><div class="loc">${tool('pause','Case menu','menu')}<div><div class="chapter">Chapter ${pad(c+1)} <span>/ 07</span></div><strong>${chapters[c][0]}</strong></div></div>
 <div class="row toolbar"><span class="points" aria-label="${score(s.answers)} points">${ic('trophy')}${score(s.answers)} <span>pts</span></span>${btn('journal','<span>Notebook</span>','bar','note','aria-label="Notebook"')}${tool('hint','Get a hint','hint')}${tool('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'mute')}</div></header>`
}
function briefing(){
 return `${bg('cover')}<div class="home-shade"></div><div class="brief panelScroll"><div class="story">
 ${small('Bengaluru &nbsp; / &nbsp; 06:40 &nbsp; / &nbsp; Room 402')}<h1>Four years of work.<br>Gone overnight.</h1>
 <p>Someone has erased the institute’s monograph, a study of how memories change. Its only backup is missing from the lab safe.</p>
 <p>The fellowship panel meets at nine. As its investigator, you need to recover the drive and explain what happened before anyone is blamed.</p>
 <div class="inset"><strong>Your first lead</strong>Security recovered four frames. Count how many show a person in the corridor. You’ll give your account before seeing them again.</div>
 <div class="actions">${start('watch','Review footage','play')}${btn('guide','How to play','quiet','book')}</div></div></div>`
}
function video(review=false,n=s.frame){
 return `<figure class="footage">${frame(n,prefs.caption?camera[n]:'Monochrome corridor still '+(n+1))}<div class="camTop"><span>CAM 04 &nbsp; / &nbsp; EAST</span><span>23:14:${pad([3,9,16,21][n])}</span></div>
 <div class="camBase"><span>STJ &nbsp; SEC.</span> <span>${pad(n+1)} / 04</span></div></figure>
 ${prefs.caption?`<p class="capt">${camera[n]}</p>`:''}
 ${review?`<div class="row scrub">${camera.map((_,i)=>btn('seek:'+i,'Frame '+(i+1),i===n?'quiet selected':'quiet')).join('')}</div>`:''}`
}
function watch(){
 return `<section class="screen cinema"><div class="cinematic"><div class="row between"><h2>Count the frames with a person.</h2>${btn('caption','Descriptions','quiet'+(prefs.caption?' selected':''),'list','aria-pressed="'+prefs.caption+'"')}</div>${video()}
 <div class="row movie"><div class="row">${s.frame!==3?btn(playing?'stop':'run',playing?'Pause':'Play', 'quiet',playing?'pause':'play'):''}
 <div class="barTime">${camera.map((_,i)=>`<i class="${i<=s.frame?'watched':''}"></i>`).join('')}</div></div>
 ${s.frame===3?start('recall','Record account','note'):btn('advance','Next frame','primary','next')}</div>
 <p class="sub">Use Play for automatic playback or step through each frame at your own pace.</p></div></section>`
}
function choices(id){
 let q=questions[id]
 return `<div class="decision"><h2>${q.title}</h2><div class="choices">${q.options.map((v,i)=>btn('pick:'+id+':'+i,'<kbd>'+String.fromCharCode(65+i)+'</kbd><span>'+v+'</span>','option')).join('')}</div></div>`
}
function recall(){
 let id=nextIn(0)
 if(!id)return `<section class="screen"><div class="spread"><div>${video(true,sheet)}</div><div>${small('Camera 04 &nbsp; / &nbsp; Review')}<h1>Check your account</h1><p>The figure uses a card. A pale object is left behind. Security also recovered the entry reader log.</p><div class="inset">Your notebook now holds the camera record. You can reopen it at any time.</div>${start('lab','Enter Room 402','file')}</div></div></section>`
 return `${bg('bench')}<section class="screen centered"><div class="focus">${small('First account &nbsp; / &nbsp; '+pad(groups[0].indexOf(id)+1)+' of 03')}${id==='bench'&&!s.confidence?'':choices(id)}${id==='bench'&&!s.confidence?`<div class="confidence"><h2>How sure are you about what you saw on the bench?</h2><p>Record your confidence before describing the object. This part is unscored.</p><div class="row wrap">${['Low','Medium','High'].map(c=>btn('confidence:'+c,c,'quiet')).join('')}</div></div>`:''}${id==='bench'&&s.confidence?`<p class="sub">Confidence recorded · ${s.confidence}</p>`:''}</div></section>`
}
function mark(id,value,chosen){
 if(answered(id))return
 if(id==='bench'&&!s.confidence){toast('Choose a confidence level first. It won’t affect your score.');$('.confidence button')?.focus();return}
 const q=questions[id]
 if(!Number.isInteger(value)||value<0||value>=q.options.length)return
 putNote(id)
 s.answers[id]=value;s.feedback=id
 if(chosen)s.path.push([id,chosen])
 if(points(id,value)>0)sfx('found');else sfx('paper')
 if(id==='recover')s.recovery=value===2?2:-1
 detail='';render()
}
function lesson(id,review=false){
 const q=questions[id],a=s.answers[id],p=points(id,a)
 const who=Object.keys(people).find(k=>people[k].q===id),person=people[who]
 const pick=s.path.find(z=>z[0]===id)?.[1]||q.options[a]
 return `<article class="lesson">
 <div class="lessonTop">${small(p===40?'Supported':p?'Useful follow-up':'Reconsider')}<span>+${p} pts</span></div>
 ${person?`<div class="reaction">${face(who,p===40?2:1)}<div>${small(person.name)}<blockquote>“${person.replies[a]}”</blockquote></div></div>`:''}
 <p class="your">You chose <b>${html(pick)}</b></p>
 ${q.pitfalls[a]?`<p>${q.pitfalls[a]}</p>`:''}
 <h2>${q.concept}</h2>
 ${id.startsWith('link')?`<p class="correction">${pairs[+id.at(-1)][0]} + ${pairs[+id.at(-1)][2]}</p>`:''}
 <p>${q.why}</p>
 ${person?probe(person,who,id,review):''}
 ${person&&(review||s.follow?.[id])?`<p class="record">${person.record}</p>`:''}
 ${id==='order'?`<ol class="timelist">${order.map(o=>'<li><b>'+o[0]+'</b>'+o[1]+'</li>').join('')}</ol>`:''}
 ${id==='cue'&&s.word?`<p class="record">Your first association was “${html(s.word)}”. The archive uses the participant’s answer.</p>`:''}
 <details><summary>Go deeper</summary><p>${q.deep}</p></details>
 ${review||(person&&!s.follow?.[id])?'':`<div class="actions">${start('after',person?'File statement':'Continue','check')}${notes[id]&&!person?'<span class="sub">Filed in notebook</span>':''}</div>`}</article>`
}
function probe(person,who,id,review){
 const route=s.follow?.[id]
 const cordial=points(id,s.answers[id])===40
 const [question,answer,notice]={
  maya:['“When did the colour first come up?”','I was still on the bus when he called. By the time I got home I could see that bench as if I’d been there.','Asking when a detail surfaced helps separate the event from later information.'],
  vance:['“What did the panel actually ask for?”','A plan to fix the table. I added that line about his fellowship before I hit send.','Distinguish a written instruction from the extra pressure applied by someone in authority.'],
  julian:['“What did you want to happen at nine?”','For them to say we’d have to wait. I thought one extra night would be enough to find the original.','Wanting a delay is evidence of a possible motive. You still need evidence of action.']
 }[who]
 if(!route&&review)return ''
 if(!route)return `<div class="follow"><strong>${cordial?'Clarify the account':'Reopen the conversation'}</strong><p>Choose a follow-up. This will shape the statement you file.</p>
 ${btn('follow:words',question,'option')}${btn('follow:record','“Could we check the written record together?”','option')}</div>`
 let record=route==='record'
 return `<div class="inset"><strong>${record?'A document check':'In their own words'}</strong>“${record?person.repair:answer}”<p>${record?'A record can anchor a time or a phrase. Check who wrote it before treating it as an independent source.':notice}</p></div>`
}
function feedback(){
 const id=s.feedback
 return `${bg('bench')}<section class="screen centered"><div class="focus feedback">${lesson(id)}</div></section>`
}
function after(){
 const id=s.feedback;s.feedback='';s.who='';sheet=0;state={}
 if(s.page==='links'&&!nextInLink())return render()
 let jump={order:'counter',counter:'recover',recover:'recover',verdict:'red',red:'ethics',ethics:'end'}
 if(jump[id])return go(jump[id])
 render()
}
function shell(title,content,wide=false){
 overlay.innerHTML=`<div class="modalHead"><h2 id="dialogTitle">${title}</h2>${tool('close','Close','close')}</div><div class="modalContent">${content}</div>`
 overlay.className=wide?'big':''
 if(!overlay.open)overlay.showModal()
 overlay.scrollTop=0
 overlay.querySelector('button')?.focus({preventScroll:true})
}
function close(){overlay.close();modal=''}
function open(which){
 if(playing){halt();render()}
 modal=which
 switch(which){
 case 'guide':shell('How to play',`<div class="guide">
 ${[['focus','Watch closely','Study the four images at your own pace. Record your first impressions, then compare them with the film.'],['lens','Search by touch or mouse','Select objects in each room. Use the object list or Tab to reach every object. Look for a second side to a page or tag.'],['note','Make a case','Your notebook keeps clues and explanations. Write your own theory there. Only your first answer scores, and every answer moves the story forward.'],['swap','Question and connect','Choose what to ask each witness. Drag evidence together on the board, or select two cards in sequence.'],['trophy','Compare results','There are 25 decisions worth up to 40 points each. Hints are free. Posting a score is optional.']].map(([i,t,v])=>`<section>${ic(i)}<div><strong>${t}</strong><p>${v}</p></div></section>`).join('')}
 </div><p class="sub">Progress and notes save in this browser. Use A–D to answer, Tab to reach objects and Esc to close panels. Use the case menu to return to the title.</p>${start('close','Got it','check')}`);break
 case 'pause':shell('Case menu',`<p>${local?'Progress saves automatically in this browser.':'Storage is unavailable. Keep this tab open.'}</p><div class="stack">${start('close','Resume','play')}${btn('guide','How to play','quiet','book')}${btn('options','Settings','quiet','gear')}${btn('home','Return to title','quiet','back')}</div>`);break
 case 'options':shell('Settings',`<div class="opts">${[['sound','Sound and ambience'],['caption','Visual descriptions and sound cues'],['still','Reduce motion']].map(([k,v])=>btn('toggle:'+k,v+'<b>'+ (prefs[k]?'On':'Off')+'</b>','setting','','aria-pressed="'+prefs[k]+'"')).join('')}</div><p class="sub">Sound starts on interaction. All audio evidence has a visual equivalent.</p>${start('close','Done','check')}`);break
 case 'credits':shell('About Mindlock',`<p><b>The Vanished Monograph</b> is an original workshop mystery for psychology students. The institute, characters and records are fictional. The score reflects decisions in this story only.</p><p>Created for MINDLOCK OSC. Original generated illustrations, procedural sound and locally hosted DM Sans, DM Mono and Barlow Condensed.</p>${small('Reading room')}<div class="refs">${sources.map(([t,u])=>`<a target="_blank" rel="noopener noreferrer" href="${u}">${t}</a>`).join('')}</div>`);break
 case 'restart':shell('Start a new investigation?',`<p>This replaces the current case and its private notes on this device. Posted scores stay on the leaderboard.</p><div class="actions">${start('new','Start over','reset')}${btn('close','Keep current case','quiet')}</div>`);break
 case 'journal':journal();break
 case 'hint':s.hints++;save();shell('Field hint',`<p>${hintText()}</p>${start('close','Back to the case','back')}`);break
 case 'ranks':ranks();break
 }
}
let tab='Evidence', journalFrame=0
function journal(){
 const content=tab==='Evidence'?`<div class="entries">${s.evidence.length?s.evidence.map((id,i)=>`<section>${small('Exhibit '+pad(i+1))}<h3>${notes[id][0]}</h3><p>${notes[id][1]}</p></section>`).join(''):'<p>Verified details appear here as you investigate.</p>'}</div>`
 :tab==='Concepts'?(Object.keys(s.answers).map(id=>`<details><summary>${questions[id].concept}</summary>${lesson(id,true)}</details>`).join('')||'<p>Make your first decision to unlock a concept.</p>')
 :tab==='Film'?video(true,journalFrame):`<label for="notes">Your private notes</label><textarea id="notes" rows="10" maxlength="5000" placeholder="What did you see? What still needs checking?">${html(s.notes)}</textarea><p class="sub">Saved on this browser only. Never included in a score submission.</p>`
 shell('Notebook',`<div class="tabs">${['Evidence','Concepts',...(chapterOf(s.page)>0||(!nextIn(0)&&!s.feedback)?['Film']:[]),'Notes'].map(k=>btn('tab:'+k,k,k===tab?'current':'')).join('')}</div>${content}`,true)
}
function go(page){
 halt();close();s.page=page;sheet=0;detail='';fit=false;state={};swap=null;picked=null
 render()
}
function halt(){clearTimeout(timer);playing=false}
function run(){
 playing=true;render()
 timer=setTimeout(()=>{if(playing&&!document.hidden){s.frame++;sfx('tape');if(s.frame===3){halt();render()}else run()}else{halt();render()}},prefs.caption?6500:3300)
}
function render(){
 save()
 const page=home?'home':s.page, signature=page+':'+(s?.feedback||'')+':'+detail
 document.body.classList.toggle('still',prefs.still)
 root.className=home?'home':'game page-'+page
 let screens={brief:briefing,watch,recall,...moreScreens()}
 root.innerHTML=home?menu():head()+(s.feedback?feedback():screens[page]())
 if(lastPage!==signature){root.focus({preventScroll:true});lastPage=signature}
 if(!local)toast('Local saves unavailable. Keep this window open to play.')
 if(!home&&!s.feedback)decorate();warmup(page)
}
function act(action){
 const [a,x,y]=action.split(':')
 if(!['sound','sample','toggle'].includes(a)){enable(prefs.sound);sfx('click')}
 if(['options','guide','credits','restart','pause','journal','ranks','hint'].includes(a)){tab='Evidence';open(a);return}
 if(a==='close'){close();return}
 if(a==='full'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Full screen unavailable'));return}
 if(a==='sound'||a==='toggle'){
  const prop=x||'sound';prefs[prop]=!prefs[prop];enable(prefs.sound);save()
  if(prop==='sound'&&prefs.sound)sfx('found')
  if(a==='sound'){const b=$('[data-do=sound]');b.innerHTML=ic(prefs.sound?'sound':'mute');b.title=prefs.sound?'Mute sound':'Enable sound';b.setAttribute('aria-label',b.title);return}
  render();open('options');return
 }
 if(a==='tab'){tab=x;return journal()}
 if(a==='home'){close();home=true;return render()}
 if(a==='new'){home=false;s=fresh();journalFrame=0;sfx('paper');return go('brief')}
 if(a==='continue'){home=false;return go(s.finished?'report':s.page)}
 if(a==='run'){sfx('tape');return run()}
 if(a==='stop'){halt();return render()}
 if(a==='advance'){halt();s.frame=Math.min(s.frame+1,3);sfx('tape');return render()}
 if(a==='caption'){halt();prefs.caption=!prefs.caption;return render()}
 if(a==='confidence'){s.confidence=x;render();$('.decision button')?.focus({preventScroll:true});return}
 if(a==='pick')return mark(x,+y)
 if(a==='follow'){
  s.follow??={};s.follow[s.feedback]=x;sfx('paper');render()
  $('.inset')?.scrollIntoView({block:'nearest'});return
 }
 if(a==='after')return after()
 if(a==='seek'){if(modal==='journal'){journalFrame=+x;return journal()}sheet=+x;return render()}
 if(['watch','recall','lab','archive','voices','talk','links','verdict'].includes(a)){sfx('paper');return go(a)}
 special(a,x,y)
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-do]')
 if(target&&!target.disabled)act(target.dataset.do)
 if(e.target===overlay){const r=overlay.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}
})
document.addEventListener('input',e=>{if(e.target.id==='notes'){s.notes=e.target.value;save()}})
document.addEventListener('fullscreenchange',()=>{if(home)render()})
document.addEventListener('keydown',e=>{
 if(overlay.open||home||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(/^[a-d]$/i.test(e.key)&&$('.decision')){
  const options=document.querySelectorAll('.decision .option')
  options[e.key.toUpperCase().charCodeAt(0)-65]?.click()
 }
 if(e.key!=='Escape')return
 e.preventDefault();if(detail)act('backRoom');else open('pause')
})
overlay.addEventListener('cancel',()=>{modal=''})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){halt();render()}})

// Scene hit areas are expressed in the coordinates of each illustration.
const rooms={
 lab:[
 ['print','Printer',6,47,22,22],['terminal','Workstation',35,34,17,29],
 ['drawer','Desk drawer',31,71,28,24],['safe','Wall safe',80,23,19,36],
 ['lamp','Desk lamp',53,31,11,29],['photo','Pinned photos',80,2,19,20],
 ['book','Desk diary',30,61,12,8],['coat','Chair',65,61,29,37],
 ['brain','Teaching model',0,20,6,22],['window','Window',15,1,40,31]],
 archive:[
 ['cue','Tape recorder',1,30,26,39],['key','Card catalogue',37,36,28,32],['tag','Tagged cabinet',72,17,16,59],
 ['diary','Logbook',83,84,16,15],['files','Storage boxes',34,65,28,18],['moon','Window',89,2,11,47]]
}
const extras={
 lamp:['A warm bulb','The filament is still warm. The opening technician says she switched it on at 06:32. A recent change in the room can look like a trace of last night.'],
 photo:['Two winter mornings','Old photographs show the institute before the east wing was built. Both show the same tower from different angles.'],
 book:['Personal diary','“Friday. Panel at nine. Bring the original counts.” The entry is unsigned.'],
 coat:['A staff scarf','Maya says she leaves it here for the morning shift. A personal item can stay in a place long after its owner leaves.'],
 brain:['Teaching model','Removable sections show the temporal lobes. The lab uses it in a lecture about the role of the hippocampus in forming new episodic memories.'],
 window:['West lawn','The windows look out on the old college tower. The corridor in the recording runs along the opposite side.'],
 diary:['Duty book','“Do not reconnect equipment while the service tag is in place. Contact facilities for access.”'],
 files:['Archive cartons','These boxes hold the first year of the study. A note inside the lid says the Year 2 index has moved to the wooden drawers.'],
 moon:['East wing','A small sign requests silence during recording. The sound booth shares a wall with Room 402.']
}
function room(){
 const isLab=s.page==='lab',g=isLab?1:2,group=groups[g],found=group.filter(answered).length,done=!nextIn(g)
 if(detail)return inspect()
 const name=isLab?'Room 402':'Research archive'
 const task=isLab?'Inspect the desk and the safe. Select objects in the illustration.':['Start with the reel-to-reel recorder on the left.','Find the card index for the recorded response.','Look for the service tag hanging from the cabinet.'][found]
 return `<section class="playroom ${fit?'fit':''}"><div class="pan"><div class="stage">
 <img src="${art(s.page)}" alt="${isLab?'A study with a printer, desktop monitor, open drawer and wall safe':'An archive with a recorder, wooden catalogue and tagged metal cabinet'}" draggable="false">
 ${rooms[s.page].map(([id,title,x,y,w,h])=>`<button class="hot ${answered(id)?'seen':''}" data-do="look:${id}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${title}${answered(id)?', examined':''}"><span>${ic(answered(id)?'check':'lens')}${title}</span></button>`).join('')}
 </div></div><div class="panControls">${btn("zoom",fit?"Enlarge room":"Fit room","bare","lens")}<span>${fit?"Full view":"Swipe to explore"}</span></div><div class="mobileList">${objectList(true)}</div></section>
 <footer class="searchbar"><div><div class="roomTitle"><h2>${name}</h2><span>${found} / ${group.length} leads</span></div>
 <p>${done?(isLab?'A reel number is pencilled on the proof. The recordings are next door.':'The drive is still missing. Three people have agreed to speak.'):task}</p></div>
 <div class="row">${btn('objects','Object list','quiet','list')}${done?start(isLab?'archive':'voices',isLab?'Open archive':'Hear statements','next'):''}</div></footer>`
}
function objectList(short){
 return rooms[s.page].filter(([id])=>!short||!extras[id]).map(([id,t])=>btn('look:'+id,t,'quiet '+(answered(id)?'selected':''),answered(id)?'check':'lens')).join('')
}
function look(id){
 close()
 if(extras[id]){
  const [,title,x,y,w,h]=rooms[s.page].find(r=>r[0]===id)
  shell(extras[id][0],`<div class="crop" role="img" aria-label="${title}" style="background-image:url(${art(s.page)});background-size:${Math.min(590,10000/(w+10))}%;background-position:${x/(100-w)*100}% ${y/(100-h)*100}%"></div><p>${extras[id][1]}</p>${btn('close','Back to the room','quiet','back')}`);return
 }
 if(s.page==='archive'&&!answered(id)&&id!==nextIn(2)){
  shell('A missing reference',`<p>${nextIn(2)==='cue'?'The catalogue needs a response word. Check reel 17 on the tape recorder.':'The service tag carries a ticket number. Find the corresponding card in the catalogue first.'}</p>${btn('close','Keep looking','quiet','back')}`);return
 }
 detail=id;state={};sheet=0;sfx('paper');render()
}
function inspect(){
 const id=detail,label=rooms[s.page].find(r=>r[0]===id)[1]
 const [title,evidence,copy,action]=exhibits(id)
 const stage=answered(id)?`<h2>${notes[id][0]}</h2><p>${notes[id][1]}</p>${btn('backRoom','Return to room','quiet','back')}`:action===true?choices(id):`<h2>${title}</h2><p>${copy}</p>${action}`
 return `${bg('bench')}<section class="screen evidenceScreen"><div class="exhibit"><div class="exhibitLeft">
 <div class="row between">${btn('backRoom','Room','quiet','back')}${small(label)}</div>${evidence}
 </div><div class="exhibitRight">${small(answered(id)?'Filed in notebook':action===true?'Record a finding':'Object examination')}${stage}</div></div></section>`
}
const photo=(name,alt)=>`<img class="stillPhoto" alt="${alt}" src="${art(name)}">`
function printout(){
 return `<div class="sheet">
 <div class="flexline"><span>ST. JUDE’S &nbsp; / &nbsp; PROOF</span><b>23:05</b></div>
 <h2>${sheet?'Participant index':'The memory study'}</h2>
 ${sheet?`<p>Appendix B &nbsp;·&nbsp; Year 2</p>
 <table><thead><tr><th>Participant</th><th>Recording</th><th>Length</th></tr></thead>
 <tbody>${[['021','16','09:10'],['022','17','11:34'],['023','17','11:34'],['024','18','04:23']].map(([a,b,c])=>`<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>
 <div class="ink">Check reel 17 before review.</div>`:`<p>Four years of interviews on the reliability of delayed recall</p><div class="stub">Job 907 &nbsp; / &nbsp; 42 pages<br>Sent from J. Mercer’s office<br>Output · Room 402</div><div class="ink">See the fold on page 14</div>`}
 <div class="flexline endline"><span>RESEARCH COPY</span><span>${sheet?'14':'01'} / 42</span></div></div>
 <div class="row wrap center">${btn('sheet',sheet?'Cover page':'Turn to page 14','quiet','swap')}</div>`
}
function terminal(){
 return `<div class="monitor"><div class="termHd">SJRI &nbsp; / &nbsp; WORKSTATION 402</div>
 <p>Read-only session &nbsp; · &nbsp; 06:44</p>
 <div class="terminalText">${!sheet?'23:30 &nbsp; Corridor Wi-Fi outage<br>23:34 &nbsp; Router back online<br>06:31 &nbsp; Folder missing<br><br>1 linked device log':`21:00 &nbsp; Cable disconnected<br>21:01 &nbsp; Offline mode<br>23:23 &nbsp; Local console<br> &nbsp; &nbsp; &nbsp; Monograph erased<br>06:31 &nbsp; Still offline`}</div></div>
 <div class="row center wrap">${btn('sheet',sheet?'Show network log':'Read local log','quiet','list')}</div>`
}
function inventory(){
 return `<div class="inventory">
 <div class="polaroid"><div class="casephoto"><div class="device"></div></div><p>01 &nbsp;·&nbsp; ML-17 &nbsp; / &nbsp; Near</p></div>
 <div class="polaroid"><div class="casephoto far ${state.aligned?'aligned':''}"><div class="device"></div></div><p>02 &nbsp;·&nbsp; ${state.aligned?'Aligned':'Far, tilted'}</p></div></div>
 <div class="row center">${btn('align',state.aligned?'Restore angles':'Align views','quiet','focus')}</div>`
}
function sampleButtons(){
 const cues=['Low · Low &nbsp; &nbsp; HIGH','High · High &nbsp; &nbsp; LOW','Low &nbsp; &nbsp; High · High']
 return `<div class="sampler">${['X','0','1','2'].map((n,i)=>btn('sample:'+n,`<span>${['Hallway · 23:26','A · Printer feed','B · Safe latch','C · Door chime'][i]}<small>${prefs.caption||state.visual?cues[i?i-1:1]:''}</small></span>${state[n]?ic('check'):''}`,'quiet'+(state.last===n?' selected':''),'play')).join('')}</div>
 ${btn('visual',state.visual||prefs.caption?'Hide sound cues':'Show sound cues','bare','list')}`
}
function exhibits(id){
 const seen=answered(id)
 switch(id){
 case 'print':return ['A folded proof',printout(),'The corner of one page sticks out of a 42-page print job. Find the two rows that share a recording.',state.read||seen?true:btn('sheet','Unfold the page','primary','file')]
 case 'terminal':return ['Seven minutes apart',terminal(),'Security copied the network summary and the workstation log. Check both before deciding what the outage means.',state.read||seen?true:start('sheet','Open linked log','list')]
 case 'drawer':return state.open||seen?['Two photographs',inventory(),'The two photos were taken at different distances and angles. Align the views to check the inventory case. The cut corner and the two rivets are visible in both.',state.aligned||state.read||seen?true:start('align','Compare outlines','focus')]:
 ['Something behind the files',photo('folders','Open drawer with a photograph behind a file'),'A pair of white edges peeks above the divider. Pull the drawer out and lift the file.',start('uncover','Pull out the file','file')]
 case 'safe':return ['A sound through the wall',`<div class="safeGrid">${photo('safeopen','An empty foam cradle inside the open safe')}${sampleButtons()}</div>`,'Compare the hallway audio with three references. Listen to the order of high and low sounds. You can also use the visual cues.',state.X&&state[0]&&state[1]&&state[2]||state.visual||prefs.caption||seen?true:`<p class="sub">Play all four samples or reveal the sound cues. Playing a sample enables sound.</p>`]
 case 'cue':return ['The word on the reel',`${photo('recorder','Reel-to-reel tape deck')}${state.read||seen?`<div class="transcript">${small('Reel 17 &nbsp; / &nbsp; transcript')}<p>Examiner &nbsp; “Cold.”</p><p>Participant &nbsp; “Glass.”</p><p>Examiner &nbsp; “Once more. Cold.”</p><p>Participant &nbsp; “Still glass.”</p></div>`:''}`,'Before reading the transcript, what comes to mind when you hear “cold”? Pick your own association. This part is unscored.',
 state.read||seen?true:`<div class="actions">${['Ice','Winter','Glass','Something else'].map(w=>btn('word:'+w,w,'quiet')).join('')}</div>`]
 case 'key':return ['Find the response drawer',state.open||seen?`<div class="sheet cardIndex"><div class="flexline">GLASS <b>17</b></div><h2>Cross-index</h2><p>One label fits all three.</p><div class="cueList">Piano &nbsp; _____<br>Map &nbsp; _____<br>Lock &nbsp; _____</div><div class="endline">Ticket 884 enclosed</div></div>`:`<div class="catalog">${['A – C','D – F','G – I','J – L','M – O','P – R','S – U','V – Z'].map((v,i)=>btn('pull:'+i,'<span>'+v+'</span>','wood')).join('')}</div>`, 'The cards are filed alphabetically by the recorded response. Find the drawer for GLASS.',state.open||seen?true:`<div class="record">${state.miss?'That drawer holds different words. Which range includes G?':'Select a brass handle.'}</div>`]
 case 'tag':return ['The paper tag',`<div class="tag sheet"><i></i><div class="flexline">FACILITIES <b>#884</b></div>${sheet||seen?`<h2>Power isolated</h2><p>16:30 &nbsp;·&nbsp; Signed J. Mercer</p><div class="ink">Disconnected until Friday</div><p>Access by facilities key.</p>`:`<h2>Unit B-4</h2><p>Thermal incubator</p><div class="stamp">Out of order</div><p>Service note on reverse.</p>`}</div>${!seen?btn('sheet','Turn tag over','quiet','swap'):''}`, 'The ticket number matches the slip behind card 17. Turn it over to see who signed it.',state.read||seen?true:start('sheet','Read the reverse','swap')]
 }
}
function lineup(){
 const talk=s.page==='talk',idx=talk?4:3,done=!nextIn(idx)
 if(s.who)return interview()
 return `${bg('bench')}<section class="screen centered"><div class="lineup"><div class="between">
 <div>${small(talk?'Interview suite &nbsp; / &nbsp; 08:00':'Statement room &nbsp; / &nbsp; 07:10')}
 <h1>${talk?'Choose your next question':'Listen to each account'}</h1></div>
 </div><p>${done?(talk?'Bring the records together. Three claims still need evidence.':'Return to the witnesses for a second interview.'):talk?'How you ask changes what they volunteer. A guarded reply is a reason to slow down.':'Three people had access. Hear each of them before deciding what the records support.'}</p>
 <div class="portraits">${Object.entries(people).map(([key,p])=>{
 let filed=answered(talk?p.q:key)
 return `<button class="person ${filed?'filed':''}" data-do="person:${key}">${face(key,filed?2:0)}<div class="name"><strong>${p.name}</strong><span>${p.role}</span>${filed?`<small>${ic('check')} Filed</small>`:''}</div></button>`}).join('')}</div>
 ${done?start(talk?'links':'talk',talk?'Build the case':'Begin interviews','next'):small(groups[idx].filter(answered).length+' of 3 filed')}</div></section>`
}
function interview(){
 const talk=s.page==='talk',p=people[s.who],id=talk?p.q:s.who
 return `${bg('bench')}<section class="screen interview"><div class="conversation">
 <div class="speaker">${face(s.who,talk?1:sheet?2:0)}<div class="name"><strong>${p.name}</strong><span>${p.role}</span></div></div>
 <div class="speech">${btn('lineup','All witnesses','bare','back')}${small(talk?'Follow-up &nbsp; / &nbsp; Interview room':'First account &nbsp; / &nbsp; '+p.time)}
 <blockquote>“${talk?p.opening:p.lines[sheet]}”</blockquote>
 ${talk||sheet?choices(id):start('listen','Continue listening','play')}
 ${!talk&&sheet?btn('listen','Hear the first part again','bare','reset'):''}</div></div></section>`
}
function objectActions(a,x){
 switch(a){
 case 'objects':shell('Inspect an object',`<div class="objlist">${objectList(false)}</div>`);break
 case 'look':look(x);break
 case 'zoom':fit=!fit;render();break
 case 'backRoom':detail='';render();break
 case 'sheet':sheet=1-sheet;state.read=true;sfx('paper');render();break
 case 'uncover':state.open=true;sfx('lock');render();break
 case 'align':state.aligned=!state.aligned;state.read=true;render();break
 case 'sample':{
   const ok=playSample(x);prefs.sound=ok;state[x]=true;state.last=x;if(!ok)state.visual=true
   render();break}
 case 'visual':if(prefs.caption){prefs.caption=false;state.visual=false}else state.visual=!state.visual;render();break
 case 'word':s.word=x;state.read=true;sfx('tape');render();break
 case 'pull':if(+x===2){state.open=true;sfx('lock')}else state.miss=true;render();break
 case 'person':{
  const id=s.page==='talk'?people[x].q:x
  if(answered(id)){shell(people[x].name,lesson(id,true));break}
  s.who=x;sheet=0;render();break}
 case 'lineup':s.who='';sheet=0;render();break
 case 'listen':sheet=1-sheet;sfx('tape');render();break
 }
}

// The board works with mouse drags, two taps or the keyboard.
const cards=[['lab','43% 40%',280],['lab','32% 19%',195],['folders','50% 34%',100],['safeopen','50% 68%',108],['entry','90% 55%',173],['vance','0% 30%',300]]
const placements=[0,4,3,5,2,1]
const nextInLink=()=>groups[5].slice(0,3).find(x=>!answered(x))
const cardName=n=>pairs[Math.floor(n/2)][n%2*2]
function board(){
 const task=nextInLink()
 const card=n=>{
  const [pic,pos,size]=cards[n]
  return `<button class="pinCard ${picked===n?'chosen':''}" data-card="${n}" data-do="card:${n}" aria-pressed="${picked===n}" aria-label="${cardName(n)}">
   <i class="brass"></i><div class="slipImg" style="background-image:url(${art(pic)});background-position:${pos};background-size:${size}%"></div>
   <strong>${cardName(n)}</strong><span>${pairs[Math.floor(n/2)][n%2*2+1]}</span></button>`
 }
 return `${bg('bench')}<section class="screen centered boardScreen"><div class="deduction">
 <div class="between"><div>${small('Evidence board &nbsp; / &nbsp; '+(task?'Link '+(+task.at(-1)+1)+' of 3':'Complete'))}
 <h2>${task?questions[task].title:'Three links established'}</h2></div>${task?'':start('order','Rebuild timeline','next')}</div>
 <p>${task?'Drag one exhibit onto another, or select two cards. Check the pair before you file it.':'The records establish a route, an opportunity and a possible reason. When did each event happen?'}</p>
 <div class="pinboard">${placements.map(card).join('')}<svg class="string" aria-hidden="true"></svg></div>
 ${task?`<div class="pairAction" aria-live="polite">${picked===null?'Choose the first exhibit.':state.other===undefined?cardName(picked)+' · Choose a second exhibit.':cardName(picked)+' + '+cardName(state.other)}<div class="row">${picked!==null?btn('clearPair','Clear','quiet','reset'):''}${state.other!==undefined?start('link','File link','pin'):''}</div></div>`:''}
 </div></section>`
}
function pick(n){
 if(!nextInLink())return
 sfx('pin')
 if(picked===null||state.other!==undefined){state.other=undefined;picked=n}
 else if(picked===n)picked=null
 else state.other=n
 render()
}
function thread(){
 const layer=$('.string')
 if(!layer)return
 const box=layer.getBoundingClientRect(),pos=n=>{
  const p=$('[data-card="'+n+'"] .brass').getBoundingClientRect()
  return [p.x+p.width/2-box.x,p.y+p.height/2-box.y]
 }
 let result=''
 const join=(a,b,temp=false)=>{
  const [x,y]=pos(a),[u,v]=pos(b)
  result+=`<path d="M${x} ${y} Q ${(x+u)/2} ${(y+v)/2+18} ${u} ${v}" stroke="${temp?'#eec166':'#cb3021'}" stroke-width="3" fill="none" ${temp?'stroke-dasharray="7 4"':''}/>`
 }
 for(let i=0;i<3;i++)if(answered('link'+i))join(i*2,i*2+1)
 if(state.other!==undefined&&picked!==null)join(picked,state.other,true)
 layer.innerHTML=result
}
function timeline(){
 return `${bg('bench')}<section class="screen centered"><div class="chronology">
 ${small('Reconstruction &nbsp; / &nbsp; 22:48 – 23:42')}<h1>Put the night in order</h1>
 <p>Swap two events by dragging or selecting them. Read from top to bottom. Your notebook has the times.</p>
 <div class="strips">${s.timeline.map((n,i)=>`<button class="event ${swap===i?'chosen':''}" data-slot="${i}" data-do="slot:${i}" aria-pressed="${swap===i}"><b>${pad(i+1)}</b><span>${order[n][1]}</span>${ic('swap')}</button>`).join('')}</div>
 <div class="actions">${start('checkOrder','File sequence','check')}${btn('journal','Read evidence','quiet','note')}</div></div></section>`
}
function chooseSlot(i){
 if(swap===null)swap=i
 else{
  const prev=s.timeline[i];s.timeline[i]=s.timeline[swap];s.timeline[swap]=prev;swap=null;sfx('paper')
 }
 render()
}
function dragHandlers(el,key,callback){
 let src=null,drag=false,x,y
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  const n=e.target.closest('[data-'+key+']')
  if(!n)return
  src=n;x=e.clientX;y=e.clientY;drag=false
 })
 el.addEventListener('pointermove',e=>{
  if(!src||!e.isPrimary)return
  if(!drag&&Math.hypot(e.clientX-x,e.clientY-y)>8){
   drag=true;src.setPointerCapture(e.pointerId);src.classList.add('moving')
  }
  if(!drag)return
  src.style.translate=(e.clientX-x)+'px '+(e.clientY-y)+'px'
  const over=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.dataset?.[key]&&n!==src)
  el.querySelectorAll('.drophint').forEach(t=>t.classList.remove('drophint'));over?.classList.add('drophint')
 })
 const release=e=>{
  if(!src||!e.isPrimary)return
  if(drag){
   const over=el.querySelector('.drophint')
   src.classList.remove('moving');src.style.translate=''
   if(over&&e.type==='pointerup'){
    e.preventDefault();callback(+src.dataset[key],+over.dataset[key])
   }else over?.classList.remove('drophint')
  }
  src=null
 }
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release)
 el.addEventListener('click',e=>{if(drag&&e.detail){e.stopPropagation();drag=false}},true)
}
function recover(){
 if(answered('recover')&&s.recovery===2)return `${bg('bench')}<section class="screen centered"><div class="recovery">
 ${small('Facilities &nbsp; / &nbsp; 08:31')}<h2>Unit B-4 is open</h2><p>Find the missing drive and select it to check its serial.</p>
 <div class="openUnit">${photo('inside','Disused incubator with paper rolls above, a drive in the middle, and jars below')}
 ${[['Rolls of charts',7,9,56,26],['Black portable drive',27,43,38,17],['Laboratory jars',62,10,28,26],['Cable',65,42,25,18],['Spare parts',12,73,63,21]].map(([t,x,y,w,h],i)=>`<button aria-label="${t}" data-do="take:${i}" class="hot" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><span>${t}</span></button>`).join('')}</div>
 </div></section>`
 return `${bg('archive')}<section class="screen centered tint"><div class="focus">${small('Search request &nbsp; / &nbsp; Ticket 884')}${answered('recover')?`<h2>Try the location on the ticket</h2><p>The first search came up empty. Facilities has the service key to unit B-4.</p>${start('retryUnit','Open B-4','lock')}`:choices('recover')}</div></section>`
}
function drive(){
 return `${bg('dawn')}<section class="brief panelScroll"><div class="story">${small('Evidence transfer &nbsp; / &nbsp; ML-17')}<h1>The serial matches.</h1>
 <p>The institute’s technician receives the drive in a sealed bag. The serial matches the one in Vance’s inventory.</p>
 <p>On a verified copy, the technician finds the missing study. Two participant records point to the same interview. The original recording is intact.</p><div class="inset">The panel wants a finding. Who moved the drive, and what were they trying to change?</div>${start('verdict','Give your finding','note')}</div></section>`
}
function single(){
 const [label,artName]=({counter:['Test a rival account','bench'],verdict:['Panel finding &nbsp; / &nbsp; 08:47','bench'],red:['One last detail &nbsp; / &nbsp; Recall','bench'],ethics:['The handover &nbsp; / &nbsp; 08:55','dawn']})[s.page]
 return `${bg(artName)}<section class="screen centered ${s.page==='ethics'?'tint':''}"><div class="focus">${small(label)}${choices(s.page)}</div></section>`
}
const endings=[
 ['entry','23:05 &nbsp; / &nbsp; The duplicate','The same voice, twice.','The original index shows one interview copied into two rows. Julian caught it while reading the proof. He had certified those rows himself.','Vance’s message had just put his fellowship at risk. He had until nine to explain.'],
 ['cover','23:23 &nbsp; / &nbsp; Room 402','“I needed one more night.”','When shown the drive and the clipping, Julian gives a signed account. He erased the working folder, opened the safe and hid the backup in the incubator.','He thought a missing file would postpone the review. He meant to restore it after correcting the count. The corridor outage was unrelated.'],
 ['dawn','09:00 &nbsp; / &nbsp; Review panel','The monograph survives.','The panel pauses publication and orders an independent recount. The original error and the decision to hide it are recorded separately. Vance’s ultimatum goes into the review.','The porter remembers seeing a colour, but the film cannot confirm it. Even a solved case has details that stay uncertain.']
]
function ending(){
 let [pic,when,title,p1,p2]=endings[sheet]
 return `${bg(pic)}<section class="brief panelScroll"><div class="story">${small(when)}<h1>${title}</h1><p>${p1}</p><p>${p2}</p><div class="actions endingAct">${start('epilogue',sheet<2?'Continue':'Open case report',sheet<2?'next':'note')}${sheet>0?btn('previous','Back','quiet','back'):''}</div></div></section>`
}
function reflection(){
 const picks=s.answers,observed=questions.bench.options[picks.bench]
 return [`You recorded “${observed}” with ${s.confidence.toLowerCase()} confidence. ${picks.bench===2?'You kept the observation separate from its interpretation.':'The frame showed an outline. Your first account added a detail the camera could not establish.'}`,
 picks.red===1?'You traced the colour claim to Maya quoting the porter.':'You attributed the colour to '+questions.red.options[picks.red].toLowerCase()+'. It entered the evidence through Maya’s account of a phone call.',
 `In the interviews, ${groups[4].filter(id=>points(id,picks[id])===40).length} of your 3 opening questions invited a free account. ${groups[4].every(id=>points(id,picks[id])===40)?'Try writing a specific follow-up that still leaves the answer open.':'Revisit your phrasing in the notebook. Which words might have supplied a detail?'}`]
}
function report(){
 const total=score(s.answers)
 return `${bg('dawn')}<section class="screen centered tint"><div class="report"><div class="between">
 <div>${small('Case 01 &nbsp; / &nbsp; Closed')}<h1>Investigation report</h1></div><div class="total">${total}<small> / ${maxScore}</small></div></div>
 <div class="reportGrid"><div><h2>Your account</h2>${reflection().map(t=>'<p>'+t+'</p>').join('')}<p class="sub">These points reflect decisions in a fictional investigation. They do not measure ability or mental health.</p></div>
 <div><h2>Chapter record</h2>${groups.map((g,i)=>`<div class="stat"><span>${chapters[i][0]}</span><b>${g.reduce((n,k)=>n+points(k,s.answers[k]),0)} / ${g.length*40}</b></div>`).join('')}</div></div>
 <div class="actions">${s.posted?btn('ranks','Leaderboard','primary','trophy'):start('submit','Post score','trophy')}${btn('download','Save report','quiet','save')}${btn('replay','Replay ending','quiet','reset')}${btn('home','Title screen','quiet','back')}</div>
 <p class="sub">${s.posted?'Posted as '+html(s.posted):'Posting is optional.'} Open Notebook to review every finding and concept.</p></div></section>`
}
function download(){
 const lines=['MINDLOCK  /  THE VANISHED MONOGRAPH','Case 01 · St. Jude’s Research Institute',score(s.answers)+' / '+maxScore+' points','',...reflection(),'']
 for(let [i,g] of groups.entries()){
  lines.push(pad(i+1)+'  '+chapters[i][0].toUpperCase())
  for(const k of g){
   let q=questions[k],pick=s.answers[k]
   lines.push(q.concept+' · '+points(k,pick)+' / 40',q.title,'Your choice — '+(s.path.find(z=>z[0]===k)?.[1]||q.options[pick]),q.why,q.deep,'')
  }
 }
 lines.push('A fictional learning activity. Scores describe case decisions only.','',...sources.map(r=>r.join('  ')))
 saveText('MINDLOCK-case-report.txt',lines.join('\n'))
}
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
  const {rows,count}=data||await request()
  if(modal!=='ranks')return
  shell('Leaderboard',`${small('Workshop &nbsp; / &nbsp; '+count+' posted')}${s?.posted?'<p class="record">Your score was posted as '+html(s.posted)+'.</p>':''}
   ${rows.length?`<ol class="standings">${rows.map((r,i)=>`<li><span>${pad(i+1)}</span><b>${html(r.alias)}</b><strong>${r.score}</strong></li>`).join('')}</ol><p class="sub">Top 25 by case score. Ties appear in submission order.</p>`:'<p class="empty">No scores yet. Complete the investigation to post yours.</p>'}
   ${btn('ranks','Refresh','quiet','reset')}`)
 }catch(e){if(modal==='ranks')shell('Leaderboard','<p>'+html(e.message)+'</p>'+btn('ranks','Retry','quiet','reset'))}
}
function submitScore(){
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
  if(modal==='submit'&&prev===s)ranks(response)
 }catch(err){
  if($('#postMsg')){$('#postMsg').textContent=err.message;$('#posting button').disabled=false}
 }finally{busy=false}
})
function hintText(){
 if(s.feedback&&groups[4].includes(s.feedback)&&!s.follow?.[s.feedback])return 'Ask a follow-up in their own words or ask for a written source. Neither changes your first score.'
 if(s.feedback)return 'Read the finding, then open Go deeper for the psychology behind it. Your first choice has been saved.'
 const hints={brief:'Count frames containing a person. The same person may appear many times.',recall:'Report the detail you can support. It is fine to say you missed something.',links:'Match the two records that address the active question. Try checking the time, network status or motive in your notebook.',order:'Start with the sealed safe and end with the exit reading. The proof prints before the card is read.',counter:'Think about what a remote deletion would require.',recover:'Ticket 884 records a unit that will be left alone until Friday.',end:'Continue through three scenes to see the case report.',report:'Save the report to keep a copy before starting a new case.'}
 const obj={drawer:'Compare features that keep their arrangement when the view changes.',safe:'Focus on pitch and rhythm. Show sound cues for a text comparison.',terminal:'Look for the first event at 23:23. Compare it with the later restart.',print:'Compare the numbers in the middle column on page 14.',cue:'Choose any personal association, then read what the participant actually said.',key:'Try a word that makes sense in music, cartography and a door mechanism.',tag:'Read the reverse side. What else could the device be used for while it is off?'}
 return obj[detail]||hints[s.page]||chapters[chapterOf(s.page)][2]
}
function special(a,x){
 switch(a){
 case 'card':pick(+x);break
 case 'clearPair':picked=null;state.other=undefined;render();break
 case 'link':{
  const id=nextInLink(),i=+id.at(-1),b=state.other
  if(picked===null||b===undefined)return
  const result=Math.floor(picked/2)===i&&Math.floor(b/2)===i?0:1
  const names=cardName(picked)+' + '+cardName(b);picked=null;state={}
  mark(id,result,names);break}
 case 'slot':chooseSlot(+x);break
 case 'order':go('order');break
 case 'checkOrder':mark('order',s.timeline.every((v,i)=>i===v)?0:1,s.timeline.map(t=>order[t][1]).join(' → '));break
 case 'retryUnit':s.recovery=2;sfx('lock');render();break
 case 'take':if(+x===1){sfx('found');putNote('drive');go('drive')}else toast('Compare the shape with the inventory photo.');break
 case 'epilogue':if(sheet<2){sheet++;render()}else{s.finished=Date.now();sfx('found');go('report')}break
 case 'previous':sheet--;render();break
 case 'replay':go('end');break
 case 'download':download();break
 case 'submit':submitScore();break
 default:objectActions(a,x)
 }
}
function moreScreens(){return {lab:room,archive:room,voices:lineup,talk:lineup,links:board,order:timeline,counter:single,recover,drive,verdict:single,red:single,ethics:single,end:ending,report}}
function decorate(){
 if($('.pan')&&!fit){
  const pane=$('.pan'),index=s.page==='lab'?1:2
  let target=rooms[s.page].find(a=>a[0]===nextIn(index))
  pane.scrollLeft=pane.scrollWidth*(target?(target[2]+target[4]/2)/100:.5)-pane.clientWidth/2
 }
 if(s.page==='links'){
  thread()
  dragHandlers($('.pinboard'),'card',(a,b)=>{if(nextInLink()){picked=a;state.other=b;sfx('pin');render()}})
 }
 if(s.page==='order')dragHandlers($('.strips'),'slot',(a,b)=>{swap=a;chooseSlot(b)})
}
const loaded=new Set()
function warmup(page){
 const near={home:['tape','bench'],watch:['lab'],recall:['lab'],lab:['archive','safeopen','folders'],archive:['recorder','maya','julian','vance'],talk:['entry'],links:['inside','dawn'],recover:['dawn']}
 for(const n of near[page]||[]){
  if(loaded.has(n))continue
  loaded.add(n);const img=new Image();img.fetchPriority='low';img.src=art(n)
 }
}
window.addEventListener('resize',thread)
document.fonts?.ready.then(thread)
render()
