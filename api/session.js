// Only forward the game protocol. Never relay cookies, admin grants, or arbitrary URLs.
const endpoint='https://osc-aub.in/api/live/mindlock'
export async function exchange(method,board,body,transport=fetch){
 const options={method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8500)}
 if(method==='POST'){
  const {room,token,action,first,second,team,answers}=body||{}
  if(!['join','sync','witness'].includes(action))return {status:400,data:{error:'Invalid game request.'}}
  options.headers={'Content-Type':'application/json','Origin':'https://mindlock-osc.vercel.app'}
  options.body=JSON.stringify(action==='join'?{room,token,action,first,second,team}:action==='witness'?{room,token,action}:{room,token,action,answers})
 }
 const response=await transport(endpoint+(board&&method==='GET'?'?board=1':''),options)
 const data=await response.json()
 if(!data||typeof data!=='object'||(response.ok&&method==='GET'&&typeof data.open!=='boolean'))throw Error()
 return {status:response.status,data}
}
export default async function session(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Content-Type','application/json; charset=utf-8')
 res.setHeader('X-Content-Type-Options','nosniff')
 const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 try{
  if(!['GET','POST'].includes(req.method))return send(405,{error:'Unsupported request.'})
  let body=null
  if(req.method==='POST'){
   if(req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'Open the game to play.'})
   if(!/^application\/json\b/i.test(req.headers['content-type']||''))return send(415,{error:'Use JSON.'})
   if(Number(req.headers['content-length'])>4096)throw new RangeError()
   body=req.body
   if(body===undefined){const parts=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>4096)throw new RangeError();parts.push(chunk)}body=Buffer.concat(parts).toString()}
   if(typeof body==='string')body=JSON.parse(body)
   if(JSON.stringify(body).length>4096)throw new RangeError()
  }
  const {status,data}=await exchange(req.method,new URL(req.url,'https://game.local').searchParams.has('board'),body)
  return send(status,data)
 }catch(err){
  if(err instanceof RangeError)return send(413,{error:'Game request too large.'})
  return send(503,{error:'Could not reach the OSC workshop. Please retry.'})
 }
}
