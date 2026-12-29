import {html,ic} from './ui.js'
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
// Keep the lesson pinned to the actual control, including during camera moves,
// device rotation, panel animations or a player scrolling the stage.
export function coach(root,host,s,prefs,save,signal){
 let last,hide,showTimer
 function end(){
   clearTimeout(showTimer)
   if(hide)hide()
   host.hidden=true
   hide=null
 }
 signal.addEventListener('abort',end,{once:true})
 function show(manual=false){
  end()
  if(!last||signal.aborted)return false
  const [id,selector,title,line]=last
  if(!manual&&(!prefs.guides||s.guided[id]))return false
  const target=root.querySelector(selector)
  if(!target||target.closest?.('[hidden],[inert]')||target.disabled)return false
  const previous=target.getAttribute('aria-describedby')
  target.setAttribute('aria-describedby',[previous,'coachLine'].filter(Boolean).join(' '))
  host.innerHTML=`<div class="shadeFocus"></div><svg class="pointArrow" viewBox="0 0 60 32" aria-hidden="true"><path d="M1 17 Q21 12 53 16 M38 3L56 16 38 29"/></svg><div class="guideSheet"><button type="button" aria-label="Dismiss pointer">${ic('close')}</button><div role="status" id="coachLine"><b>${html(title)}</b><p>${html(line)}</p></div></div>`
  const sheet=host.querySelector('.guideSheet'), arrow=host.querySelector('.pointArrow'), box=host.querySelector('.shadeFocus')
  let frame,old='',off=false
  function dismiss(e){
   if(e?.type==='pointerdown' && !e.target.closest('#coach') && !root.contains(e.target))return
   s.guided[id]=true
   save()
   end()
  }
  host.querySelector('button').onclick=dismiss
  // Do not consume the action that the arrow is asking the player to do.
  root.addEventListener('pointerdown',dismiss,true)
  root.addEventListener('click',dismiss,true)
  root.addEventListener('input',dismiss,true)
  hide=()=>{
   off=true
   cancelAnimationFrame(frame)
   root.removeEventListener('pointerdown',dismiss,true)
   root.removeEventListener('click',dismiss,true)
   root.removeEventListener('input',dismiss,true)
   previous?target.setAttribute('aria-describedby',previous):target.removeAttribute('aria-describedby')
  }
  function position(){
   if(off)return
   if(!target.isConnected){end();return}
   frame=requestAnimationFrame(position)
   const r=target.getBoundingClientRect(), area=root.getBoundingClientRect()
   const W=innerWidth, H=innerHeight, x=Math.max(4,r.left), y=Math.max(area.top+3,r.top)
   const right=Math.min(W-4,r.right),bottom=Math.min(H-4,r.bottom)
   if(right<=x||bottom<=y){host.hidden=true;old='';return}
   host.hidden=false
   const w=sheet.offsetWidth,h=sheet.offsetHeight
   const dims=[x,y,right,bottom,W,H,w,h].map(Math.round).join()
   if(old===dims)return
   old=dims
   Object.assign(box.style,{left:x-5+'px',top:y-5+'px',width:right-x+10+'px',height:bottom-y+10+'px'})
   const midX=(x+right)/2, midY=(y+bottom)/2
   const gaps=[y-area.top-h,H-bottom-h,x-w,W-right-w]
   let side=gaps.indexOf(Math.max(...gaps))
   // Prefer short, vertical pointers on phones.
   if((W<630||id==='iv-ask'||id==='iv-show'||id==='iv-register'||id==='fn-pick'||id==='ar-lens') && Math.max(...gaps.slice(0,2))>28)side=gaps[0]>gaps[1]?0:1
   if(id.startsWith('brief-') && W/H<.81 && gaps[1]>16)side=1
   if(id==='brief-3' && gaps[2]>48)side=2
   if(id==='mbd-link-2' && W<=580 && gaps[1]>25)side=1
   if(id==='mbd-link-2' && W>900 && gaps[1]>34)side=1
   if(id==='mbd-check-2' && W<=580 && gaps[0]>28)side=0
   let d=clamp(gaps[side]-14,29,56)
   let sx=clamp(midX-w/2,10,W-w-10),sy=clamp(midY-h/2,area.top+4,H-h-10)
   const len=d/2
   let ax=midX,ay=midY
   if(side===0){sy=y-d-h-7;ay=y-len-8}
   if(side===1){sy=bottom+d+7;ay=bottom+len+8}
   if(side===2){sx=x-d-w-7;ax=x-len-8}
   if(side===3){sx=right+d+7;ax=right+len+8}
   if(gaps[side]<24){
    // Large interactive areas can fill the screen. Pin to an edge and let
    // touches pass through the explanatory text.
    side=midY>(H+area.top)/2?0:1
    sy=side?H-h-8:area.top+8
    ay=side?sy-len-3:sy+h+len+3
    ax=midX
   }
   // Keep the opening dispatch and the suspect's face readable while the
   // player is still looking at the tutorial.
   if(id.startsWith('brief-') && side===2 && H>500){
    sy=H-h-12
    sx=Math.max(10,x-w-68)
    ay=Math.min(sy+h*.4,bottom-10)
    if(sy>ay+10){sy=H-h-15;ax=midX;ay=(bottom+sy)/2;side=1;d=Math.min(56,Math.max(25,sy-bottom-16));sx=clamp(midX-w/2,10,W-w-10)}
   }
   sheet.style.left=clamp(sx,7,W-w-7)+'px'
   sheet.style.top=clamp(sy,area.top+3,H-h-6)+'px'
   Object.assign(arrow.style,{left:ax+'px',top:ay+'px',width:d+'px',transform:'translate(-50%,-50%) rotate('+[90,-90,0,180][side]+'deg)'})
  }
  let r=target.getBoundingClientRect()
  if(r.top<root.getBoundingClientRect().top||r.bottom>innerHeight||r.left<0||r.right>innerWidth)
   target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  position()
  return !host.hidden
 }
 return {guide(...args){
   end()
   last=args
   if(!signal.aborted)showTimer=setTimeout(()=>show(false),args[0].startsWith('brief-')?850:410)
 },replay:()=>show(true),dismiss:end,visible:()=>!host.hidden}
}
