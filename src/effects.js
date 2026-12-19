import {BlastPool} from './blast.js'
import * as T from 'three'
import {paint} from './paint.js'
import {size,rgb} from './ordnance.js'
import {clamp} from './sim.js'
// One noisy density texture serves every plume. No per-pixel volume marching.
function plume(){
 return paint(256,256,(g,w,h)=>{
 let data=g.createImageData(w,h),p=data.data
 let seed=931
 const noise=Float32Array.from({length:65536},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 function sample(x,y){
 let i=(x|0)+(y|0)*256,u=x%1,v=y%1
 u*=u*(3-2*u);v*=v*(3-2*v)
 return (noise[i]*(1-u)+noise[i+1]*u)*(1-v)+(noise[i+256]*(1-u)+noise[i+257]*u)*v
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let a=(i+j*w)*4,x=i/128-1,y=j/128-1,d=Math.hypot(x,y)
 let f=0
 for(let n=0;n<6;n++)f+=(sample(i*(1<<n)/40,j*(1<<n)/40)-.5)*(.6**n)
 let light=134+67*f-22*y
 p[a]=light;p[a+1]=light+7;p[a+2]=light+10;p[a+3]=255*clamp((.93+.18*f-d)*4.8,0,1)
 }
 g.putImageData(data,0,0)
 })
}
const quad=new T.PlaneGeometry(1,1)
export class Effects{
 constructor(scene){
 this.scene=scene;this.bombs=[];this.clouds=[];this.blasts=new BlastPool(scene);this.map=plume()
 this.bombMats=rgb.map(color=>new T.MeshLambertMaterial({color}))
 }
 burst(e){this.blasts.emit(e)}
 reset(){this.blasts.reset()}
 draw(s,cam,dt,soft,dim){
 let n=0
 for(let q of s.bombs){
 let m=this.bombs[n++]
 if(!m){
 m=new T.Mesh(new T.CylinderGeometry(.079,.074,.174,8),this.bombMats[q.k])
 let band=new T.Mesh(new T.CylinderGeometry(.081,.081,.068,8),new T.MeshLambertMaterial({color:0x191e22}));m.add(band)
 this.scene.add(m);this.bombs.push(m)
 }
 m.material=this.bombMats[q.k];m.visible=true;m.position.set(q.x,q.y,q.z)
 m.rotation.x=q.still?1.57:s.time*8;m.rotation.z=q.still?0:s.time*5
 }
 for(;n<this.bombs.length;n++)this.bombs[n].visible=false
 n=0
 for(let q of s.clouds){
 let r=size(q,s.time),dist=Math.hypot(q.x-cam.position.x,q.z-cam.position.z),age=s.time-q.start
 if(r<.02||dist<r*.48)continue
 let count=soft||dist>22?1:3
 for(let j=0;j<count;j++){
 let m=this.clouds[n++]
 if(!m){
 m=new T.Mesh(quad,new T.MeshBasicMaterial({map:this.map,transparent:true,depthWrite:false}))
 m.userData.smoke=true;this.clouds.push(m);this.scene.add(m)
 }
 m.visible=true
 const k=j===0?1:j===1?.79:.67
 m.position.set(q.x+Math.sin(j*3.9)*r*.45,q.y+1.05+j*.54+Math.sin(age*1.9+j)*.18,q.z+Math.sin(j*1.7)*r*.41)
 m.quaternion.copy(cam.quaternion)
 m.rotateZ(Math.sin(age*.51+j)*.31+j*2.19)
 m.scale.set(2.64*r*k,2.02*r*k,1)
 }
 }
 for(;n<this.clouds.length;n++)this.clouds[n].visible=false
 this.blasts.draw(dt,cam,soft,dim)
 }
}
