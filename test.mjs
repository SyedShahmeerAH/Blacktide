import {advance} from './src/flight.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Game,move,rayBox,blocks,spawns,dist,zone,input} from './src/sim.js'
import {Room} from './src/net.js'
import {Hub} from './lan/hub.js'
import {EventEmitter} from 'node:events'
const humans=[{name:'Alpha',gun:0},{name:'Beta',gun:1}]
test('spawn safety and all roster sizes',()=>{
 for(let n=1;n<=12;n++)for(let f of [true,false]){
 const g=new Game(Array(n).fill(humans[0]),0,f)
 assert.equal(new Set(g.players.map(p=>p.x+' '+p.z)).size,f?12:n)
 for(let s of spawns)assert(!blocks.some(o=>Math.abs(o.x-s.x)<o.w/2+.38&&Math.abs(o.z-s.z)<o.d/2+.38))
 }
})
test('collision, blocked fire, headshots, reload, and respawn',()=>{
 let g=new Game(humans,1,false),[p,q]=g.players
 g.time=4
 Object.assign(p,{x:11,z:49,a:0,b:0})
 Object.assign(q,{x:11,z:41})
 for(let j=0;j<60;j++)g.step(1/60,[{a:0,b:0,fire:true,ads:true,v:1}])
 assert.equal(q.armor,50);assert(p.z>=46.87);assert(p.mag<30)
 for(let j=0;j<125;j++)g.step(1/60,[{reload:true}])
 assert.equal(p.mag,30)
 Object.assign(p,{x:0,z:49})
 Object.assign(q,{x:0,z:44})
 for(let j=0;j<38;j++)g.step(1/60,[{a:0,b:0,fire:true,ads:true}])
 assert.equal(p.k,1);assert.equal(q.hp,0)
 for(let j=0;j<188;j++)g.step(1/60,[])
 assert.equal(q.hp,100)
 assert.equal(input({v:10,u:NaN}).v,1)
})
test('zone, bot simulation, and both end states',()=>{
 assert(zone(5)>zone(40)&&zone(40)>zone(90))
 for(let mode of [0,1]){
 let g=new Game(humans,mode,true)
 for(let i=0;!g.done&&i<12000;i++){
 g.step(1/60,[])
 if(!(i%3))assert(JSON.stringify(g.snap()).length<16000)
 }
 assert(g.done);assert(g.players.some(p=>p.k>0))
 assert(g.players.every(p=>Number.isFinite(p.x+p.z+p.hp+p.y)))
 }
})
test('LAN room protocol carries host frames, guest inputs, and disconnects',async()=>{
 const hub=new Hub(),next=()=>new Promise(r=>setImmediate(r))
 globalThis.document={documentElement:{hasAttribute:()=>true}}
 globalThis.location={host:'lan.local'}
 globalThis.WebSocket=class{
 constructor(url){
 const socket=this.socket=new EventEmitter()
 this.readyState=socket.readyState=1;this.bufferedAmount=socket.bufferedAmount=0
 socket.send=data=>queueMicrotask(()=>this.onmessage({data}))
 socket.close=()=>this.close()
 queueMicrotask(()=>hub.open(socket,...url.split('/').slice(-3)))
 }
 send(data){queueMicrotask(()=>this.socket.emit('message',Buffer.from(data)))}
 close(){this.readyState=this.socket.readyState=3;this.socket.emit('close');this.onclose()}
 }
 let a=[],b=[]
 const host=new Room('',humans[0],()=>host.broadcast({type:'lobby',players:humans}),e=>a.push(e),assert.fail)
 await next()
 const guest=new Room(host.code,humans[1],()=>{},e=>b.push(e),assert.fail)
 await next()
 assert.equal(host.members.size,1);assert.deepEqual(guest.lobby.players,humans)
 let g=new Game(humans,0,false)
 host.started=true;host.broadcast({type:'start',id:1,s:g.snap()})
 await next()
 guest.send({type:'input',i:{v:1,crouch:true}})
 await next()
 assert.equal(a[0].i.v,1);assert(a[0].i.crouch)
 g.time=1;for(let k=0;k<4;k++)g.step(1/60,[{},a[0].i]);host.broadcast({type:'frame',s:g.snap()})
 await next();assert.equal(b.length,2);assert(b[1].s.players[1].duck>.25);assert(dist(b[1].s.players[1],b[0].s.players[1])>.05)
 guest.send({type:'action',act:'slot',value:2});await next()
 assert.deepEqual(a.at(-1),{type:'action',act:'slot',value:2})
 guest.close();await next();assert.equal(host.members.size,0);host.close()
 assert.equal(hub.rooms.size,0)
})
import {burst,cast,obscured,size} from './src/ordnance.js'
import {pose,skeleton,Ragdoll} from './src/body.js'
function duel(){
 const g=new Game(humans,0,false)
 g.time=5
 const [a,b]=g.players
 Object.assign(a,{x:0,z:49,a:0,b:0});Object.assign(b,{x:0,z:45,a:Math.PI,b:0})
 return [g,a,b]
}
test('grenade stock, single-use input, match snapshots, and timed detonation',()=>{
 const [g,a,b]=duel(),i=input({kind:0,seq:1,a:0,b:0})
 for(let n=0;n<75;n++)g.step(1/60,[i])
 assert.equal(g.bombs.length,1);assert.equal(a.stock[0],1)
 let shot=JSON.parse(JSON.stringify(g.snap()))
 assert.equal(shot.bombs[0].k,0)
 for(let n=0;n<42;n++)g.step(1/60,[i])
 assert.equal(g.bombs.length,0);assert.equal(a.stock[0],1);assert(g.events.some(e=>e[0]==='burst'))
 assert.equal(input({kind:-4}).kind,-1)
})
test('frag respects solid cover, awards an elimination and applies an impulse',()=>{
 let [g,a,b]=duel()
 Object.assign(b,{x:11,z:43})
 burst(g,{x:11,y:.1,z:47,k:0,id:0})
 assert.equal(b.armor,50);assert.equal(b.hp,100)
 burst(g,{x:10,y:.1,z:42,k:0,id:0})
 assert.equal(b.hp,0);assert.equal(a.k,1);assert(b.impulse[1]>1)
 burst(g,{x:0,y:.1,z:49,k:0,id:0})
 assert.equal(a.k,1)
})
test('flash attenuates when facing away, is occluded, denies bot attacks, and ends',()=>{
 const [g,a,b]=duel()
 let q={x:0,y:.1,z:47,k:1,id:0}
 b.a=0;burst(g,q)
 assert(a.blind>b.blind);assert(!g.ai(a,.016).fire)
 Object.assign(b,{x:11,z:43,blind:0})
 burst(g,{...q,x:11})
 assert.equal(b.blind,0)
 for(let j=0;j<211;j++)g.step(1/60,[])
 assert(g.time>a.blind)
})
test('smoke is shared, blocks vision but allows gunfire, then dissipates',()=>{
 let [g,a,b]=duel()
 b.z=37
 burst(g,{x:0,y:.1,z:43,k:2,id:0})
 g.time+=1
 assert(obscured(g.clouds,g.time,a,b))
 assert.equal(g.snap().clouds.length,1)
 g.ai(a,.016);assert(!g.brain[0].target)
 a.a=0;a.b=0;g.fire(a,{ads:true});advance(g,.06);assert(b.armor<50)
 for(let j=0;j<611;j++)g.step(1/60,[])
 assert.equal(g.clouds.length,0);assert(!obscured(g.clouds,g.time,a,b))
})
test('ragdolls settle without breaking torso constraints or sinking through the floor',()=>{
 for(let a of [0,1.3,-2]){
 let p={...duel()[1],a,impulse:[1.6,2,3]},points=pose(skeleton(),p,1,.31)
 const rag=new Ragdoll(p,points),length=points[1].distanceTo(points[0])
 for(let i=0;i<180;i++)rag.tick(1/60)
 assert(rag.slept);assert(points.every(v=>v.y>0&&Number.isFinite(v.x+v.y+v.z)))
 assert(points[1].y<.51);assert(Math.abs(length-points[1].distanceTo(points[0]))<.045)
 }
})

