import {viewFov} from './muzzle.js'
import * as T from 'three'
import {paint} from './paint.js'
const V=T.Vector3,cap=144
const A=new V(),B=new V(),R=new V(),U=new V(),D=new V(),F=new V(),side=new V(),delta=new V(),point=new V()
const sat=v=>Math.min(1,Math.max(0,v))
const rand=Math.random
// Each strip in this small sheet is a continuous exposure profile.
// The illuminated tip is behind the leading edge so it dies at contact.
function sheet(){
 const t=paint(128,512,(g,w,h)=>{
 const img=g.createImageData(w,h),d=img.data
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const x=(i+.5)/w,y=((j%64)+.5)/32-1,row=j>>6
 const u=2*x-1,r=Math.sqrt(u*u+y*y),a=Math.atan2(y,u)
 let opacity=0,c=[255,210,125]
 if(row===0||row===1){
 const focus=Math.exp(-((x-.835)**2)*68),core=Math.exp(-y*y*66)
 const tail=x*x*sat((1-x)*7)
 opacity=(core*.94+.25*Math.exp(-y*y*5))*(tail+.54*focus)
 c=[255,156+core*59+focus*40,57+core*83+focus*105]
 if(row===1)opacity*=.73
 }else if(row===2){
 const radius=r*(1+.065*Math.sin(9*a)+.12*Math.sin(5*a)+.11*rand())
 opacity=sat((.92-radius)*5)*(.47+.49*rand())
 c=radius<.51?[21,19,17]:radius<.64?[179,168,143]:[62,53,44]
 }else if(row===3||row===4||row===5){
 const f=1+.15*Math.sin(a*5+r*3)+.07*Math.cos(a*9)
 opacity=sat((1-r*f)*1.35)**2*(.68+rand()*.32)
 c=row===3?[163,151,136]:row===4?[196,156,100]:[221,229,234]
 }else if(row===6){
 opacity=sat(1-r)**2*.75+sat(1-r*3)**2
 c=[255,152+105*sat(1-r*2),56+181*sat(1-r*3)]
 }else{
 const lobes=.47+.19*Math.sin(5*a)+.12*Math.cos(7*a+1)+.09*Math.sin(13*a)
 const blaze=sat(1-r/lobes)
 opacity=(blaze*blaze*1.9+sat(1-r)**3*.5)*(.79+.21*rand())
 c=[255,145+114*blaze,38+210*blaze**2]
 }
 const idx=(j*w+i)*4
 d[idx]=c[0];d[idx+1]=c[1];d[idx+2]=c[2];d[idx+3]=255*opacity
 }
 g.putImageData(img,0,0)
 })
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false
 t.minFilter=T.LinearFilter;t.anisotropy=1
 return t
}
function buffer(size){return new T.BufferAttribute(new Float32Array(cap*6*size),size).setUsage(T.DynamicDrawUsage)}
const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]
function batch(scene,texture){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',buffer(3));geo.setAttribute('uv',buffer(2))
 const rgba=buffer(4);rgba.array.fill(1);geo.setAttribute('color',rgba)
 const mat=new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false})
 mat.forceSinglePass=true
 const m=new T.Mesh(geo,mat)
 m.userData.rounds=true;m.userData.smoke=true;m.frustumCulled=false
 m.renderOrder=-1;m.visible=false;scene.add(m)
 return m
}
function finish(m,n){
 m.visible=n>0
 if(!n)return
 m.geometry.setDrawRange(0,n)
 for(const a of Object.values(m.geometry.attributes)){
 a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true
 }
}
function quad(m,n,center,dx,dy,row,alpha){
 if(n>=cap*6||alpha<.018)return n
 const {position,uv,color}=m.geometry.attributes
 for(let i=0;i<12;i+=2){
 const a=corners[i],b=corners[i+1]
 position.setXYZ(n,center.x+dx.x*a+dy.x*b,center.y+dx.y*a+dy.y*b,center.z+dx.z*a+dy.z*b)
 uv.setXY(n,a===1?.996:.004,1-(row+(b===1?.012:.988))/8)
 color.array[4*n+3]=alpha;n++
 }
 return n
}
const light=()=>({time:0,point:new V(),speed:new V(),u:new V(),v:new V()})
export class RoundFX{
 constructor(scene,vm){
 const t=sheet()
 this.world=batch(scene,t);this.muzzle=batch(vm,t);this.muzzle.renderOrder=2
 this.pool=Array.from({length:84},light)
 this.reset()
 }
 reset(){
 this.cursor=this.elapsed=0;this.last=-Infinity
 for(const s of this.pool)s.time=0
 this.world.visible=this.muzzle.visible=false
 }
 effect(p,type,life,w){
 const s=this.pool[this.cursor++%this.pool.length]
 s.point.copy(p);s.time=s.life=life;s.w=w;s.type=type
 return s
 }
 impact([,,x,y,z,code=2,kind=0],snow,fast){
 const sign=Math.sign(code),axis=Math.abs(code)
 F.set(axis===1?sign:0,axis===2?sign:0,axis===3?sign:0)
 point.set(x,y,z).addScaledVector(F,kind===0?.01:kind===1?.018:.023)
 const scar=this.effect(point,2,3.4,.045+rand()*.021)
 scar.u.set(axis===1?0:1,0,axis===1?1:0)
 scar.v.crossVectors(F,scar.u)
 const dust=this.effect(point,kind===2?4:snow&&kind===0?5:3,.23+rand()*.16,kind===1?.19:.38)
 dust.speed.copy(F).multiplyScalar(.42);dust.speed.y+=.46
 if(kind===1)this.effect(point,6,.055,.19)
 if(kind===1||kind===3){
 for(let i=0;i<(kind===1?fast?3:6:2);i++){
 const spark=this.effect(point,1,.055+rand()*.115,.007+rand()*.008)
 spark.speed.copy(F).multiplyScalar(rand()*2+.8).addScaledVector(scar.u,rand()*7-3.5).addScaledVector(scar.v,rand()*7-3.5)
 spark.speed.y+=.7
 }
 }
 }
 // Build a short camera-facing streak with a small subpixel halo. Length
 // depends on exposure, never on simulation tick spacing or framerate.
 streak(n,cam,x,y,z,dx,dy,dz,length,width,alpha,row=0){
 delta.set(dx,dy,dz)
 if(delta.lengthSq()<1e-9)return n
 delta.normalize()
 A.set(x,y,z);D.subVectors(A,cam.position)
 const depth=D.dot(F)
 if(depth<.34||depth>110)return n
 const back=delta.dot(F)
 if(back>0)length=Math.min(length,(depth-.29)/back)
 side.crossVectors(delta,D)
 const apparent=side.length()/depth
 if(apparent<.0001)side.copy(U)
 else side.normalize()
 const min=depth*this.pixel
 B.copy(delta).multiplyScalar(length*.5)
 A.sub(B)
 if(apparent*length<min*2){
 B.copy(R).multiplyScalar(min*1.3)
 side.copy(U)
 row=6
 }
 side.multiplyScalar(Math.max(width,1.8*min))
 return quad(this.world,n,A,B,side,row,alpha*sat(.38+width/(min*2)))
 }
 draw(s,p,cam,dt,height,ads,flash,visible,dim,actors){
 const q=cam.quaternion
 R.set(1,0,0).applyQuaternion(q);U.set(0,1,0).applyQuaternion(q);F.set(0,0,-1).applyQuaternion(q)
 this.pixel=2/(height*cam.projectionMatrix.elements[5])
 this.elapsed=this.last===s.time?this.elapsed+dt:0
 this.last=s.time
 let n=0
 for(const t of s.traces||[]){
 const age=s.time-t[0]+this.elapsed
 if(age>.054)continue
 const local=t[1]===p.id,shotgun=t[9]===4
 // In a sight picture the muzzle is hidden by the gun. Keep enemy
 // streaks and all impacts, but never draw a tracer across our own lens.
 if(local&&(ads>.36||p.gun!==t[9]))continue
 let x=t[2],y=t[3],z=t[4]
 if(local&&t[8]){
 // Match the two camera projections at the actual animated muzzle.
 const ratio=1/(Math.tan(viewFov*Math.PI/360)*cam.projectionMatrix.elements[5])
 point.set(flash.x*ratio,flash.y*ratio,flash.z).applyQuaternion(q).add(cam.position)
 x=point.x;y=point.y;z=point.z
 }
 if(!local&&t[8]&&actors){
 const actor=actors[t[1]]?.actor,gun=actor?.gun,tip=gun?.userData.tip
 if(tip&&actor.model.visible&&gun.visible&&s.players[t[1]]?.gun===t[9]){
 gun.localToWorld(point.fromArray(tip))
 x=point.x;y=point.y;z=point.z
 if(age<.029&&(!shotgun||actor.lastFlash!==t[0])){
 const size=shotgun?.255:.17
 n=quad(this.world,n,point,A.copy(R).multiplyScalar(size),B.copy(U).multiplyScalar(size),7,dim?.31:.85)
 actor.lastFlash=t[0]
 }
 }
 }
 const dx=t[5]-x,dy=t[6]-y,dz=t[7]-z
 const f=t[11]?1:sat((local&&t[8]?.24:.62)+age/Math.max(.001,t[12]||.01667))
 const len=Math.hypot(dx,dy,dz),dist=(t[10]||len)-len*(1-f)
 if(dist<.08)continue
 const w=shotgun?.012:local?.016:.023
 const strength=(shotgun?.58:.91)*(dim?.65:1)*sat(1-age/.054)
 n=this.streak(n,cam,x+dx*f,y+dy*f,z+dz*f,dx,dy,dz,Math.min(dist*.42,len*f,shotgun?.38:local?.62:1.02),w,strength)
 }
 for(const e of this.pool){
 if(e.time<=0)continue
 const f=e.time/e.life,type=e.type,t=e.life-e.time
 e.time-=dt
 point.copy(e.point)
 if(type===1){
 point.addScaledVector(e.speed,t);point.y-=6*t*t
 n=this.streak(n,cam,point.x,point.y,point.z,e.speed.x,e.speed.y-12*t,e.speed.z,.028+f*.083,e.w,f,1)
 }else if(type===2){
 n=quad(this.world,n,point,A.copy(e.u).multiplyScalar(e.w),B.copy(e.v).multiplyScalar(e.w),2,sat(5*f))
 }else{
 if(type!==6)point.addScaledVector(e.speed,t)
 const size=e.w*(type===6?f:.25+1.1*(1-f))
 n=quad(this.world,n,point,A.copy(R).multiplyScalar(size),B.copy(U).multiplyScalar(size),type,f*(type===6?dim?.47:.94:.66))
 }
 }
 finish(this.world,n)
 let count=0
 if(visible&&ads<.55){
 const a=rand()*6.283,w=(.128+.047*rand())*(1-.74*ads)
 A.set(Math.cos(a)*w,Math.sin(a)*w,0);B.set(-A.y,A.x,0)
 count=quad(this.muzzle,0,flash,A,B,7,dim?.36:.93)
 }
 finish(this.muzzle,count)
 }
}
