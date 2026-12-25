import {outlet} from './muzzle.js'
import {guns,allies} from './arsenal.js'
import {blocks,rayBox,limit} from './sim.js'
import {eye,drop} from './motion.js'
import {pattern} from './spread.js'
// Intersect the swept segment with a capped vertical cylinder. Time is normalized
// to the current simulation step so a high speed round cannot skip a thin target.
function cylinder(x,y,z,dx,dy,dz,r,low,high){
 const a=dx*dx+dz*dz,b=x*dx+z*dz,disc=b*b-a*(x*x+z*z-r*r)
 if(disc<0||a<1e-12)return Infinity
 const root=Math.sqrt(disc),enter=(-b-root)/a,exit=(-b+root)/a
 const t0=(low-y)/(dy||1e-12),t1=(high-y)/(dy||1e-12)
 const first=Math.max(0,enter,Math.min(t0,t1))
 return first<=Math.min(exit,Math.max(t0,t1))?first:Infinity
}
function contact(game,b,dx,dy,dz){
 let best=dy<0?-b.y/dy:Infinity,hit=null,head=false,surface=null
 const x1=Math.min(b.x,b.x+dx),x2=Math.max(b.x,b.x+dx),z1=Math.min(b.z,b.z+dz),z2=Math.max(b.z,b.z+dz)
 for(const o of blocks){
 if(o.x1>x2||o.x2<x1||o.z1>z2||o.z2<z1||o.h<Math.min(b.y,b.y+dy))continue
 const d=rayBox(b.x,b.y,b.z,dx,dy,dz,o)
 if(d<best){best=d;surface=o}
 }
 for(const q of game.players){
 if(q.x<x1-.31||q.x>x2+.31||q.z<z1-.31||q.z>z2+.31||q===b.owner||allies(q,b.owner)||q.hp<=0||q.safe>game.time)continue
 const x=b.x-q.x,y=b.y-q.y,z=b.z-q.z,neck=1.55-drop(q)
 const body=cylinder(x,y,z,dx,dy,dz,.304,0,neck)
 const skull=cylinder(x,y,z,dx,dy,dz,.168,neck,neck+.345)
 if(Math.min(body,skull)<best){best=Math.min(body,skull);hit=q;head=skull<body}
 }
 return {t:best,hit,head,surface}
}
export function shoot(game,p,i){
 const g=guns[p.gun]
 p.shot=game.time;p.drawAt=-9;p.safe=0;p.inspectAt=-9
 if(p.gun===8){
 const heavy=!!i.ads
 p.swingAt=game.time;p.heavy=heavy;p.cd=heavy?.77:.37
 const range=heavy?2.05:1.73
 let nearest=Infinity,enemy=null
 for(const yaw of heavy?[0,-.087,.087]:[0,-.23,.23,-.43,.43]){
 const a=p.a+yaw,c=Math.cos(p.b)*range
 const b={owner:p,x:p.x,y:eye(p)-.17,z:p.z}
 const r=contact(game,b,Math.sin(a)*c,Math.sin(p.b)*range,-Math.cos(a)*c)
 if(r.hit&&r.t<=1&&r.t<nearest){enemy=r.hit;nearest=r.t}
 }
 game.event('slash',p.id,heavy,!!enemy)
 if(enemy)game.hurt(enemy,heavy?89:45,p,false,null,8)
 return
 }
 p.cd=(p.bot?g.rate*1.65:g.rate)+Math.max(-.015,p.cd)
 p.mag--;p.clips[p.slot]=p.mag
 // The reticle selects a convergence point only. Sweep the whole reach
 // of the gun first so that a barrel against a wall cannot fire through it.
 const {right,up,forward}=outlet(p.gun,!!i.ads,p.duck)
 const sa=Math.sin(p.a),ca=Math.cos(p.a),sb=Math.sin(p.b),cb=Math.cos(p.b)
 const fx=sa*cb,fy=sb,fz=-ca*cb
 const sight={x:p.x,y:eye(p),z:p.z,owner:p}
 const start={x:p.x-sa*sb*up,y:sight.y+cb*up,z:p.z+ca*sb*up,owner:p}
 const dx=fx*forward+ca*right,dy=fy*forward,dz=fz*forward+sa*right
 const obstruction=contact(game,start,dx,dy,dz)
 const blocked=obstruction.t<=1
 game.event('shot',p.id,p.gun,blocked)
 const reach=blocked?Math.max(0,obstruction.t-.0001):1
 const x=start.x+dx*reach,y=start.y+dy*reach,z=start.z+dz*reach
 const sightline=limit+4
 const d=blocked?sightline:Math.max(forward+.25,Math.min(1,contact(game,sight,fx*sightline,fy*sightline,fz*sightline).t)*sightline)
 const ax=sight.x+fx*d-x,ay=sight.y+fy*d-y,az=sight.z+fz*d-z
 const axis={a:Math.atan2(ax,-az),b:Math.atan2(ay,Math.hypot(ax,az))}
 pattern(p,i.ads,(vx,vy,vz,n)=>{
 const b={owner:p,gun:p.gun,x,y,z,vx,vy,vz,dist:0,trail:n<3||n===7,trace:null}
 if(blocked){
 b.x=start.x+dx*obstruction.t;b.y=start.y+dy*obstruction.t;b.z=start.z+dz*obstruction.t
 resolve(game,b,obstruction)
 }else game.bullets.push(b)
 },Math.random,axis)
 p.heat=Math.min(1,p.heat+(g.rate>.15?.32:.22))
}
function strike(game,b,o){
 let axis=2
 if(o&&Math.abs(o.h-b.y)>.0001){
 if(Math.min(Math.abs(b.x-o.x1),Math.abs(b.x-o.x2))<.0001)axis=b.vx>0?-1:1
 else axis=b.vz>0?-3:3
 }
 const kind=!o?0:o.type==='box'?1:o.type==='crate'?2:3
 game.event('impact',b.owner.id,b.x,b.y,b.z,axis,kind)
}
const round=v=>Math.round(v*100)/100
export function advance(game,dt){
 const list=game.bullets,traces=game.traces
 // A single sliding window per round replaces the chain of prior segments.
 let count=0
 for(let j=0;j<traces.length;j++){
 const t=traces[j]
 if(game.time-t[0]<.065)traces[count++]=t
 }
 traces.length=count
 for(let n=list.length-1;n>=0;n--){
 const b=list[n],g=guns[b.gun],dx=b.vx*dt,dy=(b.vy-4.9*dt)*dt,dz=b.vz*dt
 const {t,hit,head,surface}=contact(game,b,dx,dy,dz),k=Math.min(1,t)
 const x=b.x,y=b.y,z=b.z
 b.x+=dx*k;b.y+=dy*k;b.z+=dz*k;b.vy-=9.8*dt;b.dist+=g.speed*k*dt
 const ended=t<=1||b.dist>limit*3||Math.abs(b.x)>limit+2||Math.abs(b.z)>limit+2
 if(b.trail&&(b.trace||traces.length<48)){
 if(!b.trace)traces.push(b.trace=[0,b.owner.id,0,0,0,0,0,0,0,b.gun,0,0,0])
 const a=b.trace
 a[0]=game.time;a[2]=round(x);a[3]=round(y);a[4]=round(z)
 a[5]=round(b.x);a[6]=round(b.y);a[7]=round(b.z)
 a[8]=b.dist<=g.speed*dt+.001?1:0;a[10]=round(b.dist);a[11]=+ended;a[12]=k*dt
 }
 if(t<=1)resolve(game,b,{hit,head,surface})
 if(ended)list.splice(n,1)
 }
}
function resolve(game,b,{hit,head,surface}){
 const g=guns[b.gun]
 if(hit){
 if(hit.hp<=0)return
 const scale=Math.max(.58,1-Math.max(0,b.dist-g.range)*.008)
 game.hurt(hit,Math.round(g.dmg*scale*(head?1.92:1)*(b.owner.bot?(hit.bot?.26:.43):1)),b.owner,head,null,b.gun)
 }else strike(game,b,surface)
 }
