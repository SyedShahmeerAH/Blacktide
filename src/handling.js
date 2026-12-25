import {isPistol} from './arsenal.js'
// Cosmetic draw checks run on simulation time, including on remote clients.
// These functions never touch inventory or delay a shot.
const smooth=(a,b,t)=>{
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
const pulse=(a,b,c,d,t)=>smooth(a,b,t)-smooth(c,d,t)
export const drawLength=k=>k===8?.51:isPistol(k)?.59:k===5?.78:.69
export function handling(k,age,reload=0,reduce=false){
 const re=reload>0,t=re?1-reload:age/drawLength(k)
 if(t<0||t>=1)return null
 const blade=k===8,pistol=isPistol(k)&&!blade,scale=reduce?.42:1
 const rise=re?0:1-smooth(0,.36,t)
 const cant=pulse(.025,.32,.66,1,t)
 const snap=pulse(.42,.5,.5,.64,t)
 const support=re?pulse(.02,.21,.77,.98,t):pulse(.09,.33,.58,.91,t)
 const pull=blade?0:re?pulse(.23,.43,.53,.69,t):pulse(.27,.39,.41,.51,t)
 const rack=blade?0:re?pulse(.68,.8,.81,.89,t):pulse(.45,.57,.58,.69,t)
 const flick=blade?pulse(.02,.45,.46,.92,t):0
 const settle=pulse(.68,.79,.8,.99,t)
 return {
 rise:rise*scale,roll:scale*((blade?-1.27:pistol?-.67:-.87)*cant-.11*settle),
 yaw:scale*((blade?.69:.58)*cant-.08*settle),
 pitch:scale*(.105*cant-.35*rise+.066*snap-.07*settle+.36*flick),
 x:-scale*(.071*cant+.042*flick),y:scale*((blade?.053:pistol?.072:.099)*cant+.014*snap-.012*settle),
 support,pull:pull*(re?(pistol?.216:.261):pistol?.042:.067),rack,snap,flick
 }
}
export function animateParts(g,k,pose,kick,cycle){
 const {left,mag,slide}=g.rig
 const sidearm=isPistol(k),reach=pose?.support||0,pull=pose?.pull||0,rack=pose?.rack||0
 if(k===8)return
 mag.position.set(0,-pull,sidearm?pull*.23:-pull*.17)
 slide.position.z=(sidearm?.059:k===4?.092:.073)*Math.max(rack,sidearm?kick:cycle)
 if(k===5)slide.rotation.z=-Math.max(rack,cycle)*.56
 if(!left)return
 if(sidearm){
 left.position.set(-.015*reach,-.073*reach-pull,.058*reach+pull*.23)
 left.rotation.z=reach*.14
 }else{
 left.position.set(-.009*reach,-.121*reach-pull,.158*reach-.17*pull+(k===4?.092:.015)*cycle)
 left.rotation.z=reach*.23
 }
}
