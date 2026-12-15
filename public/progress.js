import {ids,notes,questions,validate} from './case.js'
export const storageKey='mindlock:402:v3'
export const fresh=()=>({page:'intro',answers:{},choices:{},evidence:[],notes:'',extras:{},guided:{},word:'',confidence:'',started:Date.now()})
export function recordNote(s,id){
 if(notes[id]&&!s.evidence.includes(id))s.evidence.push(id)
}
// A retry can advance play but cannot rewrite the first scoring decision.
// Persist the concept as well, so reloading midway never skips an explanation.
export function commitChoice(s,id,pick,text,next){
 const q=questions[id]
 if(!ids.includes(id)||!Number.isInteger(pick)||!q.options[pick])throw new Error('Invalid choice for '+id)
 if(s.lesson||Object.hasOwn(s.answers,id))return false
 s.answers[id]=pick
 s.choices[id]=text||q.options[pick]
 recordNote(s,id)
 s.lesson={id,next}
 return true
}
export function advance(s){
 if(!s.lesson)return false
 s.page=s.lesson.next
 delete s.lesson
 if(validate(s.answers))s.finished??=Date.now()
 return true
}