import {eye,ViewMotion} from './src/motion.js'
import {hints,mapKey,defaults,restore,normalize} from './src/controls.js'
import {exposure} from './src/flash.js'

test('crouch transitions, blocks sprint, moves the eyes, hitbox and throw origin together',()=>{
 const [g,p,q]=duel()
 const down=input({crouch:true,run:true})
 assert(down.crouch)
 for(let i=0;i<15;i++)move(q,down,1/60)
 assert.equal(q.duck,1)
 assert(eye(q)<1.04)
 const crown=pose(skeleton(),q,1)[2].y
 assert(crown<1.3&&crown>eye(q))
 g.fire(p,{ads:true});advance(g,.03);assert.equal(q.armor,50)
 p.b=Math.atan2(eye(q)-eye(p)-.16,4)
 g.fire(p,{ads:true});advance(g,.03);assert(q.armor<50)
 cast(g,q,1);assert(Math.abs(g.bombs[0].y-eye(q)+.1)<.001)
 for(let i=0;i<12;i++)move(q,{...down,v:1},1/60)
 assert(q.moving===1&&Math.hypot(q.vx,q.vz)<2.5)
 for(let i=0;i<15;i++)move(q,{},1/60)
 assert(q.duck===0&&q.moving===0)
})
test('low cover protects a crouched operator from aimed fire and flash',()=>{
 const [g,p,q]=duel()
 Object.assign(p,{x:1,z:40,a:0,b:0})
 Object.assign(q,{x:1,z:35,a:Math.PI,duck:1})
 p.b=Math.atan2(eye(q)-eye(p)-.2,5)
 g.fire(p,{ads:true});advance(g,.03);assert.equal(q.armor,50)
 burst(g,{k:1,id:0,x:1,y:1.2,z:39});assert(q.blind<0)
 q.duck=0;p.b=0;g.fire(p,{ads:true});advance(g,.03);assert(q.armor<50)
})
test('movement accelerates, brakes and stops stepping against cover',()=>{
 const [,p]=duel()
 Object.assign(p,{x:11,z:49})
 move(p,{v:1,run:true},1/60)
 assert(p.vz<0&&p.vz>-2)
 for(let i=0;i<10;i++)move(p,{v:1,run:true},1/60)
 assert.equal(p.moving,2)
 for(let i=0;i<45;i++)move(p,{v:1,run:true},1/60)
 let end=p.stride
 for(let i=0;i<30;i++)move(p,{v:1,run:true},1/60)
 assert.equal(p.moving,0);assert.equal(p.stride,end)
 const view=new ViewMotion()
 view.impulse(.3);view.update(p,.016,1,.2,false)
 assert(Number.isFinite(view.pitch+view.yaw+view.y))
})
test('ankle planting and sprint recovery, joint geometry stays finite across stances',()=>{
 const [,p]=duel()
 Object.assign(p,{moving:2,vz:-8})
 delete p.vx
 for(let duck of [0,.5,1]){
 p.duck=duck
 const joints=skeleton()
 for(let k=0;k<60;k++){
 pose(joints,p,1,2*Math.PI*k/60)
 assert(joints.every(v=>Number.isFinite(v.x+v.y+v.z)))
 if(k<17)assert(Math.abs(joints[11].y-.207)<.001)
 }
 }
})
test('bindings swap, survive storage, update HUD hints and reject invalid codes',()=>{
 const b=restore()
 assert.equal(normalize('ControlRight'),'ControlLeft')
 assert.equal(mapKey(b,'flash','KeyG'),'frag')
 mapKey(b,'crouch','Mouse3');mapKey(b,'run','KeyZ')
 assert.equal(hints(b).grenades[0],'Q')
 assert.equal(hints(b).names.crouch,'M4')
 assert.equal(mapKey(b,'run','Escape'),false)
 assert.equal(mapKey(b,'__proto__','KeyR'),false)
 assert.equal(new Set(Object.values(b)).size,Object.keys(defaults).length)
 assert.deepEqual(restore(JSON.parse(JSON.stringify(b))),b)
 assert.deepEqual(restore(),defaults)
})
test('retinal response fades without oscillation, ghost clears at expiry',()=>{
 const strong=exposure(1,1,4,.91),weak=exposure(1,1,4,.1)
 assert(strong.veil>weak.veil)
 let last=1
 for(let i=0;i<=60;i++){
 const t=exposure(1+i*.05,1,4,.91)
 assert(t.veil<=last&&t.veil>=0);last=t.veil
 }
 assert(exposure(3,1,4,.91).ghost>0)
 assert.deepEqual(exposure(4,1,4,.91),{veil:0,ghost:0})
})

