// Produce map thumbnails from the same scene and lighting used in play.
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
const {View}=await import('./src/scene.js')
const c=createCanvas(1,1),ctx=c.getContext('2d')
c.getContext=k=>k==='2d'?ctx:null
const v=new View(c)
v.resize(1);v.reset()
for(const [id,file] of ['port','sun','ice','dock','market'].entries()){
 const s=new Game([{name:'Rook',gun:0}],id>=3?3:1,false,id).snap()
 v.reset();s.time=8
 const [x,y,z,a,b]=[[1.9,3.4,49,-.19,-.15],[.3,.31,48,-.068,-.006],[-.42,2.05,49,.18,-.071],[-48,5,-12,.08,-.38],[45,6,-19,.04,-.34]][id]
 const p=s.players[0];Object.assign(p,{x,y,z,a,b,hp:0})
 v.draw(s,p,p,.017,{quality:1,fov:68})
 writeFileSync('assets/'+file+'.webp',c.toBuffer('image/webp',83))
}
