import {radius} from './spread.js'
import {allies,teams} from './arsenal.js'
import {size,types,rgb} from './ordnance.js'
import {blocks,items,clamp,dist,angle,wrap,guns} from './sim.js'
const PI=Math.PI,tau=PI*2
let c,W,H,fast,chart,chartMap
export function resize(el,quick=false){
 fast=quick
 W=innerWidth;H=innerHeight
 let d=Math.min(devicePixelRatio,fast?1:1.5)
 el.width=W*d;el.height=H*d;c=el.getContext('2d');c.scale(d,d)
}
function txt(v,x,y,h=16,color='#fff',align='left',font='Cond'){
 c.font=h+'px '+font+',sans-serif';c.fillStyle=color;c.textAlign=align;c.shadowColor='#000d';c.shadowBlur=fast?0:4;c.fillText(v,x,y);c.shadowBlur=0
}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function dot(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function line(x,y,u,v,color,w=1){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function map(s,p,r,x,y){
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle='#061216df';c.fill();c.strokeStyle='#ecfcffb0';c.lineWidth=2;c.stroke();c.clip()
 c.scale(r/32,r/32);c.rotate(-p.a);c.translate(-p.x,-p.z)
 if(!chart||chartMap!==s.map){
 chart=document.createElement('canvas');chart.width=chart.height=530;chartMap=s.map
 const screen=c;c=chart.getContext('2d');c.scale(5,5);c.translate(53,53)
 rect(-53,-53,106,106,'#233337')
 for(let i=-50;i<=50;i+=10){line(i,-53,i,53,'#4b5a5c',.18);line(-53,i,53,i,'#4b5a5c',.18)}
 for(let b of blocks)rect(b.x1,b.z1,b.w,b.d,'#879293')
 c=screen
 }
 c.drawImage(chart,-53,-53,106,106)
 if(s.mode!==2)for(let [j,q] of items.entries())if(s.loot[j]<=s.time)rect(q.x-1,q.z-1,2,2,q.t?'#57e094':'#6fd9ff')
 c.beginPath();c.rect(-150,-150,300,300);c.arc(0,0,s.radius,0,tau,true);c.fillStyle='#e94c2599';c.fill('evenodd')
 c.beginPath();c.arc(0,0,s.radius,0,tau);c.strokeStyle='#ffb764';c.lineWidth=.55;c.stroke()
 for(let q of s.clouds)dot(q.x,q.z,size(q,s.time),'#cedad880')
 for(let q of s.bombs)dot(q.x,q.z,.84,rgb[q.k])
 for(let q of s.players)if(q.hp>0&&q!==p&&(allies(p,q)||(s.time-q.shot<1.25||dist(p,q)<10)&&q.shot>-1))dot(q.x,q.z,1.25,allies(p,q)?'#59daff':'#ff563a')
 c.restore()
 c.beginPath();c.moveTo(x,y-9);c.lineTo(x+7,y+7);c.lineTo(x,y+4);c.lineTo(x-7,y+7);c.fillStyle='#fff';c.fill()
 txt('N',x-Math.sin(p.a)*(r-10),y-Math.cos(p.a)*(r-10)+4,13,'#ffcc7d','center')
}
export function hud(s,p,fx,mode,mobile){
 let x=W/2,y=H/2,h=clamp(H/800,.72,1.22),r=Math.min(W*.14,86*h),pad=23*h,small=W<720||H<520
 if(mobile){r=Math.min(r,Math.min(W*.108,H*.126));pad=12}
 c.clearRect(0,0,W,H)
 let haze=0
 for(let q of s.clouds){
 const d=Math.hypot(p.x-q.x,p.z-q.z,p.y-q.y)
 haze=Math.max(haze,clamp((size(q,s.time)-d)/1.7,0,.989))
 }
 if(haze)rect(0,0,W,H,'rgba(131,141,143,'+haze+')')
 let storm=Math.hypot(p.x,p.z)>s.radius||!mode&&s.time>95,red=clamp(fx.hurt*1.8,0,.7)
 if(!fast||red||storm){
 const grd=c.createRadialGradient(x,y,Math.min(x,y)*.46,x,y,Math.hypot(x,y));grd.addColorStop(0,'transparent')
 grd.addColorStop(1,storm?'#ff3700d9':red?'rgba(201,21,4,'+red+')':'#040c1238')
 rect(0,0,W,H,grd)
 }
 if(fx.hurt>0&&fx.from!=null){
 c.save();c.translate(x,y);c.rotate(fx.from-p.a);c.beginPath();c.arc(0,0,110*h,-1.92,-1.22);c.lineWidth=7;c.strokeStyle='#ff4321';c.stroke();c.restore()
 }
 map(s,p,r,pad+r,pad+r)
 if(fx.rate){
 const right=mobile?W-138:W-pad-173,top=mobile?21:pad+6
 rect(right-54,top,54,19,'#08151cd9')
 txt(fx.rate+' FPS',right-27,top+14,13,'#b1ffdf','center')
 }
 let rem=Math.max(0,Math.ceil((mode?180:95)-Math.max(0,s.time)))
 if(mode===2){
 const countdown=Math.max(0,Math.ceil(s.deadline-s.time)),nx=mobile&&W<500?pad+r:x
 const top=mobile&&W<500?pad+2*r+17:27
 txt('R'+s.round+'   '+s.scores.join(' – ')+'   '+countdown+'s',nx,top,small?15:22,'white','center')
 txt(teams[p.team].toUpperCase()+'  /  '+s.phase.toUpperCase(),nx,top+18,small?13:16,'#8be3ff','center')
 if(s.phase==='post')txt(s.won<0?'DRAW':teams[s.won].toUpperCase()+' WINS',x,y-47,31,'#ffb37a','center','Anton')
 }else txt(mode?'FIRST TO 10   '+Math.floor(rem/60)+':'+String(rem%60).padStart(2,'0'):s.time<10?'ZONE CLOSES IN  '+Math.ceil(10-s.time)+'s':'ZONE   '+Math.ceil(s.radius)+' m',pad+r,2*r+pad+18,mobile?12:16,mode?'#fff':'#ffac6d','center')
 if(!small&&mode!==2){
 let dir=((p.a*180/PI)%360+360)%360
 for(let j=-10;j<=10;j++){
 let deg=Math.floor(dir/5)*5+j*5,xx=x+(deg-dir)*4
 if(deg%45===0)txt(['N','NE','E','SE','S','SW','W','NW'][(deg/45+8)%8],xx,32,16,'#fff','center')
 else line(xx,34,xx,deg%15===0?23:29,'#fffc',1.4)
 }
 txt('▴',x,51,16,'#ff7b2a','center')
 }
 let alive=s.players.filter(q=>q.hp>0).length,leader=Math.max(...s.players.map(q=>q.k))
 if(!mobile){
 rect(W-pad-161,pad,161,32,'#07141aca')
 txt(mode===2?s.players.filter(q=>q.team===p.team&&q.hp>0).length+' ALLIES':mode?leader+' TOP':alive+' ALIVE',W-pad-148,pad+22,17)
 txt(p.k+' KILLS',W-pad-12,pad+22,17,'#ff9555','right')
 }
 if(!small)fx.feed.slice(-4).forEach((q,i)=>txt(q.msg,W-pad,pad+59+i*23,16,q.col,'right'))
 let wid=Math.min(W*.31,242*h),base=H-pad
 if(mobile){
 wid=Math.min(W*.213,142);base-=6
 rect(pad,base-9,wid,8,'#0e191cb8');rect(pad,base-9,wid*p.hp/100,8,'#fff')
 rect(pad,base-15,wid*p.armor/50,4,'#65d5ff')
 txt('+ '+Math.ceil(p.hp),pad,base-20,17)
 txt(p.gun===8?'EDGE':p.mag+' / '+guns[p.gun].mag,W-pad,base-5,20,'white','right')
 }else{
 rect(pad-5,base-30,wid+10,36,'#08161bcc')
 rect(pad,base-11,wid,10,'#677375');rect(pad,base-11,wid*p.hp/100,10,p.hp>30?'#fff':'#ff4a26')
 for(let j=0;j<2;j++){let w=(wid-5)/2,u=pad+j*(w+5);rect(u,base-24,w,8,'#42575e');rect(u,base-24,w*clamp(p.armor/25-j,0,1),8,'#55cbff')}
 txt(p.name.toUpperCase(),pad,base-37,18)
 txt('+ '+Math.ceil(p.hp),pad+wid,base-37,18,'#fff','right')
 txt(guns[p.gun].name,W-pad,base-43,18,'#fff','right')
 if(p.gun===8)txt(fx.keys.names.fire+' SLASH    '+fx.keys.names.ads+' THRUST',W-pad,base,18,'white','right')
 else{
 txt(String(p.mag).padStart(2,'0'),W-pad-48,base,38,p.mag<6?'#ff7336':'white','right','Anton')
 txt('/ '+guns[p.gun].mag,W-pad,base,20,'#dae1e0','right')
 }
 const k=fx.keys.names
 txt('$'+p.cash+(mode!==2||s.phase==='buy'?'    '+k.buy+'  BUY':''),pad,base-82,18,'#86ffbc')
 if(!small){
 txt([k.primary,k.sidearm,k.blade].map((v,j)=>v+' '+(guns[p.slots[j]]?.name||'—')).join('    '),W-pad,base-73,16,'white','right')
 txt(k.inspect+'   INSPECT     ESC   MENU',W-pad,base-94,14,'#e0e9ec','right')
 }
 }
 if(!fx.ads){
 let gap=p.gun===8?6:Math.min(50,3+radius(p,false)*H*.5/Math.tan((fx.fov||74)*PI/360)+fx.flash*13)
 for(let s of [-1,1])for(let [width,col] of [[3,'#0008'],[1.6,'white']]){
 line(x+gap*s,y,x+(gap+8)*s,y,col,width);line(x,y+gap*s,x,y+(gap+8)*s,col,width)}
 }
 dot(x,y,2.5,'#070a0c88');dot(x,y,fx.ads?2:1.45,fx.ads?'#ff4825':'#fff')
 if(fx.hit>0)for(let i of [-1,1])for(let j of [-1,1])line(x+i*6,y+j*6,x+i*13,y+j*13,fx.kill?'#ff5423':fx.shield?'#57d5ff':'white',2.4)
 if(!mobile&&p.duck>.48&&p.hp>0)txt('CROUCHED',pad,base-59,15,'#ffa064')
 if(p.reload>0)txt('RELOADING',x,y+70,18,'#fff','center')
 if(fx.msgTime>0)txt(fx.msg,x,y+102,21,'#ffb16b','center')
 if(storm)txt('OUTSIDE ZONE   /   MOVE IN',x,H*.25,22,'#ff8345','center')
 if(s.time<0){
 txt(Math.ceil(-s.time),x,y-48,54,'#fff','center','Anton')
 if(mode===2){
 const countdown=Math.max(0,Math.ceil(s.deadline-s.time)),nx=mobile&&W<500?pad+r:x
 const top=mobile&&W<500?pad+2*r+17:27
 txt('R'+s.round+'   '+s.scores.join(' – ')+'   '+countdown+'s',nx,top,small?15:22,'white','center')
 txt(teams[p.team].toUpperCase()+'  /  '+s.phase.toUpperCase(),nx,top+18,small?13:16,'#8be3ff','center')
 if(s.phase==='post')txt(s.won<0?'DRAW':teams[s.won].toUpperCase()+' WINS',x,y-47,31,'#ffb37a','center','Anton')
 }else txt(mode?'FIRST TO 10 KILLS':'LAST OPERATOR STANDING',x,y+45,21,'white','center')
 if(!mobile&&!small)txt(fx.keys.line,x,H*.79,Math.min(17,W*1.83/fx.keys.line.length),'white','center')
 }else if(p.hp<=0&&mode===1)txt('REDEPLOY IN '+Math.max(1,Math.ceil(p.dead+3-s.time)),x,y-48,32,'#fff','center','Anton')
 if(!mobile&&W>600){
 let width=small?81:109
 for(let j=0;j<3;j++){
 let xx=x+(j-1.5)*width,top=base-32,count=p.stock[j]
 c.globalAlpha=count?1:.53
 rect(xx,top,width-4,32,'#08151cdb')
 rect(xx,top,width-4,2,rgb[j])
 const key=fx.keys.grenades[j],ww=small?22:30
 rect(xx+5,top+8,ww,18,'#405057')
 txt(key,xx+5+ww/2,top+22,Math.min(14,ww*1.68/key.length),'#fff','center')
 txt(types[j].toUpperCase(),xx+ww+9,top+22,small?11:15)
 txt(count,xx+width-11,top+23,17,rgb[j],'right')
 c.globalAlpha=1
 }
 }
 for(let q of s.bombs){
 if(q.k===2||dist(p,q)>9)continue
 const a=angle(p,q)-p.a,xx=x+Math.sin(a)*111*h,yy=y-Math.cos(a)*111*h
 dot(xx,yy,15,'#101820de')
 txt('!',xx,yy+7,22,rgb[q.k],'center')
 c.beginPath();c.arc(xx,yy,16,-PI*.5,-PI*.5+tau*clamp((q.at-s.time)/1.8,0,1));c.strokeStyle=rgb[q.k];c.lineWidth=3;c.stroke()
 }
 if(fx.watch)txt('SPECTATING   '+p.name.toUpperCase(),x,H*.18,22,'#ffb163','center')
 if(fx.score){
 let bw=Math.min(W-30,423),top=Math.max(10,y-186),step=Math.min(26,(H-66)/s.players.length)
 rect(x-bw/2,top,bw,47+step*s.players.length,'#07151af1')
 txt('OPERATOR',x-bw/2+20,top+26);txt('KILLS     DAMAGE',x+bw/2-20,top+26,16,'#ff9d51','right')
 s.players.slice().sort((a,b)=>b.k-a.k||b.damage-a.damage).forEach((a,j)=>{
 let yy=top+44+j*step,col=a===p?'#ff9d51':a.hp<=0?'#abb4b5':'#fff'
 txt((mode===2?teams[a.team]+'   /   ':'')+a.name+(a.bot?'   [BOT]':''),x-bw/2+20,yy,16,col);txt(a.k,x+bw/2-98,yy,16,col);txt(Math.round(a.damage),x+bw/2-20,yy,16,col,'right')
 })
 }
 if(s.time>=0&&p.hp>0&&p.blind>s.time&&!fx.watch)fx.retina.render(c,fx.canvas,W,H,s.time,fx.dim)
}