test('projectiles take time, can miss a moving target and stop at cover',()=>{
 const g=new Game(humans,1,false),[p,q]=g.players
 g.time=5
 Object.assign(p,{x:-18,z:50,a:Math.PI/2,b:0})
 Object.assign(q,{x:18,z:50})
 g.fire(p,{ads:true})
 assert.equal(q.armor,50)
 advance(g,1/60)
 assert.equal(g.bullets.length,1);assert.equal(g.traces.length,1)
 assert(g.bullets[0].y<1.598);assert.equal(q.hp,100)
 q.z=48
 for(let k=0;k<13;k++)advance(g,1/60)
 assert.equal(q.armor,50)
 q.z=50;g.fire(p,{ads:true});advance(g,.06)
 assert.equal(q.armor,50);advance(g,.07)
 assert(q.armor<50);assert.equal(g.bullets.length,0)
 Object.assign(p,{x:11,z:49,a:0,b:0})
 Object.assign(q,{x:11,z:42,armor:50,hp:100})
 g.fire(p,{ads:true});advance(g,.1)
 assert.equal(q.armor,50);assert(g.events.some(e=>e[0]==='impact'&&Math.abs(e[4]-46.5)<.001))
})
test('slot magazines, pistol choice, reload cancel, inspection and shotgun pellets',()=>{
 const g=new Game([{name:'Rook',gun:4,pistol:7},humans[1]],1,false),p=g.players[0]
 g.time=4;g.fire(p,{})
 assert.equal(g.bullets.length,8);assert.equal(p.mag,6)
 p.reload=.5;assert(g.action(0,'slot',1))
 assert.equal(p.reload,0);assert.equal(p.mag,8)
 assert(g.action(0,'inspect'));assert.equal(p.inspectAt,4)
 g.fire(p,{})
 assert.equal(p.inspectAt,-9)
 assert(g.action(0,'slot',0));assert.equal(p.mag,6)
 assert(g.action(0,'slot',1));assert.equal(p.mag,7)
 assert(!g.action(0,'slot',3));assert(!g.action(0,'buy',8))
})
test('knife can slash, thrust or miss, and cannot hit through a solid',()=>{
 const g=new Game(humans,1,false),[p,q]=g.players
 g.time=4;Object.assign(p,{x:0,z:49,a:0,b:0})
 Object.assign(q,{x:0,z:46.86,armor:0})
 g.action(0,'slot',2);g.fire(p,{})
 assert.equal(q.hp,100)
 g.fire(p,{ads:true});assert.equal(q.hp,11);assert.equal(p.heavy,true)
 q.z=47.65;g.fire(p,{});assert.equal(q.hp,0);assert.equal(p.cash,2700)
 assert.equal(g.bullets.length,0)
 q.hp=100
 blocks.push({x1:-1,x2:1,z1:48.05,z2:48.15,h:3})
 try{g.fire(p,{ads:true});assert.equal(q.hp,100)}finally{blocks.pop()}
})
test('Strike validates purchases, ready checks, allies, survival, payouts and first to three',()=>{
 const g=new Game([...humans,humans[0]],2,false,1),[p,q,r]=g.players
 assert.equal(g.phase,'buy');assert.equal(p.gun,6);assert(!g.action(0,'slot',0))
 assert(!g.action(0,'buy',5));assert.equal(p.cash,1200)
 assert(g.action(0,'buy',1));assert.equal(p.cash,50)
 assert(!g.action(0,'buy',1));assert(!g.action(0,'buy',10))
 assert(g.action(1,'buy',7));assert(g.action(1,'buy',9))
 assert(!g.action(1,'buy',9));assert.equal(q.armor,50)
 g.action(0,'ready');g.step(.1,[]);assert.equal(g.phase,'buy')
 for(let i=0;i<3;i++){
 for(const a of g.players)g.action(a.id,'ready')
 g.step(.02,[]);assert.equal(g.phase,'live')
 assert(!g.action(2,'buy',9));g.hurt(r,1000,p);assert.equal(r.hp,100)
 g.hurt(q,1000,p);g.step(.02,[]);assert.equal(g.phase,'post')
 assert.equal(g.scores[0],i+1)
 if(i===2)break
 g.time=g.deadline;g.step(.02,[])
 assert.equal(g.phase,'buy');assert.equal(p.gun,1);assert.equal(q.gun,6);assert(!q.armor)
 assert(p.cash>=2650);assert.equal(g.bullets.length,0)
 }
 assert(g.done);assert.equal(g.winner,0)
})
test('classic maps have safe starts, working navigation and synchronized round timers',()=>{
 const counts=new Set()
 for(let i=0;i<3;i++){
 const g=new Game([humans[0]],2,true,i)
 counts.add(blocks.length)
 for(const s of [...spawns,...g.players])assert(!blocks.some(o=>Math.abs(o.x-s.x)<o.w/2+.38&&Math.abs(o.z-s.z)<o.d/2+.38))
 const start=g.players.map(p=>({...p}))
 g.time=g.deadline;g.step(.02,[])
 assert.equal(g.phase,'live');assert.equal(g.snap().map,i)
 for(let j=0;j<100;j++)g.step(1/60,[])
 assert(g.players.filter((p,n)=>dist(p,start[n])>2).length>=8)
 }
 assert.equal(counts.size,3)
})

