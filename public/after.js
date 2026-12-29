import {html,ic} from './ui.js'
import {storageKey} from './progress.js'
import {session} from './team.js'
import {locateCase,getPrints,witnessKey,tag,lineup} from './witness.js'
import {sfx,enable,scene} from './sound.js'

const root=document.querySelector('#postscript')
const button=(id,line)=>`<button id="${id}" class="after-btn">${line} ${ic('next')}</button>`
const on=(name,handler)=>root.querySelector('#'+name).onclick=handler
const glyph=['<circle cx="24" cy="24" r="18"/>','<path d="M24 5L45 42H3Z"/>','<rect x="6" y="6" width="36" height="36"/>','<path d="M24 3L30 17L46 18L34 29L38 45L24 36L10 45L14 29L2 18L18 17Z"/>']
const stamp=i=>`<span class="seal-code" aria-label="${tag(i)}"><svg viewBox="0 0 48 48" aria-hidden="true">${glyph[Math.floor(i/4)]}</svg>${tag(i).split(' ')[1]}</span>`
const print=(i,letter)=>`<figure class="after-print"><img src="./assets/hd/reelhide.webp" alt="The drive in the incubator"><figcaption><small>402 / Exhibit ${letter}</small>${stamp(i)}</figcaption></figure>`
const header=(id,title,text)=>`<small>${id}</small><h1>${title}</h1><p>${text}</p>`
const doc=(copy,art='')=>{
 root.innerHTML=`<div class="after-layout"><section class="after-copy">${copy}</section>${art}</div>`
 root.scrollTop=0
 root.focus({preventScroll:true})
}
const error=message=>{
 doc(header('St. Jude’s &nbsp; / &nbsp; 402','Exhibit sealed',html(message))+'<p>Use the same browser and device as your team. Leave the original game open.</p>'+button('retry','Check again'))
 on('retry',()=>location.reload())
}
async function open(){
 let room=new URLSearchParams(location.search).get('room')
 if(!room){
  const live=await session()
  if(live.open)room=live.room
 }
 const s=locateCase(localStorage,room)
 if(!s)return error('No live investigation was found here. This exhibit is for teams who finished the workshop case.')
 const set=await getPrints(s,session)
 const image=new Image()
 image.src='./assets/hd/reelhide.webp'
 await image.decode()
 play(s,set)
}
function play(s,set){
 const key=witnessKey(s)
 let prefs={},state={answers:[]},timer
 try{
  prefs=JSON.parse(localStorage.getItem(storageKey+':prefs'))||{}
  const saved=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(saved?.answers)&&saved.answers.length<=2&&saved.answers.every(x=>Number.isInteger(x)&&x>=0&&x<16))state=saved
 }catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
 const team=html(s.pair.team), goBack=`<a class="return-case" href="./?room=${encodeURIComponent(s.pair.room)}">${ic('back')} Return to MINDLOCK</a>`
 let sound=prefs.sound!==false
 scene('end')
 const soundbutton=document.createElement('button')
 soundbutton.className='after-audio'
 function audioLabel(){
  soundbutton.innerHTML=ic(sound?'sound':'mute')
  soundbutton.setAttribute('aria-label',sound?'Mute sound':'Enable sound')
 }
 soundbutton.onclick=()=>{sound=!sound;enable(sound);audioLabel()}
 document.body.append(soundbutton)
 audioLabel()
 function handoff(){
  const who=state.answers.length
  doc(header(`${team} &nbsp; / &nbsp; 09:03`,who?'Pass the device.':'One last print.',
    who?'Investigator 2, take the device. Investigator 1, look away and keep your answer private.':'The panel wants two independent accounts. Investigator 1, take the device. Ask your partner to look away.')+
    '<p>Remember the <strong>shape and number</strong> on the paper seal. You’ll have six seconds.</p>'+
    button('expose','Investigator '+(who+1)+' · View print')+
    '<label class="self"><input type="checkbox" id="self"> Let me close the print myself</label><small class="after-note">Unscored · Your result is safe</small>',
    `<aside class="after-packet"><small>RESEARCH PANEL &nbsp; / &nbsp; 402</small><b>Private</b><i>${who?'II':'I'}</i><span>One witness at a time</span></aside>`)
  on('expose',()=>{
   enable(sound);sfx('shutter')
   const manual=root.querySelector('#self').checked
   root.innerHTML=`<div class="exposure">${print(set.prints[who],who?'B':'A')}
    <div class="after-time">${manual?'':`<i></i>`}</div>${button('cover','Cover print')}</div>`
   const cover=()=>{
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',leave)
    sfx('paper');recall(who)
   }
   const leave=()=>{if(document.hidden)cover()}
   document.addEventListener('visibilitychange',leave)
   on('cover',cover)
   root.querySelector('#cover').focus({preventScroll:true})
   if(!manual)timer=setTimeout(cover,6000)
  })
 }
 function recall(who){
  const options=lineup(set,who)
  doc(header('Private account &nbsp; / &nbsp; '+(who+1),'Which seal did you see?','Choose from memory. Your partner won’t see this answer until both accounts are in.')+
   `<div class="seal-grid">${options.map(i=>`<button aria-label="${tag(i)}" data-pick="${i}">${stamp(i)}</button>`).join('')}</div>`)
  root.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{
    if(state.answers.length!==who)return
    state.answers.push(Number(el.dataset.pick))
    save();sfx('stamp')
    if(!who)handoff();else compare()
  })
 }
 function compare(){
  const agree=state.answers[0]===state.answers[1]
  const options=agree?['Certify the matching seal','Compare both original prints first']:['Use the more confident account','Check both prints before deciding','Assume one of us forgot']
  if(set.sequence%2)options.reverse()
  const accounts=state.answers.map((value,i)=>`<figure><small>Investigator ${i+1}</small>${stamp(value)}</figure>`).join('')
  doc(header('Joint statement &nbsp; / &nbsp; '+team,agree?'You agree.':'You disagree.','Both investigators, look now. Tell each other what you remember. What should go on record?')+
    `<div class="after-accounts">${accounts}</div><div class="after-vote">${options.map(value=>`<button>${value} ${ic('next')}</button>`).join('')}</div>`)
  root.querySelectorAll('.after-vote button').forEach((b,i)=>b.onclick=()=>{
   state.checked=/^(Check|Compare)/.test(options[i])
   save();sfx('reveal');reveal()
  })
 }
 function reveal(){
  const [a,b]=set.prints
  const match=state.answers.map((value,i)=>value===set.prints[i])
  const shared=state.answers[0]===state.answers[1]
  const verdict=match.every(Boolean)?'You both remembered correctly. Your accounts still conflict.':shared?'You agreed, even though the prints differ. Agreement alone could have hidden the change.':'The copies differ. A mismatch alone can’t tell you who remembered accurately.'
  const caption=state.checked?'Checking both originals exposed the switch.':'Choosing one account would have hidden the switch.'
  doc(header('Protocol 17 &nbsp; / &nbsp; 09:04','You were the witnesses.',
    'The panel gave you two versions of the same photograph. It changed the '+(a%4===b%4?'shape':'number')+' on the seal. '+verdict)+
    `<div class="after-reveal">${set.prints.map((i,n)=>`<div>${print(i,n?'B':'A')}<p>${n+1} recalled <strong>${tag(state.answers[n])}</strong> · ${match[n]?'Match':'Different'}</p></div>`).join('')}</div>
    <p class="insight"><strong>Memory conformity</strong> · Talking to another witness can change what you later remember. ${caption} Record each account before comparing stories.</p>
    <small class="after-note">${team} &nbsp; / &nbsp; Exhibit closed · Score unchanged</small>${goBack}`)
 }
 if(state.answers.length<2)handoff()
 else if(typeof state.checked==='boolean')reveal()
 else compare()
}
open().catch(e=>error(e.message||'Unable to verify this case. Please try again.'))
