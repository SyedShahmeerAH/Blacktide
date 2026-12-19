import {handling} from './handling.js'
import {Vector3 as V} from 'three'
import {blocks,clamp} from './sim.js'
export const skeleton=()=>Array.from({length:15},()=>new V())
// Pelvis, collar, crown, paired shoulder/elbow/hand chains and hip/knee/ankle chains.
// The same joints drive animation and constrained Verlet simulation.
// Analytic leg IK. The stance foot travels backwards as the pelvis advances.
// The recovery foot folds at the knee before the next heel strike.
export function pose(v,p,t,phase=p.stride||0,display=false){
 const draw=p.drawAt!=null&&t-p.drawAt<.8?handling(p.gun,t-p.drawAt):null
 const crouch=p.duck||0,run=p.moving===2?1:0,walk=p.moving&&p.ground?1:0
 const vx=p.vx||0,vz=p.vz||0,speed=Math.hypot(vx,vz),weight=walk*(speed?clamp(speed/3.3,.3,1):1)
 const side=speed?(vx*Math.cos(p.a)+vz*Math.sin(p.a))/speed:0
 const forward=speed?(vx*Math.sin(p.a)-vz*Math.cos(p.a))/speed:1
 const swing=Math.cos(phase)*weight
 const bob=(.5+.5*Math.sin(phase*2))*(.047+.033*run)*weight+Math.sin(2.6*t)*.004
 const lean=.044+run*.129+.22*crouch+.035*weight,hip=.99-bob-.509*crouch,c=1.535-bob-.601*crouch
 const sway=.027*swing,offset=.139*crouch
 v[0].set(sway,hip,offset)
 v[1].set(.01*swing+.062*side*weight,c,offset-lean)
 v[2].set(.024+.035*side*weight,c+.327,offset-lean-.032-.064*p.b)
 const raise=clamp(p.b*.64,-.48,.5),recoil=clamp(1-(t-p.shot)*8,0,1)*.038
 for(let i=0;i<2;i++){
 let s=i?-1:1,j=3+i*3,k=j+6
 const chest=offset-lean,twist=s*swing*.057,dip=run*(.12+.043*Math.sin(2*phase-.4))
 v[j].set(v[1].x+s*.192,c-.084-.014*s*swing,chest+s*.06+twist)
 v[j+1].set(s*(i?.22:.314)+sway,c-.29+raise*.25-dip*.5,chest-(i?.255:.10)+twist)
 let reload=p.reload?.13:0
 v[j+2].set((i?.012:.091)+sway-(i?.17:.055)*run,c-(i?.185:.17)+raise*(i?.83:.47)-reload-dip,chest-(i?.51:.264)+recoil+reload+.047*run)
 if(p.slot===1)v[j+2].set(.065+s*.036+sway,c-.165+raise*.73-reload-dip,chest-.438+recoil+reload)
 if(p.slot===2){
 const sweep=Math.sin(Math.PI*clamp((t-p.swingAt)/(p.heavy?.56:.34),0,1))
 if(!i){v[j+2].set(.214-sweep*(p.heavy?.12:.335),c-.26+sweep*.18+raise*.43,chest-.36-sweep*(p.heavy?.25:.085))
 v[j+1].z-=sweep*.16}
 else v[j+2].set(-.22,c-.32,chest-.3)
 }
 if(draw&&!display){
 const wrist=v[j+2]
 wrist.y+=draw.y-draw.rise*.17
 wrist.x+=draw.x*.64
 if(i&&p.slot!==2){
 wrist.z+=draw.support*(p.slot===0?.15:.05)
 wrist.y-=draw.pull*.6+.082*draw.support
 }
 v[j+1].y+=draw.y*.6
 }
 if(display){
 v[j+1].set(s*.293,1.188,-.085)
 v[j+2].set(s*.387,.87,-.171)
 }else if(!i&&t-p.throwAt<.49){
 const u=Math.sin((t-p.throwAt)*6.41)
 v[j+1].set(.289,c-.16+u*.20,chest-.206)
 v[j+2].set(.17,c-.145+u*.39,chest-.324-u*.21)
 }
 const cycle=(phase/(2*Math.PI)+i*.5)%1,contact=.415-.105*run+.12*crouch
 const planted=cycle<contact,part=planted?cycle/contact:(cycle-contact)/(1-contact)
 const arc=planted?0:Math.sin(part*Math.PI)
 const reach=weight*(.436+.059*run-.213*crouch)
 const step=(planted?1-2*part:-Math.cos(part*Math.PI)-.3*Math.sin(part*2*Math.PI))*reach
 const lift=arc*(.182+.163*run-.097*crouch)*(1+.32*Math.cos(part*Math.PI))*weight
 const h=v[k].set(.112*s+sway,hip-.008,offset+.025*s-.043*s*swing)
 const ankle=v[k+2].set((.184-.046*weight+.055*crouch)*s+step*side,.207+lift,.101*s*(1-weight)-step*forward)
 if(!p.ground){ankle.z+=i?.26:-.14;ankle.y+=i?.235:.12}
 const dx=ankle.x-h.x,dy=ankle.y-h.y,dz=ankle.z-h.z
 const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||.01
 // Project a forward-outward pole vector onto the knee bend plane.
 const bx=s*(.16+.35*crouch),dot=(dx*bx-dz)/(len*len)
 const x=bx-dx*dot,y=-dy*dot,z=-1-dz*dot
 const bend=Math.sqrt(Math.max(.003,.408*.408-len*len*.25)/(x*x+y*y+z*z||1))
 v[k+1].set(h.x+.52*dx+bend*x,h.y+.52*dy+bend*y,h.z+.52*dz+bend*z)
 }
 return v
}
const radii=[.161,.169,.14,.101,.078,.068,.101,.078,.068,.112,.09,.078,.112,.09,.078]
const temp=new V()
export class Ragdoll{
 constructor(p,joints){
 this.joints=joints;this.time=0;this.acc=0;this.slept=false
 const x=p.x,z=p.z,s=Math.sin(p.a),c=Math.cos(p.a),kick=p.impulse||[.1,0,1]
 this.prev=[];this.links=[]
 this.near=blocks.filter(b=>Math.abs(x-b.x)<b.w*.5+7&&Math.abs(z-b.z)<b.d*.5+7)
 joints.forEach((q,i)=>{
 let a=q.x*c-q.z*s+x,b=q.z*c+q.x*s+z
 q.set(a,q.y+p.y,b)
 const power=i<3?1.24:i<9?.88:.17
 this.prev.push(new V(a-(kick[0]*power+Math.sin(i*7+p.id)*.62)/60,q.y-(kick[1]*power+.27*Math.cos(i)+p.vy*.22)/60,b-(kick[2]*power+Math.cos(i*3+p.id)*.61)/60))
 })
 const link=(i,j,min=1,max=min)=>{let len=joints[i].distanceTo(joints[j]);this.links.push([i,j,len*min,len*max])}
 // Brace the rib cage, pelvis and upper spine. Bend limits allow elbows and knees to fold.
 for(let [i,j] of [[0,1],[1,2],[1,3],[1,6],[3,6],[0,3],[0,6],[9,12],[9,0],[12,0],[9,3],[12,6],[9,6],[12,3],[9,1],[12,1]])link(i,j)
 for(let i of [3,6,9,12]){
 link(i,i+1);link(i+1,i+2);link(i,i+2,i<9?.36:.62,i<9?1.18:1.01)
 }
 link(0,2,.88,1.01);link(2,3,.82,1.15);link(2,6,.82,1.15);link(10,13,.55,3.6)
 }
 tick(dt){
 if(this.slept)return
 this.acc+=Math.min(.1,dt)
 while(this.acc>=1/60){this.step();this.acc-=1/60}
 if(this.time>2.25)this.slept=true
 }
 step(){
 this.time+=1/60
 const points=this.joints
 for(let j=0;j<15;j++){
 let a=points[j],b=this.prev[j]
 temp.subVectors(a,b).multiplyScalar(.986);b.copy(a);a.add(temp);a.y-=14/3600
 }
 for(let pass=0;pass<5;pass++){
 for(let [i,j,min,max] of this.links){
 const a=points[i],b=points[j],d=temp.subVectors(a,b).length()||.00001
 if(d>=min&&d<=max)continue
 temp.multiplyScalar((1-clamp(d,min,max)/d)*.5)
 a.sub(temp);b.add(temp)
 }
 for(let i=0;i<15;i++){
 let q=points[i],r=radii[i],prev=this.prev[i],floor=r
 for(let b of this.near){
 let dx=b.w*.5+r-Math.abs(q.x-b.x),dz=b.d*.5+r-Math.abs(q.z-b.z),dy=b.h+r-q.y
 if(dx<=0||dz<=0||dy<=0)continue
 if(dy<Math.min(dx,dz))floor=b.h+r
 else if(dx<dz){q.x+=q.x<b.x?-dx:dx;prev.x=q.x}
 else{q.z+=q.z<b.z?-dz:dz;prev.z=q.z}
 }
 if(q.y<floor){q.y=prev.y=floor;prev.x+=(q.x-prev.x)*.38;prev.z+=(q.z-prev.z)*.38}
 q.x=clamp(q.x,-52,52);q.z=clamp(q.z,-52,52)
 }
 }
 }
}
