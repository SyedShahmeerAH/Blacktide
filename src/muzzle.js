import {isPistol} from './arsenal.js'
// Local distances in the view model, including the end of the muzzle device.
// The simulation uses the resting pose. Camera shake and hand animation are
// cosmetic and cannot extend the reach of a shot on the host.
export const barrels=[.914,.728,1.01,.846,.998,1.067,.255,.312,0,.771,1.019,.82].map((length,k)=>({
 length, bore:isPistol(k)?.026:0, sight:[.172,.09,.172,.095,.072,.172,.072,.072,0,.107,.104,.172][k],
 depth:isPistol(k)?.495:k===2||k===5||k===11?.472:.392
}))
export const viewFov=61
export const hipYaw=.231, hipPitch=.029, hipRight=.256,hipRoll=-.058
export const hipHeight=k=>isPistol(k)?.149:.246
export function outlet(k,ads,duck=0){
 const {length:L,bore:y,sight,depth}=barrels[k]
 if(ads)return {right:0,up:y-sight,forward:L+(isPistol(k)?.5:.392)}
 const z=L*Math.cos(hipYaw)-y*Math.sin(hipRoll)*Math.sin(hipYaw)
 return {right:hipRight-.014*duck-L*Math.sin(hipYaw)-y*Math.sin(hipRoll)*Math.cos(hipYaw),
 up:y*Math.cos(hipRoll)*Math.cos(hipPitch)+z*Math.sin(hipPitch)-hipHeight(k),
 forward:depth+z*Math.cos(hipPitch)-y*Math.cos(hipRoll)*Math.sin(hipPitch)}
}
