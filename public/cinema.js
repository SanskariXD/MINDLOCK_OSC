import {ic} from './ui.js'
// A two-line, tightly set piece of original display lettering. The O counter
// is cut into a keyhole and marked with the same pencil as the wall behind it.
const masthead=`<svg viewBox="0 0 502 229" fill="currentColor" aria-hidden="true">
<g fill-rule="evenodd">
<path d="M2 111V4h61l19 45 19-45h60v107h-45V61l-23 50H70L47 61v50ZM169 4h49v107h-49zM226 111V4h49l46 52V4h45v107h-47l-48-54v54ZM374 4h64c40 0 62 19 62 53s-22 54-62 54h-64zm48 34v39h13q17 0 17-20 0-19-17-19z"/>
<path d="M2 119h49v72h40v35H2zM163 117c-41 0-67 20-67 56s26 55 67 55 67-19 67-55-26-56-67-56zM145 162a18 18 0 1 1 28 15l6 22h-32l6-22q-8-5-8-15Z"/>
<path d="M362 166h-48q-2-16-16-16-18 0-18 23t18 23q14 0 16-16h48q-4 48-64 48c-42 0-67-20-67-55 0-36 25-56 67-56q60 0 64 49ZM367 119h47v36l31-36h55l-46 50 48 57h-59l-29-38v38h-47z"/>
</g>
<g class="red-pencil" fill="none" stroke="#f73520" stroke-linecap="round"><path pathLength="1" stroke-width="5.7" d="M181 108c-67-3-113 67-80 104 33 40 140 7 137-52-1-42-54-61-101-39-41 20-54 60-37 80"/><path pathLength="1" stroke-width="2.4" d="M196 107c-94-12-139 95-78 119 50 19 128-23 115-77-6-27-37-40-65-35"/></g></svg>`

export function opening(root,s,prefs,signal){
 const again=s?.page==='report'
 const row=(doit,text)=>`<button data-act="${doit}">${text}</button>`
 root.innerHTML=`<div class="poster"><div class="posterWorld"><div class="posterRoom"></div><div class="beam"></div><div class="backView"></div></div><div class="posterShade"></div>
 <div class="dust" aria-hidden="true"></div>
 <header><div class="bureau"><img alt="" src="./mark.svg"><div>ST. JUDE’S<small>Research Institute</small></div></div><nav>${tools(prefs)}</nav></header>
 <section class="titleType"><h1 aria-label="Mindlock">${masthead}</h1><div class="serial">The Vanished Monograph</div>
 <div class="titleNav">${row(s?'resume':'start',s?again?'Case report':'Continue':'Begin investigation')}${s?row('restart','New investigation'):''}${row('ranks','Leaderboard')}${row('settings','Settings')}</div>
 </section>
 <footer><span>Case № 01</span><span class="posterCredit">A psychology<br>mystery</span></footer></div>`
 floatDust(root)
 if(!prefs.still){
  let world=root.querySelector('.posterWorld')
  root.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return
    const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
    world.style.setProperty('--dx',x*15+'px')
    world.style.setProperty('--dy',y*10+'px')
  },{signal})
 }
}
export const iconButton=(action,name,icon)=>`<button data-act="${action}" aria-label="${name}" title="${name}">${ic(icon)}</button>`
export function tools(prefs){
 return iconButton('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'mute')+(document.fullscreenEnabled?iconButton('full','Toggle full screen',document.fullscreenElement?'exit':'full'):'')
}
export function floatDust(root){
 root.querySelector('.dust').innerHTML=Array.from({length:55},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*100}%;--size:${1+Math.random()*3}px;animation-delay:-${Math.random()*21}s;animation-duration:${6+Math.random()*18}s"></i>`).join('')
}
export function intro(c){
 const {root,s}=c
 root.innerHTML=`<section class="overture">
 <div class="rain" aria-hidden="true"></div>
 <div class="openingLetter">
 <span class="label">06:42 &nbsp; / &nbsp; St. Jude’s Research Institute</span>
 <h1>Room 402</h1>
 <p>Someone erased four years of research overnight. The safe is locked, but the only backup is gone.</p>
 <p>The panel meets at nine. Find the drive and account for the missing work before anyone names a suspect.</p>
 <p class="briefLast">The night porter saved four frames from the corridor camera.</p>
 <button class="action" id="reelStart">Run the footage ${ic('play')}</button>
 </div></section>`
 c.sfx('start')
 c.hint('Start with the corridor recording. The footage only lasts a few seconds.')
 root.querySelector('#reelStart').onclick=()=>{c.sfx('tape');c.go('watch')}
}
