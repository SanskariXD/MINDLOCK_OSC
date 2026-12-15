import {notes,questions,points} from './case.js'
import {ic,html,pad} from './ui.js'

const contact={
 count:['tape',0],shift:['tape',1],bench:['tape',3],drive:['inside'],
 maya:['maya',0],vance:['vance',0],julian:['julian',0],
 askM:['maya',2],askV:['vance',2],askJ:['julian',2]
}
function plate(id,prints){
 const [image,index]=contact[id]||prints[id]||['board']
 const person=['maya','vance','julian'].includes(image)
 const photo=image==='tape'?'wide':person?'portrait':''
 const position=person?index*50+'% 29%':['0 0','100% 0','0 100%','100% 100%'][index]||'center'
 const size=person?'300% auto':index==null?'cover':'200% 200%'
 return `<span class="journalFrame ${photo}" style="background-image:url(./art/${image}.webp);background-size:${size};background-position:${position}"></span>`
}

export function entries(s,prints,tab){
 if(tab==='notes')return `<textarea id="notes" maxlength="4000" placeholder="What do you still need to check?" aria-label="Private notes">${html(s.notes)}</textarea><p>Only saved in this browser.</p>`
 if(tab==='evidence')return s.evidence.map((id,i)=>{
   const [title,observation]=notes[id]
   return `<article class="journalClue"><button aria-label="Enlarge ${title}" aria-expanded="false" data-photo="${id}">${plate(id,prints)}${ic('lens')}</button>
   <div><span class="label">Exhibit ${pad(i+1)}</span><h3>${title}</h3><p>${observation}</p></div></article>`
 }).reverse().join('')||'<p>As you find evidence, it will be filed here.</p>'
 return Object.keys(s.answers).reverse().map(id=>{
   const q=questions[id],pick=s.answers[id]
   return `<article><div class="label">${points(id,pick)} / 40</div><h3>${q.concept}</h3>
    <p>${q.why}</p>
    <details><summary>Review my reasoning</summary>
    <p><strong>${q.title}</strong></p>
    <p>First decision — ${html(s.choices[id])}</p>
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
