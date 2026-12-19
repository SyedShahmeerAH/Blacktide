import {ViewMotion,eye} from './motion.js'
import {Effects} from './effects.js'
import {Operator} from './operator.js'
import {SoftRenderer} from './software.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {blocks,items,clamp,dist,arena,guns} from './sim.js'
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
 let o=new T.Mesh(geo,material);o.castShadow=shadow&&!material.transparent;o.receiveShadow=shadow;g.add(o)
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
function skyline(g,k,id){
 if(id===1){
 for(let x=-50;x<56;x+=9){
 const h=5+rand()*14
 box(g,rand()>.5?0xb6815c:0xdeb489,x,h/2,-79-rand()*10,10,h,12)
 if(rand()>.4)oval(g,0x63928b,x,h,-79,4.2,3.9,4.2)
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
 for(let x=-65;x<=65;x+=11){
 let h=19+rand()*37
 const m=mesh(g,new T.ConeGeometry(1,1,6),0x778da2,x,h/2-4,-108,32,h,31)
 m.rotation.y=rand()
 mesh(g,new T.ConeGeometry(1,1,6),0xe6f5ff,x,h*.833-4,-108,11,h*.35,11).rotation.y=m.rotation.y
 }
 const fir=new T.ConeGeometry(1,1,6)
 for(let x=-55;x<55;x+=5){
 const h=4+rand()*14,z=-59-rand()*11
 tube(g,0x434844,x,h*.19,z,.32,h*.4)
 for(let j=0;j<3;j++){
 let r=h*(.23-j*.04)
 mesh(g,fir,0x23413f,x,h*(.34+.2*j),z,r,h*.54,r)
 mesh(g,fir,0xd3e3ee,x,h*(.411+.2*j),z,r*.79,h*.44,r*.79)
 }}
 let a=group(g,k%2?-22:17,0,-65)
 for(let sign of [-1,1]){
 beam(a,0x424d59,[sign*6,0,0],[sign*1.6,20,0],.6)
 for(let j=0;j<5;j++)beam(a,0xa43826,[sign*(6-j*.9),j*4,0],[-sign*(5-j*.9),j*4+4,0],.24)
 }
 oval(a,0xd0e1eb,0,22,0,9,9,9)
 tube(a,0x394851,0,18,0,8.6,1.3)
 tube(a,0x8c4c36,0,31,0,.18,5)
 oval(a,bright(0xff511e),0,33.6,0,.34,.34,.34)
 }
}
function environment(scene,soft){
 const ice=arena===2,sand=arena===1
 let all=group(scene);const steel=0x333d3f,yellow=0xe8a533,orange=0xbe4821
 const paint=['#99402a','#285866','#566448','#ba783a','#3e626c','#933e2f']
 let cargo=paint.map(c=>[tex(P.cargo(c)),tex(P.cargo(c,true))])
 let hut=[0,1].map(k=>tex(arena?P.facade(arena,k):P.siding(k))),wood=tex(P.crate())
 let ground=mesh(scene,plane,tex(arena?P.surface(arena):P.asphalt()),0,0,0,107,107);ground.rotation.x=-PI/2;ground.receiveShadow=true;ground.userData.floor=true
 const ao=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:P.paint(128,128,(g)=>{
 for(let i=0;i<23;i++){g.fillStyle='#100b0c0a';g.fillRect(i,i,128-2*i,128-2*i)}
 })})
 for(let b of blocks){
 let {x,z,h,paint:k,type}=b,g=group(all,x,0,z),w=Math.max(b.w,b.d),d=Math.min(b.w,b.d)
 if(b.d>b.w)g.rotation.y=PI/2
 mesh(g,plane,ao,0,.015,0,w*1.27+1,d*1.27+1.35).rotation.x=-PI/2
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
 mesh(g,plane,ice?0xe7f3f8:sand?0xcd9e6d:steel,0,h,0,w,d).rotation.x=-PI/2
 for(let s of [-1,1]){
 side(g,hut[k%2],0,h/2,s*(d/2+.01),w,h,s>0?0:PI)
 side(g,hut[k%2],s*(w/2+.01),h/2,0,d,h,s*PI/2)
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
 tube(g,steel,-2,h+1.9,.5,.052,3.8)
 tube(g,bright(0xff4422),-2,h+3.8,.5,.085,.18)
 }}else if(type==='wall'){
 box(g,sand?0xb07c51:0x95958d,0,h/2,0,w,h,d*.96)
 box(g,0x646362,0,.17,0,w,.34,d)
 for(let j=-w/2+.22;j<w/2;j+=.52)for(let s of [-1,1])box(g,yellow,j,.83,s*d*.49,.26,.42,.04).rotation.z=-.38
 }else{
 box(g,wood,0,h/2,0,w,h,d)
 for(let s of [-1,1])box(g,0x3a3931,0,h+.012,s*d*.34,w,.026,.08)
 }}
 if(soft)bake(all)
 for(let k=0;k<4;k++){
 if(soft)all=group(scene)
 let g=group(all);g.rotation.y=k*PI/2
 for(let x=-51;x<53;x+=4){
 box(g,0x666665,x,.31,-53,3.95,.62,.55)
 for(let i=-1.8;i<2;i+=.8)box(g,yellow,x+i,.48,-52.71,.38,.22,.04)
 }
 if(arena){
 skyline(g,k,arena)
 if(soft)bake(all)
 continue
 }
 for(let x of [-34,-6,22,45]){
 tube(g,steel,x,6,-53,.092,12)
 box(g,steel,x,12,-53,2.7,1,.24)
 for(let i=-2;i<=2;i++)box(g,bright(0xfff6da),x+i*.5,12,-52.85,.39,.76,.06)
 }
 for(let i=-50;i<50;i+=5)box(g,0xe3d6b6,i,.006,-25,2.65,.01,.11)
 for(let z of [-48,-19])box(g,yellow,0,.006,z,102,.01,.095)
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
 let sky=new T.Mesh(new T.CylinderGeometry(235,235,492,96,1,true),new T.MeshBasicMaterial({map:new T.TextureLoader().load('sky.webp',t=>{
 const c=document.createElement('canvas'),w=c.width=t.image.width,h=c.height=t.image.height,g=c.getContext('2d')
 g.drawImage(t.image,0,0)
 const q=Math.floor(w*.048)
 for(let j=0;j<q;j++){
 g.globalAlpha=.5*(1-j/q)
 g.drawImage(t.image,w-1-j,0,1,h,j,0,1,h)
 g.drawImage(t.image,j,0,1,h,w-1-j,0,1,h)
 }
 t.image=c;t.needsUpdate=true
 }),side:T.BackSide,fog:false}))
 sky.material.map.colorSpace=T.SRGBColorSpace;sky.material.map.wrapS=T.RepeatWrapping;sky.material.map.repeat.x=-1
 scene.userData.sky=sky.material.map;sky.position.y=146;sky.rotation.y=.4;scene.add(sky)
 let sea=mesh(scene,plane,0x3d6873,0,-1.4,0,490,490);sea.rotation.x=-PI/2
}
function carbine(){
 const g=new T.Group()
 for(let [x,y,z,w,h,d,c] of [
 [0,.054,-.09,.083,.095,.36,0x232623],[0,.052,.115,.065,.091,.17,0x191d1c],
 [0,.061,-.335,.07,.078,.21,0x484c3d],[0,.062,-.506,.033,.033,.16,0x171a1d],
 [0,.137,-.075,.042,.063,.079,0x212725],[0,-.046,-.133,.059,.14,.077,0x1c2021],
 [0,.083,-.413,.078,.024,.026,0xa1642e],[0,.137,-.116,.035,.03,.013,0xbb6519]
 ])box(g,c,x,y,z,w,h,d)
 return combine(g,false)
}
export function weapon(k,soft,hands=true){
 let gun=new T.Group(),metal=P.metal()
 const mat=(color,roughness=.55)=>new T.MeshStandardMaterial({color,map:metal,roughness,metalness:.32})
 let black=mat(0x16191b),mid=mat(0x353b40),steel=mat(0x606365),accent=mat(k===0?0x696050:k===1?0x485659:k===3?0x8b4a35:k===4?0x474039:k===5?0x91a3a9:0x606647),glove=mat(0x242623),cloth=mat(0x454b3e),orange=mat(0xf47822)
 const part=(m,x,y,z,w,h,d,r=.003)=>soft&&Math.min(w,h,d)<.075?box(gun,m,x,y,z,w,h,d):mesh(gun,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z)
 const barrel=(m,x,y,z,r,d)=>{let t=tube(gun,m,x,y,z,r,d);t.rotation.x=PI/2;return t}
 if(k>=6){
 const blade=k===8,heavy=k===7,len=heavy?.335:.262
 // A bevel along the blade catches the key light independently of the spine.
 if(blade){
 const profile=(points,m,x,depth)=>{
 const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)))
 const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
 mesh(gun,geo,m,x,0,0).rotation.y=PI/2
 }
 profile([[-.13,.038],[-.38,.034],[-.568,.009],[-.44,-.019],[-.15,-.031]],steel,-.005,.01)
 profile([[-.15,-.009],[-.4,-.006],[-.561,.009],[-.423,-.029],[-.16,-.036]],mat(0xdce4ed,.22),-.0056,.0112)
 part(mid,-.005,.018,-.274,.003,.009,.18)
 for(let n=0;n<7;n++)part(black,0,.036,-.165-n*.013,.012,.008,.006)
 barrel(black,0,0,-.014,.036,.244)
 part(black,0,0,-.139,.045,.148,.021)
 barrel(orange,0,0,-.116,.04,.017)
 barrel(mid,0,0,.11,.042,.027)
 }else{
 part(black,0,-.077,.012,.065,.153,.085,.012).rotation.x=-.25
 part(mid,0,-.021,-.104,.069,.05,.255,.008)
 part(heavy?steel:mid,0,.022,-len*.5+.033,heavy?.081:.068,.069,len,.009)
 barrel(black,0,.026,.026-len,.024,.036)
 for(let j=0;j<7;j++)for(const side of [-1,1])part(black,side*(heavy?.041:.034),.026,.012-j*.011,.004,.036,.005).rotation.x=.21
 part(black,0,.02,.036,.048,.04,.005)
 for(let side of [-1,1]){
 part(black,side*.02,.066,.009,.024,.023,.025)
 part(steel,side*.018,.07,.022,.007,.006,.004)
 }
 part(black,0,.063,.06-len,.009,.014,.017)
 part(orange,0,.067,.07-len,.006,.007,.003)
 part(black,0,-.058,-.126,.038,.064,.011)
 part(black,0,-.089,-.08,.038,.011,.1)
 part(orange,-.035,-.011,-.055,.008,.008,.053)
 }
 if(hands){
 const y=blade?0:-.115
 beam(gun,cloth,[.24,-.307,.218],[.049,y-.05,.044],.139)
 beam(gun,glove,[.104,y-.098,.087],[.047,y-.043,.037],.142)
 oval(gun,glove,.032,y,.012,.072,.072,.104)
 for(let i=0;i<4;i++){
 const off=(i-1.5)*.035
 oval(gun,glove,-.015,blade?-.008:y+off,blade?off:-.034,.049,blade?.047:.021,blade?.021:.04)
 }
 oval(gun,glove,-.04,y+.027,.012,.028,.034,.066).rotation.x=-.31
 if(!blade){
 beam(gun,cloth,[-.31,-.34,.207],[-.071,-.151,.024],.14)
 oval(gun,glove,-.062,-.126,-.004,.055,.067,.085)
 }
 }
 return combine(gun,false)
 }
 let len=[.32,.195,.41,.249,.398,.493][k]
 if(k===4){
 barrel(mid,0,-.06,-.532,.027,.55)
 for(let n=0;n<12;n++)part(black,0,-.06,-.328-n*.015,.112,.078,.012)
 }
 if(k===5||k===2){
 for(let i=0;i<10;i++)mesh(gun,new T.TorusGeometry(.052,.01,6,26),i%2?black:mid,0,.172,-.13+i*.014)
 barrel(mid,.092,.027,-.08,.019,.127)
 }
 if(k===3)barrel(black,0,0,-.796,.039,.23)

 barrel(black,0,0,-.35-len,.023,.3)
 barrel(mid,0,0,-.48-len,k===2?.038:.028,.16)
 for(let i=0;i<6;i++)barrel(black,0,0,-.43-len-.018*i,.031,.006)
 part(accent,0,.003,-.285-len/2,.09,.104,len,.017)
 for(let s of [-1,1])for(let j=0;j<Math.floor(len*32);j++)box(gun,black,s*.045,.02,-.31-j*.03,.003,.023,.019)
 part(mid,0,-.014,-.12,.104,.146,.34,.012)
 part(accent,0,.021,-.13,.11,.091,.325,.014)
 part(black,0,-.035,.095,.103,.123,.245,.024)
 part(mid,0,.01,.12,.094,.06,.16,.016)
 part(black,0,-.145,-.235,.081,.22,.124).rotation.x=-.18
 part(black,0,.067,-.24,.067,.015,.5)
 for(let i=0;i<30;i++)box(gun,mid,0,.08,.007-i*.017,.079,.012,.01)
 for(let j=0;j<4;j++)part(black,-.056,.014,-.031-j*.017,.009,.028,.009)
 part(black,-.057,.027,-.184,.01,.026,.136)
 part(steel,-.063,.025,-.168,.006,.013,.084)
 part(orange,-.067,.026,-.142,.008,.016,.021)
 part(black,0,.096,-.126,.098,.033,.115)
 part(mid,0,.119,-.135,.093,.023,.08)
 const optic=k===2?.055:.049
 for(let j=0;j<5;j++){
 let ring=mesh(gun,new T.TorusGeometry(optic,.0078,soft?5:8,soft?22:40),j===4?mid:black,0,.172,-.179+j*.012)
 ring.scale.y=.96
 }
 for(let x of [-.051,.051]){
 part(black,x,.148,-.149,.02,.067,.077)
 barrel(steel,x,.143,-.106,.006,.012)
 barrel(black,x,.143,-.098,.003,.006)
 }
 tube(gun,black,0,.227,-.154,.018,.014)
 tube(gun,mid,0,.235,-.154,.016,.004)
 part(orange,0,.145,-.086,.011,.004,.003)
 if(!hands)return combine(gun,false)
 // Sleeve, cuff and a gripping support hand
 beam(gun,cloth,[-.32,-.32,.07],[-.105,-.108,-.35],.143)
 beam(gun,glove,[-.15,-.142,-.265],[-.114,-.114,-.34],.154)
 beam(gun,orange,[-.15,-.143,-.254],[-.143,-.139,-.267],.155)
 oval(gun,glove,-.056,-.067,-.39,.077,.074,.093)
 for(let i=0;i<4;i++){
 let z=-.35-i*.033
 part(glove,-.051,-.045,z,.048,.086,.031,.012).rotation.z=-.21
 part(mid,-.076,-.037,z,.013,.052,.022)
 }
 oval(gun,glove,-.073,.001,-.36,.031,.037,.092).rotation.x=.33
 combine(gun,false)
 return gun
}
export class View{
 constructor(canvas){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
 this.renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:false}):new SoftRenderer(canvas)
 const r=this.renderer
 r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false
 const s=this.scene=new T.Scene()
 s.background=new T.Color(0x7e9eb5);s.fog=new T.FogExp2(0xb4c6c9,.0093)
 this.cam=new T.PerspectiveCamera(75,1,.045,450)
 const sun=this.sun=new T.DirectionalLight(0xffecd0,2.28);sun.position.set(-54,70,40)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-77,right:77,bottom:-77,top:77,near:.1,far:210})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00022
 s.add(new T.HemisphereLight(0xcde6ff,0xc5ae95,1.79),sun)
 this.loadTerrain()
 let ring=this.ring=mesh(s,new T.CylinderGeometry(1,1,42,112,1,true),new T.MeshBasicMaterial({color:0xff6426,transparent:true,opacity:.27,side:T.DoubleSide,depthWrite:false,map:P.paint(256,128,(g)=>{
 let l=g.createLinearGradient(0,128,0,0);l.addColorStop(0,'#fff');l.addColorStop(.6,'#ffc79477');l.addColorStop(1,'#ffd89500');g.fillStyle=l;g.fillRect(0,0,256,128)
 for(let x=0;x<256;x+=8){g.fillStyle='#ffdc9633';g.fillRect(x,0,2,128)}
 })}),0,20,0)
 ring.userData.zone=true;const edge=mesh(ring,new T.CylinderGeometry(1,1,.12,112,1,true),bright(0xff832a),0,-19.94,0)
 edge.material.side=T.DoubleSide
 const sol=[carbine(),new T.Group(),new T.Group()]
 box(sol[1],0x21272a,0,.05,-.076,.065,.073,.234)
 box(sol[1],0x525450,0,0,0,.056,.12,.08)
 box(sol[2],0xc1c9ce,0,.008,-.174,.015,.052,.26)
 box(sol[2],0x262631,0,0,0,.04,.041,.17)
 box(sol[2],0x282924,0,0,-.073,.023,.105,.024)
 let shadow=new T.MeshBasicMaterial({map:P.paint(64,64,g=>{let l=g.createRadialGradient(32,32,1,32,32,32);l.addColorStop(0,'#0009');l.addColorStop(1,'#0000');g.fillStyle=l;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
 this.actors=Array.from({length:12},()=>{
 let actor=new Operator(s,sol)
 const sh=mesh(s,plane,shadow,0,.024,0,1.7,1.7);sh.rotation.x=-PI/2
 return {actor,sh}})
 this.items=items.map(q=>{
 let g=group(s,q.x,.4,q.z)
 let col=bright(q.t?0x74ffb5:0x5bcbff)
 box(g,0x14242a,0,0,0,.67,.49,.28)
 for(let sign of [-1,1]){
 if(q.t){box(g,col,0,0,.146*sign,.31,.087,.013);box(g,col,0,0,.146*sign,.087,.31,.013)}
 else for(let x of [-.14,0,.14])box(g,col,x,0,.146*sign,.088,.25,.013)
 box(g,col,0,sign*.226,0,.71,.042,.29)
 }
 return combine(g,false)
 })
 this.fx=new Effects(s);this.vm=new T.Scene();this.vcam=new T.PerspectiveCamera(61,1,.01,5)
 let key=new T.DirectionalLight(0xffeed9,3.5);key.position.set(-4,6,-2)
 let rim=new T.DirectionalLight(0xb4dcff,2);rim.position.set(3,2,3)
 this.vm.add(new T.HemisphereLight(0xe4efff,0x9d9181,1.64),key,rim)
 this.guns=[];this.ads=0;this.kick=0;this.t=0;this.motion=new ViewMotion();this.effects=[]
 this.flash=group(this.vm)
 for(let i=0;i<9;i++)oval(this.flash,bright(i%2?0xffa62b:0xfff7ba),0,0,0,.012,.06+rand()*.1,.015).rotation.z=rand()*PI
 }
 loadTerrain(){
 if(this.map===arena)return
 if(this.terrain){
 this.terrain.traverse(o=>{
 if(!o.isMesh)return
 o.geometry.dispose()
 if(o.material.map){o.material.map.dispose();o.material.dispose()}
 })
 this.scene.remove(this.terrain)
 }
 this.terrain=group(this.scene)
 environment(this.terrain,this.renderer.isSoft)
 this.scene.userData.sky=this.terrain.userData.sky
 this.scene.fog.color.setHex([0xb4c6c9,0xe4bb92,0xc3d6ed][arena])
 this.sun.color.setHex([0xffecd0,0xffd49e,0xe3f3ff][arena])
 this.map=arena
 if(this.items)items.forEach((q,j)=>this.items[j].position.set(q.x,.4,q.z))
 this.renderer.shadowMap.needsUpdate=true
 }
 resize(quality){
 const base=this.renderer.isSoft?[.45,.62,.86,.65][quality]:[.72,1,1.4,1][quality],scale=Math.min(devicePixelRatio,base,Math.sqrt([950000,2100000,3500000,1800000][quality]/(innerWidth*innerHeight)))
 this.scale=scale;this.renderer.setPixelRatio(scale);this.renderer.setSize(innerWidth,innerHeight,false)
 for(let c of [this.cam,this.vcam]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 this.sun.castShadow=quality!==0;this.renderer.shadowMap.needsUpdate=true
 }
 reset(){
 this.loadTerrain()
 for(const e of this.effects){this.scene.remove(e.m);e.m.material.dispose()}
 this.effects.length=0
 this.motion=new ViewMotion();this.fx.reset();this.ads=0;this.kick=0;this.t=0;this.frames=0;this.total=0;for(let a of this.actors)a.actor.reset()}
 impact(e){
 for(let j=0;j<3;j++){
 const spark=box(this.scene,bright(0xffad57),e[2],e[3],e[4],.026,.061,.03)
 this.effects.push({m:spark,l:.13,v:new V(rand()-.5,rand(),rand()-.5).multiplyScalar(3)})
 }
 }
 paths(s,p){
 const pool=this.trailPool??=[],mat=this.trailMat??=bright(0xffdf93)
 const up=this.up??=new V(0,1,0),delta=this.delta??=new V()
 let n=0
 for(const [,owner,x,y,z,ex,ey,ez,first] of s.traces||[]){
 const m=pool[n++]??=box(this.scene,mat,0,0,0,.013,1,.013)
 m.visible=true;m.position.set(x,y,z)
 if(first&&owner===p.id){
 m.position.x+=Math.cos(p.a)*.115;m.position.y-=.105;m.position.z+=Math.sin(p.a)*.115
 }
 delta.set(ex,ey,ez).sub(m.position)
 m.position.addScaledVector(delta,.5);m.scale.y=delta.length()
 m.quaternion.setFromUnitVectors(up,delta.normalize())
 }
 for(;n<pool.length;n++)pool[n].visible=false
 }
 draw(s,me,i,dt,opt){
 let r=this.renderer,cam=this.cam,t=this.t+=dt
 if(opt.quality===3&&t>1&&dt<.45){
 this.total+=dt;this.frames++
 if(this.total>1.6){
 let fps=this.frames/this.total,next=clamp(this.scale+(fps<38?-.12:fps>57?.05:0),r.isSoft?.37:.55,Math.min(devicePixelRatio,r.isSoft?.78:1,Math.sqrt(1800000/(innerWidth*innerHeight))))
 if(Math.abs(this.scale-next)>.01){r.setPixelRatio(next);this.scale=next}
 this.total=0;this.frames=0
 }}
 this.effects=this.effects.filter(o=>{
 if(o.v)o.m.position.addScaledVector(o.v,dt)
 if((o.l-=dt)>0)return true
 this.scene.remove(o.m);o.m.material.dispose();return false})
 this.ring.scale.set(s.radius,1,s.radius);this.ring.visible=s.radius<55||Math.hypot(me.x,me.z)>s.radius-8
 this.items.forEach((g,j)=>{g.visible=s.mode!==2&&s.loot[j]<=s.time;g.rotation.y=t*1.65;g.position.y=.43+Math.sin(t*3+j)*.06})
 const coverage=r.isSoft?r.h*.94*cam.projectionMatrix.elements[5]:0
 for(let j=0;j<12;j++){
 const {actor,sh}=this.actors[j]
 actor.draw(s.players[j],me,s,dt,sh,opt.quality,coverage)
 }
 this.paths(s,me)
 this.ads+=((i.ads&&me.gun!==8&&!me.reload?1:0)-this.ads)*(1-Math.exp(-dt*17))
 let ads=this.ads,k=me.gun
 const motion=this.motion
 motion.update(me,dt,t,ads,opt.reduce)
 const {sway,bob,side,landing,air}=motion
 cam.position.set(me.x,eye(me)+motion.y,me.z)
 cam.rotation.set(i.b+motion.pitch,-i.a+motion.yaw,motion.roll,'YXZ')
 cam.fov=opt.fov*(1-ads*(k===5?.75:k===2?.62:k>=6?.22:.34))+motion.run*(opt.reduce?0:2.25);cam.updateProjectionMatrix()
 if(!this.guns[k])this.guns[k]=weapon(k,r.isSoft)
 const gun=this.guns[k]
 if(this.active!==gun){if(this.active)this.vm.remove(this.active);this.vm.add(gun);this.active=gun}
 let toss=Math.sin(PI*clamp((s.time-me.throwAt)/.52,0,1))
 let re=Math.max(toss,Math.sin(PI*me.reload/(guns[k].reload||1))),idle=1-ads
 const sprint=motion.run*idle,duck=me.duck||0
 const lag=(air*.038-landing*.065)*idle*(opt.reduce?.3:1)
 gun.position.set((.198+sway*.025-side*.015-duck*.014)*idle+re*.06-.019*sprint,
 -.172-(.116+Math.sin(t*1.65)*.004)*idle+bob*.017-.095*re+this.kick*.012-.05*sprint+lag,
 -.32-.048*ads+this.kick*.046+.045*re+.023*sprint+Math.abs(sway)*.017)
 gun.rotation.set(.034*idle+this.kick*.046-.35*re+.026*bob-.096*sprint+lag*1.5,
 .134*idle+.22*re+.446*sprint+.052*sway-.018*side*idle,
 -.025*idle+.059*sway+.82*re+.277*sprint-.053*side*idle)
 const draw=1-clamp((s.time-me.drawAt)/.23,0,1),check=idle*Math.sin(PI*clamp((s.time-me.inspectAt)/1.32,0,1))
 gun.position.y-=draw*.22-.057*check
 gun.position.x-=.115*check
 gun.rotation.z+=.61*draw-1.08*check
 gun.rotation.y+=.76*check
 gun.rotation.x+=.22*check-.54*draw
 if(k>=6){
 gun.position.y+=.082+ads*.009;gun.position.z-=.105
 if(k===8){
 const phase=clamp((s.time-me.swingAt)/(me.heavy?.56:.34),0,1),swing=Math.sin(PI*phase)
 gun.rotation.z+=.34;gun.rotation.y+=.48
 gun.rotation.x+=.28
 gun.position.x-=swing*(me.heavy?.16:.39)
 gun.position.z-=swing*(me.heavy?.46:.08)
 gun.position.y+=swing*.136
 gun.rotation.y+=swing*(me.heavy?-.51:.96)
 gun.rotation.z-=swing*.93
 }else gun.rotation.x+=this.kick*.127
 }else if(k===4||k===5){
 const cycle=Math.sin(PI*clamp((s.time-me.shot-.09)/.43,0,1))
 gun.rotation.z+=cycle*(k===4?.12:.38);gun.position.z+=cycle*.074
 }
 // Keep the hip-fire pose in frame on tall phones. ADS stays centered.
 if(k===5||k===2)gun.position.z-=.126*idle
 const narrow=clamp((1.14-cam.aspect)*1.35,0,1)*idle
 gun.position.x-=.117*narrow
 gun.position.z-=.078*narrow
 gun.position.y-=.062*narrow
 this.flash.visible=k!==8&&this.kick>.58
 if(this.flash.visible){this.flash.position.set(0,0,-[.87,.75,.96,.91,.96,1.05,.25,.32][k]).applyEuler(gun.rotation).add(gun.position);this.flash.rotation.z=rand()*PI;this.flash.scale.setScalar(1-ads*.73)}
 this.kick*=Math.exp(-dt*17)
 this.fx.draw(s,cam,dt,r.isSoft,opt.dim)
 r.clear();r.render(this.scene,cam);r.clearDepth();if(me.hp>0)r.render(this.vm,this.vcam);else if(r.isSoft)r.ctx.putImageData(r.image,0,0)
 }
}
