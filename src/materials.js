// All three sheets load while the lobby is open. A slow connection still
// allows play. Existing textures update in place when decoding completes.
import * as T from 'three'
import {paint} from './paint.js'
const urls=['fieldkit.webp','terrain.webp','facades.webp']
const sheets=[],pending=urls.map(()=>[]),cache=new Map()
let started=false
export function primeMaterials(){
 if(started)return
 started=true
 for(const [i,url] of urls.entries()){
 const done=image=>{
 sheets[i]=image
 for(const paint of pending[i])paint(image)
 pending[i].length=0
 }
 new T.TextureLoader().load(url,t=>done(t.image),undefined,()=>done(null))
 }
}
function finish(t,sheet,fn){
 const apply=image=>{
 if(!image)return
 const c=t.image,g=c.getContext('2d')
 g.save();fn(g,image,c.width,c.height);g.restore()
 t.needsUpdate=true
 }
 if(sheets[sheet]===undefined)pending[sheet].push(apply)
 else apply(sheets[sheet])
 return t
}
function cell(g,img,idx,w,h,fraction=1){
 const x=img.width/2,y=img.height/2
 g.drawImage(img,(idx%2)*x+4,(idx>>1)*y+4,(x-8)*fraction,y-8,0,0,w,h)
}
const fill=(g,c,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h)}
function light(g,w,h){
 const v=g.createLinearGradient(0,0,0,h)
 v.addColorStop(0,'#0e17286b');v.addColorStop(.085,'#0e172800')
 v.addColorStop(.72,'#26190e00');v.addColorStop(.96,'#1a171536');v.addColorStop(1,'#0e101870')
 fill(g,v,w,h)
}
function materialTile(idx){
 if(cache.has(idx))return cache.get(idx)
 const t=paint(512,512,(g,w,h)=>fill(g,['#555960','#505055','#686550','#9b9da3'][idx],w,h))
 finish(t,0,(g,img,w,h)=>{
 cell(g,img,idx,w,h)
 // Soft midtones on cloth keep the fiber detail visible under direct light.
 if(idx===1){g.globalAlpha=.32;fill(g,'#777971',w,h)}
 if(idx===0){g.globalAlpha=.48;fill(g,'#535961',w,h)}
 if(idx===3){g.globalAlpha=.24;fill(g,'#9da7b0',w,h)}
 })
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.userData.tile=true;cache.set(idx,t);return t
}
export function finishKit(soft,k){
 function coat(idx,color,span,roughness,metalness,relief){
 const map=materialTile(idx)
 const m=new T.MeshStandardMaterial({map,color,roughness,metalness})
 if(idx===3&&metalness===.42){m.emissive.setHex(0x394653);m.color.multiplyScalar(1.54)}
 if(!soft&&relief){m.bumpMap=map;m.bumpScale=relief}
 m.userData.span=span
 return m
 }
 const worn=coat(0,0xbac3cc,.26,.41,.31,.00019)
 const trim=coat(3,0xb8c0ca,.19,.32,.5,.00023)
 const grip=coat(1,0x777c7a,.059,.69,.03,.00052)
 return {
 black:coat(0,0x707782,.235,.53,.26,.00013),mid:worn,steel:trim,
 accent:coat(3,[0xc8ae88,0x789599,0x879578,0xc1714b,0x908071,0xadcbd1][k]||0x91a0af,.16,.52,.25,.00029),
 glove:coat(1,0xe1c493,.098,.9,.01,.00055),grip,
 seam:coat(1,0xffefcc,.036,.78,.02,0),
 cloth:coat(2,0xc5c9b9,.31,.88,.01,.00056),
 orange:coat(3,0xff9a39,.085,.53,.12,.00032),
 edge:coat(3,0xeef5ff,.32,.23,.42,.00013)
 }
}
// Project each triangle on its dominant plane after the part's transform.
// Scratches retain their scale across the receiver, rail and moving pieces.
export function projectUV(geo,span){
 const {position:p,normal:n,uv}=geo.attributes
 for(let i=0;i<p.count;i+=3){
 const x=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2))
 const y=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2))
 const z=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2))
 const top=y>x&&y>z,front=z>=x&&z>=y
 for(let j=i;j<i+3;j++){
 const u=front?p.getX(j):-p.getZ(j),v=top?p.getX(j):p.getY(j)
 uv.setXY(j,16+u/span,16+v/span)
 }
 }
}
export function floorMap(arena){
 const t=paint(512,512,(g,w,h)=>fill(g,['#706f6e','#bf926b','#c1d2e2'][arena],w,h),22)
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=8
 return finish(t,1,(g,img,w,h)=>cell(g,img,arena,w,h))
}
export function cement(arena){
 return finish(paint(512,256,(g,w,h)=>fill(g,'#93918e',w,h)),1,(g,img,w,h)=>{
 cell(g,img,3,w,h)
 g.globalCompositeOperation='multiply';fill(g,['#d7dfde','#f4b979','#ccdcee'][arena],w,h)
 g.globalCompositeOperation='source-over'
 for(const x of [22,244,484])for(const y of [42,183]){
 g.fillStyle='#15181888';g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill()
 g.fillStyle='#eee9d285';g.fillRect(x-2,y+4,5,2)
 }
 light(g,w,h)
 })
}
export function elevation(id,k,side=false){
 const t=paint(side?448:768,512,(g,w,h)=>fill(g,['#747878','#bc8057','#98a7b3'][id],w,h))
 return finish(t,2,(g,img,w,h)=>{
 g.save()
 if(k){g.translate(w,0);g.scale(-1,1)}
 cell(g,img,id,w,h,side?(id===0?.88:.58):1)
 g.restore()
 if(k){
 g.globalCompositeOperation='multiply'
 fill(g,['#a0c3cf','#e0c8b4','#b6d0e4'][id],w,h)
 g.globalCompositeOperation='source-over'
 }
 const x=(k?.78:.22)*w
 if(id!==0){
 g.save();g.translate(x,390)
 g.fillStyle=id===1?'#4a210eb0':'#122534c9'
 g.font='bold 50px sans-serif';g.textAlign='center'
 g.fillText((id===2?'R':'0')+((side?5:1)+k),0,0)
 g.restore()
 }else{
 g.fillStyle='#17262bac';g.fillRect(w*.4,275,w*.20,62)
 g.fillStyle='#ffe8bc';g.font='bold 41px sans-serif';g.textAlign='center'
 g.fillText((side?'B':'A')+(k+1),w/2,320)
 }
 light(g,w,h)
 })
}
export function containerMap(t,end){
 return finish(t,2,(g,img,w,h)=>{
 g.globalCompositeOperation='overlay';g.globalAlpha=end?.46:.9
 if(end)cell(g,img,3,w,h)
 else{
 // Two sections give the corrugations a consistent physical width.
 cell(g,img,3,w/2,h)
 g.translate(w/2,0);cell(g,img,3,w/2,h)
 }
 })
}
export function weather(t){
 return finish(t,1,(g,img,w,h)=>{
 g.globalCompositeOperation='overlay';g.globalAlpha=.64;cell(g,img,3,w,h)
 })
}
