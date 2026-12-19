import {handling} from './handling.js'
import * as T from 'three'
import {pose,skeleton,Ragdoll} from './body.js'
import {clamp,blocks,rayBox} from './sim.js'
const V=T.Vector3,templates=[],right=new V(),up=new V(),back=new V(),side=new V(),at=new V()
const vertical=new V(0,1,0)
let fabric
export function uniform(){
 if(!fabric){
 const map=new T.TextureLoader().load('operator.webp')
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 fabric=new T.MeshLambertMaterial({map})
 }
 return fabric
}
// Cross-sections of each joint chain. Each ring maps to the corresponding
// front and rear scan rows. Separate seams avoid stretching the opposite face.
function pattern(lod){
 let idx=[],uv=[],parts=[],verts=[]
 function segment(a,b,rows,res=8,boot=false){
 let n=lod===0?res:lod===1?4:2
 if(lod===2&&rows.length>3)rows=[rows[0],rows[Math.floor(rows.length*.47)],rows.at(-1)]
 else if(lod===1&&rows.length>5)rows=rows.filter((r,i)=>i%2===0||i===rows.length-1)
 let start=verts.length
 for(let face=0;face<2;face++)for(let j=0;j<rows.length;j++){
 let [t,rx,rz,y,c,w,cb,wb,offset=0,shift=0]=rows[j]
 for(let i=0;i<=n;i++){
 let angle=Math.PI*(i/n-.5+face),sx=Math.sin(angle),sz=-Math.cos(angle),x=rx*sx+shift,z=sz*rz+offset
 let v=verts.length/6
 verts.push(t,x,z,sx,sz,0)
 uv.push((face?cb+wb*sx:c-w*sx)/1254,1-y/1254)
 if(i<n&&j<rows.length-1)idx.push(v,v+1,v+n+1,v+1,v+n+2,v+n+1)
 }
 }
 parts.push({a,b,boot,start,end:verts.length})
 }
 segment(2,1,[
 [0,.023,.026,19,318,16,936,16],[.049,.063,.078,26,319,34,936,32],
 [.14,.095,.113,47,319,50,935,49],[.25,.114,.134,70,319,66,934,65],
 [.32,.119,.147,82,319,68,934,68,-.009],[.39,.113,.132,95,319,69,934,68],
 [.49,.111,.133,111,319,69,935,68],[.59,.108,.12,133,317,66,934,64],
 [.62,.088,.112,140,317,49,934,47],[.74,.081,.097,158,317,44,934,44],
 [.8,.101,.117,170,317,59,934,59],[.88,.126,.129,181,317,66,934,60],
 [1.12,.137,.138,224,317,80,934,81]],12)
 segment(1,0,[
 [-.065,.11,.112,189,315,70,934,61],[.018,.178,.135,211,315,79,934,84],
 [.112,.224,.146,247,315,98,935,100],[.23,.213,.154,288,315,101,935,100],
 [.36,.195,.161,337,315,100,935,99],[.395,.207,.199,354,315,102,935,109],
 [.51,.214,.203,392,315,126,935,123],[.696,.224,.205,468,315,126,935,123],
 [.755,.176,.142,487,315,95,935,99],[.81,.191,.14,511,315,110,935,109],
 [.91,.19,.142,545,315,110,935,109],[1.1,.183,.136,613,315,108,935,108],
 [1.2,.155,.108,640,315,94,935,96],[1.233,.063,.063,650,315,55,935,39]],12)
 for(let i=0;i<2;i++){
 const o=i*3,s=i?-1:1
 const row=(t,x,w,y,r,h=r,d=0,bx=x,bw=w)=>[t,r,h,y,313-s*x,w,938+s*bx,bw,d]
 segment(3+o,4+o,[
 row(-.21,105,20,222,.029),row(-.08,115,32,242,.082),row(.16,134,33,282,.101),
 row(.44,147,32,327,.088),row(.56,153,34,351,.091),row(.66,160,33,372,.085),
 row(.85,174,32,396,.077),row(1.13,184,29,423,.069),row(1.35,184,2,428,.003)])
 segment(4+o,5+o,[
 row(-.27,171,2,384,.003),row(-.13,171,31,391,.068),row(.08,190,32,432,.079),row(.32,206,34,478,.081),
 row(.57,231,27,528,.067),row(.77,249,21,563,.056),row(.81,252,19,576,.049),
 row(.99,255,22,610,.057,.07),row(1.14,256,22,638,.054,.065),row(1.24,257,14,652,.027)])
 segment(9+o,10+o,[
 row(-.33,63,2,539,.003),row(-.23,63,36,549,.075),row(-.13,63,43,554,.108),row(.07,66,52,602,.114,.121),row(.27,78,57,650,.119,.125),
 row(.48,83,54,710,.108,.116),row(.69,88,46,763,.098),row(.86,93,40,804,.087),
 row(1.02,94,37,841,.086,.097,-.014),row(1.09,94,34,870,.076,.092,-.014),row(1.205,95,20,882,.042,.056,-.015),row(1.25,95,2,889,.003,.003,-.015)])
 segment(10+o,11+o,[
 row(-.255,92,2,799,.003,.003,-.014),row(-.20,92,25,811,.064,.071,-.014),row(-.12,92,39,819,.083,.097,-.014),row(.06,96,34,866,.085,.095,-.014),
 row(.22,98,35,894,.083,.091),row(.34,101,35,935,.073,.082),
 row(.57,105,39,984,.086,.094),row(.78,112,38,1034,.078,.08),
 row(.98,117,32,1070,.066,.07),row(1.08,120,24,1092,.051,.064)])
 segment(10+o,11+o,[
 row(.99,119,21,1089,.049,.054),row(1.18,120,21,1131,.055,.075),
 row(1.34,126,25,1167,.058,.111,-.036),row(1.425,130,29,1187,.07,.158,-.076),
 row(1.51,131,30,1211,.07,.161,-.076),row(1.55,132,29,1218,.067,.154,-.076)],8,true)
 if(!lod){
 // hard ear cup, magazine pouch, and protruding kneepad
 segment(2,1,[[.275,.014,.046,72,317-s*62,6,935+s*61,6,0,s*.107],[.44,.024,.055,109,317-s*65,6,935+s*65,6,0,s*.111],[.59,.018,.043,130,317-s*62,6,935+s*61,6,0,s*.104]],5)
 segment(1,0,[[.47,.036,.031,383,316-s*103,19,935+s*107,19,-.079,s*.192],[.53,.045,.062,406,315-s*108,21,935+s*112,18,-.079,s*.192],[.7,.042,.069,466,315-s*108,19,935+s*110,16,-.079,s*.192]],5)
 segment(10+o,11+o,[[-.10,.046,.024,817,314-s*93,24,935+s*93,17,-.086],[.021,.062,.035,844,314-s*93,31,935+s*93,27,-.087],[.18,.048,.029,895,314-s*96,25,935+s*96,24,-.08]],5)
 }
 }
 return {parts,verts:new Float32Array(verts),uv:new Float32Array(uv),idx}
}
function skin(lod){
 const data=templates[lod]??=pattern(lod),g=new T.BufferGeometry()
 g.setIndex(data.idx)
 g.setAttribute('uv',new T.BufferAttribute(data.uv,2))
 for(let n of ['position','normal'])g.setAttribute(n,new T.BufferAttribute(new Float32Array(data.uv.length/2*3),3).setUsage(T.DynamicDrawUsage))
 g.boundingSphere=new T.Sphere(new V(0,.91,0),2.15)
 return g
}
function deform(geo,lod,points,fallen){
 const {parts,verts}=templates[lod],pos=geo.attributes.position,norm=geo.attributes.normal
 for(const {a,b,boot,start,end} of parts){
 let root=points[a],tip=points[b]
 if(boot&&!fallen)root=at.copy(tip).addScaledVector(vertical,.375)
 up.subVectors(root,tip).normalize()
 right.subVectors(points[a>=9?9:3],points[a>=9?12:6]).normalize()
 back.crossVectors(right,up)
 if(back.lengthSq()<.001)back.set(0,0,1)
 back.normalize();side.crossVectors(up,back).normalize()
 for(let i=start,j=start/2;i<end;i+=6,j+=3){
 const t=verts[i],x=verts[i+1],z=verts[i+2],u=verts[i+3],v=verts[i+4]
 pos.array[j]=root.x+(tip.x-root.x)*t+x*side.x+z*back.x
 pos.array[j+1]=root.y+(tip.y-root.y)*t+x*side.y+z*back.y
 pos.array[j+2]=root.z+(tip.z-root.z)*t+x*side.z+z*back.z
 norm.array[j]=u*side.x+v*back.x
 norm.array[j+1]=u*side.y+v*back.y
 norm.array[j+2]=u*side.z+v*back.z
 }
 }
 pos.needsUpdate=norm.needsUpdate=true
}
export class Operator{
 constructor(scene,rifle){
 this.model=new T.Mesh(skin(2),uniform())
 this.skins=[null,null,this.model.geometry];this.lod=2
 this.model.visible=false;scene.add(this.model)
 this.joints=skeleton();this.last=-10
 this.weapons=Array.isArray(rifle)?rifle.map(m=>m.clone()):null
 this.gun=this.weapons?this.weapons[0]:rifle?.clone()
 if(this.weapons){
 this.mark=new T.Mesh(new T.OctahedronGeometry(.126),new T.MeshBasicMaterial({color:0x47dafa}))
 this.model.add(this.mark);this.mark.position.y=2.15
 }
 if(this.gun)this.model.add(this.gun)
 }
 fit(lod){
 const g=this.skins[lod]??=skin(lod)
 this.lod=lod;this.model.geometry=g;deform(g,lod,this.joints,this.rag)
 }
 reset(){this.model.visible=false;this.rag=null;this.last=-10;this.hidden=false;this.testAt=-10}
 draw(p,me,s,dt,sh,quality,pixels=0){
 const m=this.model,j=this.joints,t=s.time,dead=p?.hp<=0
 sh.visible=false
 if(!p||p.id===me.id||dead&&(t-p.dead>4||!p.impulse)){m.visible=false;return}
 if(this.mark){this.mark.visible=!dead&&p.team!=null&&p.team===me.team;this.mark.position.y=2.17-(p.duck||0)*.55}
 const dx=p.x-me.x,dz=p.z-me.z,d=Math.sqrt(dx*dx+dz*dz)
 if(d>5&&Math.sin(me.a)*dx-Math.cos(me.a)*dz<-3){m.visible=false;return}
 if(!dead&&d>9&&(this.testAt==null||t>=this.testAt)){
 this.testAt=t+.12;this.hidden=false
 for(let b of blocks)if(b.h>Math.max(p.y,me.y)+1.97&&rayBox(me.x,me.y+1.6,me.z,dx,0,dz,b)<.98){
 // Cull only when a second ray on either side also hits solid cover.
 if(rayBox(me.x,me.y+1.6,me.z,dx+dz*.55/d,0,dz-dx*.55/d,b)<1&&rayBox(me.x,me.y+1.6,me.z,dx-dz*.55/d,0,dz+dx*.55/d,b)<1){this.hidden=true;break}
 }
 }
 if(!dead&&this.hidden&&d>9){m.visible=false;return}
 // Use screen coverage for the CPU path. Zooming in restores mesh detail.
 const lod=pixels?(d<pixels/105?0:d<pixels/43?1:2):(d<(quality===0?5:11)?0:d<24?1:2)
 if(dead){
 if(this.rag?.stamp!==p.dead){
 pose(j,p,t)
 this.rag=new Ragdoll(p,j);this.rag.stamp=p.dead
 m.position.set(0,0,0);m.rotation.y=0;m.frustumCulled=false
 this.gun.visible=false
 }
 let active=!this.rag.slept
 this.rag.tick(dt)
 if(active||!m.visible)this.fit(Math.max(lod,1))
 sh.position.set(j[0].x,.035,j[0].z)
 }else{
 this.rag=null;m.frustumCulled=true
 at.set(p.x,p.y,p.z)
 if(!m.visible||m.position.distanceToSquared(at)>5)m.position.copy(at)
 else m.position.lerp(at,1-Math.exp(-dt*32))
 m.rotation.y=-p.a

 if(!m.visible||this.lod!==lod||t-this.last>=[0,.032,.078][lod]){
 pose(j,p,t)
 this.fit(lod);this.last=t
 }
 if(this.weapons&&this.gun!==this.weapons[p.slot]){
 m.remove(this.gun);this.gun=this.weapons[p.slot];m.add(this.gun)
 }
 this.gun.visible=true
 this.gun.position.copy(j[5]);this.gun.rotation.set(p.b*.72-(p.reload?.6:0)-(p.moving===2?.13:0),p.moving===2?.43:0,p.moving===2?.18:0)
 if(p.slot===2)this.gun.rotation.y+=.42+Math.sin(Math.PI*Math.min(1,(t-p.swingAt)/.34))
 if(t-p.drawAt<.8){
 const draw=handling(p.gun,t-p.drawAt)
 if(draw){this.gun.rotation.z+=draw.roll*.74;this.gun.rotation.x+=draw.pitch;this.gun.rotation.y+=draw.yaw*.34}
 }
 sh.position.set(m.position.x,.03,m.position.z)
 }
 sh.visible=m.visible=true
 }
}
