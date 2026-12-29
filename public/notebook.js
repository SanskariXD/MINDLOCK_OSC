import {notes,questions,points,isCorrection} from './case.js'
import {ic,html,pad} from './ui.js'

import {labArt} from './lab.js'
const subjects={maya:'maya',julian:'julian',vance:'vance',askM:'maya',askV:'vance',askJ:'julian'}
function plate(id){
 if(subjects[id])return `<span class="journalFrame portrait cast-${subjects[id]}"></span>`
 if(['print','terminal','drawer','safe'].includes(id))return `<span class="journalFrame">${labArt(id)}</span>`
 const frame={count:1,shift:2,bench:4}[id]
 if(frame)return `<span class="journalFrame wide" style="background:url(./assets/hd/frame${frame}.webp) center/cover"></span>`
 if(id==='drive')return '<span class="journalFrame" style="background:#aaa49c url(./assets/hd/drive.webp) center/90% auto no-repeat"></span>'
 const print=['cue','key','tag'].includes(id)
 return `<span class="journalFrame" style="background:url(./assets/hd/${print?'portrait':'cork'}.webp) center/cover"></span>`
}

export function entries(s,tab){
 if(tab==='notes')return `<textarea id="notes" maxlength="4000" placeholder="What do you still need to check?" aria-label="Private notes">${html(s.notes)}</textarea><p>Only saved in this browser.</p>`
 if(tab==='evidence')return s.evidence.map((id,i)=>{
   const [title,observation]=notes[id]
   return `<article class="journalClue"><button aria-label="Enlarge ${title}" aria-expanded="false" data-photo="${id}">${plate(id)}${ic('lens')}</button>
   <div><span class="label">Exhibit ${pad(i+1)}</span><h3>${title}</h3><p>${observation}</p></div></article>`
 }).reverse().join('')||'<p>As you find evidence, it will be filed here.</p>'
 return Object.keys(s.answers).reverse().map(id=>{
   const q=questions[id],pick=s.answers[id],miss=isCorrection(id,pick)&&s.extras.attempts?.[id]
   return `<article><div class="label">${miss?"Corrected · ":""}${points(id,pick)} / 40</div><h3>${q.concept}</h3>
    <p>${q.why}</p>
    <details><summary>Review my reasoning</summary>
    <p><strong>${q.title}</strong></p>
    <p>First decision — ${html(s.choices[id])}</p>
    ${miss?`<p>${html(miss.reason)}</p><p><strong>Corrected</strong> — ${html(miss.solution)}</p>`:''}
    ${q.pitfalls[pick]?`<p>${q.pitfalls[pick]}</p>`:''}<p>${q.deep}</p></details></article>`
 }).join('')||'<p>Each decision unlocks the concept behind it.</p>'
}
export function flipImage(button){
 const expanded=button.getAttribute('aria-expanded')!=='true'
 button.setAttribute('aria-expanded',expanded)
 const wrapper=button.closest('article')
 wrapper.classList.toggle('inspect',expanded)
 button.setAttribute('aria-label',(expanded?'Reduce ':'Enlarge ')+notes[button.dataset.photo][0])
 wrapper.scrollIntoView({block:'nearest'})
}
