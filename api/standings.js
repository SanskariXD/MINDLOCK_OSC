import {handle} from '../server/standings.js'
import {storage} from '../server/storage.js'
async function input(req){
 if(req.method!=='POST')return null
 if(+req.headers['content-length']>4096)throw new RangeError()
 let body=req.body
 if(body===undefined){
  body=''
  for await(const chunk of req){body+=chunk;if(body.length>4096)throw new RangeError()}
 }
 if(typeof body==='string')body=JSON.parse(body)
 if(JSON.stringify(body).length>4096)throw new RangeError()
 return body
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Content-Type','application/json; charset=utf-8')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  const body=await input(req)
  const result=await handle({method:req.method,headers:req.headers,body},await storage(),process.env.MINDLOCK_ADMIN_HASH)
  res.statusCode=200;res.end(JSON.stringify(result))
 }catch(e){
  const invalid=e instanceof SyntaxError||e instanceof RangeError
  const known=[400,403,405,415].includes(e.status)&&e.constructor===Error
  res.statusCode=known?e.status:invalid?400:503
  res.end(JSON.stringify({message:known?e.message:invalid?'Invalid submission.':'Workshop scores are temporarily unavailable. Your report stays in this browser. Retry shortly.'}))
 }
}
