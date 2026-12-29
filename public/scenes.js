// A chapter doesn't start its controls, motion or guide until the art is decoded.
// Small contact prints use a separate reel. The viewer reads the master frames.
export const scenes={
 title:['hero'],
 intro:['brief','reel'],
 watch:['frame1','frame2','frame3','frame4','desk','ledger','registry'],
 lab:['dossier','watch','cassette','desk','ledger','drive','reverse'],
 archive:['bath','portrait','loupe'],
 voices:['registry','maya','julian','vance','cassette','frame2','frame1'],
 talk:['interview','maya','julian','vance','folder','recorder'],
 links:['maya','julian','vance','cork','registry','ledger','frame2','drive'],
 order:['desk','frame2','julian','ledger','registry','cork','drive'],
 counter:['julian','desk','ledger','cork'],
 recover:['bath','desk','drive'],
 verdict:['maya','julian','vance','desk','drive'],
 red:['maya','bath','frame4','drive','desk'],
 ethics:['desk'],
 end:['reelcall','reelwarning','reelproof','reelerase','reelhide','reelconfess','reeldawn'],
 report:['brief']
}
// Full frames remain visible even if an optional high-power insert is unavailable.
export const optics=['castors','floor','bench']
const queue=Object.keys(scenes)
const sources=new Map()
export function loadImage(key,priority='high'){
 const existing=sources.get(key)
 if(existing){
  if(priority==='high')existing.image.fetchPriority=priority
  return existing.promise
 }
 const image=new Image()
 image.fetchPriority=priority
 image.decoding='async'
 image.src='./assets/hd/'+key+'.webp'
 const entry={image,ready:false}
 entry.promise=image.decode().then(()=>{entry.ready=true},error=>{
  if(sources.get(key)===entry)sources.delete(key)
  throw error
 })
 sources.set(key,entry)
 return entry.promise
}
export const ready=keys=>keys.every(key=>sources.get(key)?.ready)
export function prepare(keys,progress){
 let n=0
 return Promise.all(keys.map(key=>loadImage(key).then(()=>progress(++n,keys.length))))
}
// The browser keeps the encoded files in its HTTP cache. Hold decoded images
// only for the current and upcoming scenes, with two speculative requests at most.
export function anticipate(page,signal,resume){
 const next=resume||queue[queue.indexOf(page)+1]
 const future=page==='watch'?[...optics,...scenes.lab]:(scenes[next]||[])
 const retained=new Set([...scenes[page],...future,...(page==='report'?scenes.end:[])])
 for(const [key,value] of sources)if(value.ready&&!retained.has(key))sources.delete(key)
 if(navigator.connection?.saveData||!future.length)return
 const pending=future.filter(key=>!sources.has(key))
 async function warm(){
  while(!signal.aborted&&pending.length){
   try{await loadImage(pending.shift(),'low')}catch{return}
  }
 }
 const start=()=>{if(!signal.aborted){warm();warm()}}
 if(page==='title')loadImage('hero').then(start,()=>{})
 else start()
}
