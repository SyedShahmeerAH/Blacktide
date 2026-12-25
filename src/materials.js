import {pavement} from './ground.js'
// All material sheets load while the lobby is open. A slow connection still
// allows play. Existing textures update in place when decoding completes.
import * as T from 'three'
import {paint} from './paint.js'
const urls=['fieldkit.webp','terrain.webp','facades.webp','atelier.webp','quay.webp','horizons.webp','sky.webp','court.webp']
const sheets=[],pending=urls.map(()=>[]),cache=new Map()
let started=false
export function primeMaterials(){
 if(started)return
 started=true
 for(const [i,url] of urls.entries()){
 const done=image=>{
 sheets[i]=image
 for(const paint of pending[i])paint(image)
 pending[i].length=0
 }
 new T.TextureLoader().load(url,t=>done(t.image),undefined,()=>done(null))
 }
}
function finish(t,sheet,fn){
 const apply=image=>{
 if(!image)return
 const c=t.image,g=c.getContext('2d')
 g.save();fn(g,image,c.width,c.height);g.restore()
 t.needsUpdate=true
 }
 if(sheets[sheet]===undefined)pending[sheet].push(apply)
 else apply(sheets[sheet])
 return t
}
function cell(g,img,idx,w,h,fraction=1){
 const x=img.width/2,y=img.height/2
 g.drawImage(img,(idx%2)*x+4,(idx>>1)*y+4,(x-8)*fraction,y-8,0,0,w,h)
}
const fill=(g,c,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h)}
function light(g,w,h){
 const v=g.createLinearGradient(0,0,0,h)
 v.addColorStop(0,'#0e17286b');v.addColorStop(.085,'#0e172800')
 v.addColorStop(.72,'#26190e00');v.addColorStop(.96,'#1a171536');v.addColorStop(1,'#0e101870')
 fill(g,v,w,h)
}
function materialTile(idx){
 if(cache.has(idx))return cache.get(idx)
 const t=paint(512,512,(g,w,h)=>fill(g,['#555960','#505055','#686550','#9b9da3'][idx],w,h))
 finish(t,0,(g,img,w,h)=>{
 cell(g,img,idx,w,h)
 // Soft midtones on cloth keep the fiber detail visible under direct light.
 if(idx===1){g.globalAlpha=.32;fill(g,'#777971',w,h)}
 if(idx===0){g.globalAlpha=.48;fill(g,'#535961',w,h)}
 if(idx===3){g.globalAlpha=.24;fill(g,'#9da7b0',w,h)}
 })
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.userData.tile=true;cache.set(idx,t);return t
}
// The dorsal panel and finger leather are unwrapped to their own UVs.
// Only the gunmetal and stock use a continuous world-scale projection.
function surface(i){
 if(cache.has(i+4))return cache.get(i+4)
 const t=paint(512,512,(g,w,h)=>fill(g,['#82705b','#433731','#45474b','#78422c'][i],w,h))
 finish(t,3,(g,img,w,h)=>{
 cell(g,img,i,w,h)
 if(i===0||i===1){
 g.globalCompositeOperation='color'
 fill(g,i?'#494841':'#625e50',w,h)
 g.globalCompositeOperation='source-over'
 }
 })
 t.wrapS=t.wrapT=i<2?T.ClampToEdgeWrapping:T.MirroredRepeatWrapping
 t.userData.tile=i>=2;cache.set(i+4,t);return t
}
// Stitches are painted once in texture space. The guard can then bend
// over every individual joint without a mesh per thread.
function padMap(){
 if(cache.has('pad'))return cache.get('pad')
 const t=paint(128,192,(g,w,h)=>fill(g,'#554d40',w,h))
 finish(t,0,(g,img,w,h)=>{
 cell(g,img,1,w,h,.64)
 g.globalCompositeOperation='multiply';fill(g,'#b5a789',w,h)
 g.globalCompositeOperation='source-over'
 for(const x of [7,121]){
 g.fillStyle='#0e0f0e99';g.fillRect(x-5,0,10,h)
 g.fillStyle='#908570'
 for(let y=0;y<h;y+=13)g.fillRect(x-1,y,2,8)
 }
 for(const y of [61,88,115]){
 const l=g.createLinearGradient(0,y,0,y+24)
 l.addColorStop(0,'#686760');l.addColorStop(.22,'#494946');l.addColorStop(.84,'#292a28');l.addColorStop(1,'#080a09')
 g.fillStyle=l;g.beginPath();g.roundRect(17,y,94,21,8);g.fill()
 }
 })
 cache.set('pad',t);return t
}
export function finishKit(soft){
 function coat(idx,color,span,roughness,metalness,relief){
 const map=idx>=4?surface(idx-4):materialTile(idx)
 const m=new T.MeshStandardMaterial({map,color,roughness,metalness})
 if(idx===3&&metalness===.5)m.emissive.setHex(0x171c23)
 if(idx===3&&metalness===.42){m.emissive.setHex(0x394653);m.color.multiplyScalar(1.54)}
 if(!soft&&relief){m.bumpMap=map;m.bumpScale=relief}
 if(span)m.userData.span=span
 return m
 }
 const worn=coat(6,0xffffff,.235,.39,.48,.00024)
 worn.color.multiplyScalar(1.41)
 worn.emissive.setHex(0x0d1115)
 const trim=coat(3,0xb8c0ca,.19,.32,.5,.00023)
 const grip=coat(1,0x777c7a,.059,.69,.03,.00052)
 return {
 black:coat(6,0x818992,.31,.49,.32,.00012),mid:worn,steel:trim,
 glove:coat(1,0x897d6a,.108,.91,.01,.00036),grip,
 pad:new T.MeshStandardMaterial({map:padMap(),roughness:.78}),
 hide:coat(5,0xd0c8b9,0,.87,.015,.00028),
 dorsal:coat(4,0xf7f3e8,0,.78,.025,.00047),
 walnut:coat(7,0xfff4e4,.384,.48,.06,.00024),
 seam:coat(1,0xdfbe96,.036,.78,.02,0),
 cloth:coat(2,0x919991,.24,.94,.01,.00046),
 orange:coat(3,0xff9a39,.085,.53,.12,.00032),
 edge:coat(3,0xeef5ff,.32,.23,.42,.00013)
 }
}
// Project each triangle on its dominant plane after the part's transform.
// Scratches retain their scale across the receiver, rail and moving pieces.
export function projectUV(geo,span){
 const {position:p,normal:n,uv}=geo.attributes
 for(let i=0;i<p.count;i+=3){
 const x=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2))
 const y=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2))
 const z=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2))
 const top=y>x&&y>z,front=z>=x&&z>=y
 for(let j=i;j<i+3;j++){
 const u=front?p.getX(j):-p.getZ(j),v=top?p.getX(j):p.getY(j)
 uv.setXY(j,16+u/span,16+v/span)
 }
 }
}
export function floorMap(arena,blocks,stone=false,region={}){
 const t=paint(2048,2048,(g,w,h)=>fill(g,['#364354','#bf926b','#c1d2e2'][arena],w,h))
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4
 const shapes=blocks.slice()
 return finish(t,stone?7:arena?1:4,(g,img,w)=>pavement(g,img,arena,w,shapes,stone,region))
}
// Keep lane markings and shadow footprints in world space. A second
// sample holds the close-up grain, so the large map stays at 2048 pixels.
export function pavementMaterial(id,blocks,soft,region={}){
 const size=(region.half??52)*2+3
 const material=new T.MeshBasicMaterial({map:floorMap(id,blocks,soft&&id===1,region)})
 if(soft)return material
 const detail=paint(512,512,(g,w,h)=>fill(g,['#595b5e','#bda889','#b6c2cc'][id],w,h))
 finish(detail,[4,7,1][id],(g,img,w,h)=>{
 if(id===1)g.drawImage(img,0,0,img.width/2-3,img.height*.45,0,0,w,h)
 else cell(g,img,id,w,h)
 })
 detail.wrapS=detail.wrapT=T.MirroredRepeatWrapping
 material.addEventListener('dispose',()=>detail.dispose())
 material.customProgramCacheKey=()=>'pavement-'+id+'-'+size
 material.onBeforeCompile=shader=>{
 shader.uniforms.surfaceTexture={value:detail}
 const stone=id===1,wet=id===0
 const mixSurface=stone?
 'diffuseColor.rgb *= mix(vec3(1.), grain * vec3(1.83,2.18,2.54), .78);':
 wet?`
 diffuseColor.rgb *= clamp(0.44 + 4.4*grain.g, .61, 1.44);
 vec3 direction = normalize(cameraPosition - vec3((vMapUv.x-.5)*${size}.,0.,(.5-vMapUv.y)*${size}.));
 float wetness = smoothstep(.102, .20, grain.g);
 float sky = (1. - max(direction.y,0.));
 diffuseColor.rgb += vec3(.038,.071,.123)*wetness*sky*sky*sky;
 `:'diffuseColor.rgb *= clamp(.49 + .9*grain.g, .63, 1.31);'
 shader.fragmentShader='uniform sampler2D surfaceTexture;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 grain = texture2D(surfaceTexture, vMapUv * ${Math.round((stone?29:19)*size/107)}.).rgb;
 ${mixSurface}
 `)
 }
 return material
}
export function panorama(id){
 const t=paint(2048,720,(g,w,h)=>fill(g,['#42618a','#b4c9cf','#94afc8'][id],w,h))
 t.wrapT=T.ClampToEdgeWrapping;t.wrapS=T.RepeatWrapping;t.repeat.x=-1
 t.userData.horizon=[.93,.907,.806][id]
 return finish(t,id===2?6:5,(g,img,w,h)=>{
 const panel=id===2?img.height:img.height/2
 g.drawImage(img,0,id===1?panel+2:2,img.width,panel-4,0,0,w,h)
 // Feather only the outside edges, leaving the main skyline sharp.
 const q=64,L=g.getImageData(0,0,q,h),R=g.getImageData(w-q,0,q,h)
 for(let y=0;y<h;y++)for(let j=0;j<q;j++){
 const a=.5*(1-j/q)**2,l=4*(q*y+j),r=4*(q*(y+1)-1-j)
 for(let k=0;k<3;k++){
 const d=(R.data[r+k]-L.data[l+k])*a
 L.data[l+k]+=d;R.data[r+k]-=d
 }
 }
 g.putImageData(L,0,0);g.putImageData(R,w-q,0)
 const fade=g.createLinearGradient(0,0,0,h*.17)
 const zenith=['#122c49','#98bad2','#729bb9'][id]
 fade.addColorStop(0,zenith);fade.addColorStop(.14,zenith);fade.addColorStop(1,zenith+'00')
 g.fillStyle=fade;g.fillRect(0,0,w,h*.17)
 })
}
export function cement(arena){
 return finish(paint(512,256,(g,w,h)=>fill(g,'#93918e',w,h)),1,(g,img,w,h)=>{
 cell(g,img,3,w,h)
 g.globalCompositeOperation='multiply';fill(g,['#d7dfde','#f4b979','#ccdcee'][arena],w,h)
 g.globalCompositeOperation='source-over'
 for(const x of [22,244,484])for(const y of [42,183]){
 g.fillStyle='#15181888';g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill()
 g.fillStyle='#eee9d285';g.fillRect(x-2,y+4,5,2)
 }
 light(g,w,h)
 })
}
export function elevation(id,k,side=false){
 const t=paint(side?448:768,512,(g,w,h)=>fill(g,['#747878','#bc8057','#98a7b3'][id],w,h))
 if(id===1&&(side||k))return finish(t,7,(g,img,w,h)=>{
 cell(g,img,1,w,h)
 g.globalCompositeOperation='multiply'
 fill(g,k?'#dfcfb8':'#faeedd',w,h)
 g.globalCompositeOperation='source-over'
 light(g,w,h)
 })
 if(!id&&(side||k))return finish(t,4,(g,img,w,h)=>{
 cell(g,img,1,w,h)
 light(g,w,h)
 })
 return finish(t,2,(g,img,w,h)=>{
 g.save()
 if(k){g.translate(w,0);g.scale(-1,1)}
 cell(g,img,id,w,h,side?(id===0?.88:.58):1)
 g.restore()
 if(k){
 g.globalCompositeOperation='multiply'
 fill(g,['#a0c3cf','#e0c8b4','#b6d0e4'][id],w,h)
 g.globalCompositeOperation='source-over'
 }
 const x=(k?.78:.22)*w
 if(id===2){
 g.save();g.translate(x,390)
 g.fillStyle=id===1?'#4a210eb0':'#122534c9'
 g.font='bold 50px sans-serif';g.textAlign='center'
 g.fillText((id===2?'R':'0')+((side?5:1)+k),0,0)
 g.restore()
 }else if(id===0){
 g.fillStyle='#17262bac';g.fillRect(w*.4,275,w*.20,62)
 g.fillStyle='#ffe8bc';g.font='bold 41px sans-serif';g.textAlign='center'
 g.fillText((side?'B':'A')+(k+1),w/2,320)
 }
 light(g,w,h)
 })
}
export function courtyardTile(i){
 return finish(paint(384,384,(g,w,h)=>fill(g,i===2?'#4e746e':'#bb7b52',w,h)),7,(g,img,w,h)=>{
 cell(g,img,i,w,h)
 if(i===2)light(g,w,h)
 })
}
export function containerMap(t,end){
 return finish(t,2,(g,img,w,h)=>{
 g.globalCompositeOperation='overlay';g.globalAlpha=end?.46:.9
 if(end)cell(g,img,3,w,h)
 else{
 // Two sections give the corrugations a consistent physical width.
 cell(g,img,3,w/2,h)
 g.translate(w/2,0);cell(g,img,3,w/2,h)
 }
 })
}
export function weather(t,variant=0){
 return finish(t,4,(g,img,w,h)=>{
 if(variant===1){g.translate(w,0);g.scale(-1,1)}
 cell(g,img,2,w,h)
 if(variant===2){g.globalCompositeOperation='multiply';fill(g,'#acaeaa',w,h)}
 g.globalCompositeOperation='source-over'
 if(variant!==1){
 g.fillStyle='#1e212199';g.fillRect(w*.13,h*.14,w*.21,h*.104)
 g.font='bold 30px monospace';g.fillStyle='#efe6c9';g.fillText(variant===2?'K 8':'03',w*.16,h*.219)
 }
 light(g,w,h)
 })
}