import {handling,drawLength,animateParts} from './src/handling.js'
import {guns as weaponList} from './src/arsenal.js'
import {Vector3 as Point3} from 'three'
test('draw and reload poses are bounded, and all moving parts return to rest',()=>{
 for(const {id} of weaponList){
 const duration=drawLength(id)
 const piece=()=>({position:new Point3(),rotation:new Point3()})
 const model={rig:{left:piece(),slide:piece(),mag:piece()}}
 assert.equal(handling(id,-1),null);assert.equal(handling(id,duration),null)
 for(let n=0;n<100;n++){
 const u=n/100
 for(const pose of [handling(id,duration*u),handling(id,1,1-u)]){
 assert(Object.values(pose).every(Number.isFinite))
 animateParts(model,id,pose,0,0)
 for(const node of Object.values(model.rig))assert(node.position.length()<.65)
 }
 }
 const check=handling(id,duration*.39)
 assert(Math.abs(handling(id,duration*.39,0,true).roll)<Math.abs(check.roll))
 if(id===8){assert(check.flick>.75);assert.equal(check.pull,0)}
 else{
 assert(check.pull>.03);assert(handling(id,1,.51).pull>check.pull)
 assert(handling(id,duration*.57).rack>.99)
 }
 animateParts(model,id,null,0,0)
 for(const node of Object.values(model.rig))assert.equal(node.position.length(),0)
 }
})
test('switch flourishes preserve used magazines and yield immediately to combat',()=>{
 const g=new Game(humans,1,false),p=g.players[0];g.time=6
 for(const s of [0,1]){
 if(s===1)g.action(0,'slot',s)
 g.fire(p,{ads:false})
 }
 const used=p.clips.slice()
 for(const slot of [2,0,1]){
 assert(g.action(0,'slot',slot));assert(handling(p.gun,g.time-p.drawAt))
 for(let i=0;i<55;i++)g.step(1/60,[])
 assert.deepEqual(p.clips,used);assert.equal(p.mag,used[slot]);assert.equal(p.reload,0)
 }
 g.action(0,'slot',0);g.step(.016,[{ads:true}]);assert.equal(p.drawAt,-9)
 g.action(0,'slot',1);g.step(.016,[{fire:true}]);assert.equal(p.drawAt,-9)
 g.action(0,'slot',0);g.step(.016,[{reload:true}]);assert.equal(p.drawAt,-9);assert(p.reload>0)
 g.action(0,'slot',2);assert.equal(p.reload,0);g.action(0,'inspect');assert.equal(p.drawAt,-9)
})

