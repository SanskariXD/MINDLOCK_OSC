// Every sound is synthesised locally. No media requests, speaker or microphone input.
let audio, master, bed, noise, active=true, phrase=[], tick
const now=()=>audio.currentTime
function init(){
 if (!audio) {
  if(!window.AudioContext) return false
  audio=new AudioContext()
  master=audio.createGain()
  master.gain.value=.42
  master.connect(audio.destination)
  noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
  const data=noise.getChannelData(0)
  for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 return true
}
function tone(hz,duration,vol,delay=0,endHz=hz,type='sine',attack=.008,dest=master){
 let o=audio.createOscillator(), g=audio.createGain(), t=now()+delay
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(endHz,t+duration)
 g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack)
 g.gain.exponentialRampToValueAtTime(.00001,t+duration)
 o.connect(g).connect(dest);o.start(t);o.stop(t+duration+.1);return o
}
function hiss(freq,duration,vol,delay=0,dest=master){
 const src=audio.createBufferSource(),g=audio.createGain(), f=audio.createBiquadFilter(), t=now()+delay
 src.buffer=noise;src.loop=true
 f.type='bandpass';f.frequency.value=freq; f.Q.value=.6
 src.connect(f).connect(g).connect(dest)
 g.gain.setValueAtTime(vol,t);if(duration)g.gain.exponentialRampToValueAtTime(.00001,t+duration)
 src.start(t,Math.random()*4); if(duration)src.stop(t+duration)
 return src
}
export function enable(on){
 active=on
 if(active && init()){
  master.gain.setTargetAtTime(.42,now(),.03)
  if(bed)return
  bed=audio.createGain();bed.connect(master)
  hiss(530,0,.064,0,bed);hiss(3400,0,.019,0,bed)
  let j=0
  const rain=()=>{
   if(active && !document.hidden){
    const notes=[110,164.81,220,130.81,98,146.83,196,123.47]
    const h=notes[j++%8]
    tone(h,9,.06,0,h+.7,'sine',2.3,bed)
    tone(h*1.5,8,.021,1,h*1.497,'sine',2.4,bed)
    tone(h*3,5,.019,2.2,h*3,'sine',.03,bed)
    hiss(1150,.18,.018,.7,bed)
   }
  }
  rain();tick=setInterval(rain,3900)
 }else if(audio)master.gain.setTargetAtTime(.00001,now(),.02)
}
document.addEventListener('visibilitychange',()=>{if(audio)(document.hidden?audio.suspend():audio.resume()).catch(()=>{})})
export function sfx(what){
 if(!active||!init())return
 switch(what){
 case 'paper':hiss(1400,.32,.18);hiss(1900,.28,.1,.09);tone(150,.19,.12,.17,60);break
 case 'lock':tone(320,.2,.24,0,94,'triangle');hiss(900,.24,.26);tone(158,.3,.2,.2,83);break
 case 'pin':tone(310,.12,.36,0,74,'triangle');hiss(3700,.08,.12);break
 case 'found':tone(392,1.3,.14);tone(587.33,1.6,.085,.1);tone(784,1,.044,.16);break
 case 'tape':hiss(800,.4,.16);tone(160,.13,.22,0,60);tone(285,.12,.16,.08,77);break
 default:tone(270,.07,.115,0,112,'triangle');hiss(2300,.05,.07)
 }
}
export const clips=[
 [[0,240],[.18,240],[.8,920]],
 [[0,870],[.17,870],[.91,125]],
 [[0,180],[.54,680],[.73,680]]
]
export function playSample(id){
 if(!init())return false
 enable(true)
 phrase.forEach(o=>{try{o.stop()}catch{}}); phrase=[]
 const index=id==='X'?1:+id
 const pan=audio.createStereoPanner?.()
 if(pan){pan.pan.value=id==='X'?-.22:.2;pan.connect(master)}
 for(let [t,h] of clips[index]){
  const low=h<400
  h=h*(id==='X'?.92:1)
  phrase.push(tone(h,low?.45:.19,low?.5:.25,t,h*(low?.48:.85),'triangle',.005,pan||master))
  phrase.push(hiss(low?480:2300,low?.3:.07,.26,t,pan||master))
 }
 return true
}
