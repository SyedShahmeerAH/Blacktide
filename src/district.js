import * as T from 'three'
import {paint} from './paint.js'
import {courtyardTile} from './materials.js'

// Reuse each finish across the district so details merge into static batches.
export function fittings(id,soft,{group,box,beam,side,tube,tex,bright}){
 const plaster=id===1,metal=0x303635
 const shutters=plaster?tex(courtyardTile(2)):null
 const cloth=plaster?tex(courtyardTile(3)):null
 const bulb=bright(id===2?0xc7edff:0xffda97)
 const glass=bright(0xfff4d2)
 const signal=bright(0xff5724)
 const halo=id===0?new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,g=>{
 const l=g.createRadialGradient(64,64,1,64,64,63)
 l.addColorStop(0,'#fff6cbcc');l.addColorStop(.13,'#ffba6856');l.addColorStop(.45,'#fa9d3b24');l.addColorStop(1,'#e9792500')
 g.fillStyle=l;g.fillRect(0,0,128,128)
 })}):null
 const ivy=plaster?new T.MeshLambertMaterial({transparent:soft,alphaTest:soft?0:.39,map:paint(256,512,g=>{
 let n=412
 const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
 const green=['#657049','#3a4831','#636231','#4c5831','#26362a','#748243','#485736']
 for(let j=0;j<23;j++){
 const x=12+rng()*230,len=95+rng()*400
 for(let i=0;i<len;i+=3){
 const a=x+Math.cos(i*.043+j)*8+18*(rng()-.5)
 g.fillStyle=green[Math.floor(rng()*green.length)]
 g.beginPath();g.ellipse(a,i,2+rng()*5,5+rng()*7,rng()*3,0,Math.PI*2);g.fill()
 if(rng()<.047){g.fillStyle='#a23131';g.fillRect(a,i,6,5)}
 }
 }
 })}):null
 function window(parent,x,y,w,h,planter){
 box(parent,0x453425,x,y,.037,w+.17,h+.14,.073)
 side(parent,shutters,x,y,.082,w,h)
 box(parent,0xb29a79,x,y-h/2-.07,.106,w+.38,.15,.28)
 if(planter){
 box(parent,0x84462d,x,y-h/2+.083,.18,w*.81,.23,.24)
 box(parent,0xb46744,x,y-h/2+.18,.18,w*.85,.069,.26)
 side(parent,ivy,x,y-h/2-.36,.32,w*.95,1.33)
 }
 }
 function stall(parent,x,y,w){
 // Hinged supports, a sloping canvas canopy and a short hanging valance.
 const drop=.43,reach=1.18
 for(let s of [-1,1])beam(parent,metal,[x+s*w*.45,y-.78,0],[x+s*w*.45,y-drop,reach],.039)
 const canopy=side(parent,cloth,x,y-drop/2,reach/2,w,Math.hypot(reach,drop))
 canopy.rotation.x=-Math.atan2(reach,drop)
 side(parent,cloth,x,y-drop-.111,reach,w,.225)
 box(parent,0x714931,x,y-drop,reach,w+.094,.058,.061)
 }
 function install(g,w,d,h,k,variant){
 for(let i=0;i<4;i++){
 const end=i%2===1,s=i<2?1:-1,width=end?d:w
 const face=group(g,end?s*(w/2+.014):0,0,end?0:s*(d/2+.014))
 face.rotation.y=i*Math.PI/2
 if(plaster){
 if(!end&&k%2===0)continue
 const count=Math.max(1,Math.floor(width/3.4)),tall=h>4.9
 const y=tall?h*.714:h*.55
 for(let j=0;j<count;j++){
 const x=(j+.5-count/2)*width/count
 window(face,x,y,Math.min(1.46,width/count*.51),tall?1.49:1.24,(variant+j+i)%4===0)
 }
 if(tall){
 if((variant+i)%3===0||i===0&&k===1){
 const x=width*.11
 box(face,0x48382e,x,1.21,.044,1.66,2.42,.093)
 side(face,shutters,x,1.18,.094,1.45,2.36)
 stall(face,x,3.06,Math.min(width*.69,4.2))
 }else if(variant%2===0){
 box(face,0xab8863,0,.28,.045,width,.56,.08)
 box(face,0xd1ae81,0,.59,.065,width,.066,.15)
 }
 }
 if(variant%3===1&&width>5)side(face,ivy,-width*.39,h-1.89,.125,1.14,3.62)
 }else{
 if(end)continue
 const x=k%2?0:w*.09
 const y=h*.58+.16
 box(face,metal,x,y,.24,1.61,.25,.38)
 box(face,bulb,x,y-.04,.44,1.29,.126,.043)
 if(halo)side(face,halo,x,y-.18,.475,4.9,4.4)
 if(id===2||k%2){
 const a=width*.357
 tube(face,metal,a,h*.5,.09,.064,h)
 for(const t of [.16,.66,.9])box(face,0x7c8183,a,t*h,.088,.176,.09,.17)
 }
 }
 }
 if(!plaster){
 if(variant%3===0){
 for(const x of [-w*.41,0,w*.41])box(g,metal,x,h+.46,d*.45,.064,.98,.064)
 for(const y of [.49,.92])box(g,metal,0,h+y,d*.45,w*.83,.054,.054)
 }
 tube(g,metal,-2,h+1.9,.5,.052,3.8)
 tube(g,signal,-2,h+3.8,.5,.085,.18)
 }
 }
 // Both suspension points sit on a parapet or on a dedicated mast.
 function cable(g,from,to,sag,fixtures,kind){
 const path=t=>from.map((v,i)=>v+(to[i]-v)*t-(i===1?4*sag*t*(1-t):0))
 const count=soft?8:16
 for(let j=1;j<=count;j++)beam(g,metal,path((j-1)/count),path(j/count),.027)
 for(let i=1;i<=fixtures;i++){
 const [x,y,z]=path(i/(fixtures+1))
 if(kind==='flags'){
 const flag=side(g,cloth,x,y-.29,z,.45,.57)
 flag.rotation.y=-Math.atan2(to[2]-from[2],to[0]-from[0])
 flag.rotation.z=.08*Math.cos(i)
 }else{
 box(g,metal,x,y-.085,z,.036,.17,.036)
 tube(g,metal,x,y-.21,z,.176,.098)
 box(g,glass,x,y-.29,z,.127,.113,.13)
 }
 }
 }
 function street(g,turn){
 if(plaster){
 cable(g,[-3.08,5.97,32],[3.07,5.07,38.1],1.13,5,'lights')
 cable(g,[-6.22,3.43,42],[3.05,5.02,42],.69,4,'lights')
 if(turn%2===0)cable(g,[12.1,5.17,36.6],[18.08,5.17,27.8],.82,5,'flags')
 }else if(id===0){
 cable(g,[15.12,6.22,32.8],[40.13,5.25,37],1.03,4,'lights')
 cable(g,[15.12,6.22,32.8],[40.13,5.25,37],.64,0)
 cable(g,[-34,11.54,-53],[-6,11.54,-53],1.91,0)
 cable(g,[-6,11.54,-53],[22,11.54,-53],1.82,0)
 }else{
 cable(g,[-5.57,4.16,30.1],[13.12,3.85,42],.72,0)
 }
 }
 return {install,street}
}
