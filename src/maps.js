import {operations,operationLayout} from './operations.js'
export const maps=[
 {name:'Port Kestrel',area:'Industrial harbor',hint:'Flank through the container stacks.',color:'#ff8749'},
 {name:'Sunfall',area:'Desert citadel',hint:'Fight through tight alleys to the central courtyard.',color:'#f1bb6d'},
 {name:'Frostline',area:'Alpine relay',hint:'Watch the long sightlines between research stations.',color:'#85dafa'},
 ...operations]
export const themeOf=id=>maps[id]?.theme??id
export const halfSize=id=>maps[id]?.half??52
export function layout(id){
 if(maps[id]?.sites)return operationLayout(id)
 const blocks=[],spawns=[],items=[]
 function block(x,z,w,d,h,type,paint=0){blocks.push({x,z,w,d,h,type,paint,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2})}
for(let k=0;k<4;k++){
 function rot(x,z){return [[x,z],[-z,x],[-x,-z],[z,-x]][k]}
 function add(x,z,w,d,h,type,c){block(...rot(x,z),...k%2?[d,w]:[w,d],h,type,c)}
 for(const [x,z] of [[0,49],[23,43],[39,30]]){let [a,b]=rot(x,z);spawns.push({x:a,z:b})}
 if(!id){
 add(11,45,12,3,3,'box',k)
 add(32,39,3,12,6,'box',k+2)
 add(43,40,6,7,5.4,'hut',k)
 add(7,32,3,12,k%2?3:6,'box',k+1)
 add(21,29,12,8,6.4,'hut',k+1)
 add(39,20,12,3,3,'box',k+3)
 add(29,12,3,12,3,'box',k+1)
 add(17,12,10,3,3,'box',k)
 add(4,10,3,9,3,'box',k+2)
 add(2,22,5,.85,1.04,'wall')
 add(16,38,5,.85,1.04,'wall')
 add(47,28,1,6,1.04,'wall')
 add(21,20,4,1,1.04,'wall')
 for(let [x,z,h] of [[-4,40,1.8],[1,37,1.2],[5,16,1.3],[21,9,1.5],[35,29,1.3],[36,15,2.35],[26,42,1.5],[12,22,2.3],[35,5,1.45],[10,3,1.25]]){
 add(x,z,2,2,h,'crate',k)
 }
 for(let [x,z,t] of [[-2,30,0],[25,37,1],[45,12,0],[14,16,1],[8,7,0]]){
 const [a,b]=rot(x,z);items.push({x:a,z:b,t})} }else{
 const specs=id===1?[
 [10,40,14,7,5.4],[31,41,7,9,7.8],[43,34,6,5,3.6],[22,28,8,14,5.5],
 [39,22,14,6,4.2],[8,23,8,8,7],[5,10,3,8,3.4],[17,13,10,5,4.5],
 [31,8,6,10,6.5],[43,8,8,4,3.5],[12,33,7,1,1.04,'wall'],[28,17,1,6,1.04,'wall'],
 [21,39,2,2,1.28,'crate'],[2,31,2,2,2.3,'crate'],[13,7,2,2,1.1,'crate'],[34,31,2,2,1.38,'crate'],
 [38,14,2,2,2,'crate'],[3,3,2,2,1.18,'crate']]:
 [[16,42,6,9,4],[39,39,12,7,6.2],[26,27,15,7,5],[7,30,3,12,3,'box'],
 [41,18,8,10,4],[25,8,13,5,4.6],[12,13,6,7,6.4],[3,20,6,.86,1.04,'wall'],
 [30,37,1,6,1.04,'wall'],[41,6,10,1,1.04,'wall'],[26,17,6,1,1.04,'wall'],
 [16,34,2,2,2.3,'crate'],[7,40,2,2,1.24,'crate'],[39,28,2,2,1.2,'crate'],
 [30,21,2,2,1.45,'crate'],[18,6,2,2,1.4,'crate'],[7,5,2,2,1.24,'crate']]
 for(let j=0;j<specs.length;j++){
 const [x,z,w,d,h,type='hut']=specs[j];add(x,z,w,d,h,type,(k+j)%4)
 }
 for(const [x,z,t] of id===1?[[2,41,0],[30,30,1],[48,22,0],[12,16,1],[3,6,0]]:[[2,36,0],[28,42,1],[44,28,0],[18,17,1],[6,9,0]]){
 const [a,b]=rot(x,z);items.push({x:a,z:b,t})
 }
 }
 }
 if(id!==1)block(0,0,2.3,2.3,1.1,'crate')
 return {blocks,spawns,items}
}