import {pattern,radius} from './src/spread.js'
import {Governor} from './src/pacing.js'
test('shot cone stays circular around a pitched aim and preserves speed',()=>{
 const p=new Game(humans,1,false).players[0]
 let seed=7
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 p.a=1.2;p.b=.83
 for(const {id:gun} of weaponList.filter(g=>g.slot!==2)){
 p.gun=gun
 const g=weaponList[gun],cone=radius(p,false)
 const x=Math.sin(p.a)*Math.cos(p.b),y=Math.sin(p.b),z=-Math.cos(p.a)*Math.cos(p.b)
 let count=0,outer=false,inner=false
 for(let i=0;i<100;i++)pattern(p,false,(vx,vy,vz)=>{
 assert(Math.abs(Math.hypot(vx,vy,vz)-g.speed)<1e-6)
 const cos=(vx*x+vy*y+vz*z)/g.speed
 const r=Math.sqrt(Math.max(0,1/(cos*cos)-1))
 assert(r<=cone+1e-9);outer||=r>cone*.72;inner||=r<cone*.32
 count++
 },roll)
 assert.equal(count,g.pellets*100);assert(outer&&inner)
 }
})
test('aim, movement, crouching, air and sustained bursts change dispersion',()=>{
 const g=new Game(humans,1,false),p=g.players[0]
 const base=radius(p,false)
 assert(radius(p,true)<base)
 p.duck=1;assert(radius(p,false)<base);p.duck=0
 p.vx=5;assert(radius(p,false)>base)
 p.vx=0;p.ground=false;assert(radius(p,false)>base*3)
 p.ground=true;g.time=4
 g.fire(p,{})
 assert(radius(p,false)>base)
 for(let i=0;i<32;i++)g.step(1/60,[])
 assert.equal(radius(p,false),base)
})
test('one bounded exposure per projectile, with contact normals and expiry',()=>{
 const g=new Game(humans,1,false),[p,q]=g.players
 g.time=5;Object.assign(p,{x:11,z:52,a:0,b:0});Object.assign(q,{x:11,z:40})
 g.fire(p,{ads:true});advance(g,1/120)
 const first=g.traces[0]
 assert(first);assert.equal(g.traces.length,1)
 for(let i=0;i<4;i++){g.time+=1/120;advance(g,1/120)}
 assert.equal(g.traces.length,1)
 assert.equal(first,g.traces[0]);assert.equal(first[11],1)
 const impact=g.events.find(e=>e[0]==='impact')
 assert.deepEqual(impact.slice(5),[3,1]);assert.equal(first[7],46.5)
 assert.equal(q.armor,50)
 assert.doesNotThrow(()=>JSON.stringify(g.snap()))
 g.time+=.08;advance(g,1/60)
 assert.equal(g.traces.length,0)
})
test('shotgun spreads eight distinct contacts on cover without piercing',()=>{
 const g=new Game([{name:'A',gun:4},humans[1]],1,false),[p,q]=g.players
 g.time=4;Object.assign(p,{x:11,z:52,a:0,b:0});Object.assign(q,{x:11,z:41})
 g.fire(p,{})
 advance(g,.04)
 const marks=g.events.filter(e=>e[0]==='impact')
 assert.equal(marks.length,8)
 assert.equal(new Set(marks.map(e=>e[2]+','+e[3])).size,8)
 assert(marks.every(e=>Math.abs(e[4]-46.5)<1e-6))
 assert.equal(g.bullets.length,0);assert.equal(q.armor,50)
})
test('competitive mode stays within budget bounds and respects capped displays',()=>{
 for(const soft of [true,false]){
 const gov=new Governor(4,soft,1280,720,2),initial=gov.scale
 for(let i=0;i<500;i++)gov.sample(1/60,4)
 assert(gov.plateau);assert(gov.scale>gov.lower)
 for(let i=0;i<500;i++)gov.sample(1/35,25)
 assert(gov.scale<initial);assert(gov.scale>=gov.lower)
 const low=gov.scale
 for(let i=0;i<1200;i++)gov.sample(1/120,5)
 assert(gov.scale>low&&gov.scale<=gov.upper);assert.equal(Math.round(gov.fps),120)
 }
})
import {createCanvas} from '@napi-rs/canvas'
import {Scene,PerspectiveCamera} from 'three'
import {RoundFX} from './src/roundfx.js'
import {Casings} from './src/casings.js'
test('streaks are short, fade away and reuse a bounded effects pool',()=>{
 const previous=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
 const world=new Scene(),vm=new Scene(),cam=new PerspectiveCamera(75,1,.045,450)
 const fx=new RoundFX(world,vm),flash=new Point3(0,0,-1)
 const state={time:2,traces:[[2,1,-5,1,-10,5,1,-10,0,0,10,0,1/60]]}
 const render=()=>fx.draw(state,{id:0},cam,1/120,720,0,flash,false,false)
 render()
 const mesh=fx.world,geom=mesh.geometry
 assert.equal(geom.drawRange.count,6);assert.equal(mesh.material.depthWrite,false)
 const p=geom.attributes.position
 assert(Math.abs(p.getX(0)-p.getX(1))<1.3)
 state.time+=.08;render();assert(!mesh.visible)
 for(let n=0;n<180;n++)fx.impact(['impact',0,0,1,-10,3,1],false,false)
 render();assert(mesh.visible);assert(geom.drawRange.count<=144*6)
 assert.equal(world.children.length,1);assert.equal(mesh.geometry,geom)
 fx.reset();render();assert(!mesh.visible)
 const shells=new Casings(vm),gun={position:new Point3(),rotation:cam.rotation}
 const me={gun:0,shot:2,drawAt:1,hp:100}
 shells.tick(me,gun,2,1/120);shells.tick(me,gun,2.01,1/120)
 assert.equal(shells.pool.filter(q=>q.mesh.visible).length,1)
 shells.tick(me,gun,3,1);assert(!shells.pool.some(q=>q.mesh.visible))
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
})

