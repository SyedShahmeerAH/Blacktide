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
export function cargo(color,end=false,variant=0){
 const serial="BTLU  "+(304871+variant*40437)
 return paint(end?384:1024,384,(g,w,h)=>{
 rect(g,color,0,0,w,h)
 if(!end){
 for(let x=16;x<w-25;x+=40){
 rect(g,'#0003',x,15,24,354);rect(g,'#0b040455',x,16,4,352);rect(g,'#f0d5ae54',x+21,15,4,354)
 }
 if(variant===2){
 label(g,'N O R D',98,178,49,'#f7f4e4b5')
 label(g,'P O R T    L O G I S T I C S',99,209,13)
 }else if(variant===0||variant===4){
 rect(g,'#13141645',78,49,136,62)
 label(g,'C '+(24+variant),88,95,47,'#e8debecc')
 }
 label(g,serial,817,58,19);label(g,'22G1',817,83,19)
 for(let j of [43,900])rect(g,'#efb849',j,350,79,12)
 }else{
 for(let x of [8,196])for(let i=0;i<4;i++){
 let y=17+i*90;rect(g,'#0c10142e',x,y,179,82);rect(g,'#0004',x,y,179,6);rect(g,'#fffc',x,y+81,179,1)}
 rect(g,'#151514',189,0,7,h)
 label(g,serial,214,50,16);label(g,'MAX. GR.  30,480',215,138,12);label(g,'TARE        2,230',215,155,12)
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
