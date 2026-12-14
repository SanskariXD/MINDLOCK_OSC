import {createHash,timingSafeEqual} from 'node:crypto'
import {validate,points,groups,score} from '../public/case.js'

const error=(status,message)=>Object.assign(new Error(message),{status})
const aliasPattern=/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._'\-]{1,23}$/u
export function makeRow(input,now=Date.now()){
 const {id,answers}=input||{}
 const alias=typeof input?.alias==='string'?input.alias.normalize('NFC').trim().replace(/ +/g,' '):''
 if(!aliasPattern.test(alias))throw error(400,'Use 2 to 24 characters. Begin with a letter or number and leave out symbols.')
 if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))throw error(400,'Invalid case reference.')
 if(!validate(answers))throw error(400,'Complete all 25 decisions before posting.')
 return {id:id.toLowerCase(),alias,score:score(answers),chapters:groups.map(g=>g.reduce((n,k)=>n+points(k,answers[k]),0)),posted:now}
}
export function resultList(all,privateAccess=false){
 const sorted=[...all].sort((a,b)=>b.score-a.score||a.posted-b.posted||a.id.localeCompare(b.id))
 const rows=privateAccess?sorted.map(({id,...r})=>r):sorted.slice(0,25).map(({alias,score})=>({alias,score}))
 return {count:all.length,rows}
}
export function checkAccess(bearer,digest){
 if(!digest||!/^[0-9a-f]{64}$/i.test(digest)||!bearer?.startsWith('Bearer '))return false
 return timingSafeEqual(Buffer.from(digest,'hex'),createHash('sha256').update(bearer.slice(7)).digest())
}
export async function handle({method,headers,body},store,adminHash){
 const hasKey=!!headers.authorization
 if(hasKey&&!checkAccess(headers.authorization,adminHash))throw error(403,'That organizer key was not accepted.')
 if(method==='GET')return resultList(await store.list(),hasKey)
 if(method!=='POST')throw error(405,'Unsupported request.')
 if(!/^application\/json\b/i.test(headers['content-type']||''))throw error(415,'Send JSON.')
 if(headers['sec-fetch-site']==='cross-site')throw error(403,'Use the game to post a score.')
 const record=makeRow(body)
 const stored=await store.add(record)
 return {...resultList(await store.list()),alias:stored.alias}
}
