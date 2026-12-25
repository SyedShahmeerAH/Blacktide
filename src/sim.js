import {drive,gait,eye,drop} from './motion.js'
import {cast,ordnance,obscured} from './ordnance.js'
import {guns,equip,gear,purchase,allies} from './arsenal.js'
import {advance,shoot} from './flight.js'
import {prepare,nextPhase} from './rounds.js'
import {objectiveGoal,interaction,shouldUse,dropDevice} from './sabotage.js'
import {layout,maps,halfSize} from './maps.js'
export {guns}
export const modes=['Battle Royale','Free For All','Strike','Sabotage']
export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const names=['Reef','Mako','Cipher','Atlas','Switch','Bishop','Onyx','Hound','Delta','Lancer','Viper']
export const blocks=[],spawns=[],items=[]
export const rayBox=(x,y,z,dx,dy,dz,b)=>{
 let a=(b.x1-x)/(dx||1e-9),c=(b.x2-x)/(dx||1e-9), d=(b.z1-z)/(dz||1e-9),e=(b.z2-z)/(dz||1e-9)
 let start=Math.max(0,Math.min(a,c),Math.min(d,e)),end=Math.min(Math.max(a,c),Math.max(d,e))
 if(end<start)return Infinity
 if(y+start*dy<=b.h)return start
 if(dy>=0)return Infinity
 let f=(b.h-y)/dy
 return f<=end?f:Infinity
}
function clear(a,b,height=1.48){
 const dx=b.x-a.x,dz=b.z-a.z
 for(let o of blocks)if(o.h>=height&&rayBox(a.x,height,a.z,dx,0,dz,o)<1)return false
 return true
}
const solid=(x,z,o,r=.38)=>x>o.x1-r&&x<o.x2+r&&z>o.z1-r&&z<o.z2+r
export function move(p,i,dt){
 const x=p.x,z=p.z
 drive(p,i,dt)
 let dx=p.vx*dt,dz=p.vz*dt
 let bottom=0
 p.x=clamp(p.x+dx,-limit,limit)
 for(const b of blocks)if(solid(p.x,p.z,b)&&p.y<b.h-.19&&Math.abs(p.x-dx-b.x)>=b.w/2+.379)p.x=b.x+Math.sign(p.x-dx-b.x)*(b.w/2+.381)
 p.z=clamp(p.z+dz,-limit,limit)
 for(const b of blocks)if(solid(p.x,p.z,b)){
 if(p.y<b.h-.19&&Math.abs(p.z-dz-b.z)>=b.d/2+.379)p.z=b.z+Math.sign(p.z-dz-b.z)*(b.d/2+.381)
 else if(p.y>=b.h-.19)bottom=Math.max(bottom,b.h)
 }
 p.ground=p.y<=bottom&&p.vy<=0
 if(p.ground){p.y=bottom;p.vy=0}
 gait(p,x,z,dt)
}
let N=53
const nav=[]
export let limit=52
export let arena=-1
export function setArena(id=0){
 if(!Number.isInteger(id)||!maps[id])id=0
 if(arena===id)return
 arena=id
 limit=halfSize(id);N=limit+1;nav.length=N*N
 const map=layout(id)
 blocks.splice(0,blocks.length,...map.blocks)
 spawns.splice(0,spawns.length,...map.spawns)
 items.splice(0,items.length,...map.items)
 for(let f=0;f<N*N;f++){
 let x=f%N*2-limit,z=Math.floor(f/N)*2-limit
 nav[f]=blocks.some(b=>solid(x,z,b,.58))?null:{x,z,f,n:[]}
}
for(let q of nav)if(q)for(let j of [1,-1,N,-N,N+1,N-1,1-N,-1-N]){
 let t=nav[q.f+j]
 if(t&&dist(q,t)<3&&clear(q,t,.5)&&!blocks.some(b=>solid((q.x+t.x)/2,(q.z+t.z)/2,b,.46)))q.n.push(t)
}
}
setArena()
function nearest(p){
 let k=nav[clamp(Math.round((p.z+limit)/2),0,N-1)*N+clamp(Math.round((p.x+limit)/2),0,N-1)]
 if(k)return k
 let d=1e4
 for(let q of nav)if(q){let ds=(q.x-p.x)**2+(q.z-p.z)**2;if(ds<d){d=ds;k=q}}
 return k
}
function path(a,b){
 let start=nearest(a),end=nearest(b),todo=[start],prev=new Map([[start,null]])
 for(let i=0;i<todo.length;i++){
 let q=todo[i]
 if(q===end)break
 for(let n of q.n)if(!prev.has(n)){prev.set(n,q);todo.push(n)}
 }
 let arr=[]
 if(prev.has(end))for(let v=end;v!==start;v=prev.get(v))arr.push(v)
 return arr
}
const rand=n=>(Math.random()-.5)*n
export const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const zone=t=>Math.max(1.8,64-Math.max(0,t-10)*.78)
export function input(i){
 let n=x=>Number.isFinite(x)?clamp(x,-1,1):0
 return {seq:Number.isSafeInteger(i.seq)?i.seq:0,kind:[0,1,2].includes(i.kind)?i.kind:-1,u:n(i.u),v:n(i.v),a:Number.isFinite(i.a)?wrap(i.a):0,b:n(i.b),use:!!i.use,fire:!!i.fire,run:!!i.run,crouch:!!i.crouch,jump:!!i.jump,reload:!!i.reload,ads:!!i.ads}
}
function spawn(p,q,t){
 Object.assign(p,{...q,y:0,vy:0,vx:0,vz:0,duck:0,stride:0,ground:true,a:angle(q,{x:0,z:0}),b:0,hp:100,armor:50,mag:guns[p.gun].mag,heat:0,drawAt:-5,inspectAt:-5,heavy:false,cd:0,reload:0,safe:t+2.4,last:-9,dead:0,moving:0,shot:-2,stock:[2,1,1],ready:-1,throwAt:-5,blind:-5,impulse:null})
 return p
}
export class Game{
 constructor(humans,mode=0,fill=true,mapId=0){
 if(mode===3&&!maps[mapId]?.sites)mapId=3
 if(mode!==3&&maps[mapId]?.sites)mapId=0
 setArena(mapId);this.map=arena;this.starts=spawns.slice();this.traces=[];this.bullets=[];this.scores=[0,0];this.round=0;this.phase='live';this.deadline=0
 this.bombs=[];this.clouds=[];this.mode=mode;this.time=-3;this.done=false;this.radius=mode===3?limit*2:mode?99:64;this.events=[];this.loot=items.map(()=>0);this.brain=[];this.players=[]
 let spots=spawns.slice(),n=fill?12:humans.length,init=Math.floor(Math.random()*12)
 for(let j=0;j<n;j++){
 let h=humans[j],spot=spots[(init+Math.floor(j*12/n))%12]
 if(j===1&&humans.length===2&&fill)spot=spots[(init+6)%12]
 if(j===6&&humans.length===2&&fill)spot=spots[(init+1)%12]
 const gun=h?(guns[h.gun]?.slot===0?h.gun:0):j%6
 const player=spawn({id:j,team:mode>=2?j%2:null,cash:mode===3?1800:mode===2?1200:1700,name:h?h.name:names[j-humans.length],gun,bot:!h,k:0,damage:0,deaths:0},spot,0)
 gear(player,gun,h?.pistol===7?7:6)
 this.players.push(player)
 this.brain.push({next:0,path:[],aim:0,strafe:1})
 }
 if(mode>=2){this.time=0;prepare(this,spawn)}
 }
 action(index,act,value){
 const p=this.players[index]
 if(!p||p.hp<=0||p.gone||this.done||this.phase==='post')return false
 if(act==='drop')return dropDevice(this,p)
 if(p.using)return false
 if(act==='ready'&&this.phase==='buy'){p.checked=true;return true}
 if(act==='buy')return purchase(this,p,value)
 if(act==='slot'&&equip(p,value,this.time)){
 this.event('switch',index,p.gun);return true
 }
 if(act==='inspect'&&!p.reload&&this.time-p.inspectAt>1.2){p.drawAt=-9;p.inspectAt=this.time;return true}
 return false
 }
 event(...e){this.events.push(e)}
 ai(p,dt){
 const b=this.brain[p.id],t=this.time
 if(t<p.blind){b.target=null;b.aim=p.blind+.25;return {u:b.strafe*.24}}
 if(this.device&&shouldUse(this,p))return {use:true}
 if(t>b.next){
 b.next=t+.18+Math.random()*.17
 let target,near=36,closest,nd=1e4
 for(let q of this.players)if(q!==p&&q.hp>0&&!allies(q,p)){
 let d=dist(p,q)
 if(d<nd){nd=d;closest=q}
 if(d<near&&q.safe<t&&!obscured(this.clouds,t,p,q)&&!blocks.some(o=>rayBox(p.x,eye(p),p.z,q.x-p.x,eye(q)-eye(p),q.z-p.z,o)<1)){target=q;near=d}
 }
 if(b.target!==target){b.aim=t+.38+Math.random()*.36;b.target=target}
 if(this.device){
 const goal=objectiveGoal(this,p)
 if(!b.goal||dist(goal,b.goal)>2||t>b.until&&dist(p,b.goal)>1.4){
 b.goal={x:goal.x,z:goal.z}
 b.path=path(p,goal);b.until=t+2.5+Math.random()
 }
 }else if(!b.goal||t>b.until||dist(p,b.goal)<2||Math.hypot(b.goal.x,b.goal.z)>this.radius){
 let r=this.mode===2?80:Math.min(40,this.radius*.69)
 b.goal=nearest(closest&&(nd<27||this.mode===2)&&Math.hypot(closest.x,closest.z)<r?closest:{x:rand(2*r),z:rand(2*r)})
 b.until=t+4+Math.random()*4;b.path=path(p,b.goal)
 }
 if(Math.random()<.14)b.strafe*=-1
 }
 let urgent=Math.hypot(p.x,p.z)>this.radius-4&&this.radius>6
 const d=this.device
 if(d&&b.goal){
 if(d.carrier===p.id&&dist(p,b.goal)<15)urgent=true
 if(d.state==='planted'&&d.attack!==p.team&&d.user<0&&(dist(p,d)<8||this.deadline-t<16))urgent=true
 }
 if(b.target?.hp>0&&!urgent&&!obscured(this.clouds,t,p,b.target)){
 let q=b.target,d=dist(p,q)
 p.a=angle(p,q);p.b=Math.atan2(eye(q)-eye(p)-.43+q.duck*.15,d)
 const utility=this.device?p.id%3:(p.id/2)%3
 if(t>10+p.id*1.4&&t>b.aim&&d>12&&d<22&&p.throwAt<0&&p.stock[utility]&&(this.device||p.id%2===0)){
 p.b=-.18+(d-16)*.024;cast(this,p,utility)
 }
 return {u:b.strafe*.42,v:d>14?.6:d<5?-.3:0,fire:t>b.aim&&t>3,ads:true,reload:p.mag===0}
 }
 while(b.path.length&&dist(p,b.path.at(-1))<.75)b.path.pop()
 let w=b.path.at(-1)||b.goal
 if(!w||this.device&&!b.path.length&&dist(p,w)<.6)return {reload:p.mag===0}
 p.a=angle(p,w);p.b=0
 return {v:.85,run:urgent||!!this.device,reload:p.mag<Math.min(7,guns[p.gun].mag)}
 }
 hurt(p,d,by,head=false,impulse=null,gun=-1){
 if(p.hp<=0||by&&by!==p&&allies(p,by))return
 let shield=Math.min(p.armor,d);p.armor-=shield;d-=shield
 if(by&&by!==p)by.damage+=Math.min(d,p.hp)+shield
 p.hp=Math.max(0,p.hp-d);p.last=this.time
 if(by&&by!==p)this.event('hit',by.id,p.id,head,p.hp<=0,shield>0)
 if(p.hp<=0){
 p.using=false;p.dead=this.time;p.deaths++;if(by&&by!==p){by.k++;by.cash=Math.min(12000,by.cash+(gun===8?1000:gun===1||gun===9||gun===4?500:300))}
 p.impulse=impulse||(by?[Math.sin(by.a)*2.9,head?1.15:.55,-Math.cos(by.a)*2.9]:[.3,0,.42])
 p.rank=this.players.filter(q=>q.hp>0).length+1
 this.event('kill',by?.id??-1,p.id)
 }
 }
 fire(p,i){shoot(this,p,i)}
 step(dt,inputs){
 if(this.done)return
 this.time+=dt;let t=this.time
 if(this.mode>=2&&this.phase!=='live'){nextPhase(this,spawn);return}
 if(!this.mode)this.radius=zone(t)
 for(let p of this.players){
 if(p.hp<=0){
 if(this.mode===1&&!p.gone&&t-p.dead>=3){
 let spot=spawns.reduce((a,b)=>{let f=q=>Math.min(...this.players.filter(l=>l.hp>0).map(l=>dist(l,q)));return f(a)>f(b)?a:b})
 spawn(p,spot,t);gear(p,p.slots[0],p.slots[1]);this.event('spawn',p.id)
 }
 continue
 }
 let i=p.bot?(t>0?this.ai(p,dt):{}):inputs[p.id]||{}
 if(!p.bot){p.a=i.a??p.a;p.b=i.b??p.b;if(i.ads||i.fire)p.drawAt=-9}
 if(t<0)continue
 if(this.device){
 p.using=!!i.use&&(i.received==null||t-i.received<.4)&&!i.jump&&!i.fire&&!i.ads&&!i.reload&&!i.u&&!i.v&&t-p.throwAt>.46&&!!interaction(this,p)
 if(p.using){
 p.vx=p.vz=0;p.moving=0;p.reload=0;p.inspectAt=p.drawAt=-9
 if(i.seq>0)p.lastSeq=i.seq
 continue
 }
 }
 move(p,i,dt)
 if(!p.bot&&i.seq>0&&i.seq!==p.lastSeq){
 p.lastSeq=i.seq
 if([0,1,2].includes(i.kind))cast(this,p,i.kind)
 }
 if(t>95&&!this.mode||Math.hypot(p.x,p.z)>this.radius){
 if(t-(p.gas??-1)>.45){this.hurt(p,t>95?18:8,null);p.gas=t}
 }
 if(p.hp<=0)continue
 if(this.mode<2&&p.hp<100&&t-p.last>6)p.hp=Math.min(100,p.hp+dt*7)
 if(this.mode<2&&(p.hp<100||p.armor<50))for(let j=0;j<items.length;j++){
 let q=items[j]
 if(this.loot[j]>t||(q.t?p.hp>=100:p.armor>=50)||(p.x-q.x)**2+(p.z-q.z)**2>2.4025)continue
 if(q.t)p.hp=100;else p.armor=50
 this.loot[j]=t+23;this.event('item',p.id,q.t)
 }
 let g=guns[p.gun]
 p.cd-=dt;p.heat=Math.max(0,p.heat-dt*.96)
 if(p.reload>0){p.reload-=dt;if(p.reload<=0){p.reload=0;p.mag=g.mag;p.clips[p.slot]=g.mag}}
 else if((i.reload||!p.mag)&&p.mag<g.mag){p.inspectAt=p.drawAt=-9;p.reload=g.reload;this.event('reload',p.id)}
 else if((i.fire||p.gun===8&&i.ads)&&p.cd<=0&&t-p.throwAt>.46)this.fire(p,i)
 }
 if(t<0)return
 advance(this,dt);ordnance(this,dt)
 if(this.mode>=2){nextPhase(this,spawn,dt);return}
 const alive=this.players.filter(p=>p.hp>0)
 if(this.mode?(t>=180||this.players.some(p=>p.k>=10)):alive.length<=1){
 this.done=true;this.winner=(this.mode?this.players.slice().sort((a,b)=>b.k-a.k||b.damage-a.damage):alive)[0]?.id??-1
 }
 }
 status(){return {device:this.device,outcome:this.outcome,mode:this.mode,map:this.map,round:this.round,phase:this.phase,won:this.won,scores:this.scores,deadline:this.deadline,time:this.time,radius:this.radius,done:this.done,winner:this.winner}}
 snap(){
 let s={...this.status(),traces:this.traces,bombs:this.bombs,clouds:this.clouds,time:this.time,radius:this.radius,players:this.players,loot:this.loot,done:this.done,winner:this.winner,events:this.events}
 this.events=[];return s
 }
}
