import test from 'node:test'
import assert from 'node:assert/strict'
import {fitRadius} from '../public/model.js'
import {shell} from '../public/assets/mbd/mesh.js'

test('every triangle in the compiled drive is finite and the shell has a reverse serial',()=>{
 let triangles=0
 for(const [material,...vertices] of shell){
  assert.ok(material>=0&&material<=6&&Number.isInteger(material))
  assert.ok(vertices.length>=9&&vertices.length%3===0)
  assert.ok(vertices.every(Number.isFinite))
  triangles+=vertices.length/3-2
 }
 assert.equal(triangles,1080)
 assert.ok(shell.filter(([material,x,y,z])=>material===1 && z===-44).length>40)
})
test('turning the drive through 360 degrees keeps the whole serial and all corners in view',()=>{
 const points=[...new Map(shell.flatMap(([, ...xyz])=>Array.from({length:xyz.length/3},(_,i)=>{
  const [x,y,z]=xyz.slice(i*3,i*3+3)
  return [[x,y,z].join(),[x/370,-y/370,z/370]]
 }))).values()]
 for(const [w,h] of [[640,420],[185,110],[320,220]])for(const x of [-1.26,-.5,.13,.39,1.26]){
  const s=Math.sin(x),d=Math.cos(x)
  for(let k=0;k<360;k+=5){
   const a=Math.cos(k*Math.PI/180),b=Math.sin(k*Math.PI/180)
   const r=fitRadius([a,s*b,-d*b,0,d,s,b,-s*a,d*a],w,h)
   assert.ok(Number.isFinite(r)&&r>0)
   for(const [u,v,t] of points){
    const z=-b*u+a*t
    const limit=r/(1-.16*(s*v+d*z))
    if(Math.abs(a*u+b*t)*limit>w || Math.abs(d*v-s*z)*limit>h)
     assert.fail('A drive vertex was clipped at angle '+k)
   }
  }
 }
})

