import {ic} from './ui.js'
import {motes} from './motes.js'

export const iconButton=(action,name,icon)=>`<button data-act="${action}" aria-label="${name}" title="${name}">${ic(icon)}</button>`
export function tools(prefs){
 return iconButton('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'mute')+
 (document.fullscreenEnabled?iconButton('full','Toggle full screen',document.fullscreenElement?'exit':'full'):'')
}
// The build also puts this noninteractive artwork in the initial HTML so
// the cover can paint while the story and input modules are in flight.
export function coverArt(action){
 const logo='<img src="./assets/title/wordmark.svg" alt="MINDLOCK">'
 return `<div class="cl-photograph" aria-hidden="true"></div>
 <div class="cl-seal">ST. JUDE’S<small>Research Institute</small></div>
 <h1>${action?`<button tabindex="-1" data-act="${action}" aria-label="Mindlock">${logo}</button>`:logo}</h1>`
}
export function opening(root,s,prefs,signal){
 const action=s?'resume':'start'
 const caption=s?s.page==='report'?'Read case<br>report':'Continue<br>the case':'Open the<br>case'
 root.innerHTML=`<section class="cl-cover">
 ${coverArt(action)}
 <canvas class="cl-motes" aria-hidden="true"></canvas>
 <nav class="titleNav"><button data-act="${action}">${caption}</button></nav>
 <nav class="cl-tools">${tools(prefs)}${iconButton('ranks','Leaderboard','trophy')}${iconButton('settings','Settings','gear')}
 ${s?iconButton('restart','New investigation','reset'):''}</nav>
 </section>`
 const d=root.firstElementChild
 if(!prefs.still)motes(d.querySelector('canvas'),signal)
 d.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||prefs.still)return
   const x=e.clientX/d.offsetWidth-.5,y=e.clientY/d.offsetHeight-.5
   d.style.setProperty('--tilt',x*7+'px')
   d.style.setProperty('--shift',y*4+'px')
 })
 d.onclick=e=>{if(!e.target.closest('button,nav'))d.querySelector('.titleNav button').click()}
}
const steps=[
 ['proof','Take down the review notice','Drag the page free of the red pin or tap it. Read the deadline.'],
 ['keycard','Pull the room pass','Move the black and cream pass off the wall to reveal the film.'],
 ['film','Match the recording','Compare the room and time on the pass with all three strips. Take the matching film.'],
 ['start','Load the viewer','Take the film to the viewer. You can tap the slot to insert it.']
]
export function intro(c){
 const {s,root,signal}=c
 const x=s.extras.brief??={step:0}
 const label=steps[x.step]
 const strips=[['204','23:14'],['402','21:14'],['402','23:14']]
 const strip=i=>`<span class="cl-exposures"><i></i><i></i><i></i></span><img src="./assets/title/filmstrip.svg" alt=""><span class="cl-sleeve">Room ${strips[i][0]} &nbsp; ${strips[i][1]}</span>`
 const props=[
   `<span class="cl-small">St. Jude’s • 06:42</span><b>Review<br>postponed?</b><span>At 09:00 the panel will ask for a study that no longer exists on our server.</span><em>Find the backup.</em>`,
   `<span class="cl-small">Research wing</span><b>402</b><span>Room access<br>recorded at 23:14</span><i></i>`,
   strip(2)
 ]
 root.innerHTML=`<section class="cl-intro cl-step${x.step}">
 <div class="cl-scene"></div><canvas class="cl-motes" aria-hidden="true"></canvas>
 <div class="cl-dispatch"><span>06:42 &nbsp; / &nbsp; CASE 402</span><h1>The vanished <br>monograph</h1><p>${[
 'The institute’s research file was erased overnight. The only backup is gone from the safe.',
 'The review starts at nine. Without the original data the panel can’t check the findings.',
 'The pass was used in Room 402 at 23:14. Three strips were filed together. Which one belongs in the viewer?',
 'Track the visitor, find the drive and decide what you can stand behind at the review.'
 ][x.step]}</p></div>
 <div class="cl-props">${x.step===2?[0,1].map(i=>`<button class="cl-object cl-film cl-decoy cl-film${i}" data-decoy="${i}">${strip(i)}</button>`).join(''):''}${props.map((p,i)=>`<button class="cl-object cl-${steps[i][0]} ${i<x.step?'cl-taken':''}" data-board="${steps[i][0]}" aria-label="${i===2?'Room 402, 23:14':steps[i][1]}" ${i!==x.step?'disabled':''}>${p}</button>`).reverse().join('')}
 ${x.step===3?'':`<span class="cl-tack"></span>`}</div>
 ${x.step===3?`<button id="reelStart"><span>Insert film</span><i></i>CAMERA 04</button>`:''}
 </section>`
 if(!c.prefs.still)motes(root.querySelector('canvas'),signal)
 const selector=x.step===3?'#reelStart':'[data-board="'+label[0]+'"]'
 c.guide('brief-'+x.step,x.step===2?'.cl-props':selector,label[1],label[2])
 c.hint(label[2])
 const pick=()=>{if(signal.aborted)return
  if(x.step===3){
   const section=root.querySelector('.cl-intro')
   if(section.inert)return
   c.sfx('tape')
   if(c.prefs.still)return c.go('watch')
   section.classList.add('cl-feeding')
   section.inert=true
   const t=setTimeout(()=>c.go('watch'),420)
   signal.addEventListener('abort',()=>clearTimeout(t),{once:true})
   return
  }
  c.sfx(x.step===0?'paper':'pin')
  x.step++;c.save();c.render()
 }
 for(const el of root.querySelectorAll('.cl-decoy')){
  el.onclick=()=>{
   c.sfx('wrong')
   const wrong=el.dataset.decoy==='0'?'Right time, wrong door. That camera covers 204.':'Right door, two hours too early. The pass was used at 23:14.'
   c.toast(wrong)
   el.classList.add('cl-rejected');el.disabled=true
  }
 }
 root.querySelector(selector).onclick=pick
 const item=x.step===3?root.querySelector('.cl-film'):root.querySelector(selector)
 if(x.step===3){item.disabled=false;item.setAttribute('aria-label','Load negative into viewer');item.onclick=pick}
 let down
 item.onpointerdown=e=>{
   if(e.button!==0)return
   down=[e.clientX,e.clientY]
   item.setPointerCapture(e.pointerId)
 }
 item.onpointermove=e=>{
   if(!down)return
   item.style.translate=(e.clientX-down[0])+'px '+(e.clientY-down[1])+'px'
   item.classList.add('cl-lift')
 }
 item.onpointercancel=()=>{down=null;item.style.translate='';item.classList.remove('cl-lift')}
 item.onpointerup=e=>{
   if(!down)return
   let moved=Math.hypot(e.clientX-down[0],e.clientY-down[1])>10
   item.onpointercancel()
   if(moved&&x.step===3){const b=root.querySelector('#reelStart').getBoundingClientRect();if(e.clientY<b.top-25||e.clientX<b.left||e.clientX>b.right){e.preventDefault();c.toast('Drop the strip into the viewer slot.');item.onclick=null;setTimeout(()=>{item.onclick=pick},90);return}}
  if(moved)pick()
 }
}
