import {interaction,role} from './sabotage.js'
import {maps} from './maps.js'
const colors=['#ffc26a','#7ae3f3']
const distance=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
let plan,mapId
// North-up chart with a live heading arrow. Draw the static geometry
// only once, even when players rotate and move every frame.
export function radar(c,s,p,r,x,y,blocks){
 const region=maps[s.map],d=s.device
 const unit=r/(region.half+4)
 if(s.map!==mapId){
 mapId=s.map
 plan=document.createElement('canvas')
 plan.width=plan.height=512
 const g=plan.getContext('2d'),u=256/(region.half+4)
 g.translate(256,256);g.scale(u,u)
 g.fillStyle='#07151bec';g.fillRect(-256/u,-256/u,512/u,512/u)
 g.fillStyle='#65747b'
 for(const b of blocks)g.fillRect(b.x1,b.z1,b.w,b.d)
 for(const [i,q] of region.sites.entries()){
 g.fillStyle=colors[i];g.beginPath();g.arc(q.x,q.z,q.r+1,0,Math.PI*2);g.fill()
 g.fillStyle='#102128';g.textAlign='center';g.font='bold 16px sans-serif';g.fillText(q.name,q.x,q.z+5.6)
 }
 }
 c.drawImage(plan,x-r,y-r,2*r,2*r)
 c.save();c.translate(x,y)
 for(const q of s.players){
 if(q.id===p.id||q.hp<=0)continue
 const ally=q.team===p.team
 if(!ally&&(q.shot<0||s.time-q.shot>1.1))continue
 c.fillStyle=ally?q.id===d.carrier?'#ffc158':'#66d7ff':'#ff5c4f'
 c.beginPath();c.arc(unit*q.x,unit*q.z,q.id===d.carrier&&ally?3.6:2.3,0,Math.PI*2);c.fill()
 }
 if(d.state==='planted'||d.state==='dropped'&&p.team===d.attack){
 const px=d.x*unit,pz=d.z*unit
 c.strokeStyle=d.state==='planted'?'#ff5642':'#ffc462';c.lineWidth=2
 c.beginPath();c.arc(px,pz,6+3*(s.time%1),0,Math.PI*2);c.stroke()
 c.fillStyle=c.strokeStyle;c.fillRect(px-2,pz-2,4,4)
 }
 c.translate(unit*p.x,unit*p.z);c.rotate(p.a)
 c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(0,3);c.lineTo(-5,5);c.closePath()
 c.fillStyle='#fff';c.strokeStyle='#03101c';c.lineWidth=1.5;c.stroke();c.fill();c.restore()
}
export function objectiveHUD(s,p,fx,mobile,W,H,txt,rect){
 const d=s.device,region=maps[s.map],compact=W<720||H<520
 const x=W/2,top=mobile&&W<540?Math.min(W*.216,H*.252)+33:compact?18:28
 const planted=d.state==='planted',attack=d.attack===p.team,carrying=d.carrier===p.id
 const remaining=Math.ceil(Math.max(0,s.deadline-s.time))
 const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')
 const color=planted?'#ff9068':attack?'#ffc670':'#86dfff',width=compact?194:258
 const progress=d.user===p.id&&d.duration>0
 rect(x-width/2,top-(compact?15:21),width,compact?37:49,'#08151ddd')
 const side=width/2-18
 for(let team=0;team<2;team++){
 const tint=team?'#ff9b66':'#6cdfff',cx=x+(team?side:-side)
 txt(s.scores[team],cx,top,compact?15:19,tint,'center')
 if(team===p.team)rect(cx-7,top+2,14,2,tint)
 }
 txt('R'+s.round+'     '+clock+'     '+role(s,p).toUpperCase(),x,top,compact?14:19,color,'center')
 let hint
 if(s.phase==='post'){
 txt(s.won===p.team?'ROUND WON':'ROUND LOST',x,H*.39,compact?23:32,'#ffd6a4','center','Anton')
 hint=s.outcome
 }else if(s.phase==='buy')hint='Buy phase • First to four'
 else if(planted)hint='Planted at '+region.sites[d.site].name+'   /   '+Math.ceil(distance(p,d))+' m'+(p.kit?'   /   Kit':'')
 else if(!attack)hint='Protect A and B'+(p.kit?'   /   Kit':'')
 else if(carrying)hint='You carry the device'+(mobile?'':'   /   '+fx.keys.names.drop+'  Drop')
 else if(d.state==='dropped')hint='Recover device   /   '+Math.ceil(distance(p,d))+' m'
 else hint='Escort '+(s.players[d.carrier]?.name||'carrier')
 txt(hint,x,top+(compact?16:21),compact?13:16,'#fff','center')
 if(s.phase!=='live'||p.hp<=0)return
 const action=interaction(s,p)
 if(action&&!fx.watch){
 const y=H*.42
 const label=progress?(action==='Plant'?'PLANTING':'DEFUSING')+'   '+(d.duration-d.progress).toFixed(1)+'s':
 d.user>=0?'TEAMMATE DEFUSING':(mobile?'HOLD ':'HOLD '+fx.keys.names.use+' TO ')+action.toUpperCase()
 rect(x-89,y-(compact?15:19),178,compact?20:25,'#06131bd9')
 txt(label,x,y,compact?15:19,color,'center')
 if(progress){
 rect(x-81,y+6,162,5,'#0a1118db');rect(x-81,y+6,162*d.progress/d.duration,5,color)
 }
 }
 if(fx.ads||fx.watch||action||progress)return
 // Keep the central sightline clear. Far-off headings clamp at the
 // edge of the navigation strip with a turn direction.
 const targets=planted||attack&&d.state==='dropped'?[d]:region.sites
 for(const [i,q] of targets.entries()){
 const delta=Math.atan2(q.x-p.x,p.z-q.z)-p.a
 const a=Math.atan2(Math.sin(delta),Math.cos(delta))
 const edge=Math.min(W*.29,320),off=Math.max(-1,Math.min(1,a/1.25))
 const py=top+(compact?34:58)+(i?compact?15:21:0)
 const text=(a< -1.25?'‹  ':'')+(q.name??(planted?region.sites[d.site].name:'◆'))+'  '+Math.ceil(distance(p,q))+' m'+(a>1.25?'  ›':'')
 const left=x+edge*off
 rect(left-31,py-(compact?12:15),62,compact?16:19,'#051015ab')
 txt(text,left,py,compact?13:16,colors[planted?d.site:i],'center')
 }
}