import {barrels,outlet,hipRight,hipYaw,hipPitch,hipHeight,hipRoll} from './src/muzzle.js'
import {weapon} from './src/scene.js'
import {clips} from './src/samples.js'
import {readFileSync} from 'node:fs'
test('each firearm launches at its rendered resting muzzle, below the sight line',()=>{
 const old=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
 for(const {id:k} of weaponList.filter(g=>g.slot!==2)){
 const model=weapon(k,true,false),spec=barrels[k]
 assert.equal(model.rig.muzzle.parent,model)
 const g=new Game(humans,1,false),[p,q]=g.players
 Object.assign(q,{x:0,z:41})
 for(const ads of [false,true]){
 g.time=5;g.bullets.length=0
 Object.assign(p,{a:0,b:0,x:0,z:49,gun:k,duck:0,heat:0})
 model.rotation.set(ads?0:hipPitch,ads?0:hipYaw,ads?0:hipRoll)
 model.position.set(ads?0:hipRight,ads?-spec.sight:-hipHeight(k),ads?weaponList[k].slot===1?-.5:-.392:-spec.depth)
 const m=model.rig.muzzle.getWorldPosition(new Point3())
 const source=outlet(k,ads)
 assert(Math.abs(m.x-source.right)<.001&&Math.abs(m.y-source.up)<.001&&Math.abs(m.z+source.forward)<.001)
 g.fire(p,{ads})
 assert.equal(g.bullets.length,weaponList[k].pellets)
 for(const b of g.bullets){
 assert(b.y<eye(p)-.04&&b.z<p.z-.65)
 assert(Math.abs(b.x-p.x-m.x)<.001&&Math.abs(b.y-eye(p)-m.y)<.001&&Math.abs(b.z-p.z-m.z)<.001)
 }
 }
 }
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})
test('a muzzle pressed into cover cannot fire from the other side even when the eye clears it',()=>{
 for(const ads of [false,true]){
 const g=new Game(humans,1,false),[p,q]=g.players
 g.time=5;Object.assign(p,{x:0,z:49,a:0,b:0});Object.assign(q,{x:0,z:44})
 blocks.push({x1:-.8,x2:.8,z1:48.39,z2:48.55,h:1.5,type:'box'})
 try{
 g.fire(p,{ads})
 assert.equal(g.bullets.length,0)
 assert.equal(g.events.find(e=>e[0]==='shot')[3],true)
 assert(Math.abs(g.events.find(e=>e[0]==='impact')[4]-48.55)<.00001)
 advance(g,.09);assert.equal(q.armor,50)
 }finally{blocks.pop()}
 }
})
test('ADS suppresses the shooter flash and streak, preserving incoming rounds',()=>{
 const old=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
 const effects=new RoundFX(new Scene(),new Scene())
 const cam=new PerspectiveCamera(70,1,.01,120)
 const state={time:4,traces:[[4,0,.07,-.2,-1,0,0,-6,1,0,5,0,1/60]]}
 const draw=()=>effects.draw(state,{id:0,gun:0},cam,1/60,720,1,new Point3(0,-.17,-1),true,false)
 draw();assert(!effects.world.visible&&!effects.muzzle.visible)
 state.traces[0][1]=1;draw();assert(effects.world.visible)
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})
test('the 96 kbps field bank has ordered, disjoint clips and covers all gun slots',()=>{
 let end=0
 for(const [offset,len] of Object.values(clips)){
 assert(offset>end&&len>.05)
 end=offset+len
 }
 for(let i=0;i<8;i++)for(const variant of ['a','b'])assert(clips['shot'+i+variant])
 const seconds=readFileSync(new URL('./assets/field.mp3',import.meta.url)).length/12000
 assert(seconds>end&&seconds<end+.5)
})

