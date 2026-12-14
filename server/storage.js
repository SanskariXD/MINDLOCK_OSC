import {setTimeout as delay} from 'node:timers/promises'
// Development scores stay in the local process. Production must always have durable storage.
export function volatileStore(){
 const rows=new Map()
 return {list:async()=>[...rows.values()],add:async r=>{if(!rows.has(r.id))rows.set(r.id,r);return rows.get(r.id)}}
}
const local=volatileStore()
export function bucketStore(blob,folder){
 const paths=Array.from({length:8},(_,i)=>folder+'/scores-'+i+'.json')
 async function read(path){
  const result=await blob.get(path,{access:'private',useCache:false})
  if(!result)return {rows:[],etag:null}
  const rows=await new Response(result.stream).json()
  if(!Array.isArray(rows)||!result.blob.etag)throw Error('Invalid scoreboard')
  return {rows,etag:result.blob.etag}
 }
 return {
  async list(){return (await Promise.all(paths.map(read))).flatMap(s=>s.rows)},
  async add(row){
   const path=paths[parseInt(row.id[0],16)%paths.length]
   for(let i=0;i<9;i++){
    const {rows,etag}=await read(path),existing=rows.find(r=>r.id===row.id)
    if(existing)return existing
    const options={access:'private',contentType:'application/json',addRandomSuffix:false,...etag?{allowOverwrite:true,ifMatch:etag}:{}}
    try{await blob.put(path,JSON.stringify([...rows,row]),options);return row}
    catch(e){
     if(!(e instanceof blob.BlobPreconditionFailedError)&&!(!etag&&/already exists/i.test(e.message)))throw e
     await delay(90+Math.random()*(180+i*65))
    }
   }
   throw Error('Score storage is busy')
  }
 }
}
export async function storage(){
 if(process.env.LOCAL_WORKSHOP==='1'&&!process.env.VERCEL)return local
 if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Private store not connected')
 const blob=await import('@vercel/blob')
 return bucketStore(blob,'mindlock-osc/'+(process.env.VERCEL_ENV==='production'?'live':'test')+'/01')
}
