// Compare render cost on one machine at a fixed internal resolution, without vsync.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {TextureLoader,CanvasTexture} from 'three'
import {writeFileSync,mkdirSync} from 'node:fs'
import {Game} from './src/sim.js'
globalThis.document={createElement:()=>createCanvas(1,1)}
globalThis.innerWidth=1280;globalThis.innerHeight=720;globalThis.devicePixelRatio=1
mkdirSync('output',{recursive:true})
const images={}
for(let f of ['court.webp','quay.webp','horizons.webp','atelier.webp','fieldkit.webp','terrain.webp','facades.webp','sky.webp','operator.webp','burst.webp']){
 const img=await loadImage('assets/'+f)
 const c=images[f]=createCanvas(img.width,img.height)
 c.getContext('2d').drawImage(img,0,0)
}
TextureLoader.prototype.load=function(f,cb){const t=new CanvasTexture(images[f]);cb?.(t);return t}
const {primeMaterials}=await import('./src/materials.js')
primeMaterials()
const preset=process.argv[2]||'current'
const quality=preset.startsWith('competitive')?4:preset.startsWith('low')?0:1
const {View}=await import(preset==='base'?'./output/old/src/scene.js':preset.startsWith('v2')?'./output/v2/src/scene.js':'./src/scene.js')
const c=createCanvas(1,1),ctx=c.getContext('2d')
c.getContext=k=>k==='2d'?ctx:null
const v=new View(c)
v.resize(quality);v.reset()
// Fix resolution for a reproducible workload. Synthetic benchmark time is
// not a measurement of RAF delivery on a user's monitor.
if(v.pace)v.pace.auto=false
const s=new Game([{name:'Rook',gun:0}]).snap()
s.time=12
const me=s.players[0]
Object.assign(me,{x:0,z:48,a:0,b:0})
for(let j=1;j<12;j++)Object.assign(s.players[j],{x:(j%2?1:-1)*(j===1?.37:1.7+(j%3)*.33),z:j===1?44:45-j*2.5,a:Math.PI+.3,moving:1})
if(preset.endsWith('stress')){
 for(let j=2;j<=4;j++)Object.assign(s.players[j],{hp:0,dead:12,impulse:[2,3,-1]})
 s.clouds=[{x:-2,y:0,z:35,start:10,end:22}]
}
let times=[]
const steps=Number(process.argv[3]||110)
for(let i=0;i<steps;i++){
 s.time+=1/60
 for(let p of s.players)if(p.moving){p.stride+=.18;p.vx=-1;p.vz=5}
 const start=performance.now()
 if(preset.endsWith('combat')){
 if(i%6===0){
 me.shot=s.time;v.kick=1
 v.impact(['impact',me.id,-2,1,40,3,1])
 }
 s.traces.length=0
 for(let n=0;n<8;n++){
 const x=((n+i)%8)*2-7,z=41-n
 s.traces.push([s.time,n+1,x,1.2,z,x+4,1.28,z+.4,0,0,19,0,1/60])
 }
 }
 if(preset.endsWith('burst')&&i%48===0)v.fx.burst(['burst',0,0,-.92,.12,42.8])
 v.draw(s,me,{a:Math.sin(i*.049)*.18,b:0},1/60,{quality,fov:74})
 times.push(performance.now()-start)
 if(i===5||i===1||i===13||i===29)writeFileSync('output/'+preset+i+'.png',c.toBuffer('image/png'))
 if(i===5)writeFileSync('output/'+preset+'.png',c.toBuffer('image/png'))
}
times=times.slice(20).sort((a,b)=>a-b)
const avg=times.reduce((a,b)=>a+b,0)/times.length
console.log(preset,c.width,c.height, 'frames',times.length,'mean ms',avg.toFixed(2),'p50',times[times.length>>1].toFixed(2),'p95',times[Math.floor(times.length*.95)].toFixed(2),'frames/s',(1000/avg).toFixed(1))