import {loft} from './src/craft.js'
test('curved panels preserve smooth normals and a narrow UV interval across the fabric seam',()=>{
 const parent=new Scene(),steps=12,stride=steps+1
 const g=loft(parent,undefined,[[0,0,0,.02],[0,0,-.01,.018],[0,.01,-.08,.015]],[1,0,0],steps,.85,false).geometry
 const {position,normal,uv}=g.attributes
 for(let i=0;i<position.count;i+=stride){
 for(const attr of [position,normal]){
 const a=new Point3().fromBufferAttribute(attr,i),b=new Point3().fromBufferAttribute(attr,i+steps)
 assert(a.distanceTo(b)<1e-6)
 }
 assert.equal(uv.getX(i),0)
 assert.equal(uv.getX(i+steps),1)
 }
 assert(uv.getY(stride)<.2)
 for(let i=0;i<g.index.count;i+=3){
 const u=[0,1,2].map(k=>uv.getX(g.index.getX(i+k)))
 assert(Math.max(...u)-Math.min(...u)<=1/steps+1e-6)
 }
})
test('all held weapons have finite grip geometry and bounded contact shading in both renderers',()=>{
 const old=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
 for(const soft of [true,false])for(const {id} of weaponList){
 const g=weapon(id,soft)
 let shadowed=false
 g.traverse(o=>{
 if(!o.isMesh)return
 const a=o.geometry.attributes
 for(const attr of [a.position,a.normal,a.uv])assert(attr.array.every(Number.isFinite))
 if(!o.material.isMeshStandardMaterial)return
 const samples=soft?o.userData.contact:a.color.array
 assert.equal(samples.length,soft?a.position.count/3:a.position.count*3)
 assert(samples.every(v=>v>=.32&&v<=1))
 if(samples.some(v=>v<.8))shadowed=true
 })
 assert(shadowed)
 assert.equal(!!g.rig.muzzle,id!==8)
 }
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})

