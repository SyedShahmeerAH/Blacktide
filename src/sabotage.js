// Host-owned round objective. Only the use button is sent by a client.
// The positions, timers, pickup radius and outcomes are resolved here.
import {maps} from './maps.js'
export const plantTime=3.2,fuseTime=40,defuseTime=10
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const attackTeam=round=>round<=3?0:1
export const role=(g,p)=>p.team===g.device.attack?'Attack':'Defend'
export function beginObjective(g){
 const attack=attackTeam(g.round)
 const squad=g.players.filter(p=>!p.gone&&p.team===attack)
 const carrier=squad.find(p=>!p.bot)??squad[0]
 g.device={attack,carrier:carrier?.id??-1,state:'carried',x:0,z:0,site:-1,user:-1,progress:0,duration:0}
 g.plan=(g.round+g.map)%2
 g.outcome=''
}
export function interaction(g,p){
 const d=g.device
 if(!d||p.hp<=0||p.gone||g.phase!=='live'||p.y>.1||!p.ground)return null
 if(d.state==='planted'){
 if(p.team!==d.attack&&range(p,d)<=2.1)return 'Defuse'
 }else if(d.state==='carried'&&p.id===d.carrier&&maps[g.map].sites.some(s=>range(s,p)<=s.r))return 'Plant'
 return null
}
function cancel(d){d.user=-1;d.progress=d.duration=0}
export function dropDevice(g,p){
 const d=g.device
 if(g.phase!=='live'||!d||d.carrier!==p.id||d.state!=='carried')return false
 d.state='dropped';d.carrier=-1;d.x=p.x;d.z=p.z
 d.dropper=p.id;d.pickupAt=g.time+1.5
 cancel(d);g.event('dropped',p.id);return true
}
function detonate(g,d){
 g.event('burst',-1,0,d.x,.35,d.z)
 for(const p of g.players){
 const r=range(p,d)
 if(p.hp>0&&r<21)g.hurt(p,Math.round(260*(1-r/21)),null)
 }
 return {winner:d.attack,reason:'Detonated'}
}
export function resolveObjective(g,dt,totals){
 const d=g.device,sites=maps[g.map].sites,defense=1-d.attack
 if(d.state==='carried'){
 const p=g.players[d.carrier]
 if(p&&(p.gone||p.hp<=0))dropDevice(g,p)
 }
 if(!totals[defense])return {winner:d.attack,reason:'Defenders eliminated'}
 if(d.state==='planted'){
 if(g.time>=g.deadline)return detonate(g,d)
 }else{
 if(!totals[d.attack])return {winner:defense,reason:'Attackers eliminated'}
 if(g.time>=g.deadline)return {winner:defense,reason:'Time expired'}
 }
 if(d.state==='dropped'){
 const next=g.players.find(p=>(p.id!==d.dropper||g.time>=d.pickupAt)&&p.team===d.attack&&!p.gone&&p.hp>0&&range(p,d)<1.6&&p.y<1)
 if(next){d.state='carried';d.carrier=next.id;g.event('picked',next.id)}
 }
 const eligible=p=>p?.using&&interaction(g,p)
 if(!eligible(g.players[d.user])){
 cancel(d)
 const next=g.players.find(p=>!p.bot&&eligible(p))||g.players.find(eligible)
 if(!next)return null
 d.user=next.id
 d.duration=d.state==='planted'?(next.kit?defuseTime/2:defuseTime):plantTime
 g.event('using',d.user)
 }
 const p=g.players[d.user]
 d.progress=Math.min(d.duration,d.progress+dt)
 if(d.progress+1e-7<d.duration)return null
 cancel(d)
 p.using=false;p.cash=Math.min(12000,p.cash+300)
 if(d.state==='planted')return {winner:defense,reason:'Defused'}
 d.state='planted';d.carrier=-1;d.x=p.x;d.z=p.z
 d.site=sites.findIndex(s=>range(s,p)<=s.r)
 g.deadline=g.time+fuseTime
 g.event('planted',p.id,d.site)
 return null
}
// Split guards around a site and leave the active interaction to its owner.
export function objectiveGoal(g,p){
 const d=g.device,sites=maps[g.map].sites,attack=p.team===d.attack
 const guard=site=>{
 const a=p.id*2.4
 return {x:site.x+6*Math.cos(a),z:site.z+6*Math.sin(a)}
 }
 if(d.state==='planted')return attack||d.user>=0&&d.user!==p.id?guard(sites[d.site]):d
 if(attack){
 if(d.state==='dropped')return d
 const carrier=g.players[d.carrier]
 if(carrier&&carrier.id!==p.id&&!carrier.bot){
 // When a human chooses a flank, give the escort a matching destination.
 if(Math.abs(carrier.x)>14||carrier.z<24){
 const nearer=range(carrier,sites[0])<range(carrier,sites[1])?0:1
 return guard(sites[nearer])
 }
 }
 const site=sites[p.id!==d.carrier&&p.id%5===0?1-g.plan:g.plan]
 return p.id===d.carrier?site:guard(site)
 }
 const carrier=g.players[d.carrier]
 if(carrier&&g.time-carrier.shot<3&&carrier.shot>=0){
 const nearby=sites.find(s=>range(carrier,s)<16)
 if(nearby)return guard(nearby)
 }
 return guard(sites[(p.id>>1)%2])
}
export function shouldUse(g,p){
 if(!interaction(g,p))return false
 const d=g.device
 if(d.user>=0)return d.user===p.id
 if(d.state!=='planted')return true
 return !g.players.some(q=>!q.bot&&q.hp>0&&q.team===p.team&&range(q,d)<2.2&&q.using)
}
