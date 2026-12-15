// The same solid model is used at recovery and in the review room. The
// clipped corner, fasteners and engraved label are physical mesh features.
import {shell} from './assets/mbd/mesh.js'
const materials=[[.20,.22,.25],[.052,.054,.063],[.16,.18,.20],[.36,.39,.42],[.76,.8,.83],[.95,.94,.87],[.88,.22,.095]]
const faces=shell.map(([m,...list])=>{
 const v=[]
 for(let i=0;i<list.length;i+=3)v.push([list[i]/370,-list[i+1]/370,list[i+2]/370])
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),a=sub(v[1],v[0]),b=sub(v[2],v[0])
 const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 return {v,rgb:materials[m],n:normal.map(x=>x/(Math.hypot(...normal)||1))}
})
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 material;
uniform mat3 pose;
uniform vec2 scale;
out vec3 n; out vec3 albedo; out vec3 position;
void main(){
 vec3 v=pose*p;
 gl_Position=vec4(scale*v.xy, -.6*v.z, 1.-v.z*.16);
 n=pose*normal;
 position=p; albedo=material;
}`
const fs=`#version 300 es
precision highp float;
in vec3 n; in vec3 albedo; in vec3 position;
out vec4 frag;
void main(){
 vec3 N=normalize(n);
 if (N.z<0.) N=-N;
 vec3 lamp=normalize(vec3(-.46,.62,.65));
 float light=.58+.59*max(0.,dot(lamp,N));
 float shine=pow(max(dot(N,normalize(lamp+vec3(.0,.0,1.))),0.),14.);
 float edge=pow(1.-abs(N.z),3.);
 float brush=fract(sin(dot(floor(position.xy*vec2(18.,740.)),vec2(13.2,4.9)))*4657.3);
 vec3 color=albedo*(light+.1*brush)+shine*vec3(.24,.215,.186)+edge*vec3(.11,.14,.2);
 frag=vec4(color,1.);
}`
function gpu(gl,signal){
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const data=[]
 for(const {v,rgb,n} of faces){
  for(let i=2;i<v.length;i++)for(const p of [v[0],v[i-1],v[i]])data.push(...p,...n,...rgb)
 }
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
 const pose=gl.getUniformLocation(program,'pose'),scale=gl.getUniformLocation(program,'scale')
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
 signal.addEventListener('abort',()=>{gl.deleteBuffer(buf);gl.deleteProgram(program)},{once:true})
 return (m,w,h,r)=>{
  gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniformMatrix3fv(pose,false,m);gl.uniform2f(scale,r/w,r/h)
  gl.drawArrays(gl.TRIANGLES,0,data.length/9)
 }
}
// Flat-lit 3D path for school machines with hardware acceleration disabled.
function software(g){
 return (m,w,h,r)=>{
  g.clearRect(0,0,w,h)
  const rot=([x,y,z])=>[0,1,2].map(i=>m[i]*x+m[3+i]*y+m[6+i]*z)
  const polys=[]
  for(const {v,rgb,n} of faces){
   const path=v.map(rot),normal=rot(n),side=normal[2]
   const surface=v.every(p=>p[2]===v[0][2])
   if(surface&&v[0][2]*m[8]<0)continue
   const avg=path.reduce((sum,p)=>sum+p[2],0)/path.length
   const light=.59+.64*Math.max(0,Math.sign(side)*(-.46*normal[0]+.62*normal[1]+.65*side))
   polys.push({path,depth:surface?Math.abs(v[0][2])+.2:avg*.12,color:'rgb('+rgb.map(x=>Math.round(x*255*light)).join(',')+')'})
  }
  polys.sort((a,b)=>a.depth-b.depth)
  for(const {path,color} of polys){
   g.beginPath()
   for(const [x,y,z] of path)g.lineTo(w/2+x*r/(2-.32*z),h/2-y*r/(2-.32*z))
   g.closePath();g.fillStyle=color;g.fill()
  }
 }
}
// Fit the perspective projection of the beveled shell, including each
// fastener. In profile a corner can otherwise disappear beyond the glass.
export function fitRadius(m,w,h){
 let r=Math.min(w,h*1.54)*.94
 for(const x of [-.952,.952])for(const y of [-.546,.546])for(const z of [-.13,.13]){
  const u=x*m[0]+y*m[3]+z*m[6],v=x*m[1]+y*m[4]+z*m[7],d=x*m[2]+y*m[5]+z*m[8]
  const limit=.967*(1-.16*d)
  r=Math.min(r,limit*w/Math.abs(u),limit*h/Math.abs(v))
 }
 return r
}
export function model(canvas,c){
 const options={alpha:true,antialias:true,preserveDrawingBuffer:true}
 const gl=canvas.getContext('webgl2',options)
 const g=!gl&&canvas.getContext('2d')
 if(!gl&&!g)return null
 const draw=gl?gpu(gl,c.signal):software(g)
 canvas.dataset.renderer=gl?'webgl2':'software'
 let goal=0,yaw=0,pitch=.13,tilt=.13,frame=0,last=0
 const repaint=now=>{
  frame=0
  const ease=c.prefs.still?1:1-Math.exp(-Math.min(35,now-last)/65)
  last=now
  yaw+=(goal-yaw)*ease;pitch+=(tilt-pitch)*ease
  const a=Math.cos(yaw),b=Math.sin(yaw),s=Math.sin(pitch),d=Math.cos(pitch)
  let {width:w,height:h}=canvas
  const orientation=[a,s*b,-d*b,0,d,s,b,-s*a,d*a]
  if(w&&h)draw(orientation,w,h,fitRadius(orientation,w,h))
  if(Math.abs(goal-yaw)+Math.abs(tilt-pitch)>.0004)schedule()
 }
 const schedule=()=>{if(!frame&&!c.signal.aborted)frame=requestAnimationFrame(repaint)}
 const resize=new ResizeObserver(()=>{
  const dpi=Math.min(2,devicePixelRatio)
  canvas.width=Math.round(canvas.clientWidth*dpi)
  canvas.height=Math.round(canvas.clientHeight*dpi)
  schedule()
 })
 resize.observe(canvas)
 c.signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(frame)},{once:true})
 return (angle,p=.13)=>{goal=angle;tilt=p;schedule()}
}

