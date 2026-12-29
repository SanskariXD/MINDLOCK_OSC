import {validate} from './case.js'
import {storageKey} from './progress.js'

// The postscript deliberately has no write access to the investigation slot.
export function finishedPair(s){
 return !!(s?.pair?.room&&s.pair.token&&validate(s.answers)&&!s.lesson&&!s.review&&
  (s.page==='end'||s.page==='report')&&s.finished)
}
export function locateCase(storage,room){
 const prefix=storageKey+':live:'
 const slots=room?[prefix+room]:Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(key=>key?.startsWith(prefix))
 const found=[]
 for(const key of slots){
  try{
   const s=JSON.parse(storage.getItem(key))
   if(s?.pair?.room && key===prefix+s.pair.room)found.push(s)
  }catch{}
 }
 return found.sort((a,b)=>b.started-a.started)[0]
}
export async function getPrints(s,send){
 if(!finishedPair(s))throw Error('Complete the investigation and open the case report in your original game tab first.')
 const {room,token}=s.pair
 const data=await send({action:'witness',room,token})
 if(!Array.isArray(data.prints)||data.prints.length!==2||data.prints[0]===data.prints[1]||
  !data.prints.every(i=>Number.isInteger(i)&&i>=0&&i<16)||!Number.isInteger(data.sequence))
  throw Error('The archive did not return both prints. Try again.')
 return data
}
export const witnessKey=s=>'mindlock:after:1:'+s.pair.room+':'+s.started
export const marks=['Circle','Triangle','Square','Star']
export const serials=['26','43','58','91']
export const tag=i=>marks[Math.floor(i/4)]+' '+serials[i%4]
// The seal choices contain both copies and two distractors. The order changes
// between witnesses, so the position of a button cannot give away an answer.
export function lineup({prints:[a,b],sequence},person){
 let seed=sequence+3931*person
 function roll(n){seed=(seed*1664525+1013904223)>>>0;return seed%n}
 const options=[a,b],other=Array.from({length:16},(_,i)=>i).filter(x=>x!==a&&x!==b)
 while(options.length<4)options.push(other.splice(roll(other.length),1)[0])
 for(let i=3;i>0;i--){const k=roll(i+1);[options[i],options[k]]=[options[k],options[i]]}
 return options
}
