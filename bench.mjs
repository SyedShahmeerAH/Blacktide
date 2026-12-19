// Compare render cost on one machine at a fixed internal resolution, without vsync.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {TextureLoader,CanvasTexture} from 'three'
import {writeFileSync,mkdirSync} from 'node:fs'
import {Game} from './src/sim.js'
globalThis.document={createElement:()=>createCanvas(1,1)}
globalThis.innerWidth=1280;globalThis.innerHeight=720;globalThis.devicePixelRatio=1
mkdirSync('output',{recursive:true})
const images={}
for(let f of ['fieldkit.webp','terrain.webp','facades.webp','sky.webp','operator.webp','burst.webp']){
 const img=await loadImage('assets/'+f)
 const c=images[f]=createCanvas(img.width,img.height)
 c.getContext('2d').drawImage(img,0,0)
}
TextureLoader.prototype.load=function(f,cb){const t=new CanvasTexture(images[f]);cb?.(t);return t}
const {primeMaterials}=await import('./src/materials.js')
primeMaterials()
const {View}=await import(process.argv[2]==='base'?'./output/old/src/scene.js':process.argv[2].startsWith('v2')?'./output/v2/src/scene.js':'./src/scene.js')
const c=createCanvas(1,1),ctx=c.getContext('2d')
c.getContext=k=>k==='2d'?ctx:null
const v=new View(c)
v.resize(1);v.reset()
const s=new Game([{name:'Rook',gun:0}]).snap()
s.time=12
const me=s.players[0]
Object.assign(me,{x:0,z:48,a:0,b:0})
for(let j=1;j<12;j++)Object.assign(s.players[j],{x:(j%2?1:-1)*(j===1?.37:1.7+(j%3)*.33),z:j===1?44:45-j*2.5,a:Math.PI+.3,moving:1})
if(process.argv[2].endsWith('stress')){
 for(let j=2;j<=4;j++)Object.assign(s.players[j],{hp:0,dead:12,impulse:[2,3,-1]})
 s.clouds=[{x:-2,y:0,z:35,start:10,end:22}]
}
let times=[]
const steps=Number(process.argv[3]||110)
for(let i=0;i<steps;i++){
 s.time+=1/60
 for(let p of s.players)if(p.moving){p.stride+=.18;p.vx=-1;p.vz=5}
 const start=performance.now()
 if(process.argv[2].endsWith('burst')&&i%48===0)v.fx.burst(['burst',0,0,-.92,.12,42.8])
 v.draw(s,me,{a:Math.sin(i*.049)*.18,b:0},1/60,{quality:1,fov:74})
 times.push(performance.now()-start)
 if(i===5||i===1||i===13||i===29)writeFileSync('output/'+process.argv[2]+i+'.png',c.toBuffer('image/png'))
 if(i===5)writeFileSync('output/'+process.argv[2]+'.png',c.toBuffer('image/png'))
}
times=times.slice(20).sort((a,b)=>a-b)
const avg=times.reduce((a,b)=>a+b,0)/times.length
console.log(process.argv[2],c.width,c.height, 'frames',times.length,'mean ms',avg.toFixed(2),'p50',times[times.length>>1].toFixed(2),'p95',times[Math.floor(times.length*.95)].toFixed(2),'frames/s',(1000/avg).toFixed(1))
