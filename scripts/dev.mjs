import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve, extname} from 'node:path'
const flag=(k)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null
const port=Number(flag('--port')||process.env.PORT||5173)
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.woff':'font/woff','.webp':'image/webp','.txt':'text/plain; charset=utf-8'}
process.env.LOCAL_WORKSHOP='1'
const base=resolve('public')
createServer(async(req,res)=>{
 try{
  let p=decodeURIComponent(new URL(req.url,'http://local').pathname)
  if(p==='/api/standings') {
   const {default:api}=await import('../api/standings.js')
   return await api(req,res)
  }
  p=p==='/'?'/index.html':['/admin','/admin/'].includes(p)?'/admin.html':p
  const path=resolve(base,'.'+p)
  if(!path.startsWith(base+'/')) throw Error()
  const b=await readFile(path)
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-cache'})
  res.end(b)
 }catch{res.writeHead(404);res.end('File unavailable')}
}).listen(port,flag('--host')||'0.0.0.0',()=>console.log('MINDLOCK preview on port '+port))
