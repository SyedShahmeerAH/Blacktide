import {guns,allies} from './arsenal.js'
import {blocks,rayBox} from './sim.js'
import {eye,drop} from './motion.js'
const jitter=n=>(Math.random()-.5)*n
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
 let best=dy<0?-b.y/dy:Infinity,hit=null,head=false
 for(const o of blocks){
 if(o.x1>Math.max(b.x,b.x+dx)||o.x2<Math.min(b.x,b.x+dx)||o.z1>Math.max(b.z,b.z+dz)||o.z2<Math.min(b.z,b.z+dz))continue
 const d=rayBox(b.x,b.y,b.z,dx,dy,dz,o)
 if(d<best)best=d
 }
 for(const q of game.players){
 if(q===b.owner||allies(q,b.owner)||q.hp<=0||q.safe>game.time)continue
 const x=b.x-q.x,y=b.y-q.y,z=b.z-q.z,neck=1.55-drop(q)
 const body=cylinder(x,y,z,dx,dy,dz,.304,0,neck)
 const skull=cylinder(x,y,z,dx,dy,dz,.168,neck,neck+.345)
 if(Math.min(body,skull)<best){best=Math.min(body,skull);hit=q;head=skull<body}
 }
 return {t:best,hit,head}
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
 const cone=p.bot?.115:p.ground?((i.ads?.0012:g.spread)+Math.min(1,Math.hypot(p.vx,p.vz)/5.5)*.023+p.heat*.014)*(1-p.duck*.28):.085
 p.heat=Math.min(1,p.heat+.18)
 game.event('shot',p.id,p.gun)
 for(let n=0;n<g.pellets;n++){
 const spread=g.pellets>1?Math.max(cone,g.spread):cone
 const a=p.a+jitter(spread),pitch=p.b+jitter(spread),speed=g.speed*Math.cos(pitch)
 game.bullets.push({owner:p,gun:p.gun,x:p.x,y:eye(p),z:p.z,vx:speed*Math.sin(a),vy:g.speed*Math.sin(pitch),vz:-speed*Math.cos(a),dist:0,trail:n<3})
 }
}
const round=v=>Math.round(v*100)/100
export function advance(game,dt){
 const list=game.bullets,traces=game.traces
 while(traces.length&&game.time-traces[0][0]>.048)traces.shift()
 for(let n=list.length-1;n>=0;n--){
 const b=list[n],g=guns[b.gun],dx=b.vx*dt,dy=(b.vy-4.9*dt)*dt,dz=b.vz*dt
 const {t,hit,head}=contact(game,b,dx,dy,dz),k=Math.min(1,t)
 const x=b.x,y=b.y,z=b.z
 b.x+=dx*k;b.y+=dy*k;b.z+=dz*k;b.vy-=9.8*dt;b.dist+=g.speed*k*dt
 if(b.trail&&traces.length<64)traces.push([round(game.time),b.owner.id,round(x),round(y),round(z),round(b.x),round(b.y),round(b.z),b.dist<g.speed*dt+.01?1:0])
 if(t<=1){
 if(hit){
 const scale=Math.max(.58,1-Math.max(0,b.dist-g.range)*.008)
 game.hurt(hit,Math.round(g.dmg*scale*(head?1.92:1)*(b.owner.bot?(hit.bot?.26:.43):1)),b.owner,head,null,b.gun)
 }else if(b.trail)game.event('impact',b.owner.id,b.x,b.y,b.z)
 }
 if(t<=1||b.dist>135||Math.abs(b.x)>54||Math.abs(b.z)>54)list.splice(n,1)
 }
}
