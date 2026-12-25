import {isPistol} from './arsenal.js'
// World-space velocities and distance-based gait are shared by prediction and host.
export const drop=p=>.601*(p.duck||0)
export const eye=p=>p.y+1.59-drop(p)
const sat=x=>Math.max(0,Math.min(1,x))
export function drive(p,i,dt){
 const u=i.u||0,v=i.v||0,s=Math.sin(p.a),c=Math.cos(p.a)
 p.duck=sat((p.duck||0)+dt*(i.crouch?5.65:-5.24))
 const sprint=i.run&&!i.fire&&!i.ads&&!i.crouch&&p.duck<.18
 const speed=(p.gun===8?1.16:isPistol(p.gun)?1.07:p.gun===5?.88:1)*((i.ads?3.5:sprint?8.1:5.35)*(1-p.duck*.59))/Math.max(1,Math.hypot(u,v))
 const tx=(c*u+s*v)*speed,tz=(s*u-c*v)*speed
 let x=p.vx||0,z=p.vz||0,dx=tx-x,dz=tz-z
 // Opposing input brakes faster than coasting. Limited correction in the air.
 const accel=p.ground?(tx*x+tz*z<0?102:u||v?59:52):11
 let factor=Math.min(1,dt*accel/(Math.hypot(dx,dz)||1))
 p.vx=x+dx*factor;p.vz=z+dz*factor
 if(i.jump&&p.ground){p.vy=7;p.ground=false}
 p.vy-=19*dt;p.y+=p.vy*dt
}
export function gait(p,x,z,dt){
 const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz),speed=d/dt
 if(Math.abs(dx)<.0001)p.vx=0
 if(Math.abs(dz)<.0001)p.vz=0
 p.moving=speed<.16?0:speed>6.05?2:1
 if(!p.ground||!p.moving)return
 // Keep stride phase continuous when switching stance or changing direction.
 const cycle=Math.max(1.16,Math.min(3.58,1.24+speed*.297-p.duck*.20))
 p.stride=(p.stride||0)+d*6.2831853/cycle
}
const mix=(a,b,h)=>a+(b-a)*h
export class ViewMotion{
 constructor(){
 this.walk=this.run=this.side=this.landing=this.phase=this.bob=this.sway=this.air=this.shake=this.kick=0
 this.grounded=true
 }
 impulse(v){this.shake=Math.max(this.shake,v)}
 update(p,dt,t,ads,reduce){
 const a=p.a,vx=p.vx||0,vz=p.vz||0
 const speed=Math.hypot(vx,vz),r=1-Math.exp(-dt*14)
 this.walk=mix(this.walk,p.ground?sat(speed/4.85):0,r)
 this.run=mix(this.run,p.ground?sat((speed-5.35)/2.75):0,r)
 this.side=mix(this.side,(vx*Math.cos(a)+vz*Math.sin(a))/8.1,r)
 if(!this.grounded&&p.ground)this.landing=Math.min(1,Math.abs(this.prevY||0)/6)
 this.grounded=p.ground;this.prevY=p.vy
 this.air=mix(this.air,Math.max(-1,Math.min(1,(p.vy||0)/7)),r)
 this.landing*=Math.exp(-dt*11)
 this.shake*=Math.exp(-dt*10)
 const damp=(1-ads*.89)*(reduce?.23:1)
 const phase=p.stride||0,energy=this.walk*(.56+this.run*.44)
 this.sway=Math.sin(phase+.4)*energy*damp
 this.bob=(-Math.sin(2*phase-.15)*.78-Math.cos(4*phase-.35)*.22)*energy*damp
 this.y=this.bob*.024-this.landing*.076*damp
 this.roll=(-this.side*.021+this.sway*.009)*damp
 this.pitch=this.shake*.019*Math.sin(95*t)-this.landing*.016*damp
 this.yaw=this.shake*.013*Math.cos(114*t)
 this.roll+=this.shake*.021*Math.sin(63*t)
 }
}
