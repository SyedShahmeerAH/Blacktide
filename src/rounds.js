import {beginObjective,resolveObjective} from './sabotage.js'
import {gear,purchase,primaryIds} from './arsenal.js'
export function prepare(g,spawn){
 g.round++;g.phase='buy';g.deadline=g.time+18;g.won=-1
 g.bullets.length=g.traces.length=g.bombs.length=g.clouds.length=0
 const sabotage=g.mode===3,swap=sabotage&&g.round===4
 if(sabotage)beginObjective(g)
 for(const p of g.players){
 if(p.gone)continue
 if(swap)p.cash=1800
 const alive=p.hp>0&&g.round>1&&!swap,armor=alive?p.armor:0,stock=alive?p.stock:[0,0,0]
 const main=alive?p.slots[0]:-1,side=alive?p.slots[1]:6
 const i=p.id>>1,dir=p.team?-1:1
 const spot=sabotage?g.starts[(p.team===g.device.attack?0:6)+i]:{x:[-8,8,-23,23,-42,42][i]*dir,z:50*dir}
 spawn(p,spot,g.time)
 p.kit=alive&&!!p.kit;p.using=false;p.armor=armor;p.stock=stock;p.safe=0;p.checked=p.bot
 gear(p,main,side)
 const b=g.brain[p.id];b.target=b.goal=null;b.next=0;b.path=[]
 if(p.bot){
 const weapon=primaryIds[(p.id+g.round)%primaryIds.length]
 if(main<0)for(const id of [weapon>8?weapon+4:weapon,0,3,1,7])if(purchase(g,p,id))break
 if(sabotage&&p.team!==g.device.attack)purchase(g,p,16)
 purchase(g,p,9);purchase(g,p,10+(p.id%3))
 }
 g.event('spawn',p.id)
 }
}
export function nextPhase(g,spawn,dt=0){
 if(g.phase==='buy'){
 if(g.time>=g.deadline||g.players.every(p=>p.gone||p.checked)){
 if(g.device&&g.players[g.device.carrier]?.gone)beginObjective(g)
 g.phase='live';g.deadline=g.time+(g.mode===3?105:85);g.event('go',-1)
 }
 return
 }
 if(g.phase==='post'){
 if(g.time>=g.deadline)prepare(g,spawn)
 return
 }
 const totals=[0,0],hp=[0,0]
 for(const p of g.players)if(p.hp>0&&!p.gone){totals[p.team]++;hp[p.team]+=p.hp+p.armor}
 if(g.mode===3){
 const result=resolveObjective(g,dt,totals)
 if(!result)return
 g.won=result.winner;g.outcome=result.reason
 g.device.user=-1;g.device.progress=0
 for(const p of g.players)p.using=false
 }else{
 if(totals[0]&&totals[1]&&g.time<g.deadline)return
 const diff=totals[0]-totals[1]||hp[0]-hp[1]
 g.won=diff===0?-1:diff>0?0:1
 }
 if(g.won!==-1)g.scores[g.won]++
 for(const p of g.players)p.cash=Math.min(12000,p.cash+(g.won===p.team?2300:1650))
 g.phase='post';g.deadline=g.time+3.5
 if(g.scores.includes(g.mode===3?4:3)||g.round>=9){
 g.done=true;g.winner=g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1
 }
}
