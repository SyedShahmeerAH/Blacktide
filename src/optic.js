// Etched glass is drawn once per viewport and magnification. The world
// underneath is rendered at the zoomed field of view by the main camera.
export function magnified(id){return id===2||id===5||id===11}
let mask,key
export function glass(ctx,w,h,k,ads){
 if(!magnified(k)||ads<.47)return
 const fade=Math.min(1,(ads-.47)/.36)
 const ratio=ctx.canvas.width/w
 const next=[w,h,k,ratio].join('/')
 if(next!==key){
 const c=document.createElement('canvas')
 c.width=ctx.canvas.width;c.height=ctx.canvas.height
 const g=c.getContext('2d')
 g.scale(ratio,ratio);g.translate(w/2,h/2)
 const r=Math.min(w,h)*(k===11?.39:.426),tau=Math.PI*2
 function ring(radius,line,color){
 g.beginPath();g.arc(0,0,radius,0,tau);g.strokeStyle=color;g.lineWidth=line;g.stroke()
 }
 const vignette=g.createRadialGradient(0,0,0,0,0,r)
 for(const [u,c] of [[0,'#d6f7ff00'],[.63,'#80f7ff03'],[.87,'#00234217'],[.955,'#00142686'],[1,'#02070cf9']])vignette.addColorStop(u,c)
 g.fillStyle=vignette;g.fillRect(-w/2,-h/2,w,h)
 const bevel=g.createLinearGradient(-r,-r,.8*r,r)
 for(const [u,c] of [[0,'#0b1014'],[.27,'#67737c'],[.41,'#171d22'],[.77,'#06080b'],[1,'#29333a']])bevel.addColorStop(u,c)
 ring(r*1.043,r*.083,'#12171a')
 ring(r*1.07,r*.012,bevel);ring(r*1.009,r*.014,bevel)
 ring(r*1.03,1,'#04070a');ring(r*1.052,1,'#ffffff13')
 for(let j=0;j<160;j++){
 g.rotate(tau/160);g.fillStyle=j%10?'#c7ccce24':'#e9e8db6a'
 g.fillRect(-.65,-r*1.058,1.3,j%10?r*.011:r*.023)
 }
 const steel='#111416'
 g.fillStyle=steel
 const scale=r/12
 for(let j=0;j<4;j++){
 g.rotate(Math.PI/2)
 g.fillRect(4,-.57,r-4,1.14)
 if(j!==3)g.fillRect(r*.67,-2.3,r*.32,4.6)
 if(k!==11)for(let n=1;n<=7;n++){
 const len=n%2?2.65:4.6
 g.fillRect(scale*n-.59,-len,1.18,len*2)
 }
 }
 if(k===11)ring(r*.155,2.1,steel)
 if(k===5){
 for(let n=2;n<=6;n++)for(const side of [-1,1])for(let j=1;j<n;j++){
 g.fillRect(side*scale*j-1,scale*n-1,2,2)
 }
 }
 g.fillStyle='#ef4325';g.beginPath();g.arc(0,0,1.65,0,tau);g.fill()
 mask=c;key=next
 }
 ctx.save();ctx.globalAlpha=fade;ctx.drawImage(mask,0,0,w,h);ctx.restore()
}
