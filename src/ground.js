// A single overhead map carries stains, traffic wear, lamp pools and contact
// shadows. Both renderers sample it and use the same map-space coordinates.
export function pavement(g,img,id,n,blocks,stone=false,region={}){
 let seed=384+id
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const tile=(i,x,y,w,h)=>{
 const a=img.width/2,b=img.height/2
 g.drawImage(img,(i&1)*a+5,(i>>1)*b+5,a-10,b-10,x,y,w,h)
 }
 const world=(region.half??52)*2+3,s=n/world,wet=id===0,snow=id===2
 const mark=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const patch=(x,y,rx,ry,c)=>{
 g.save();g.translate(x,y);g.scale(rx,ry)
 const l=g.createRadialGradient(0,0,0,0,0,1)
 l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00')
 mark(-1,-1,2,2,l);g.restore()
 }
 const grid=Math.round((stone?29:wet?9:11)*world/107),len=n/grid
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++){
 g.save();g.translate((x+.5)*len,(y+.5)*len)
 g.scale(x%2?-1:1,y%2?-1:1)
 if(stone)g.drawImage(img,0,0,img.width/2-3,img.height*.45,-len/2-.5,-len/2-.5,len+1,len+1)
 else tile(wet?3:id,-len/2-.5,-len/2-.5,len+1,len+1)
 g.restore()
 }
 g.globalCompositeOperation='multiply'
 mark(0,0,n,n,['#848fa0','#ffeedd','#dbe5ef'][id])
 g.globalCompositeOperation='source-over'
 if(id===1&&!stone)mark(0,0,n,n,'#d4c2a9a1')
 g.translate(n/2,n/2);g.scale(s,s)
 g.save();g.scale(world/107,world/107)
 for(let j=0;j<120;j++){
 const radius=2+random()*10
 patch(random()*106-53,random()*106-53,radius,radius*.75,wet?'#101a2d4a':snow?'#ecfaff9b':'#f6c48961')
 }
 // Lanes and drainage follow the four approaches. Keep embedded markings
 // below cases and avoid flickering overlays on a coplanar mesh.
 for(let j=0;j<4;j++){
 g.save();g.rotate(j*Math.PI/2)
 if(wet){
 for(let i=-48;i<48;i+=6){
 mark(i,-48,5.98,.046,'#11192480')
 mark(i,-48,.04,6,'#18233182')
 if(i%12===0){
 mark(i,-48.3,2.35,.51,'#161c24');mark(i,-48.27,2.33,.035,'#7b8186')
 for(let a=0;a<2.31;a+=.17)mark(i+a,-48.23,.061,.4,'#505457')
 }
 }
 for(let i=-40;i<42;i+=4.4)mark(i,-46.82,2.4,.11,'#ddd8ba96')
 for(let z of [-43.13,-26,-17.5]){
 mark(z-2.38,-42,.109,14,'#c8923aa2')
 mark(z+2.38,-42,.109,14,'#c8923aa2')
 }
 for(let i=-45;i<=44;i+=9){
 mark(i,-51.42,8.8,.15,'#b78b53ce')
 for(let l=0;l<7;l++){
 g.save();g.translate(i+.29*l,-51.35);g.rotate(-.47)
 mark(0,0,.13,.81,'#dbb66889');g.restore()
 }
 }
 }
 // Two slightly irregular, worn wheel tracks across soft and hard surfaces.
 for(const x of [-34,-13,2.35,27]){
 const bend=random()*2.2
 for(let z=-52;z< -9;z+=.19){
 const offset=bend*Math.sin(z*.24+.48)
 for(const k of [-1.06,1.06]){
 const a=x+offset+k
 mark(a,z,.32,.2,wet?'#0f142429':snow?'#435a7625':'#573e2128')
 mark(a+.025,z,.27,.065,wet?'#090d1724':'#261b1420')
 }
 }
 }
 if(wet){
 // Soft pools from floodlights at the perimeter.
 for(const x of [-34,-6,22,45]){
 patch(x,-49.9,8,9,'#bfdaff5f')
 for(let n=0;n<58;n++){
 let v=random()
 mark(x+(random()-.5)*2.2,-52+10*v,random()*.53,.044,'#dcf4ff26')
 }
 }
 }
 g.restore()
 }
 for(let i=0;i<8000;i++){
 const x=random()*106-53,z=random()*106-53
 mark(x,z,random()*.14+.047,.05,random()>.25?'#15171e36':'#ffe7c329')
 }
 g.restore()
 for(const b of blocks){
 const w=b.w,d=b.d
 // Cast toward the opposite side of the sun, covering the whole footprint.
 const dx=b.h*.77,dz=-dx*.74
 g.fillStyle=wet?'#0e162c42':snow?'#17264152':'#23163873'
 g.beginPath()
 g.moveTo(b.x1,b.z2);g.lineTo(b.x1,b.z1);g.lineTo(b.x1+dx,b.z1+dz)
 g.lineTo(b.x2+dx,b.z1+dz);g.lineTo(b.x2+dx,b.z2+dz);g.lineTo(b.x2,b.z2);g.fill()
 for(let i=13;i>0;i--){
 const q=i*.082
 mark(b.x1-q,b.z1-q,w+2*q,d+2*q,wet?'#0609120d':'#2118160b')
 }
 if(wet&&b.type==='hut')for(let a of [-1,1]){
 let x=b.x,z=b.z
 if(w>d)z+=a*(d*.5+1.1)
 else x+=a*(w*.5+1.1)
 patch(x,z,5.2,5.2,'#ffab5257')
 for(let j=0;j<83;j++){
 const r=random()*5
 mark(x+(w>d?(random()-.5)*1.8:r*a),z+(w>d?r*a:(random()-.5)*1.8),.28*random()+.045,.046,'#ffb86247')
 }
 }
 }
 for(const [i,site] of (region.sites||[]).entries()){
 g.save();g.translate(site.x,site.z)
 g.strokeStyle=g.fillStyle=i?(wet?'#68dbea':'#087189'):(wet?'#ffc447':'#bc421d')
 g.globalAlpha=.86;g.lineWidth=.34;g.setLineDash([1.58,.51])
 g.beginPath();g.arc(0,0,site.r,0,2*Math.PI);g.stroke()
 g.font='bold 3.6px sans-serif';g.textAlign='center'
 for(let k=0;k<2;k++){
 g.fillText(site.name,0,5.45)
 for(const d of [-1,1])g.fillRect(d*2.5-.14,3.1,.28,2.4)
 g.rotate(Math.PI)
 }
 g.restore()
 }
}
