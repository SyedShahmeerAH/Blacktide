import {allies} from './arsenal.js'
import {drop,eye} from './motion.js'
import {blocks,clamp,rayBox,limit} from './sim.js'
export const types=['Frag','Flash','Smoke']
export const hotkeys=['G','Q','X']
export const rgb=['#ff813c','#ffe391','#b7d5e2']
export function size(q,t){return 4.7*clamp((t-q.start)*1.45,0,1)*clamp((q.end-t)/1.6,0,1)}
export function obscured(clouds,t,a,b){
 for(let c of clouds){
 let r=size(c,t),dx=b.x-a.x,dz=b.z-a.z,u=clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
 if((a.x+dx*u-c.x)**2+(a.z+dz*u-c.z)**2<(r*.91)**2&&Math.abs((a.y||0)+((b.y||0)-(a.y||0))*u-c.y)<3.8)return true
 }
 return false
}
export function cast(g,p,k){
 if(!p.stock[k]||p.ready>g.time||p.hp<=0||g.time<0)return false
 p.stock[k]--;p.ready=g.time+.88;p.drawAt=p.inspectAt=-9;p.throwAt=g.time;p.safe=0
 const angle=clamp(p.b+.145,-1.25,1.3),speed=17.5,flat=speed*Math.cos(angle)
 const obj={k,id:p.id,x:p.x,y:eye(p)-.1,z:p.z,vx:Math.sin(p.a)*flat+(p.vx||0)*.41,vy:Math.sin(angle)*speed+1.1,vz:-Math.cos(p.a)*flat+(p.vz||0)*.41,at:g.time+[1.85,1.28,1.48][k]}
 g.bombs.push(obj);g.event('cast',p.id,k);return true
}
function flight(q,dt){
 if(q.still)return
 q.vy-=18*dt
 let x=q.x,z=q.z,y=q.y
 q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
 let floor=0
 for(let b of blocks){
 if(q.x<b.x1-.085||q.x>b.x2+.085||q.z<b.z1-.085||q.z>b.z2+.085||q.y>b.h+.085)continue
 if(y>=b.h+.084){floor=b.h;break}
 if(x<=b.x1-.084||x>=b.x2+.084){q.x=x;q.vx*=-.45}
 else {q.z=z;q.vz*=-.45}
 }
 if(Math.abs(q.x)>limit+.75){q.x=x;q.vx*=-.55}
 if(Math.abs(q.z)>limit+.75){q.z=z;q.vz*=-.55}
 if(q.y<floor+.085){
 q.y=floor+.085;q.vy*=-.34;q.vx*=.59;q.vz*=.59
 if(Math.abs(q.vy)<.5&&q.vx*q.vx+q.vz*q.vz<.25)q.still=true
 }
}
export function burst(g,q){
 const t=g.time,owner=g.players[q.id]
 g.event('burst',q.id,q.k,q.x,q.y,q.z)
 if(q.k===2){
 g.clouds.push({x:q.x,y:q.y,z:q.z,start:t,end:t+10});return
 }
 for(let p of g.players){
 if(p.hp<=0||p.safe>t||p!==owner&&owner&&allies(p,owner))continue
 let dx=p.x-q.x,dz=p.z-q.z,dy=(q.k?eye(p):p.y+.98-drop(p)*.66)-q.y,d=Math.hypot(dx,dz,dy)
 if(d>(q.k?15:8.2)||blocks.some(b=>rayBox(q.x,q.y,q.z,dx,dy,dz,b)<.995))continue
 if(q.k===1){
 if(obscured(g.clouds,t,q,p))continue
 const facing=clamp(((dz*Math.cos(p.a)-dx*Math.sin(p.a))*Math.cos(p.b)-dy*Math.sin(p.b))/Math.max(.1,d),0,1)
 const power=(.27+.73*facing)*(1-d/16)
 p.blind=Math.max(p.blind,t+.35+power*2.85)
 g.event('blind',p.id,power,t,p.blind)
 }else{
 const dmg=Math.round(225*(1-d/8.3))
 g.hurt(p,dmg,owner,false,[dx/Math.max(1,d)*5,3.75,dz/Math.max(1,d)*5])
 }
 }
}
export function ordnance(g,dt){
 for(let j=g.clouds.length-1;j>=0;j--)if(g.time>=g.clouds[j].end)g.clouds.splice(j,1)
 for(let j=g.bombs.length-1;j>=0;j--){
 let q=g.bombs[j]
 const vx=q.vx,vy=q.vy,vz=q.vz
 flight(q,dt)
 if((vx*q.vx<0||vz*q.vz<0||vy< -1.6&&q.vy>0)&&g.time>(q.soundAt??-1)){
 q.soundAt=g.time+.09;g.event('bounce',q.id,q.x,q.y,q.z)
 }
 if(g.time>=q.at){g.bombs.splice(j,1);burst(g,q)}
 }
}
