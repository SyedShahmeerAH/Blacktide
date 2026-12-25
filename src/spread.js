// Tangent-space cone radii in game units. Accuracy and recovery are shared by
// the host and the crosshair. No client can send a hit or choose a pellet path.
import {guns} from './arsenal.js'
const bloom=[.016,.022,.012,.014,.012,.018,.017,.025,0,.018,.02,.013]
export function radius(p,ads){
 const g=guns[p.gun]
 if(!g.speed)return 0
 const heat=p.heat||0
 if(p.bot)return .066
 const speed=Math.min(1,Math.sqrt(p.vx*p.vx+p.vz*p.vz)/5.4)
 const base=g.pellets>1?g.spread*(ads?.47:.57):ads?.00065:g.spread*.56
 const moving=speed*(ads?.009:.017)
 const kick=heat*bloom[p.gun]*(ads?.78:1)
 return (base+moving+kick)*(1-(p.duck||0)*(g.pellets>1?.09:.26))+(p.ground?0:.053)
}
// Distribute pellets across successive equal-area annuli, rotating the
// pattern on every shot. Ordinary rounds cluster more toward the center.
export function pattern(p,ads,emit,rand=Math.random,axis=p){
 const g=guns[p.gun],size=radius(p,ads)
 const a=Math.sin(axis.a),c=Math.cos(axis.a),b=Math.sin(axis.b),h=Math.cos(axis.b)
 const turn=rand()*Math.PI*2
 for(let i=0;i<g.pellets;i++){
 const many=g.pellets>1
 const angle=turn+(many?i*2.39996323+(rand()-.5)*.74:0)
 const r=size*(many?Math.sqrt((i+rand())/g.pellets):rand()**(p.bot?.5:.72))
 const x=r*Math.cos(angle),y=r*Math.sin(angle)
 const v=g.speed/Math.sqrt(1+x*x+y*y)
 emit((a*(h-b*y)+c*x)*v,(b+h*y)*v,(-c*(h-b*y)+a*x)*v,i)
 }
}
