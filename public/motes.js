// Dust within a cone of window light. Each particle is advanced in camera
// space. Depth controls focus, fall rate, occlusion and screen projection.
export function motes(canvas,signal){
 const g=canvas.getContext('2d')
 if(!g)return
 let w,h,last=0,frame
 const resize=new ResizeObserver(()=>{
  canvas.width=w=canvas.clientWidth;canvas.height=h=canvas.clientHeight
 })
 resize.observe(canvas)
 const particles=Array.from({length:104},()=>({x:Math.random()*2-1,y:Math.random()*2-1,z:.42+Math.random()*1.9,s:Math.random()*5,v:0}))
 const paint=t=>{
  frame=requestAnimationFrame(paint)
  if(t-last<32||!w||!h)return
  const dt=Math.min(75,t-last)/1000
  last=t
  g.clearRect(0,0,w,h)
  if(document.body.classList.contains('still'))return
  g.fillStyle='#fff4c9'
  for(const p of particles){
   p.v+=dt*(.006*Math.sin(t*.00076+p.s*3)-p.v*.9)
   p.x+=dt*p.v;p.y+=dt*(.023+p.v)
   if(p.y>1)p.y=-1
   const X=.5+p.x/p.z,Y=.5+p.y/p.z
   if(X<0||X>1||Y<0||Y>1)continue
   const beam=Math.max(0,1-Math.abs(X+.61*Y-.92)*2.7)
   g.globalAlpha=(.035+beam*.34)*(.7+.29*Math.sin(t*.001+p.s))
   g.beginPath();g.arc(X*w,Y*h,(p.z<.72?2.25:1.45)/p.z,0,6.284);g.fill()
  }
 }
 frame=requestAnimationFrame(paint)
 signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(frame)},{once:true})
}
