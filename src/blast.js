import * as T from 'three'
import {paint} from './paint.js'
import {clamp,blocks,rayBox} from './sim.js'
// The atlas is an offline 3D density render. Particle trajectories, contact
// lighting and ground effects are evaluated in world space at runtime.
let atlas,flare,ash,shine,flash,dust
const plane=new T.PlaneGeometry()
function maps(){
 if(atlas)return
 atlas=new T.TextureLoader().load('burst.webp')
 atlas.colorSpace=T.SRGBColorSpace
 atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
 const bloom=(colors,star=false)=>paint(128,128,g=>{
 const r=g.createRadialGradient(64,64,0,64,64,64)
 for(const [t,c] of colors)r.addColorStop(t,c)
 g.fillStyle=r;g.fillRect(0,0,128,128)
 if(star){
 g.translate(64,64)
 for(let j=0;j<12;j++){
 g.rotate(2.4)
 g.fillStyle=j%3===0?'#ffffffd9':'#daefff80'
 g.beginPath();g.moveTo(-2,-2);g.lineTo(j%3===0?61:21+13*Math.cos(j*73),0);g.lineTo(-2,2);g.fill()
 }
 }
 })
 flash=bloom([[0,'#fff'],[.07,'#fff'],[.18,'#e9fbffef'],[.36,'#c4edffa0'],[.68,'#88cef944'],[1,'#86c3ff00']],true)
 flare=bloom([[0,'#fff'],[.15,'#fff4c9f5'],[.31,'#ffb04bba'],[.57,'#ff661842'],[1,'#f35b0b00']])
 shine=bloom([[0,'#ffde92fa'],[.19,'#ffab59cc'],[.58,'#e458193c'],[1,'#fa5c0000']])
 dust=paint(192,64,g=>{
 let seed=789
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 for(let i=0;i<560;i++){
 const x=10+rnd()*172,u=Math.sin(x*Math.PI/192),y=31+u*(rnd()-.55)*23,rad=(3+11*rnd())*u
 const grad=g.createRadialGradient(x,y,0,x,y,rad),col=rnd()>.49?'#c2ae92':'#897565'
 grad.addColorStop(0,col+'51');grad.addColorStop(.58,col+'25');grad.addColorStop(1,col+'00')
 g.fillStyle=grad;g.fillRect(x-rad,y-rad,rad*2,rad*2)
 }
 })
 ash=paint(128,128,g=>{
 const d=g.createImageData(128,128)
 let seed=75
 for(let i=0;i<16384;i++){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0
 let x=(i%128-64)/64,y=((i>>7)-64)/64,r=Math.hypot(x,y),u=seed/4294967296
 let a=clamp(1-r*(1.65+.31*Math.sin(19*Math.atan2(x,y))+.33*u),0,1)
 d.data.set([29,23,20,239*a*(.68+.32*u)],4*i)
 }
 g.putImageData(d,0,0)
 })
}
const quad=(parent,texture,geo=plane,order=0)=>{
 const obj=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.FrontSide}))
 obj.renderOrder=order;obj.userData.smoke=true;parent.add(obj)
 return obj
}
const v=new T.Vector3(),u=new T.Vector3(),tail=new T.Vector3()
const count=56
class Fragments{
 constructor(root){
 const geo=new T.BufferGeometry()
 const dynamic=n=>new T.BufferAttribute(new Float32Array(n*count),3).setUsage(T.DynamicDrawUsage)
 this.pos=dynamic(9);this.cols=dynamic(9)
 geo.setAttribute('position',this.pos);geo.setAttribute('color',this.cols)
 geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(9*count),3))
 geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(6*count),2))
 const m=this.mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 m.frustumCulled=false
 this.speed=new Float32Array(count*5)
 root.add(m)
 }
 reset(seed,k,x,y,z){
 const next=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 for(let i=0;i<count;i++){
 const a=next()*6.28319,h=next(),fast=i%3!==0||k
 let speed=(fast?13:4)*(1.4-h)*(.55+next())
 let vx=Math.cos(a)*speed,vz=Math.sin(a)*speed,vy=1+h*(fast?14:9)
 let lifetime=(fast?.1+next()*.32:.45+next()*.45)*(k?.58:1)
 for(const b of blocks)if(Math.abs(x-b.x)<12&&Math.abs(z-b.z)<12)lifetime=Math.min(lifetime,rayBox(x,y,z,vx,vy,vz,b))
 this.speed.set([vx,vy,vz,lifetime,(fast?.019:.046)*(.5+next())],5*i)
 let color=new T.Color(k?0xf0faff:!fast?(i%2?0x241d19:0x524137):i%4?0xffac43:0xffedca)
 for(let j=0;j<3;j++)this.cols.setXYZ(3*i+j,color.r,color.g,color.b)
 }
 this.cols.needsUpdate=true
 }
 draw(t,k,cam,origin,low){
 const m=this.mesh,geo=m.geometry,c=this.pos
 m.visible=t<(k?.28:.91)
 if(!m.visible)return
 const n=low?23:count
 geo.setDrawRange(0,n*3)
 const s=this.speed
 v.subVectors(cam.position,origin).normalize()
 for(let i=0;i<n;i++){
 const id=i*3,j=i*5,age=t+.009,life=s[j+3]
 if(age>life){c.array.fill(0,id*3,id*3+9);continue}
 const fast=i%3!==0||k,dx=s[j],dy=s[j+1],dz=s[j+2]
 const f=fast?(1-Math.exp(-age*3.2))*.3125:age*.76
 const x=f*dx,y=f*dy-8.8*age*age,z=f*dz,w=s[j+4]*Math.min(1,(life-t)*13)
 tail.set(dx,dy-17.6*age,dz)
 u.crossVectors(v,tail).normalize().multiplyScalar(w)
 tail.multiplyScalar((fast?.032:.008)*(1-age/life))
 c.setXYZ(id,x+u.x,y+u.y,z+u.z)
 c.setXYZ(id+1,x-u.x,y-u.y,z-u.z)
 c.setXYZ(id+2,x-tail.x,y-tail.y,z-tail.z)
 }
 c.needsUpdate=true
 }
}
class Burst{
 constructor(scene){
 maps()
 const root=this.root=new T.Group()
 scene.add(root)
 this.ground=quad(root,ash)
 this.ground.rotation.x=-Math.PI*.5
 this.glow=quad(root,shine,plane,1);this.glow.rotation.x=-Math.PI*.5
 this.cloud=quad(root,atlas,plane.clone(),2)
 this.skirt=quad(root,dust,plane,3)
 this.cloud.userData.bill=true;this.skirt.userData.bill=true
 this.streaks=new Fragments(root)
 this.hot=quad(root,flare,plane,3);this.hot.userData.bill=true
 }
 launch(k,x,y,z,id){
 const root=this.root;root.visible=true;root.position.set(x,y,z)
 this.t=0;this.k=k;this.flip=(id+Math.floor(z+x))&1
 this.streaks.reset(Math.round(x*5267+z*246+id*913),k,x,y,z)
 this.hot.material.map=k?flash:flare
 this.glow.material.map=k?flash:shine
 let floor=0
 for(const box of blocks)if(x>=box.x1&&x<=box.x2&&z>=box.z1&&z<=box.z2&&box.h<=y)floor=Math.max(floor,box.h)
 this.ground.position.y=floor-y+.032
 this.glow.position.y=floor-y+.038
 this.ground.scale.set(4.6,4.6,1)
 }
 update(dt,cam,low,dim){
 const {root,k,hot,ground,glow,cloud}=this,t=this.t
 if(!root.visible)return
 this.t+=dt
 if(t>(k?.52:4)){root.visible=false;return}
 const d=root.position.distanceTo(cam.position)
 ground.visible=!k&&ground.position.y>-.75&&d<32&&(!low||t<1.4)
 if(ground.visible)ground.material.opacity=Math.min(1,low?(1.4-t)*2.7:4-t)
 this.streaks.draw(t,k,cam,root.position,low||d>26)
 const skirt=this.skirt
 skirt.visible=ground.visible&&t<.92&&d>1.5
 if(skirt.visible){
 const size=2.5+7.4*(1-Math.exp(-6*t))
 skirt.scale.set(size,1.34+t*1.27,1)
 skirt.position.subVectors(cam.position,root.position).normalize().multiplyScalar(.48+t*1.48)
 skirt.position.y=.178+t*.37+ground.position.y
 skirt.quaternion.copy(cam.quaternion);skirt.material.opacity=.79*clamp((.92-t)*1.59,0,1)
 }
 const energy=Math.exp(-t*(k?23:14))
 hot.visible=t<(k?.18:.26)&&d>.38
 glow.visible=hot.visible&&glow.position.y>-2.6&&(!low||t<.135)
 if(hot.visible){
 hot.quaternion.copy(cam.quaternion)
 hot.position.subVectors(cam.position,root.position).multiplyScalar(Math.min(.043,(k?.04:.11)/d))
 const w=(k?5.2:7.6)*(1.12-Math.exp(-t*20)*.49)
 hot.scale.set(w,w,1)
 hot.material.opacity=Math.min(1,energy*1.58)*(dim?.27:1)
 glow.scale.set(w*1.8,w*1.8,1)
 glow.material.opacity=hot.material.opacity*.9
 }
 cloud.visible=t<(k?.52:1.53)&&d>.5&&!!atlas.image?.width
 if(cloud.visible){
 const u=clamp((k?t*2.12+.24:t+.025)/1.55,0,1)
 const frame=Math.round(29*(Math.sqrt(.0784+2.88*u)-.28)/1.44)
 const col=frame%6,row=frame/6|0,uv=cloud.geometry.attributes.uv
 for(let j=0;j<4;j++)uv.setXY(j,(col+.005+((j&1)^this.flip)*.99)/6,1-(row+.005+(j>>1)*.99)/5)
 uv.needsUpdate=true
 const w=k?1.9:5.98
 cloud.quaternion.copy(cam.quaternion);cloud.position.set(t*.34,w*.328+t*.14,0)
 cloud.scale.set(w,w,1)
 cloud.material.opacity=(k?.32:1)*clamp((k?.52-t:1.53-t)*2.75,0,1)
 }
 }
}
export class BlastPool{
 constructor(scene){this.scene=scene;this.slots=[];maps()}
 emit([,id,k,x,y,z]){
 if(k===2)return
 let b=this.slots.find(q=>!q.root.visible)
 if(!b&&this.slots.length<6){b=new Burst(this.scene);this.slots.push(b)}
 if(!b)b=this.slots.reduce((a,c)=>a.t>c.t?a:c)
 b.launch(k,x,y,z,id)
 }
 reset(){for(const b of this.slots)b.root.visible=false}
 draw(dt,cam,low,dim){for(const b of this.slots)b.update(dt,cam,low,dim)}
}
