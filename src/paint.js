import * as T from 'three'
let seed=78
export const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
export function paint(w,h,fn,repeat=1){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true})
 fn(g,w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4
 return t
}
function grit(g,v){
 let a=g.getImageData(0,0,g.canvas.width,g.canvas.height),d=a.data
 for(let i=0;i<d.length;i+=4){let n=(rnd()+rnd()-1)*v;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
 g.putImageData(a,0,0)
}
const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
function wash(g,x,y,w,h,a,b){
 let l=g.createLinearGradient(x,y,x,y+h);l.addColorStop(0,a);l.addColorStop(1,b);rect(g,l,x,y,w,h)
}
function scuff(g,w,h,n){
 for(let i=0;i<n;i++){
 let x=rnd()*w,y=rnd()*h,r=rnd()
 rect(g,rnd()>.5?'#f6e9c53b':'#100e0990',x,y,1+r*r*8,rnd()*2)
 if(r>.935)wash(g,x,y,rnd()*8,15+rnd()*120,'#48271544','#331b0900')
 }
 wash(g,0,h*.73,w,h*.27,'#231a1000','#0c09065c');grit(g,23)
}
function label(g,t,x,y,h,color='#ebdfc4'){
 g.font='900 '+h+'px Arial';g.fillStyle=color;g.fillText(t,x,y)
}
export function cargo(color,end=false){
 return paint(end?384:1024,384,(g,w,h)=>{
 rect(g,color,0,0,w,h)
 if(!end){
 for(let x=16;x<w-25;x+=40){
 rect(g,'#0003',x,15,24,354);rect(g,'#0b040455',x,16,4,352);rect(g,'#f0d5ae54',x+21,15,4,354)
 }
 label(g,'◢  N O R D',88,182,65,'#f7f4e4d8')
 label(g,'P O R T    L O G I S T I C S',166,214,16)
 label(g,'BTLU   304871   3',817,58,19);label(g,'22G1',817,83,19)
 for(let j of [43,900])rect(g,'#efb849',j,350,79,12)
 }else{
 for(let x of [8,196])for(let i=0;i<4;i++){
 let y=17+i*90;rect(g,'#0c10142e',x,y,179,82);rect(g,'#0004',x,y,179,6);rect(g,'#fffc',x,y+81,179,1)}
 rect(g,'#151514',189,0,7,h)
 label(g,'BTLU  164723',214,50,16);label(g,'MAX. GR.  30,480',215,138,12);label(g,'TARE        2,230',215,155,12)
 rect(g,'#eab538',85,66,52,33);label(g,'2.6 m',90,87,14,'#191916')
 for(let x of [42,146,231,338]){
 rect(g,'#0008',x-3,3,16,h);rect(g,'#9b9c90',x,4,9,h);rect(g,'#ddd',x,4,2,h)
 for(let y of [40,184,270,331]){rect(g,'#282927',x-4,y,17,12);rect(g,'#c2bbaa',x-4,y,17,5)}
 rect(g,'#a79e8a',x+(x>190?-42:0),260,50,6)
 }}
 for(let i of [0,h-12]){rect(g,'#0c0c0b77',0,i,w,12);rect(g,'#ffffff66',0,i,w,3)}
 wash(g,0,8,w,62,'#0008','#16161300');scuff(g,w,h,w*3)
 })
}
export function siding(k){return paint(768,480,(g,w,h)=>{
 rect(g,k?'#64747a':'#b7b5aa',0,0,w,h)
 for(let i=0;i<w;i+=12){rect(g,'#151b2129',i,0,4,h);rect(g,'#ffffff50',i,0,1,h)}
 rect(g,'#242e32',0,44,w,101)
 for(let i=6;i<w;i+=48)for(let j=49;j<140;j+=46)wash(g,i,j,42,41,rnd()>.15?'#58707c':'#232a2f','#19212a')
 wash(g,0,145,w,22,'#0006','#0000')
 rect(g,'#d56022',0,165,w,24);rect(g,'#5d5b55',0,380,w,100)
 rect(g,'#252a2b',252,212,420,268)
 for(let j=225;j<480;j+=9){rect(g,'#7e8482',264,j,396,8);rect(g,'#b0afab',264,j,396,2)}
 wash(g,264,224,396,96,'#131414cc','#15151800')
 label(g,k?'B2':'A1',42,325,98,k?'#ebeddf':'#29343b')
 label(g,'KESTREL',46,351,24,k?'#ebeddf':'#29343b')
 for(let i of [6,740]){rect(g,'#292e2e',i,0,18,h);rect(g,'#878982',i,0,5,h)}
 wash(g,0,0,w,52,'#000a','#0000');scuff(g,w,h,4400)
})}
export function crate(){return paint(384,384,(g,w,h)=>{
 rect(g,'#8e795a',0,0,w,h)
 for(let x=0;x<w;x+=46){rect(g,'#191510aa',x,0,3,h);rect(g,'#dccca9',x+3,0,2,h)}
 for(let i=0;i<3000;i++)rect(g,rnd()>.5?'#4b361422':'#f3dfb929',rnd()*w,rnd()*h,2,rnd()*66)
 for(let x of [0,346]){rect(g,'#ab916d',x,0,38,h);rect(g,'#ab916d',0,x,w,38);rect(g,'#312d22',x===0?59:305,0,19,h)}
 for(let y of [8,356])for(let x of [12,356,178])rect(g,'#463621',x,y,8,8)
 rect(g,'#c9c2ab',180,74,107,61);for(let i=0;i<30;i++)rect(g,'#262422',186+i*3,79,rnd()*3,29)
 label(g,'KST 4-19',190,128,18,'#222');label(g,'↑↑',89,298,69,'#392b1b')
 scuff(g,w,h,1200)
})}
export function asphalt(){return paint(1024,1024,(g,w,h)=>{
 rect(g,'#74716b',0,0,w,h)
 for(let i=0;i<850;i++){
 let x=rnd()*w,y=rnd()*h,r=4+rnd()*85,l=g.createRadialGradient(x,y,1,x,y,r)
 l.addColorStop(0,rnd()>.5?'#efdfc41a':'#101d2824');l.addColorStop(1,'#47443800');rect(g,l,x-r,y-r,r*2,r*2)}
 for(let i=0;i<18;i++){
 let x=rnd()*w,y=rnd()*h,a=rnd()*6;g.beginPath();g.moveTo(x,y)
 for(let j=0;j<36;j++){a+=rnd()-.5;x+=Math.cos(a)*7;y+=Math.sin(a)*7;g.lineTo(x+rnd()*5,y+rnd()*5)}
 g.strokeStyle='#211e1e70';g.lineWidth=rnd()*2.5;g.stroke()}
 for(let i=0;i<5600;i++)rect(g,rnd()>.45?'#e0cbab52':'#14191c73',rnd()*w,rnd()*h,1+rnd()*4,rnd()*4)
 grit(g,56)
},10)}
export function metal(){return paint(256,256,(g,w,h)=>{
 rect(g,'#e2e2e2',0,0,w,h)
 for(let i=0;i<480;i++)rect(g,rnd()>.35?'#2624221a':'#fff8',rnd()*w,rnd()*h,rnd()*12,1)
 grit(g,32)
})}
export function facade(arena,k){
 return paint(768,480,(g,w,h)=>{
 if(arena===1){
 rect(g,k?'#bd8155':'#e8bb86',0,0,w,h)
 for(let y=0;y<h;y+=24)for(let x=-(y%48);x<w;x+=76){
 rect(g,rnd()>.5?'#57250718':'#fff2da10',x,y,74,23)
 }
 rect(g,'#683e2d77',0,398,w,82)
 for(let x=0;x<w;x+=29){rect(g,'#25494e',x,52,27,18);rect(g,'#ffffff79',x+3,54,21,2)}
 for(let x of [103,300,506,675]){
 g.fillStyle='#573222';g.beginPath();g.arc(x,155,40,Math.PI,0);g.lineTo(x+40,235);g.lineTo(x-40,235);g.fill()
 wash(g,x-36,155,72,78,'#1b1916','#302d24')
 for(let j=-31;j<35;j+=14)rect(g,'#996a42',x+j,146,4,88)
 rect(g,'#663e2a',x-48,233,96,9)
 }
 const x=k?486:111
 g.fillStyle='#704427';g.beginPath();g.arc(x+67,358,74,Math.PI,0);g.lineTo(x+141,480);g.lineTo(x-7,480);g.fill()
 for(let j=0;j<11;j++)rect(g,j%2?'#234647':'#2c5654',x+j*12,355,11,125)
 for(let j of [375,437])rect(g,'#151b1c',x,j,132,8)
 rect(g,'#20180e44',0,0,w,17)
 label(g,k?'04':'09',k?84:604,380,69,'#76351c')
 }else{
 wash(g,0,0,w,h,'#8f9faa','#c9d5d9')
 for(let i=0;i<w;i+=13){rect(g,'#14283f36',i,0,4,h);rect(g,'#fafbff81',i+4,0,1,h)}
 rect(g,'#20384d',0,55,w,112)
 for(let x=7;x<w;x+=65)wash(g,x,64,56,91,rnd()>.7?'#ffa552':'#46627d','#0f1a24')
 rect(g,'#233b51',0,300,w,180);rect(g,'#e3582b',0,282,w,23)
 rect(g,'#10181f',310,215,246,265)
 for(let y=230;y<480;y+=11){rect(g,'#6d7982',324,y,218,10);rect(g,'#c6cacc',324,y,218,2)}
 label(g,k?'R • 07':'R • 03',37,407,54)
 label(g,'ALPINE RELAY',40,440,21,'#92c6e4')
 }
 wash(g,0,0,w,55,'#25191488','#3f495100');scuff(g,w,h,3800)
 })
}
export function surface(id){
 return paint(768,768,(g,w,h)=>{
 rect(g,id===1?'#d9ae80':'#ccdde6',0,0,w,h)
 for(let i=0;i<750;i++){
 let x=rnd()*w,y=rnd()*h,r=10+rnd()*81,grad=g.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,rnd()<.45?'#63422921':'#fffef622');grad.addColorStop(1,'#6e4c3200');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<4000;i++)rect(g,rnd()>.5?'#28190830':'#fcffff77',rnd()*w,rnd()*h,rnd()*6,1+rnd()*1.7)
 for(let i=0;i<w;i+=12)for(let y of [113,176]){rect(g,'#42342424',i,y,6,15);rect(g,'#ffffff44',i+6,y,5,13)}
 grit(g,id===1?32:20)
 },10)
}
