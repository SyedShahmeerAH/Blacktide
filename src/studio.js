import {weapon} from './scene.js'
import * as T from 'three'
import {SoftRenderer} from './software.js'
import {pose,Ragdoll} from './body.js'
import {Operator} from './operator.js'

let stage
function create(){
 const canvas=document.createElement('canvas')
 canvas.className='mannequin'
 canvas.setAttribute('aria-label','3D operator. Drag to rotate.')
 const rifle=weapon(0,true,false);rifle.scale.setScalar(.85)
 const scene=new T.Scene(),model=new Operator(scene,rifle)
 model.model.visible=true;model.model.frustumCulled=false
 const cam=new T.PerspectiveCamera(33,1,.03,12)
 const r=new SoftRenderer(canvas,true)
 return {canvas,scene,model,cam,r}
}
export function inspect(box){
 const {canvas,scene,model,cam,r}=stage??=create()
 const holder=box.querySelector('.turntable'),test=box.querySelector('#fall'),zoom=box.querySelector('#detail')
 holder.append(canvas)
 let yaw=.27,drag=false,prev=0,rag=null,close=false,last=0,dirty=true,stance=0
 const resize=()=>{
 const w=Math.ceil(holder.clientWidth),h=Math.ceil(holder.clientHeight)
 if(!w||!h)return
 r.setSize(w*1.48,h*1.48)
 cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true
 }
 resize()
 const ro=new ResizeObserver(resize);ro.observe(holder)
 const p={a:0,b:0,shot:-1,reload:0,moving:0,ground:true,throwAt:-2,vx:0,vy:0,vz:0,id:1,x:0,y:0,z:48}
 const modes=box.querySelectorAll('[data-stance]')
 modes.forEach((btn,j)=>btn.onclick=()=>{
 reset();stance=j
 modes.forEach((el,k)=>el.setAttribute('aria-pressed',j===k))
 yaw=j===1?1.18:.38
 })
 function reset(){
 rag=null;test.textContent='Test ragdoll';zoom.disabled=false;dirty=true
 }
 test.onclick=()=>{
 if(rag){reset();return}
 close=false;zoom.textContent='Zoom in';zoom.disabled=true
 pose(model.joints,p,0,p.stride,stance===0)
 p.impulse=[1.75*Math.sin(yaw+.5),1.48,2.1*Math.cos(yaw+.5)]
 rag=new Ragdoll(p,model.joints)
 test.textContent='Reset pose';dirty=true
 }
 zoom.onclick=()=>{close=!close;zoom.textContent=close?'Full body':'Zoom in';dirty=true}
 canvas.onpointerdown=e=>{drag=true;prev=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){yaw+=(e.clientX-prev)*.013;prev=e.clientX;dirty=true}}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=false
 function draw(t){
 if(!box.isConnected){ro.disconnect();return}
 requestAnimationFrame(draw)
 if(!dirty&&t-last<33)return
 let dt=Math.min(.055,(t-last)/1000);last=t
 if(rag?.slept&&!dirty)return
 if(!rag&&!drag)yaw+=dt*.085
 if(rag){
 model.gun.visible=false;rag.tick(dt);model.model.position.set(0,0,0)
 }else{
 p.duck=Math.max(0,Math.min(1,(p.duck||0)+(stance===2?1:-1)*dt*5.5))
 p.moving=stance===1?2:0;p.stride=stance===1?t*.0142:0;p.vz=stance===1?-8.1:0
 pose(model.joints,p,t/1000,p.stride,stance===0)
 model.model.position.set(0,0,48)
 model.gun.visible=stance!==0;model.gun.position.copy(model.joints[5]);model.gun.position.y+=.044
 model.gun.rotation.set(stance===1?-.13:0,stance===1?.43:0,stance===1?.18:0)

 }
 const center=rag?model.joints[1].clone().lerp(model.joints[0],.88):model.model.position
 let y=rag?Math.max(.25,center.y):close?1.49-p.duck*.6:.95-.26*p.duck
 let radius=rag?Math.max(3.7,3.96/cam.aspect):close?1.59:stance?Math.max(3.97,4.29/cam.aspect):Math.max(3.68,1.94/cam.aspect)
 const cz=center.z-(stance&&!rag&&!close?.261:0)
 cam.position.set(center.x+radius*Math.sin(yaw),y+(rag?1.72:.09),cz-radius*Math.cos(yaw))
 cam.lookAt(center.x,y,cz)
 model.rag=rag;model.fit(0);r.clear();r.buf.fill(0);r.render(scene,cam)
 r.ctx.putImageData(r.image,0,0)
 dirty=false
 }
 requestAnimationFrame(draw)
}
