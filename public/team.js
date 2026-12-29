import {html,pad,ic} from './ui.js'
import {score,ids} from './case.js'

export async function session(body,board=false){
 let data,response
 try{
  response=await fetch('/api/session'+(board?'?board=1':''),{cache:'no-store',signal:AbortSignal.timeout(11500),
    ...(body?{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  data=await response.json()
 }catch{throw Error('Cannot reach OSC. Check your connection and retry.')}
 if(!response.ok)throw Object.assign(Error(data.error||'Could not reach the workshop.'),{code:data.code,status:response.status})
 return data
}
const clean=v=>v.normalize('NFKC').trim().replace(/\s+/gu,' ')
const valid=v=>/[\p{L}\p{N}]/u.test(v)&&/^[\p{L}\p{M}\p{N} ._'’&()\-]+$/u.test(v)
export const registration=`<form id="pair" autocomplete="off">
 <div class="pair-meta">ST. JUDE’S &nbsp; / &nbsp; 402 <span id="pairMode">Checking room…</span></div>
 <p>Two investigators, one device. Earn 40 points on your first try or 20 after a correction.</p>
 <label>Participant 1<input required name="first" maxlength="64" placeholder="First participant’s name" enterkeyhint="next" autofocus></label>
 <label>Participant 2<input required name="second" maxlength="64" placeholder="Second participant’s name" enterkeyhint="next"></label>
 <label>Team name<input required name="team" minlength="2" maxlength="32" placeholder="Choose a name for the board" enterkeyhint="go"></label>
 <p class="sub" id="pairInfo">Live teams share both names with OSC organisers. Only your team name, points and progress appear on the board.</p>
 <p id="pairError" role="alert" hidden></p>
 <button class="primary" type="submit" disabled>Checking session…</button>
 <button type="button" id="offline" hidden>Play offline without scoring</button>
</form>`
export function register({pinned,active,start,restore}){
 const form=document.getElementById('pair'),get=id=>form.querySelector('#'+id)
 const button=form.querySelector('[type=submit]'),state=get('pairMode'),info=get('pairInfo'),error=get('pairError')
 const notice=info.textContent
 const alert=msg=>{error.textContent=msg;error.hidden=!msg}
 let room='',status='loading',token=crypto.randomUUID(),pending=false
 function practice(){
  alert('');room='';status='practice';state.textContent='Practice'
  info.textContent='The case stays on this device. Practice scores won’t enter the live standings.'
  button.textContent='Begin practice';button.disabled=false;get('offline').hidden=true
 }
 async function check(){
  status='loading';button.disabled=true;alert('');get('offline').hidden=true
  state.textContent='Checking room…';button.textContent='Checking session…'
  try{
   const r=await session()
   if(!active())return
   if(pinned&&(!r.open||r.room!==pinned)){
    state.textContent='Room closed';status='retry';button.textContent='Check again'
    info.textContent='This QR code is for a different or closed session. Use the current code on the projector.'
   }else if(r.open){
    room=r.room
    if(restore(room))return
    status='live';state.textContent='Live · OSC';button.textContent='Join the investigation';info.textContent=notice
   }else practice()
  }catch(e){
   status='retry';state.textContent='Disconnected';button.textContent='Retry connection'
   get('offline').hidden=!!pinned;alert(e.message)
  }
  button.disabled=false
 }
 get('offline').onclick=practice
 button.onclick=e=>{if(status==='retry'){e.preventDefault();check()}}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(pending||!['practice','live'].includes(status))return
  const [first,second,team]=['first','second','team'].map(k=>clean(form.elements[k].value))
  if(![first,second,team].every(valid)||team.length<2||team.length>32||first.length>64||second.length>64){
   alert('Enter both names and a team name of 2–32 characters. Use letters, numbers and simple punctuation.');return
  }
  if(!room){start({team});return}
  pending=true;button.disabled=true;button.textContent='Registering…';alert('')
  for(const input of form.querySelectorAll('input'))input.readOnly=true
  try{
   const joined=await session({action:'join',room,token,first,second,team})
   if(joined.room!==room||joined.team!==team||joined.count!==0)throw Error('This team already started. Resume on the original device.')
   if(active())start({room,token,team,synced:0})
  }catch(e){
   if(e.code==='taken'){token=crypto.randomUUID();form.elements.team.focus()}
   if(e.code==='closed'){status='retry';state.textContent='Room closed'}
   alert(e.message);button.textContent=status==='retry'?'Check again':'Join the investigation'
  }finally{
   pending=false;button.disabled=false
   for(const input of form.querySelectorAll('input'))input.readOnly=false
  }
 }
 check()
}

// One in-flight snapshot per browser. The saved decisions are the durable queue.
// If connectivity drops, retry the latest complete snapshot, including on reload.
export function uploader(current,save,notify,send=session){
 let inFlight=false,timer,delay=1600
 async function flush(){
  const s=current(),pair=s?.pair
  if(!pair?.room||inFlight||pair.blocked)return
  const count=Object.keys(s.answers).length
  if(count===pair.synced)return
  clearTimeout(timer);inFlight=true
  const answers={...s.answers}
  let retry=0
  try{
   const data=await send({action:'sync',room:pair.room,token:pair.token,answers})
   if(data.count!==count||data.score!==score(answers))throw Error('Score verification failed')
   pair.synced=count;delete pair.waiting;delay=1600
  }catch(e){
   if(['conflict','closed','missing'].includes(e.code)||e.status===400){
    pair.blocked=e.message;notify(e.message)
   }else{
    if(!pair.waiting)notify('Saved on this device. Retrying the score upload…')
    pair.waiting=true;retry=delay;delay=Math.min(delay*2,30000)
   }
  }finally{
   inFlight=false
   if(s===current())save()
   if(!pair.blocked&&Object.keys(s.answers).length!==pair.synced)timer=setTimeout(flush,retry)
   else if(s!==current())flush()
  }
 }
 return flush
}
export function syncText(s){
 const p=s.pair
 if(!p.room)return 'Practice · Local score'
 if(p.blocked)return p.blocked
 if(p.synced!==Object.keys(s.answers).length)return p.waiting?'Saved here · Reconnecting…':'Uploading score…'
 return p.synced===ids.length?'Final score confirmed by OSC':'Live · '+p.synced+' / '+ids.length+' filed'
}
const elapsedLabel=ms=>Number.isSafeInteger(ms)&&ms>=0?String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0'):'—';
export function standingList(rows,s){
 return `<p class="sub">Highest score wins. Ties go to the faster team. Time runs from joining to the last saved answer.</p>
 <ol class="standings pair-ranks">${rows.map(r=>`<li class="${r.team===s?.pair?.team?'pair-current':''}"><span>${pad(r.rank)}</span><b>${html(r.team)}<small>${r.count} / 25 decisions · Time ${elapsedLabel(r.elapsedMs)}</small></b><strong>${r.score}</strong></li>`).join('')||'<p>No teams have joined yet.</p>'}</ol>
 <button data-act="ranks" class="quiet">${ic('reset')} Refresh</button>`
}
