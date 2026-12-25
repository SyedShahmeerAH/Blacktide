import {isPistol} from './arsenal.js'
import * as T from 'three'
// Spent shells only leave the ejection port. Live rounds stay on the
// host's flight path. The four reusable meshes share both geometries.
function shell(red){
 const sections=red?[[0,-29],[11,-29],[11,-26],[10,-26],[10,-13],[9.5,-12],[9.5,28],[8.2,28],[8.2,14],[0,14]]:
 [[0,-20],[6,-20],[6,-18],[4.8,-18],[4.8,-16],[6,-15],[5.8,9],[4.3,13],[4.3,20],[3.5,20],[3.5,14],[0,14]]
 const g=new T.LatheGeometry(sections.map(([x,y])=>new T.Vector2(x*.00125,y*.00125)),10)
 const colors=[],c=new T.Color()
 for(let i=0;i<g.attributes.position.count;i++){
 const j=i%sections.length
 c.setHex(j>=sections.length-2?0x241a0e:red&&j>4?0xb9371b:j===1||j===2||j===sections.length-3?0xd8b675:j===3?0x644527:0xad7741)
 colors.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g
}
export class Casings{
 constructor(scene){
 this.brass=shell(false);this.red=shell(true)
 const m=new T.MeshPhongMaterial({vertexColors:true,specular:0xffdfab,shininess:38})
 this.pool=Array.from({length:4},()=>{
 const mesh=new T.Mesh(this.brass,m);scene.add(mesh)
 return {mesh,start:new T.Vector3(),v:new T.Vector3()}
 })
 this.reset()
 }
 reset(){
 for(const q of this.pool){q.life=0;q.mesh.visible=false}
 this.last=-1;this.next=0
 }
 tick(p,gun,time,dt){
 const k=p.gun,age=time-p.shot,delay=k===5?.248:k===4?.174:0
 if(this.last!==p.shot&&age>=delay&&age<delay+.105&&k!==8&&p.hp>0&&p.drawAt<p.shot){
 this.last=p.shot
 const q=this.pool[this.next++%this.pool.length],m=q.mesh
 m.geometry=k===4?this.red:this.brass
 m.scale.set(.84,isPistol(k)?.48:k===1?.61:.79,.84)
 q.start.set(isPistol(k)?.036:.058,isPistol(k)?.04:.032,isPistol(k)?-.08:-.16).applyEuler(gun.rotation).add(gun.position)
 q.v.set(1.82+Math.random()*.51,.62+Math.random()*.38,.3+Math.random()*.28)
 q.spin=17+Math.random()*21;q.life=.38
 }
 for(const q of this.pool){
 if(q.life<=0)continue
 q.life=Math.max(0,q.life-dt)
 const m=q.mesh,t=.38-q.life
 m.visible=q.life>0
 m.position.copy(q.start).addScaledVector(q.v,t)
 m.position.y-=4.9*t*t
 m.rotation.set(.8+t*q.spin,-.58-t*11,.78+t*13)
 }
 }
}