import {interaction,plantTime,defuseTime,fuseTime} from './src/sabotage.js'
import {maps,halfSize} from './src/maps.js'
import {glass} from './src/optic.js'
function ready(g){
 for(const p of g.players)if(!p.gone)assert(g.action(p.id,'ready'))
 g.step(1/60,[])
 assert.equal(g.phase,'live')
}
function ticks(g,n,inputs=[]){
 for(let i=0;i<n;i++)g.step(1/60,inputs)
}
const use=input({use:true})
const atSite=(p,site)=>Object.assign(p,{x:site.x,z:site.z,vx:0,vz:0,y:0,ground:true})
test('objective shopping separates weapons from utilities and limits kits to defenders',()=>{
 for(const id of [9,10,11]){
 const g=new Game(humans,3,false),[a,b]=g.players
 assert.equal(g.map,3)
 a.cash=6000
 assert(!g.action(0,'buy',16));assert(g.action(1,'buy',16));assert(!g.action(1,'buy',16))
 assert(g.action(0,'buy',id+4))
 assert.equal(a.gun,id);assert.equal(a.mag,weaponList[id].mag);assert.equal(a.slot,0)
 assert.deepEqual(a.stock,[0,0,0]);assert(g.action(0,'buy',11));assert.equal(a.stock[1],1)
 assert(b.kit)
 ready(g)
 assert(!g.action(0,'buy',9))
 }
 const strike=new Game(humans,2,false,4)
 assert.equal(strike.map,0);assert(!strike.action(1,'buy',16))
})
test('both sites require an uninterrupted plant by a living, grounded carrier',()=>{
 for(const id of [3,4])for(const [j,site] of maps[id].sites.entries()){
 const g=new Game(humans,3,false,id),[a,b]=g.players
 ready(g)
 assert.equal(interaction(g,a),null)
 atSite(a,site);atSite(b,site)
 assert.equal(interaction(g,b),null)
 assert.equal(interaction(g,a),'Plant')
 ticks(g,65,[use,use]);assert.equal(g.device.user,0);assert(!g.action(0,'slot',2))
 ticks(g,1,[{use:true,u:1}]);assert.equal(g.device.progress,0)
 ticks(g,2,[use]);ticks(g,1);assert.equal(g.device.user,-1)
 ticks(g,plantTime*60-1,[use]);assert.equal(g.device.state,'carried')
 ticks(g,1,[use])
 assert.equal(g.device.state,'planted');assert.equal(g.device.site,j)
 assert.equal(g.deadline-g.time,fuseTime)
 assert.equal(interaction(g,b),'Defuse');assert.equal(interaction(g,a),null)
 assert.equal(JSON.parse(JSON.stringify(g.snap())).device.site,j)
 }
})
test('manual drop, teammate recovery, death and stale remote use cannot complete a plant',()=>{
 const g=new Game([...humans,humans[0]],3,false),[a,b,c]=g.players
 assert(!g.action(0,'drop'));ready(g)
 const s=maps[g.map].sites[1];atSite(a,s)
 ticks(g,60,[{...use,received:g.time}]);assert.equal(g.device.progress,0)
 assert(!g.action(1,'drop'));assert(g.action(0,'drop'))
 ticks(g,30);assert.equal(g.device.state,'dropped')
 atSite(b,s);ticks(g,1);assert.equal(g.device.state,'dropped')
 atSite(c,s);ticks(g,1);assert.equal(g.device.carrier,c.id)
 ticks(g,24,[{}, {},use]);assert.equal(g.device.user,c.id)
 a.z+=4;g.hurt(c,200,b);ticks(g,1)
 assert.equal(g.device.state,'dropped');assert.equal(g.device.user,-1)
 atSite(a,s);ticks(g,90);assert.equal(g.device.carrier,0)
})
test('wiping the attackers after the plant leaves the full or kit-assisted defuse live',()=>{
 for(const kit of [false,true]){
 const g=new Game(humans,3,false),[a,b]=g.players
 if(kit)assert(g.action(1,'buy',16))
 ready(g)
 const site=maps[3].sites[0]
 atSite(a,site);ticks(g,192,[use])
 g.hurt(a,200,b);ticks(g,1);assert.equal(g.phase,'live')
 atSite(b,site)
 ticks(g,80,[{},use]);ticks(g,1);assert.equal(g.device.progress,0)
 ticks(g,defuseTime*60/(kit?2:1)-1,[{},use]);assert.equal(g.phase,'live')
 ticks(g,1,[{},use]);assert.equal(g.outcome,'Defused');assert.equal(g.won,1)
 assert.deepEqual(g.scores,[0,1])
 }
})
test('fuse expiry wins over late defusal, creates an explosion and credits only one round',()=>{
 const g=new Game(humans,3,false),[a,b]=g.players
 ready(g);atSite(a,maps[3].sites[1]);ticks(g,192,[use])
 atSite(b,g.device)
 g.time=g.deadline-.01;ticks(g,2,[{},use])
 assert.equal(g.outcome,'Detonated');assert.equal(g.won,0);assert.equal(b.hp,0)
 assert.equal(g.events.filter(e=>e[0]==='burst').length,1)
 assert.deepEqual(g.scores,[1,0])
})
test('unplanted timeout, side swap, economy reset and first to four',()=>{
 const g=new Game(humans,3,false,4)
 for(let n=1;n<=4;n++){
 assert.equal(g.round,n)
 assert.equal(g.device.attack,n<=3?0:1)
 assert.equal(g.device.carrier,g.device.attack)
 assert(g.players[g.device.attack].z>65)
 if(n===4)for(const p of g.players){assert.equal(p.cash,1800);assert(!p.kit)}
 ready(g)
 if(n<=3){
 g.time=g.deadline;ticks(g,1);assert.equal(g.outcome,'Time expired')
 g.time=g.deadline;ticks(g,1)
 }else{
 g.hurt(g.players[0],500,g.players[1]);ticks(g,1)
 assert.equal(g.outcome,'Defenders eliminated')
 }
 }
 assert(g.done);assert.equal(g.winner,1);assert.deepEqual(g.scores,[0,4])
})
test('operation spawns, objective clearance, bot routes and projectile travel beyond the old edge',()=>{
 for(const id of [3,4]){
 const edge=halfSize(id)
 assert(edge>=78)
 for(const [j,s] of maps[id].sites.entries()){
 const g=new Game(humans,3,false,id),[a,b]=g.players
 for(const p of spawns)assert(!blocks.some(o=>Math.abs(o.x-p.x)<o.w/2+.38&&Math.abs(o.z-p.z)<o.d/2+.38))
 for(const o of blocks)assert(Math.hypot(Math.max(0,Math.abs(s.x-o.x)-o.w/2),Math.max(0,Math.abs(s.z-o.z)-o.d/2))>=s.r)
 ready(g)
 a.bot=true;g.plan=j
 for(let k=0;k<60*60&&g.device.state!=='planted';k++)g.step(1/60,[])
 assert.equal(g.device.site,j,'attacker path '+id+' site '+j)
 a.hp=0;b.bot=true
 for(let k=0;k<40*60&&g.phase==='live';k++)g.step(1/60,[])
 assert.equal(g.outcome,'Defused','defender path '+id+' site '+j)
 }
 const g=new Game(humans,3,false,id),[p,q]=g.players
 ready(g)
 Object.assign(p,{x:-5,z:edge-5,a:Math.PI/2,b:0})
 Object.assign(q,{x:5,z:edge-5})
 g.fire(p,{ads:true})
 ticks(g,6)
 assert(q.hp<100)
 }
})
test('legacy key bindings migrate safely, and lens masks keep the center transparent',()=>{
 const prev={...defaults,altFire:'KeyE'};delete prev.use;delete prev.drop
 const keys=restore(prev)
 assert.equal(keys.use,'KeyE');assert.equal(keys.altFire,'KeyT')
 assert.equal(new Set(Object.values(keys)).size,Object.keys(keys).length)
 const old=globalThis.document
 globalThis.document={createElement:()=>createCanvas(1,1)}
 try{
 for(const k of [2,5,11]){
 const c=createCanvas(800,450).getContext('2d')
 glass(c,800,450,k,1)
 assert(c.getImageData(4,4,1,1).data[3]>240)
 assert(c.getImageData(410,235,1,1).data[3]<15)
 assert(c.getImageData(400,225,1,1).data[0]>200)
 }
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
})
