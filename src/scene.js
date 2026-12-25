import {maps,themeOf} from './maps.js'
import {receiver,magazine} from './armory.js'
import {isPistol} from './arsenal.js'
import {magnified} from './optic.js'
import {fittings} from './district.js'
import {contactShade,studioMap,illuminate} from './finish.js'
import {barrels,viewFov,hipYaw,hipPitch,hipRoll,hipRight,hipHeight} from './muzzle.js'
import {Casings} from './casings.js'
import {Governor} from './pacing.js'
import {loft,gloves,blade as grind} from './craft.js'
import {RoundFX} from './roundfx.js'
import {handling,animateParts} from './handling.js'
import {finishKit,projectUV,cement,containerMap,elevation,pavementMaterial,weather,panorama} from './materials.js'
import {ViewMotion,eye} from './motion.js'
import {Effects} from './effects.js'
import {Operator} from './operator.js'
import {SoftRenderer} from './software.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {blocks,items,clamp,dist,arena,limit,guns,rayBox} from './sim.js'
import * as P from './paint.js'
const PI=Math.PI,V=T.Vector3,rand=P.rnd
const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,12,8),plane=new T.PlaneGeometry()
const matCache=new Map()
function mat(c){
 if(typeof c==='object')return c
 if(!matCache.has(c))matCache.set(c,new T.MeshLambertMaterial({color:c}))
 return matCache.get(c)
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
function mesh(parent,geo,m,x,y,z,w=1,h=1,d=1){
 let o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
const box=(p,c,...args)=>mesh(p,cube,c,...args)
const tube=(p,c,x,y,z,r,h)=>mesh(p,cyl,c,x,y,z,r,h,r)
const oval=(p,c,...args)=>mesh(p,ball,c,...args)
function beam(p,c,a,b,w,d=w){
 let v=new V(...a),u=new V(...b),k=v.clone().lerp(u,.5)
 let m=box(p,c,k.x,k.y,k.z,w,v.distanceTo(u),d)
 m.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize())
 return m
}
function combine(g,shadow=true){
 let groups=new Map()
 g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{
 if(!o.isMesh)return
 let m=o.material,key=m.isMeshLambertMaterial&&!m.map?'solid':m
 let a=groups.get(key)||[]
 let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(m.userData.span)projectUV(geo,m.userData.span)
 if(key==='solid'){
 let colors=new Float32Array(geo.attributes.position.count*3)
 for(let i=0;i<colors.length;i+=3)m.color.toArray(colors,i)
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 }
 a.push(geo);groups.set(key,a)
 })
 g.clear()
 for(let [m,geos] of groups){
 let geo=mergeGeometries(geos),material=m==='solid'?new T.MeshLambertMaterial({vertexColors:true}):m
 let o=new T.Mesh(geo,material);o.castShadow=shadow&&!material.transparent;o.receiveShadow=shadow
 if(material.transparent&&material.map)o.userData.smoke=true
 g.add(o)
 }
 return g
}
const tex=map=>new T.MeshLambertMaterial({map})
const bright=c=>new T.MeshBasicMaterial({color:c})
function side(p,m,x,y,z,w,h,a=0){
 const s=mesh(p,plane,m,x,y,z,w,h,1);s.rotation.y=a;return s
}
// World-space batches keep CPU fallback work bounded. Back-facing and
// out-of-view batches can be skipped before projecting triangles.
function bake(g){
 combine(g)
 for(const o of g.children){
 const attrs=o.geometry.attributes
 const p=attrs.position,n=attrs.normal
 const light=o.userData.light=new Float32Array(p.count/3)
 const batches=o.userData.batches=[]
 for(let j=0;j<p.count;j+=96){
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity
 const end=Math.min(p.count,j+96)
 for(let i=j;i<end;i++){
 const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
 x=Math.min(x,a);X=Math.max(X,a);y=Math.min(y,b);Y=Math.max(Y,b);z=Math.min(z,c);Z=Math.max(Z,c)
 if(i%3===0)light[i/3]=o.material.isMeshBasicMaterial?1:.76+.46*Math.max(0,-.54*n.getX(i)+.70*n.getY(i)+.4*n.getZ(i))+n.getY(i)*.081
 }
 batches.push(new T.Box3(new V(x,y,z),new V(X,Y,Z)))
 }
 }
}
// Silhouette landmarks outside the playable boundary.
function skyline(g,k,id,hut){
 if(id===1){
 for(let x=-50;x<56;x+=9){
 const h=5+rand()*14
 const z=-79-rand()*10
 box(g,rand()>.5?0xb6815c:0xdeb489,x,h/2,z,10,h,12)
 side(g,hut[k%2],x,h/2,z+6.02,10,h,0)
 if(rand()>.4)oval(g,0x63928b,x,h,z,4.2,3.9,4.2)
 }
 for(let x of [-41,-22,13,30]){
 let y=11+rand()*5
 let tree=group(g,x,0,-56-rand()*4)
 tube(tree,0x72523b,0,y/2,0,.28,y)
 for(let n=0;n<11;n++){
 const b=group(tree,0,y,0);b.rotation.y=n*2.39
 const a=rand()*1.9
 beam(b,0x4f653a,[0,0,0],[2,a,0],.54,.09)
 beam(b,0x536b39,[2,a,0],[4.1,a-1.6,0],.69,.08)
 for(let j=1;j<6;j++)beam(b,0x445837,[2+j*.31,a-.24*j,0],[2+j*.31,a-.24*j-.5,.53],.16,.04)
 }
 }
 const tower=group(g,k%2?-9:43,0,-67)
 for(let [y,r,h] of [[8,2.12,16],[16,2.73,1],[19,1.42,6],[22,1.86,.48],[24,.9,3]])tube(tower,0xd5a673,0,y,0,r,h)
 oval(tower,0x2a686c,0,25.5,0,1.27,1.58,1.27)
 tube(tower,0x775a3d,0,27,0,.08,3)
 }else{
 // Let the mountain panorama carry the distant silhouettes. Foreground
 // ice fencing and the instrument field give a separate parallax layer.
 for(let x=-52;x<52;x+=7){
 box(g,0x394957,x,1.45,-56,.13,2.9,.16)
 for(let j=0;j<3;j++)box(g,0x647986,x+3.5,1.52+.63*j,-56,7,.043,.05)
 box(g,0xd05531,x,2.66,-56,.15,.23,.19)
 }
 let a=group(g,k%2?-22:17,0,-65)
 for(let sign of [-1,1]){
 beam(a,0x424d59,[sign*6,0,0],[sign*1.6,20,0],.6)
 for(let j=0;j<5;j++)beam(a,0xa43826,[sign*(6-j*.9),j*4,0],[-sign*(5-j*.9),j*4+4,0],.24)
 }
 oval(a,0xadbfca,0,22,0,9,9,9)
 for(let j=0;j<18;j++){
 const v=j*PI/9
 const rad=8.94
 box(a,0x455767,Math.sin(v)*rad,21.3,Math.cos(v)*rad,.10,1.29,.12)
 }
 tube(a,0x718392,0,21.86,0,9.04,.15)
 tube(a,0xbc4931,0,20.86,0,8.99,.33)
 tube(a,0x394851,0,18,0,8.6,1.3)
 tube(a,0x8c4c36,0,31,0,.18,5)
 oval(a,bright(0xff511e),0,33.6,0,.34,.34,.34)
 }
}
function environment(scene,soft){
 const region=maps[arena],theme=themeOf(arena),scale=(limit+1)/53,size=limit*2+3
 const ice=theme===2,sand=theme===1
 const towerLight=bright(0xfff6da)
 let all=group(scene);const steel=0x333d3f,yellow=0xe8a533,orange=0xbe4821
 const details=fittings(theme,soft,{group,box,beam,side,tube,tex,bright})
 const paint=['#a44733','#286174','#57675d','#b17d3d','#567282','#923b2b']
 const cargo=paint.map((c,i)=>blocks.some(b=>b.type==='box'&&(b.paint%6===i||b.h>3&&(b.paint+2)%6===i))?
 [tex(containerMap(P.cargo(c,false,i),false)),tex(containerMap(P.cargo(c,true,i),true))]:null)
 const hut=[0,1].map(k=>tex(elevation(theme,k))),ends=[0,1].map(k=>tex(elevation(theme,k,true)))
 const wood=[0,1,2].map(i=>tex(weather(P.paint(512,512,g=>{g.fillStyle="#78654f";g.fillRect(0,0,512,512)}),i))),concrete=tex(cement(theme))
 const floor=pavementMaterial(theme,blocks,soft,region)
 let ground=mesh(scene,plane,floor,0,0,0,size,size);ground.rotation.x=-PI/2;ground.receiveShadow=true;ground.userData.floor=true
 for(let b of blocks){
 let {x,z,h,paint:k,type}=b,g=group(all,x,0,z),w=Math.max(b.w,b.d),d=Math.min(b.w,b.d)
 if(b.d>b.w)g.rotation.y=PI/2
 if(type==='box'){
 for(let y=1.5;y<h;y+=3){
 let j=(k+(y>3?2:0))%6
 mesh(g,plane,paint[j],0,y+1.5,0,w,d).rotation.x=-PI/2
 for(let s of [-1,1]){
 side(g,cargo[j][0],0,y,s*(d/2+.006),w,3,s>0?0:PI)
 side(g,cargo[j][1],s*(w/2+.006),y,0,d,3,s*PI/2)
 for(let t of [-1,1]){
 box(g,paint[j],s*(w/2-.06),y,t*d/2,.14,3,.07)
 box(g,steel,s*(w/2-.06),y+1.4,t*d/2,.14,.15,.09)
 }
 }}
 }else if(type==='hut'){
 details.install(g,w,d,h,k,Math.abs(x*3+z*7+k))
 mesh(g,plane,ice?0xe7f3f8:sand?0xcd9e6d:steel,0,h,0,w,d).rotation.x=-PI/2
 for(let s of [-1,1]){
 side(g,hut[k%2],0,h/2,s*(d/2+.01),w,h,s>0?0:PI)
 side(g,ends[k%2],s*(w/2+.01),h/2,0,d,h,s*PI/2)
 if(sand){
 box(g,0x8c5136,0,h*.9,s*(d/2+.08),w,.125,.2)
 for(let i=-w*.44;i<w*.47;i+=1)box(g,0x543822,i,h*.89,s*(d/2+.17),.18,.18,.38)
 }else box(g,steel,1,h*.58,s*(d/2+.16),w*.61,.12,.45)
 if(!sand)for(let t of [-1,1])box(g,yellow,s*(w/2-.25),.63,t*(d/2+.045),.18,1.26,.14)
 }
 if(sand){
 box(g,0xc18e61,0,h,0,w+.19,.23,d+.19)
 if(h>6)oval(g,0x36726b,0,h,0,1.85,1.8,1.85)
 }else{
 box(g,ice?0xe2f1fa:0x353d40,0,h,0,w+.55,.22,d+.55)
 box(g,0x788083,0,h+.56,0,3,1.12,2)
 for(let i=0;i<6;i++)box(g,steel,0,h+.2+.135*i,1.02,2.6,.065,.06)

 }}else if(type==='wall'){
 box(g,concrete,0,h/2,0,w,h,d*.96)
 box(g,0x646362,0,.17,0,w,.34,d)
 for(let s of [-1,1]){
 box(g,steel,0,.786,s*d*.484,w,.318,.018)
 for(let j=-w/2+.22;j<w/2-.12;j+=.52)box(g,yellow,j,.79,s*d*.498,.225,.306,.023).rotation.z=-.38
 for(const t of [-1,1])box(g,steel,t*w*.32,.412,s*d*.487,w*.122,.113,.02)
 }
 }else{
 box(g,wood[Math.floor(Math.abs(3*x+z+5*k))%3],0,h/2,0,w,h,d)
 for(let s of [-1,1])box(g,0x3a3931,0,h+.012,s*d*.34,w,.026,.08)
 }}
 for(const [i,site] of (region.sites||[]).entries()){
 const sign=tex(P.paint(256,256,g=>{
 g.fillStyle=i?'#59c4d0':'#ffb43b';g.fillRect(0,0,256,256)
 g.strokeStyle=g.fillStyle='#192332';g.lineWidth=5;g.strokeRect(10,10,236,236)
 g.font='bold 210px sans-serif';g.textAlign='center';g.fillText(site.name,128,200)
 for(const x of [19,237])for(const y of [19,237])g.fillRect(x-3,y-3,6,6)
 }))
 const x=site.x+(i?11:-11),z=site.z+1
 for(const dir of [-1,1]){
 side(all,sign,x+dir*1.514,1.16,z,1.83,1.83,dir*PI/2)
 side(all,sign,x,1.16,z+dir*3.014,1.83,1.83,dir>0?0:PI)
 }
 }
 if(soft)bake(all)
 for(let k=0;k<4;k++){
 if(soft){all=group(scene);all.userData.backdrop=true}
 let g=group(all);g.rotation.y=k*PI/2
 g.scale.set(scale,1,scale)
 if(!region.sites)details.street(g,k)
 for(let x=-51;x<53;x+=4){
 box(g,0x666665,x,.31,-53,3.95,.62,.55)
 for(let i=-1.8;i<2;i+=.8)box(g,yellow,x+i,.48,-52.71,.38,.22,.04)
 }
 if(theme){
 skyline(g,k,theme,hut)
 if(soft)bake(all)
 continue
 }
 for(let x of [-34,-6,22,45]){
 tube(g,steel,x,6,-53,.092,12)
 box(g,steel,x,12,-53,2.7,1,.24)
 for(let i=-2;i<=2;i++)box(g,towerLight,x+i*.5,12,-52.85,.39,.76,.06)
 }

 if(!soft)for(let i=0;i<70;i++)box(g,rand()>.5?0x474544:0x8a8072,rand()*100-50,.018,-rand()*51,.06+rand()*.12,.038,.08).rotation.y=rand()*6
 let c=group(g,k%2?-22:24,0,-64)
 for(let x of [-7,7])for(let z of [-6,6]){
 beam(c,orange,[x,0,z],[x*.6,19,z*.7],1.16)
 beam(c,steel,[x*.6,19,z*.7],[0,29,0],.45)
 beam(c,steel,[0,29,0],[x*4,20,z*.34],.105)
 box(c,orange,x*.65,17,0,1.3,2,12)
 }
 for(let j of [-1,1]){
 for(let y of [19,21])box(c,orange,0,y,j*1.85,58,.6,.55)
 for(let x=-28;x<28;x+=2)box(c,orange,x,20,j*1.85,.23,2.8,.26).rotation.z=x%4===0?.79:-.79
 tube(c,steel,-15+j*2,15,0,.047,8)
 }
 box(c,yellow,-15,11,0,6,.5,2.3)
 box(c,steel,22,18,0,9,2.6,5)
 box(c,0xd3c9aa,7,17,0,4,3,4)
 box(c,0x162e3b,7,17.4,.1,4.1,1.3,4.1)
 for(let j=0;j<3;j++){
 let x=k%2?26+j*9:-42+j*9
 tube(g,0xb4b4a6,x,4,-64,4.1,11);tube(g,orange,x,7.6,-64,4.12,1.3)
 tube(g,steel,x,9.5,-64,4.23,.29)
 }
 if(soft)bake(all)
 }
 if(!soft)combine(all)
 scene.add(ground)
 const horizon=panorama(theme)
 // Close the zenith and keep the panorama fixed to the camera. Preserve
 // the old image horizon and focal length near street level.
 const dome=new T.SphereGeometry(390,72,32)
 const uv=dome.attributes.uv,h=horizon.userData.horizon
 for(let i=0;i<uv.count;i++){
 const t=uv.getY(i)*2-1
 uv.setY(i,1-h+t*PI/4+(h-PI/4)*Math.max(0,t)**4)
 }
 const sky=mesh(scene,dome,new T.MeshBasicMaterial({map:horizon,side:T.BackSide,fog:false,depthWrite:false}),0,0,0)
 sky.rotation.y=.4-PI/2;sky.renderOrder=-1
 scene.userData.sky=horizon;scene.userData.dome=sky
 let sea=mesh(scene,plane,0x3d6873,0,-1.4,0,490,490);sea.rotation.x=-PI/2
}
// Cheap world silhouettes share geometry between players. Keep the muzzle
// endpoint available to the streak pass even after merging the metalwork.
function carried(k){
 const g=new T.Group(),iron=0x292c30,dark=0x181a1e,walnut=0x784327
 const shape=(c,y,z,w,h,d)=>box(g,c,0,y,z,w,h,d)
 const pipe=(c,y,start,end,r)=>{tube(g,c,0,y,-(start+end)/2,r,end-start).rotation.x=PI/2}
 if(k===8){
 shape(iron,0,0,.039,.042,.17)
 shape(iron,0,-.073,.023,.105,.024)
 loft(g,mat(0xc1c9ce),[[0,0,-.074,.008,.03],[0,0,-.253,.007,.029],[0,.019,-.317,.001,.002]],[1,0,0],6)
 return combine(g,false)
 }
 const sidearm=isPistol(k),y=.055,L=barrels[k].length*(sidearm?.84:.78)
 g.userData.tip=[0,y,-L]
 if(sidearm){
 shape(k===7?0xa2a5a8:iron,y,.018-L/2,.054,.058,L+.036)
 shape(dark,-.025,0,.053,.117,.064).rotation.x=-.19
 shape(dark,.093,-L+.032,.009,.018,.019)
 }else{
 const stock=k===2||k===3||k===4?walnut:dark
 if(k===1)pipe(iron,y,-.035,L-.067,.038)
 else shape(iron,.044,-.087,.079,.095,.312)
 if(k!==1)shape(stock,.016,.156,.072,.098,.215).rotation.x=.14
 else for(const sign of [-1,1])beam(g,iron,[sign*.029,.026,.01],[sign*.041,-.028,.236],.012)
 if(k!==1)shape(stock,k===4?.01:.049,-.328,.072,k===4?.071:.088,.207)
 pipe(iron,y,.235,L,k===4?.024:.016)
 pipe(dark,y,L-.074,L,k===5?.033:.021)
 if(k===4)pipe(dark,.005,.226,L-.062,.019)
 if(k===0||k===1||k===3)shape(dark,-.068,-.142,k===1?.044:.056,.184,k===1?.054:.085).rotation.x=k===3?.26:-.057
 if(k===3)shape(walnut,.086,-.338,.061,.038,.17)
 if(k>=9){
 shape(dark,-.071,k===11?.107:-.156,.054,k===9?.221:.172,k===9?.055:.089)
 if(k===9)pipe(dark,y,.395,L,.032)
 if(k===11)shape(0x646452,.018,.083,.083,.112,.314)
 }
 if(magnified(k)){
 shape(dark,.117,-.091,.042,.054,.109)
 pipe(dark,.158,-.016,.217,.038)
 pipe(iron,.158,.165,.244,.048)
 }else if(k===0)shape(dark,.128,-.076,.063,.073,.081)
 else if(k!==4)shape(dark,.088,-L+.089,.018,.072,.023)
 }
 return combine(g,false)
}
export function weapon(k,soft,hands=true){
 const main=new T.Group(),left=new T.Group(),slide=new T.Group(),mag=new T.Group()
 let gun=main
 const kit=finishKit(soft)
 const {black,mid,steel,glove,grip,cloth,orange}=kit
 const part=(m,x,y,z,w,h,d,r=.003)=>{
 if(Math.min(w,h,d)<(soft?.022:.009))return box(gun,m,x,y,z,w,h,d)
 // Four bevels in cross-section, with a narrow rim at both ends.
 const a=w*.5,b=h*.5,c=d*.5,t=Math.min(r,a*.65,b*.65,c*.65),f=t*.43
 const layers=[[-c,f],[-c+f,0],[c-f,0],[c,f]],verts=[]
 const outline=layers.map(([Z,d])=>[[-a+t,-b+d],[a-t,-b+d],[a-d,-b+t],[a-d,b-t],[a-t,b-d],[-a+t,b-d],[-a+d,b-t],[-a+d,-b+t]].map(([x,y])=>[x,y,Z]))
 for(let l=0;l<3;l++)for(let j=0;j<8;j++){
 const k=(j+1)%8,u=outline[l],v=outline[l+1]
 verts.push(...u[j],...u[k],...v[k],...u[j],...v[k],...v[j])
 }
 for(let j=1;j<7;j++){
 const a=outline[0],b=outline[3]
 verts.push(...a[0],...a[j+1],...a[j],...b[0],...b[j],...b[j+1])
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(verts.length*2/3),2));geo.computeVertexNormals()
 return mesh(gun,geo,m,x,y,z)
 }
 const round=new T.CylinderGeometry(1,1,1,soft?16:36)
 const barrel=(m,x,y,z,r,d)=>{
 const t=mesh(gun,r>.011?round:cyl,m,x,y,z,r,d,r)
 t.rotation.x=PI/2
 return t
 }
 const stamp=(x,y,z,w,h,light=false)=>{
 const map=P.paint(256,64,(g,w,h)=>{
 g.fillStyle=light?'#989da0':'#272b2f';g.fillRect(0,0,w,h)
 g.fillStyle=light?'#303639':'#a6aaa3';g.font='bold 25px monospace'
 g.fillText(guns[k].name.toUpperCase(),12,27,224)
 g.font='16px monospace';g.fillText('No.  44'+(10208+k*232),12,51)
 })
 side(gun,tex(map),x,y,z,w,h,-PI/2)
 }
 const fastener=(x,y,z,r=.004)=>{
 barrel(black,x,y,z,r*1.3,.003)
 barrel(steel,x,y,z+.0018,r,.002)
 box(gun,black,x,y,z+.003,r*1.53,r*.32,.001).rotation.z=.48
 }
 const sleeve=(start,end)=>{
 // Tapered ripstop sleeve, wristband, piping, buckle and reinforced cuff.
 const root=new V(...start),dir=new V(...end).sub(root),len=dir.length()
 const quat=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize())
 function band(m,y,r1,r2,h){
 const at=root.clone().addScaledVector(dir,y)
 mesh(gun,new T.CylinderGeometry(r2,r1,h,soft?10:18),m,...at.toArray()).quaternion.copy(quat)
 }
 // Fold the textile at the wrist and overlap the cuff with the glove.
 const knots=[[0,.109],[.20,.105],[.39,.098],[.48,.103],[.535,.087],[.548,.097],[.62,.092],[.65,.081],[.683,.09],[.745,.083],[.805,.074],[.87,.077],[.94,.067]]
 const rows=knots.map(([u,r],j)=>{
 const q=root.clone().addScaledVector(dir,len*u)
 return [q.x+.006*Math.sin(j*1.65),q.y+.005*Math.cos(j*2),q.z,r,r*(.86+.086*Math.cos(j)),Math.sin(j*1.8)*.28]
 })
 loft(gun,cloth,rows,[0,0,1],soft?10:16,.86)
 band(grip,len-.063,.088,.081,.076)
 band(glove,len-.093,.087,.085,.006)
 band(glove,len-.04,.082,.08,.004)
 band(grip,len-.006,.078,.072,.049)
 band(glove,len+.015,.074,.073,.006)
 // The fastening strap sits tangent to the wrist, above the fabric.
 const strap=group(gun,...root.clone().addScaledVector(dir,len-.067).toArray())
 strap.quaternion.copy(quat)
 const up=new V(0,.87,.65).applyQuaternion(quat.clone().invert())
 const pivot=group(strap);pivot.rotation.y=Math.atan2(up.x,up.z)

 box(pivot,grip,0,0,.075,.085,.054,.023)
 box(pivot,glove,.005,0,.085,.063,.036,.003)
 for(const s of [-1,1])box(pivot,black,s*.035,0,.086,.005,.046,.006)
 for(let j=0;j<6;j++)box(pivot,grip,-.021+j*.009,0,.087,.004,.032,.003)
 }
 function finish(){
 combine(main,false)
 for(const g of [mag,slide,left])if(g.children.length){combine(g,false);main.add(g)}
 let muzzle=null
 if(k!==8){
 const {bore,length}=barrels[k]
 muzzle=new T.Object3D();muzzle.name='muzzle';muzzle.position.set(0,bore,-length);main.add(muzzle)
 }
 main.rig={mag,slide,left:hands?left:null,muzzle}
 contactShade(main,soft)
 return main
 }
 if(isPistol(k)||k===8){
 const blade=k===8,heavy=k===7,len=blade?0:barrels[k].length+.016
 // A bevel along the blade catches the key light independently of the spine.
 if(blade){
 grind(gun,kit)
 // Shallow fuller, spine notches, ferrule and flared pommel.
 for(const sign of [-1,1]){
 loft(gun,black,[[sign*.0046,.014,-.205,.001,.001],[sign*.005,.014,-.22,.001,.004],[sign*.0048,.014,-.333,.001,.004],[sign*.0045,.014,-.38,.001,.0007]],[1,0,0],6)
 }
 for(let n=0;n<8;n++)part(black,0,.037,-.163-n*.009,.009,.002,.004)
 barrel(grip,0,0,-.029,.034,.207)
 for(let i=0;i<9;i++)barrel(mid,0,0,-.09+i*.019,.037,.003)
 stamp(-.0056,.023,-.258,.058,.011)
 barrel(steel,0,0,-.117,.039,.006)
 barrel(black,0,0,-.11,.04,.008)
 barrel(mid,0,0,.069,.033,.008)
 }else{
 part(black,0,-.097,.012,.065,.182,.085,.012).rotation.x=-.25
 for(const sign of [-1,1]){
 part(heavy?kit.walnut:grip,sign*.034,-.112,.025,.009,.131,.067,.005).rotation.x=-.25
 part(mid,sign*.035,-.023,-.026,.012,.013,.058,.003)
 tube(gun,mid,sign*.036,-.046,-.04,.009,.013).rotation.z=PI/2
 }
 if(heavy)part(mid,0,-.014,.052,.052,.021,.046,.006).rotation.x=-.25
 part(mid,0,-.021,-.104,.069,.05,heavy?.255:.252,.008)
 gun=mag
 part(black,0,-.161,.036,.072,.102,.077).rotation.x=-.25
 part(mid,0,-.211,.047,.079,.016,.087).rotation.x=-.23
 gun=slide
 if(heavy){
 loft(gun,steel,[[0,.018,.033,.036,.031],[0,.021,.025,.039,.034],[0,.021,-.121,.039,.034],[0,.021,.043-len,.037,.033],[0,.02,.033-len,.033,.03]],[1,0,0],soft?12:24,.65)
 part(mid,0,.001,-.126,.078,.014,.302)
 part(black,0,.027,.048,.021,.032,.023,.006).rotation.x=-.32
 tube(gun,mid,0,.047,.055,.012,.017).rotation.z=PI/2
 tube(gun,black,0,.047,.055,.006,.019).rotation.z=PI/2
 }else{
 part(mid,0,.02,-len*.5+.033,.068,.066,len,.014)
 part(black,0,.003,-len*.5+.033,.071,.012,len-.007,.003)
 }
 // Recessed extractor port, rear cap and stepped sight shoulders.
 part(black,0,.054,-.084,.036,.004,.079)
 part(steel,0,.055,-.086,.032,.004,.064)
 for(let j=0;j<5;j++)part(black,0,.056,-.014+j*.008,.036,.002,.002)
 gun=main
 barrel(black,0,.026,.041-len,.022,.05)
 gun=slide
 for(let j=0;j<(heavy?11:6);j++)for(const side of [-1,1])part(black,side*(heavy?.041:.034),.026,.012-j*(heavy?.006:.011),.003,heavy?.026:.034,heavy?.002:.005).rotation.x=heavy?.08:.34
 part(black,0,.02,.036,.048,.044,.006,.007)
 // Inset slide plate with a serrated foot and drift-adjustable rear sight.
 part(mid,0,.051,.011,.061,.008,.029,.003)
 for(let j=0;j<5;j++)part(black,0,.046-j*.004,.0395,.043,.0015,.002)
 for(const sign of [-1,1])barrel(kit.edge,sign*.021,.066,.022,.0035,.005)
 part(mid,0,.02,.04,.035,.032,.004)
 for(let i=0;i<4;i++)part(black,0,.01+i*.006,.042,.026,.002,.001)
 for(let side of [-1,1]){
 part(black,side*.02,.066,.009,.024,.023,.025)
 part(mid,side*.02,.076,.009,.019,.003,.019)
 }
 part(black,0,.063,.06-len,.009,.014,.017)
 part(orange,0,.067,.07-len,.006,.007,.003)
 fastener(0,.018,.039,.0055)
 stamp(heavy?-.0415:-.0346,.023,heavy?-.126:-.102,heavy?.107:.073,heavy?.026:.019,heavy)
 box(gun,mid,0,.054,-len*.45,.021,.008,.057)
 box(gun,black,0,.059,-len*.45,.018,.003,.046)
 for(let q of [-1,1]){
 box(gun,steel,q*.021,.053,-len*.5+.029,.009,.004,len-.021)
 for(let n=0;n<3;n++)box(gun,black,q*(heavy?.041:.034),.023,.07-len+n*.019,.003,.024,.009).rotation.x=.18
 }
 gun=main
 part(black,0,-.058,-.126,.038,.064,.011)
 part(black,0,-.089,-.08,.038,.011,.1)
 part(mid,-.035,-.011,-.055,.008,.008,.053)
 barrel(steel,0,.026,.047-len,.017,.062)
 }
 if(hands){
 const y=blade?0:-.108
 sleeve([.235,-.334,.215],[.064,y-.037,.052])
 gloves(main,kit,blade?'blade':'pistol',soft)
 if(!blade){
 gun=left
 sleeve([-.309,-.355,.218],[-.08,-.146,.027])
 gloves(left,kit,'support',soft)
 gun=main
 }
 }
 return finish()
 }
 // Individual receiver silhouettes. Skip internal hardware and bake all
 // static parts of each finish together before the first frame.
 const {walnut}=kit,L=barrels[k].length
 const contour=(m,rows,power=.65)=>loft(gun,m,rows.map(([z,y,a,b])=>[0,y,z,a,b]),[1,0,0],soft?12:20,power)
 const span=(m,y,a,b,r)=>barrel(m,0,y,-(a+b)/2,r,b-a)
 const pin=(x,y,z,r=.006)=>{
 tube(gun,black,x,y,z,r,.005).rotation.z=PI/2
 tube(gun,mid,x-.003,y,z,r*.68,.003).rotation.z=PI/2
 }
 const channel=(z,h=.082)=>{
 for(const s of [-1,1]){
 part(black,s*.018,h-.009,z,.022,.028,.045,.006)
 for(let n=0;n<4;n++)part(mid,s*.018,h-.003-n*.004,z+.0226,.016,.0011,.0008)
 barrel(steel,s*.014,h+.0006,z+.023,.0019,.0015)
 part(mid,s*.019,h+.005,z,.019,.003,.041)
 }
 }
 const post=(z,h)=>{
 part(black,0,h*.49,z,.022,h*.92,.035)
 part(mid,0,h-.009,z,.007,.025,.009)
 part(steel,0,h-.0025,z+.0049,.004,.006,.001)
 for(const s of [-1,1])beam(gun,black,[s*.012,h*.61,z],[s*.021,h+.014,z],.007,.017)
 }
 // Receiver stocks taper toward the wrist. The ribs and seam lines remain
 // separate from the moving magazine and operating handle.
 if(k>=9){
 receiver(k,{main,slide,kit,soft,part,mesh,box,contour,span,pin,barrel,post,fastener,stamp})
 }else if(k===0){
 contour(mid,[[.066,.003,.039,.048],[.04,.002,.048,.059],[-.04,.001,.048,.06],[-.265,0,.047,.06],[-.302,0,.043,.051]],.58)
 part(black,0,-.058,-.114,.088,.064,.287,.01)
 part(mid,0,-.073,-.214,.094,.083,.125,.009).rotation.x=-.09
 part(black,0,-.112,-.212,.1,.018,.137,.004).rotation.x=-.09
 span(black,-.006,-.19,-.045,.042)
 for(let i=0;i<5;i++)span(mid,-.006,-.098+i*.009,-.094+i*.009,.044)
 part(black,0,-.039,.145,.089,.123,.14,.019)
 part(black,0,.061,-.078,.073,.014,.299)
 // The edges bevel into the rail spine instead of meeting the eye
 // as a row of flat blocks. A thin machined face catches the key light.
 for(let i=0;i<20;i++){
 const z=.038-i*.018
 part(mid,0,.073,z,.078,.013,.011,.004)
 if(i<6&&!soft)box(gun,steel,-.032,.07972,z,.005,.00056,.009)
 }
 part(black,0,.061,.044,.087,.018,.017,.008)
 for(const sign of [-1,1]){
 fastener(sign*.026,.061,.053,.0042)
 part(black,sign*.041,.043,-.163,.009,.021,.198)
 }
 part(mid,-.048,.036,-.117,.007,.013,.081)
 for(let i=0;i<4;i++)pin(-.05,.035,-.091-.016*i,.004)
 part(black,0,.037,.052,.125,.013,.031)
 for(let i=0;i<5;i++)part(mid,-.057,.037,.044+i*.005,.019,.017,.002)
 span(black,0,.275,.319,.057)
 contour(mid,[[-.311,0,.051,.052],[-.327,0,.049,.055],[-.698,0,.049,.055],[-.718,0,.043,.049]],.76)
 for(let s of [-1,1])for(let j=0;j<7;j++){
 const z=-.342-j*.052
 part(black,s*.048,0,z,.004,.017,.04,.005)
 part(black,s*.039,.039,z,.005,.012,.039).rotation.z=-s*.67
 part(black,s*.039,-.039,z,.005,.012,.039).rotation.z=s*.67
 }
 for(let i=0;i<17;i++)box(gun,black,0,.057,-.319-i*.024,.059,.012,.017)
 span(black,0,.709,.847,.019)
 span(mid,0,.831,L,.028)
 for(let i=0;i<6;i++){
 const a=i*Math.PI/3
 part(black,.026*Math.sin(a),.026*Math.cos(a),-.883,.012,.004,.046).rotation.z=-a
 }
 part(black,-.049,.009,-.123,.005,.029,.127)
 part(mid,-.053,.007,-.123,.006,.021,.108)
 barrel(black,-.056,-.007,-.123,.006,.129)
 for(let i=0;i<3;i++)pin(-.049,-.045,-.03-i*.099)
 pin(-.049,-.024,-.073,.012)
 part(black,-.055,-.022,-.09,.009,.013,.036,.004).rotation.x=.48
 }else if(k===1){
 // Tubular Swedish K with a perforated jacket, notched rear and wire stock.
 span(mid,0,-.082,.347,.043)
 span(black,0,-.101,-.071,.047)
 span(mid,0,-.11,-.099,.043)
 span(black,0,.323,.365,.054)
 span(mid,0,.357,.661,.043)
 span(black,0,.642,.674,.045)
 span(mid,0,.674,L,.022)
 for(let row=0;row<6;row++){
 const a=row*Math.PI/3
 for(let i=0;i<6;i++){
 const z=-.386-i*.042-(row%2)*.017
 const vent=tube(gun,black,.042*Math.sin(a),.042*Math.cos(a),z,.013,.002)
 vent.rotation.z=-a
 }
 }
 for(const s of [-1,1])beam(gun,mid,[s*.034,-.051,.012],[s*.055,-.114,.29],.014)
 part(black,0,-.054,-.098,.065,.066,.25,.011)
 part(mid,0,-.069,-.191,.077,.106,.082)
 part(black,-.048,.001,-.148,.003,.016,.204)
 for(const z of [-.22,-.15,-.055])pin(-.034,-.061,z)
 // Rolled seam, locking collar and recessed button fill the rear cap.
 for(const [r,z] of [[.045,.108],[.04,.11],[.028,.111]]){
 mesh(gun,new T.TorusGeometry(r,.002,5,soft?22:42),mid,0,0,z)
 }
 barrel(black,0,0,.111,.027,.005)
 barrel(mid,0,0,.114,.023,.003)
 barrel(black,0,0,.116,.016,.003)
 fastener(0,0,.118,.007)
 for(let j=0;j<24;j++){
 const a=j*PI/12
 part(black,.043*Math.sin(a),.043*Math.cos(a),.11,.002,.004,.002).rotation.z=-a
 }
 for(const s of [-1,1])part(mid,s*.027,.035,-.128,.008,.009,.236)
 part(mid,0,.048,.014,.045,.022,.061,.005)
 for(const s of [-1,1])part(mid,s*.031,0,.113,.009,.005,.006)
 part(black,0,.061,.015,.051,.014,.046,.004)
 channel(.015,.084);post(-.618,.085)
 }else if(k===3){
 // A rolled top cover, raised gas tube, tangent rear sight and swept wood.
 part(mid,0,-.034,-.132,.094,.106,.377,.006)
 contour(black,[[.047,.006,.036,.043],[.026,.008,.045,.053],[-.034,.011,.048,.054],[-.239,.01,.048,.054],[-.28,.01,.038,.046]],.95)
 for(let z of [.008,-.069,-.167,-.239]){
 barrel(mid,0,.011,z,.055,.006)
 if(!soft)barrel(black,0,.011,z+.003,.054,.003)
 }
 part(mid,-.047,.004,-.084,.006,.009,.167)
 part(black,-.05,-.009,-.16,.005,.008,.216)
 for(let j=0;j<6;j++)part(steel,-.017,.083,-.258-.011*j,.006,.001,.002)
 part(mid,0,.023,.055,.031,.029,.024,.007)
 for(let j=0;j<4;j++)part(black,0,.015+j*.005,.067,.024,.002,.002)
 for(const sign of [-1,1])fastener(sign*.031,-.012,.058,.004)
 part(black,0,-.003,.057,.074,.005,.009)
 part(black,0,-.03,.069,.078,.007,.009)
 contour(walnut,[[.042,-.043,.042,.06],[.092,-.056,.035,.053],[.147,-.079,.033,.043],[.248,-.109,.038,.059]])
 contour(walnut,[[-.313,-.037,.04,.041],[-.335,-.032,.053,.043],[-.435,-.039,.053,.052],[-.552,-.037,.049,.044],[-.573,-.027,.048,.042]])
 span(mid,.035,.25,.63,.024)
 contour(walnut,[[-.348,.038,.03,.025],[-.368,.038,.042,.032],[-.497,.038,.041,.032],[-.525,.038,.035,.027]])
 for(let z of [-.34,-.53])barrel(black,0,.035,z,.037,.02)
 for(let z of [-.38,-.415,-.45,-.485])part(black,0,.004,z,.086,.009,.022)
 span(black,0,.548,L,.018)
 span(mid,0,.784,L,.023)
 part(mid,0,.018,-.618,.045,.078,.037).rotation.x=-.52
 part(mid,0,.052,-.284,.053,.045,.092)
 part(black,0,.077,-.278,.046,.009,.121).rotation.x=.052
 channel(-.228,.09);post(-.762,.092)
 for(const z of [.016,-.027,-.12,-.265,-.29])pin(-.048,-.038,z)
 part(black,-.047,-.041,-.204,.006,.026,.059,.008)
 }else if(k===4){
 // Pump shotgun, rounded alloy receiver, ventilated rib and bead.
 contour(mid,[[.053,-.019,.042,.056],[.03,-.014,.051,.064],[-.267,-.014,.051,.064],[-.303,-.014,.042,.054]],.58)
 contour(walnut,[[.047,-.026,.044,.058],[.094,-.062,.036,.048],[.165,-.099,.036,.049],[.27,-.14,.044,.07]])
 span(black,0,.273,L,.028);span(mid,-.06,.26,.864,.026)
 span(black,-.06,.837,.89,.031)
 part(mid,0,.046,-.64,.027,.008,.696)
 for(let i=0;i<7;i++)part(black,0,.034,-.328-.101*i,.016,.021,.032)
 for(let u=-1;u<=1;u++)part(black,u*.012,.05,-.119,.005,.003,.268)
 oval(gun,orange,0,.058,-.959,.007,.008,.007)
 for(let z of [-.17,-.108,-.03])pin(-.052,-.047,z)
 part(black,0,.046,.009,.027,.014,.044,.005)
 part(orange,0,.045,.032,.008,.004,.002)
 for(const sign of [-1,1]){
 part(black,.026*sign,.042,-.12,.002,.002,.272)
 fastener(.025*sign,-.002,.054,.003)
 }
 for(let j=0;j<32;j++)part(black,0,.049,-.045-j*.007,.029,.001,.002)
 for(let i=0;i<6;i++)part(mid,0,.053,.025-i*.006,.028,.004,.003)
 gun=slide
 contour(walnut,[[-.339,-.058,.042,.043],[-.361,-.053,.056,.053],[-.581,-.053,.055,.054],[-.604,-.051,.043,.045]],.85)
 for(let i=0;i<14;i++)barrel(grip,0,-.053,-.374-i*.015,.056,.004)
 gun=main
 }else{
 const sks=k===2,stock=sks?walnut:grip
 contour(stock,[[.204,-.083,.042,.076],[.139,-.061,.036,.057],[.071,-.047,.038,.048],[.026,-.036,.052,.062],[-.178,-.04,.057,.06],[-.381,-.043,.049,.049],[-.552,-.039,.046,.038],[-.617,-.03,.036,.026]])
 span(mid,0,-.031,.313,.046)
 span(black,0,.284,L,.021)
 span(mid,0,.32,.605,.026)
 if(sks){
 contour(walnut,[[-.328,.025,.036,.024],[-.387,.03,.042,.031],[-.562,.031,.04,.029],[-.591,.034,.034,.022]])
 span(black,.031,.571,.746,.016)
 part(mid,0,.022,-.734,.034,.065,.036).rotation.x=-.48
 post(-.922,.076)
 for(let i=0;i<5;i++)part(black,0,.008,-.365-i*.042,.088,.014,.022)
 }else{
 span(black,0,.79,.835,.026)
 span(mid,0,.817,L,.044)
 for(let j=0;j<4;j++)span(black,0,.832+j*.009,.836+j*.009,.045)
 }
 for(let z of [-.066,-.197])pin(-.053,-.041,z)
 gun=slide
 span(steel,.019,-.034,.082,.03)
 beam(gun,mid,[.023,.022,-.019],[.091,-.028,.011],.018)
 oval(gun,black,.094,-.031,.012,.022,.018,.024)
 gun=main
 part(black,0,.054,-.121,.06,.025,.32)
 }
 const sport=k===2||k===4||k===5
 if(!sport){
 part(k===3?walnut:grip,0,-.15,.021,.058,.169,.069,.011).rotation.x=-.225
 part(black,0,-.232,.041,.06,.012,.075,.004).rotation.x=-.225
 }
 const guard=sport?.044:.006
 loft(gun,black,[[0,-.077,guard-.037,.016,.005],[0,-.123,guard-.04,.016,.005],[0,-.135,guard-.05,.016,.005],[0,-.136,guard-.108,.016,.005],[0,-.129,guard-.125,.016,.005],[0,-.108,guard-.135,.016,.005],[0,-.066,guard-.133,.016,.005]],[1,0,0],8,.7)
 loft(gun,mid,[[0,-.074,guard-.08,.006,.004],[0,-.098,guard-.067,.006,.005],[0,-.109,guard-.068,.006,.005],[0,-.122,guard-.079,.006,.003]],[1,0,0],6)
 // Port and charging handle move without moving the muzzle point.
 if(k===0||k===1||k===3){
 gun=slide
 part(mid,.055,.012,-.125,.052,.017,.024)
 part(black,.078,.013,-.121,.02,.025,.035,.006)
 if(k===1)part(steel,-.05,0,-.16,.006,.013,.067)
 gun=main
 }
 if(k<6&&k!==4)stamp(k===1?-.034:k===0?-.046:k===3?-.048:-.055,-.053,k===1?-.082:-.112,.085,.018)
 if(k===0||magnified(k)){
 if(k!==0)part(mid,0,.075,-.127,.072,.029,.171)
 part(black,0,.096,-.126,.098,.033,.115,.008)
 part(mid,0,.119,-.135,.093,.023,.08,.009)
 part(black,0,.118,-.093,.058,.015,.004)
 if(k===0){
 // Recessed membrane switches, a scalloped windage cap and indexed dial.
 part(black,0,.118,-.084,.068,.023,.009,.004)
 for(const sign of [-1,1]){
 barrel(grip,.017*sign,.118,-.078,.009,.004)
 part(steel,.017*sign,.118,-.0757,.009,.0015,.001)
 }
 part(steel,.017,.118,-.0757,.0015,.009,.001)
 tube(gun,black,-.064,.154,-.15,.024,.017).rotation.z=PI/2
 tube(gun,mid,-.073,.154,-.15,.019,.005).rotation.z=PI/2
 tube(gun,black,-.076,.154,-.15,.013,.002).rotation.z=PI/2
 for(let i=0;i<(soft?8:16);i++){
 const a=2*PI*i/(soft?8:16)
 box(gun,mid,-.066,.154+.024*Math.cos(a),-.15+.024*Math.sin(a),.012,.002,.003).rotation.x=a
 }
 box(gun,steel,-.077,.154,-.15,.001,.003,.022).rotation.x=.36
 }
 for(let sign of [-1,1])part(steel,sign*.02,.118,-.09,.009,.002,.002)
 // Continuous housing with chamfered ends. Removing internal ring
 // faces matters most for the software renderer and scoped rifles.
 const long=magnified(k),optic=long?.053:.049
 const r1=optic-.007,r2=optic+.008,z1=-.189,z2=long?.002:-.123
 if(long){
 for(const z of [-.048,-.178]){
 mesh(gun,new T.TorusGeometry(.059,.005,5,32),mid,0,.172,z)
 part(black,0,.099,z,.054,.052,.036)
 }
 const contour=[[r1,z1+.004],[r1+.004,z1],[r2-.003,z1],[r2,z1+.003],
 [r2,z2-.004],[r2-.004,z2],[r1+.003,z2],[r1,z2-.003],[r1,z1+.004]]
 const housing=mesh(gun,new T.LatheGeometry(contour.map(([x,y])=>new T.Vector2(x,y)),soft?24:42),black,0,.172,0)
 housing.rotation.x=PI/2
 for(const z of [z2-.038,z2-.021])mesh(gun,new T.TorusGeometry(optic+.008,.003,soft?3:5,soft?22:36),mid,0,.172,z)
 mesh(gun,new T.TorusGeometry(optic,.004,4,32),mid,0,.172,z2)
 }else{
 // Forged reflex hood with a flattened crown and a thin inset lip.
 const hood=(m,z,rx,rz,yoff)=>{
 const pts=[[-.052,.122,z,rx,rz],[-.052,.174,z,rx,rz],[-.048,.199,z,rx,rz],[-.039,.212,z,rx,rz],[-.022,.219,z,rx,rz],[0,.221,z,rx,rz],[.022,.219,z,rx,rz],[.039,.212,z,rx,rz],[.048,.199,z,rx,rz],[.052,.174,z,rx,rz],[.052,.122,z,rx,rz]]
 loft(gun,m,pts,[0,0,1],soft?6:10,.54).position.y=yoff
 }
 hood(black,-.158,.028,.006,0)
 hood(mid,-.13,.003,.004,0)
 hood(steel,-.134,.001,.001,-.005)
 }
 const glass=P.paint(96,96,(g,w,h)=>{
 const tint=g.createLinearGradient(9,0,64,96)
 tint.addColorStop(0,'#86d9e987');tint.addColorStop(.43,'#16475c21');tint.addColorStop(.72,'#477f8811');tint.addColorStop(1,'#ffc58367')
 g.fillStyle=tint;g.beginPath();g.arc(48,48,47,0,2*PI);g.fill()
 g.clip()
 g.strokeStyle='#baf2ff88';g.lineWidth=1.6;g.beginPath();g.arc(48,48,43,3.43,4.7);g.stroke()
 g.strokeStyle='#a1bfc626';g.beginPath();g.moveTo(9,27);g.lineTo(45,7);g.stroke()
 const rim=g.createRadialGradient(48,48,29,48,48,47)
 rim.addColorStop(0,'#18142000');rim.addColorStop(1,'#151b2699')
 g.fillStyle=rim;g.fillRect(0,0,96,96)
 })
 mesh(gun,plane,new T.MeshBasicMaterial({map:glass,depthWrite:false,transparent:true}),0,.172,z2-.012,r1*2.15,r1*2.15)
 for(let x of [-.051,.051]){
 part(black,x,.148,-.149,.02,.067,.077)
 barrel(steel,x,.143,-.106,.006,.012)
 barrel(black,x,.143,-.098,.003,.006)
 }
 if(long){
 tube(gun,black,0,.227,-.154,.018,.014)
 tube(gun,mid,0,.235,-.154,.016,.004)
 }
 part(orange,0,.135,-.086,.006,.002,.002)
 for(const sign of [-1,1]){
 fastener(sign*.035,.095,-.067,.006)
 box(gun,mid,sign*.032,.106,-.064,.019,.003,.002)
 }
 for(let i=0;i<7;i++)box(gun,i===3?orange:steel,(i-3)*.006,.08,-.066,.0025,.005,.002)
 // Reticle hood and adjustment drum with an inset screw.
 if(long){
 for(let i=0;i<24;i++){
 const a=i*PI/12
 box(gun,mid,Math.cos(a)*.061,.172+Math.sin(a)*.061,-.029,.003,.005,.015).rotation.z=a
 }
 }
 if(long)for(let n=0;n<14;n++){
 const a=n*PI/7
 box(gun,black,Math.cos(a)*.018,.227,-.154+Math.sin(a)*.018,.005,.012,.004).rotation.y=-a
 }
 for(const sign of [-1,1])part(steel,sign*.05,.155,-.108,.021,.004,.003)
 }
 // The AK and AR curve in different profiles. The SKS has a shallow
 // fixed box and the pump gun has a tubular magazine under its barrel.
 gun=mag
 if(k>=9)magazine(k,mag,kit,part)
 else if(k===0||k===3){
 const ak=k===3
 const curve=ak?[[0,-.052,-.218],[0,-.135,-.228],[0,-.196,-.249],[0,-.259,-.288],[0,-.305,-.337]]:[[0,-.062,-.213],[0,-.141,-.207],[0,-.199,-.21],[0,-.255,-.22],[0,-.298,-.232]]
 loft(gun,ak?black:mid,curve.map(v=>[...v,.036,.056]),[1,0,0],12,.32)
 for(const s of [-1,1])for(let j=-1;j<=1;j++){
 loft(gun,ak?mid:black,curve.map(([,y,z],i)=>[s*.036,y-(ak?.007:.002)*i*j,z+.026*j,.0025,.0045]),[1,0,0],6)
 }
 const [x,y,z]=curve[4]
 part(black,x,y,z,.08,.016,.12,.005).rotation.x=ak?.75:.23
 }else if(k===1){
 part(black,0,-.179,-.196,.059,.216,.064,.006)
 part(mid,0,-.287,-.196,.064,.012,.069)
 for(let j=0;j<5;j++)pin(-.029,-.143-j*.025,-.185,.003)
 }else if(k===2||k===5){
 contour(black,[[-.109,-.086,.035,.013],[-.146,-.097,.041,.035],[-.234,-.1,.042,.04],[-.291,-.081,.028,.021]],.48)
 }
 gun=main
 if(hands){
 gun=left
 sleeve([-.637,-.391,.05],[-.108,-.109,-.337])
 gloves(left,kit,k===0||k===2?'high':'rifle',soft)
 gun=main
 const hand=group(main,0,sport?-.042:-.05,sport?.059:0)
 if(sport)hand.rotation.x=-.33
 gloves(hand,kit,'trigger',soft)
 sleeve([.325,-.382,.26],[.075,-.203,sport?.142:.072])
 }
 return finish()
}
export class View{
 constructor(canvas,initialQuality=3){
 const msaa=initialQuality!==4&&initialQuality!==0
 // A software WebGL driver can be much slower than the CPU renderer.
 const fallbackOK=initialQuality===4||initialQuality===0||initialQuality===3
 const context=canvas.getContext('webgl2',{antialias:msaa,alpha:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:fallbackOK})
 this.renderer=context?new T.WebGLRenderer({canvas,context,antialias:msaa,alpha:false}):new SoftRenderer(canvas)
 const r=this.renderer
 r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false
 const s=this.scene=new T.Scene()
 s.background=new T.Color(0x455e83);s.fog=new T.FogExp2(0xb4c6c9,.0093)
 this.cam=new T.PerspectiveCamera(75,1,.045,450)
 const sun=this.sun=new T.DirectionalLight(0xffecd0,2.28);sun.position.set(-54,70,40)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-77,right:77,bottom:-77,top:77,near:.1,far:210})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00022
 this.hemi=new T.HemisphereLight(0xcde6ff,0xc5ae95,1.79);s.add(this.hemi,sun)
 this.loadTerrain()
 let ring=this.ring=mesh(s,new T.CylinderGeometry(1,1,42,112,1,true),new T.MeshBasicMaterial({color:0xff6426,transparent:true,opacity:.27,side:T.DoubleSide,depthWrite:false,map:P.paint(256,128,(g)=>{
 let l=g.createLinearGradient(0,128,0,0);l.addColorStop(0,'#fff');l.addColorStop(.6,'#ffc79477');l.addColorStop(1,'#ffd89500');g.fillStyle=l;g.fillRect(0,0,256,128)
 for(let x=0;x<256;x+=8){g.fillStyle='#ffdc9633';g.fillRect(x,0,2,128)}
 })}),0,20,0)
 ring.userData.zone=true;const edge=mesh(ring,new T.CylinderGeometry(1,1,.12,112,1,true),bright(0xff832a),0,-19.94,0)
 edge.material.side=T.DoubleSide
 const sol=guns.map(g=>carried(g.id))
 let shadow=new T.MeshBasicMaterial({map:P.paint(64,64,g=>{let l=g.createRadialGradient(32,32,1,32,32,32);l.addColorStop(0,'#0009');l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
 this.actors=Array.from({length:12},()=>{
 let actor=new Operator(s,sol)
 const sh=mesh(s,plane,shadow,0,.024,0,1.7,1.7);sh.rotation.x=-PI/2
 return {actor,sh}})
 // Armor and first aid remain distinguishable from above and from
 // either approach. The latches, handle and paint batch with the case.
 const cases=[0,1].map(t=>{
 const g=new T.Group(),body=t?0x455e4e:0x38434b,trim=0x24282a
 const mark=t?0x93e5b3:0x8dc5df
 box(g,body,0,-.013,0,.79,.329,.48)
 box(g,trim,0,.082,0,.807,.024,.49)
 box(g,body,0,.148,0,.823,.094,.50)
 for(const sign of [-1,1]){
 box(g,trim,.305*sign,.006,0,.055,.388,.515)
 box(g,0xaea990,.305*sign,.062,.266,.052,.109,.025)
 box(g,trim,sign*.118,.211,0,.029,.062,.038)
 if(t){
 box(g,mark,0,-.004,.247*sign,.22,.069,.013)
 box(g,mark,0,-.004,.247*sign,.071,.215,.013)
 }else for(let x of [-.088,0,.088])box(g,mark,x,-.004,.247*sign,.044,.145,.013)
 }
 box(g,trim,0,.244,0,.261,.023,.038)
 box(g,mark,0,.197,.133,.385,.009,.04)
 combine(g,false)
 const simple=new T.Group()
 box(simple,body,0,0,0,.8,.38,.5)
 box(simple,mark,0,.173,0,.805,.028,.51)
 combine(simple,false)
 return [g.children[0],simple.children[0]]
 })
 this.device=group(s)
 const bag=this.device
 box(bag,0x293336,0,.128,0,.59,.245,.42)
 for(const x of [-.21,.21])box(bag,0x9a7441,x,.136,0,.059,.262,.436)
 for(const z of [-.217,.217])box(bag,0x171c1b,0,.18,z,.61,.03,.014)
 for(const x of [-.078,.078])box(bag,0x191e1c,x,.28,0,.02,.08,.03)
 box(bag,0x191e1c,0,.326,0,.184,.021,.034)
 combine(bag,false)
 this.beacon=box(bag,bright(0xff3216),0,.262,.129,.109,.031,.048)
 this.items=Array.from({length:20},(_,i)=>{
 const q=items[i]||{x:0,z:0,t:(i%5)%2}
 const g=group(s,q.x,.19,q.z)
 g.rotation.y=(i*2.13)%PI
 for(const part of cases[q.t])g.add(new T.Mesh(part.geometry,part.material))
 const foot=mesh(g,plane,shadow,0,-.18,0,1.91,1.04);foot.rotation.x=-PI/2
 foot.userData.smoke=true
 return g
 })
 this.fx=new Effects(s);this.vm=new T.Scene();this.vcam=new T.PerspectiveCamera(viewFov,1,.01,5)
 let key=new T.DirectionalLight(0xffeed9,3.5);key.position.set(-4,6,-2)
 let rim=new T.DirectionalLight(0xb4dcff,2);rim.position.set(3,2,3)
 this.key=key;this.rim=rim;this.fill=new T.HemisphereLight()
 this.exposure=this.coverTarget=1;this.nextLight=0
 this.vm.add(this.fill,key,rim)
 if(!r.isSoft)this.vm.environment=studioMap()
 illuminate(this,themeOf(arena))
 this.guns=[];this.lower=0;this.ads=0;this.kick=0;this.t=0;this.motion=new ViewMotion()
 this.flash=new V()
 this.casings=new Casings(this.vm)
 this.rounds=new RoundFX(s,this.vm)
 }
 warmSlots(slots){
 const list=slots.filter(k=>k>=0&&!this.guns[k])
 const warm=()=>{
 const k=list.pop()
 if(k!=null&&!this.guns[k])this.guns[k]=this.prepareGun(k)
 if(list.length)defer()
 }
 const defer=()=>globalThis.requestIdleCallback?requestIdleCallback(warm,{timeout:650}):setTimeout(warm,72)
 if(list.length)defer()
 }
 loadTerrain(){
 if(this.map===arena)return
 const theme=themeOf(arena),edge=limit*1.5
 this.sun.position.set(-54,70,40).multiplyScalar(limit/52)
 Object.assign(this.sun.shadow.camera,{left:-edge,right:edge,top:edge,bottom:-edge,far:limit*4})
 this.sun.shadow.camera.updateProjectionMatrix()
 if(this.terrain){
 this.terrain.traverse(o=>{
 if(!o.isMesh)return
 o.geometry.dispose()
 if(o.material.map){o.material.map.dispose();o.material.dispose()}
 if(o.userData.lite&&o.userData.lite!==o.material)o.userData.lite.dispose()
 if(o.userData.original&&o.userData.original!==o.material)o.userData.original.dispose()
 })
 this.scene.remove(this.terrain)
 }
 this.terrain=group(this.scene)
 environment(this.terrain,this.renderer.isSoft)
 this.scene.userData.sky=this.terrain.userData.sky
 this.scene.fog.color.setHex([0x4f6989,0xd8b28c,0xb4cce4][theme])
 this.scene.fog.density=[.0132,.0105,.011][theme]*Math.sqrt(52/limit)
 this.hemi.color.setHex([0xa2c2f1,0xffecd8,0xcde6ff][theme])
 this.hemi.groundColor.setHex([0x696679,0xd7a077,0xd3dce3][theme])
 this.hemi.intensity=theme===0?1.39:1.69
 this.sun.color.setHex([0xabbfdf,0xffce91,0xe3f3ff][theme])
 this.sun.intensity=[1.43,2.76,2.03][theme]
 this.map=arena
 if(this.vm)illuminate(this,themeOf(arena))
 for(const g of this.terrain.children)if(g.userData.backdrop)g.visible=!this.fast
 this.tune(this.terrain)
 if(this.items)items.forEach((q,j)=>this.items[j].position.set(q.x,.19,q.z))
 this.renderer.shadowMap.needsUpdate=true
 }
 tune(root){
 if(this.renderer.isSoft)return
 root.traverse(o=>{
 if(!o.isMesh)return
 const original=o.userData.original||o.material
 if(!original.isMeshStandardMaterial)return
 o.userData.original=original
 if(!o.userData.lite&&this.fast){
 const props={map:original.map,color:original.color,emissive:original.emissive,vertexColors:original.vertexColors}
 o.userData.lite=o.userData.floor?new T.MeshLambertMaterial(props):
 new T.MeshPhongMaterial({...props,shininess:7+60*(1-original.roughness),specular:new T.Color().setScalar(.018+.31*original.metalness)})
 }
 o.material=this.fast?o.userData.lite:original
 })
 }
 prepareGun(k){
 const gun=weapon(k,this.renderer.isSoft)
 this.tune(gun)
 return gun
 }
 resize(quality){
 const r=this.renderer
 this.pace=new Governor(quality,r.isSoft,innerWidth,innerHeight,devicePixelRatio)
 this.fast=r.fast=this.pace.fast
 this.scale=this.pace.scale
 r.setPixelRatio(this.scale);r.setSize(innerWidth,innerHeight,false)
 for(let c of [this.cam,this.vcam]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 this.sun.castShadow=quality!==0&&!this.fast;r.shadowMap.needsUpdate=true
 for(const g of this.terrain.children)if(g.userData.backdrop)g.visible=!this.fast
 this.tune(this.terrain)
 this.guns.forEach(g=>this.tune(g))
 }
 reset(){
 this.loadTerrain()
 this.blocked=false;this.casings.reset();this.rounds.reset();this.pace?.reset()
 this.canceledDraw=null;this.motion=new ViewMotion();this.fx.reset()
 this.lower=0;this.ads=0;this.kick=0;this.t=0;this.nextLight=0
 this.coverTarget=this.exposure=1
 for(const a of this.actors)a.actor.reset()
 }
 impact(e){this.rounds.impact(e,arena===2,this.fast)}
 draw(s,me,i,dt,opt){
 let r=this.renderer,cam=this.cam,t=this.t+=dt
 const stamp=performance.now()
 const scale=this.pace.sample(dt,this.cost||0)
 if(this.scale!==scale){this.scale=scale;r.setPixelRatio(scale)}
 this.ring.scale.set(s.radius,1,s.radius);this.ring.visible=!s.mode&&(s.radius<55||Math.hypot(me.x,me.z)>s.radius-8)
 const dvc=s.device
 this.device.visible=!!dvc&&dvc.state!=='carried'&&s.phase==='live'
 if(this.device.visible){
 this.device.position.set(dvc.x,.01,dvc.z)
 this.beacon.visible=dvc.state==='planted'&&((s.deadline-s.time)**1.35%1)<.44
 }
 this.items.forEach((g,j)=>{
 const d=(me.x-g.position.x)**2+(me.z-g.position.z)**2
 g.visible=s.mode<2&&s.loot[j]<=s.time&&(!this.fast||d<1156)
 if(!g.visible)return
 const near=d<(this.fast?100:625)
 g.children[0].visible=g.children[2].visible=near
 g.children[1].visible=!near
 })
 const coverage=(r.isSoft?r.h*(this.fast?.64:.94):this.fast?Math.min(555,innerHeight*this.scale*.72):0)*cam.projectionMatrix.elements[5]
 for(let j=0;j<12;j++){
 const {actor,sh}=this.actors[j]
 actor.draw(s.players[j],me,s,dt,sh,opt.quality,coverage)
 if(this.fast&&actor.lod===2)sh.visible=false
 }
 this.ads+=((i.ads&&me.gun!==8&&!me.reload&&!me.using?1:0)-this.ads)*(1-Math.exp(-dt*17))
 let ads=this.ads,k=me.gun
 const motion=this.motion
 motion.update(me,dt,t,ads,opt.reduce)
 const {sway,bob,side,landing,air}=motion
 cam.position.set(me.x+(i.viewX||0),eye(me)+motion.y+(i.viewY||0),me.z+(i.viewZ||0))
 this.terrain.userData.dome.position.copy(cam.position)
 cam.rotation.set(i.b+motion.pitch,-i.a+motion.yaw,motion.roll,'YXZ')
 cam.fov=opt.fov*(1-ads*(k===5?.75:k===2?.62:k===11?.56:isPistol(k)?.22:.34))+motion.run*(opt.reduce?0:2.25);cam.updateProjectionMatrix()
 if(!this.guns[k])this.guns[k]=this.prepareGun(k)
 const gun=this.guns[k]
 const scoped=magnified(k)
 // Lens takes over as the camera reaches eye relief. No duplicate world pass.
 gun.visible=!(scoped&&ads>=.82)
 this.vcam.fov=viewFov-ads*(scoped?29:k===1?-5:isPistol(k)?15:k===3||k===4||k===10?4:9)
 this.vcam.updateProjectionMatrix()
 if(this.active!==gun){this.kick=0;if(this.active)this.vm.remove(this.active);this.vm.add(gun);this.active=gun}
 let toss=Math.sin(PI*clamp((s.time-me.throwAt)/.52,0,1))
 const reload=me.reload/(guns[k].reload||1)
 if(i.ads&&!reload)this.canceledDraw=me.drawAt
 const pose=!reload&&this.canceledDraw===me.drawAt?null:handling(k,s.time-me.drawAt,reload,opt.reduce)
 let re=Math.max(toss,.16*Math.sin(PI*reload)),idle=1-ads
 const sprint=motion.run*idle,duck=me.duck||0
 const lag=(air*.038-landing*.065)*idle*(opt.reduce?.3:1)
 const profile=barrels[k]
 const restY=k===8?.168:hipHeight(k),sight=profile?.sight||.072
 gun.position.set(((k===8?.215:hipRight)+sway*.025-side*.015-duck*.014)*idle+re*.06-.019*sprint,
 -sight*ads-(restY+Math.sin(t*1.65)*.004)*idle+bob*.017-.095*re+this.kick*.012-.05*sprint+lag,
 -(profile?.depth||.492)*idle-(isPistol(k)?.5:.392)*ads+this.kick*.046+.045*re+.023*sprint+Math.abs(sway)*.017)
 gun.rotation.set(hipPitch*idle+this.kick*.046-.35*re+.026*bob-.096*sprint+lag*1.5,
 (k===8?.11:hipYaw)*idle+.22*re+.446*sprint+.052*sway-.018*side*idle,
 hipRoll*idle+.059*sway+.82*re+.277*sprint-.053*side*idle)
 const check=idle*Math.sin(PI*clamp((s.time-me.inspectAt)/1.32,0,1))
 gun.position.y+=.057*check
 gun.position.x-=.095*check
 gun.position.z-=(guns[k].slot===0?.147:.061)*check
 gun.rotation.z-=(guns[k].slot===0?.76:1.08)*check
 gun.rotation.y+=(guns[k].slot===0?.99:.76)*check
 gun.rotation.x+=.22*check
 this.lower+=((me.using?1:0)-this.lower)*(1-Math.exp(-dt*16))
 gun.position.y-=.36*this.lower;gun.rotation.x-=.35*this.lower
 let cycle=0
 if(isPistol(k)||k===8){
 if(k===8){
 const phase=clamp((s.time-me.swingAt)/(me.heavy?.56:.34),0,1),swing=Math.sin(PI*phase)
 gun.rotation.z+=.43;gun.rotation.y+=.57;gun.position.y+=.006;gun.position.z-=.04
 gun.rotation.x+=.19
 gun.position.x-=swing*(me.heavy?.16:.39)
 gun.position.z-=swing*(me.heavy?.46:.08)
 gun.position.y+=swing*.136
 gun.rotation.y+=swing*(me.heavy?-.51:.96)
 gun.rotation.z-=swing*.93
 }else gun.rotation.x+=this.kick*.127
 }else if(k===4||k===5){
 cycle=Math.sin(PI*clamp((s.time-me.shot-.09)/.43,0,1))
 gun.rotation.z+=cycle*(k===4?.12:.38);gun.position.z+=cycle*.074
 }
 animateParts(gun,k,pose,this.kick,cycle)
 if(pose){
 const weight=1-ads
 gun.position.x+=pose.x*weight
 gun.position.y+=(pose.y-pose.rise*.29)*weight
 gun.position.z-=(.079*pose.support+.045*pose.flick)*weight
 gun.rotation.x+=pose.pitch*weight
 gun.rotation.y+=pose.yaw*weight
 gun.rotation.z+=pose.roll*weight
 }
 // Keep the hip-fire pose in frame on tall phones. ADS stays centered.
 const narrow=clamp((1.14-cam.aspect)*1.35,0,1)*idle
 gun.position.x-=.117*narrow
 gun.position.z-=.078*narrow
 gun.position.y-=.062*narrow
 const lit=k!==8&&this.kick>.58&&!this.blocked
 // The slide and gloved hand catch a brief, warm reflection on discharge.
 // Check the same direction as the world sun. Blend the result across
 // several frames so a doorway cannot snap the gun between two exposures.
 if(t>=this.nextLight){
 this.nextLight=t+.08
 this.coverTarget=1
 for(const b of blocks)if(b.h>cam.position.y&&rayBox(me.x,cam.position.y,me.z,-54,70,40,b)<Infinity){
 this.coverTarget=themeOf(arena)===0?.64:.36;break
 }
 }
 this.exposure+=(this.coverTarget-this.exposure)*(1-Math.exp(-13*dt))
 this.rim.intensity=this.rimLevel*(.74+.26*this.exposure)+(lit&&!opt.dim?1.73:0)
 this.key.intensity=this.keyLevel*this.exposure
 cam.updateMatrixWorld()
 this.key.position.copy(this.sun.position).transformDirection(cam.matrixWorldInverse)
 if(r.isSoft)r.gunLight=.71+.29*this.exposure
 if(gun.rig.muzzle){
 gun.updateMatrix()
 this.flash.copy(gun.rig.muzzle.position).applyMatrix4(gun.matrix)
 }
 this.casings.tick(me,gun,s.time,dt)
 this.rounds.draw(s,me,cam,dt,r.isSoft?r.h:Math.floor(innerHeight*this.scale),ads,this.flash,lit,opt.dim,this.actors)
 this.kick*=Math.exp(-dt*17)
 this.fx.draw(s,cam,dt,r.isSoft||this.fast,opt.dim)
 r.clear();r.render(this.scene,cam);r.clearDepth();if(me.hp>0)r.render(this.vm,this.vcam);else if(r.isSoft)r.ctx.putImageData(r.image,0,0)
 this.cost=performance.now()-stamp
 }
}
