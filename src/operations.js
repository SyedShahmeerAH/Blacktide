// The two objective arenas have independent lane layouts. Each squad
// spawns behind solid cover at the opposite end of the district.
export const operations=[
 {name:'Dry Dock',area:'Ship repair yard',hint:'Use the slipway to cross between the two loading bays.',color:'#ffa060',theme:0,half:78,
 sites:[{name:'A',x:-46,z:-28,r:8},{name:'B',x:44,z:-22,r:8}]},
 {name:'Alcazar',area:'Hilltop market',hint:'Split through the bazaar or rotate around the east terrace.',color:'#f2c790',theme:1,half:84,
 sites:[{name:'A',x:-48,z:-14,r:8},{name:'B',x:46,z:-38,r:8}]}
]
export function operationLayout(id){
 const {half,sites}=operations[id-3],dock=id===3
 const blocks=[],spawns=[]
 function block(x,z,w,d,h,type,paint=0){
 blocks.push({x,z,w,d,h,type,paint,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2})
 }
 const building=(x,z,w,d,h=7)=>block(x,z,w,d,h,'hut',blocks.length%4)
 const cover=(x,z,w,d,high=false)=>{
 if(dock)block(x,z,w,d,high?6:3,'box',blocks.length%6)
 else building(x,z,w,d,high?7.9:4.6)
 }
 for(const sign of [1,-1]){
 for(let j=0;j<6;j++)spawns.push({x:(j-2.5)*4*sign,z:(half-6-(j%2)*2)*sign})
 building(0,sign*(half-21),26,9,7)
 for(const s of [-1,1]){
 cover(s*31,sign*(half-18),16,4)
 building(s*(half-12),sign*(half-21),15,22,8)
 block(s*19,sign*(half-29),6,1,1.05,'wall')
 }
 }
 if(dock){
 // Two staggered piers frame a dry slipway and a service tunnel approach.
 for(const r of [[-31,26,18,23,8],[29,27,17,17,6],[-22,-19,11,24,6],[21,-17,10,25,8],[-65,-21,10,20,5],[63,2,11,27,7],[1,9,11,16,8]])building(...r)
 for(const r of [[-53,38,4,15],[-44,6,15,4,1],[-62,15,4,16],[-24,1,13,4],[-8,-20,4,17,1],[7,-35,16,4],[47,14,4,15,1],[28,2,18,4],[12,27,4,15],[55,38,14,4],[-8,37,14,4],[-49,-44,16,4],[49,-40,4,15],[4,-6,14,4],[-68,-42,13,4],[66,-31,4,13]])cover(...r)
 }else{
 // West courtyard opens into a diagonal market. The east site sits
 // deeper, with a long terrace approach and a covered center rotation.
 for(const r of [[-49,43,21,12],[-20,31,12,25,8],[18,39,19,12],[-32,-2,11,25],[-60,11,15,18],[-46,-38,21,11,9],[-23,-36,12,27],[6,-13,16,22,8],[43,13,19,22],[65,-18,13,30,9],[28,-36,10,22],[4,16,11,14],[-70,-28,9,17],[52,47,13,11],[65,27,9,14]])building(...r)
 for(const r of [[-7,-38,8,7],[28,1,7,14],[-39,21,10,7],[44,-11,16,6],[55,-54,11,6],[-7,50,7,6],[22,23,9,7],[-9,-11,6,14],[-69,37,6,13],[72,-43,7,8],[-5,3,9,6],[64,48,6,7]])cover(...r)
 }
 for(const [i,s] of sites.entries()){
 const dir=i?-1:1
 block(s.x-11*dir,s.z+1,3,6,2.3,'crate',i)
 block(s.x+7*dir,s.z+9,5,1,1.06,'wall')
 block(s.x+4*dir,s.z-11,3,3,2.3,'crate',2)
 block(s.x-6*dir,s.z+10,2,2,1.37,'crate')
 }
 // Irregular short cover breaks up long approaches. Keep clear of doors,
 // spawns and the playable site circles.
 for(const [i,[x,z]] of [[-17,47],[3,29],[-52,27],[-15,10],[-37,-5],[-12,-43],[22,-45],[41,40],[18,10],[-4,-29],[57,8],[38,-5],[-63,-4],[61,-45],[10,49],[-61,36],[16,-2],[33,44],[36,-54],[20,-54],[-42,-51],[4,-48],[28,-9],[-26,-43],[-56,-37],[-24,6]].entries()){
 if(!blocks.some(b=>Math.abs(x-b.x)<b.w/2+3&&Math.abs(z-b.z)<b.d/2+3)&&sites.every(s=>Math.hypot(s.x-x,s.z-z)>12))
 block(x,z,2.6,2.6,[1.4,2.2,1.7][i%3],'crate',i%3)
 }
 return {blocks,spawns,items:[]}
}
