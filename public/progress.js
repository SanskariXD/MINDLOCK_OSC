import {ids,notes,questions,validate} from './case.js'
export const storageKey='mindlock:402:v3'
export const fresh=()=>({page:'intro',answers:{},choices:{},evidence:[],notes:'',extras:{},guided:{},word:'',confidence:'',started:Date.now()})
export function recordNote(s,id){
 if(notes[id]&&!s.evidence.includes(id))s.evidence.push(id)
}
// Unfinished attempts survive reload, but never enter the leaderboard until filed.
export function recordMiss(s,id,pick,label,reason){
 const q=questions[id]
 if(!ids.includes(id)||!Number.isInteger(pick)||!q.options[pick]||pick===q.correct||Object.hasOwn(s.answers,id))return
 const book=s.extras.attempts??={}
 const miss=book[id]??={pick,label:label||q.options[pick],reason:reason||q.pitfalls[pick],tried:[]}
 if(!miss.tried.includes(pick))miss.tried.push(pick)
 miss.feedback=reason||q.pitfalls[pick]
 return miss
}
export function commitChoice(s,id,pick,text,next){
 const q=questions[id]
 if(!ids.includes(id)||!Number.isInteger(pick)||!q.options[pick])throw new Error('Invalid choice for '+id)
 if(s.lesson||Object.hasOwn(s.answers,id))return false
 const miss=s.extras.attempts?.[id]
 if(miss && pick===q.correct){
  s.answers[id]='retry:'+miss.pick+':'+pick
  s.choices[id]=miss.label
  miss.solution=text||q.options[pick]
 }else{
  s.answers[id]=pick
  s.choices[id]=text||q.options[pick]
 }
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
