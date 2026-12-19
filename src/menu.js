export const $=s=>document.querySelector(s)
const paths={
 sound:'M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',
 settings:'M10 2h4l.6 2.3 2 .9 2.1-1.1 2.9 3-1.3 2 .8 2 1.9.6v3.2l-2.3.6-.9 1.8 1 2-2.9 2.5-2-1.2-2 .6-.6 1.8H10l-.7-2.2-2-.7-2 1-2.5-2.9 1-2-.8-2-2-.5v-3.4l2.2-.6 1-2-.9-2 2.8-2.3 2 1.2 1.5-.5Z M15.7 12.5a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0',
 pen:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 keyboard:'M2 5h20v14H2z M5 9h.5M9 9h.5M13 9h.5M17 9h.5 M5 12h.5M9 12h.5M13 12h.5M17 12h.5 M8 15h8',
 signal:'M3 20v-3m5 3v-7m5 7V9m5 11V5',
 group:'M15 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q5 1 5 6',
 change:'M7 10l5-5 5 5m-10 4 5 5 5-5',
 fast:'M4 5l7 7-7 7M13 5l7 7-7 7',
 close:'M5 5l14 14M5 19 19 5',
 br:'M2 12a10 9 0 0 1 20 0q-2-2-5 0-5-2-10 0-3-2-5 0Zm0 0 8.5 8M22 12l-8.5 8M7 12l3.5 7M17 12l-3.5 7M7 11q0-5 5-8 5 3 5 8M10 19h4v3h-4z',
 ffa:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M1 12h7m8 0h7M12 1v7m0 8v7M11 12h2',
 rifle:'M1 9h14v4H1zm14 1h8m-4-1v2M3 13l-2 4m8-4 2 4m-6-4v4M5 8V6h4v2'
}
export function icon(k){
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='br'?1.35:k==='fast'||k==='signal'?2.7:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
}
export function art(){
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
 const el=$('#title'),ctx=el.getContext('2d')
 el.width=1800;el.height=345
 function title(){
 ctx.clearRect(0,0,1800,345);ctx.font='380px Anton,Impact,sans-serif';ctx.fillStyle='#f3f4ef'
 let m=ctx.measureText('BLACKTIDE')
 ctx.save();ctx.scale(1796/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),339/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
 ctx.fillText('BLACKTIDE',m.actualBoundingBoxLeft+1,m.actualBoundingBoxAscent+2);ctx.restore()
 ctx.globalCompositeOperation='destination-out'
 for(let i=0;i<23500;i++){
 let x=Math.random()*1800,y=Math.random()*345,r=Math.random()
 ctx.fillStyle='rgba(0,0,0,'+(Math.random()*.81)+')';ctx.fillRect(x,y,r**5*5+.5,Math.random()*2.8)
 }
 ctx.globalCompositeOperation='source-over'
 }
 document.fonts.load('380px Anton').then(title,title)
 const rain=$('#rain'),c=rain.getContext('2d')
 let sparks=Array.from({length:90},()=>[Math.random(),Math.random(),Math.random()])
 let last=0
 function draw(t){
 requestAnimationFrame(draw)
 if($('#home').hidden||t-last<33||document.hidden)return
 last=t
 if(rain.width!==innerWidth||rain.height!==innerHeight){rain.width=innerWidth;rain.height=innerHeight}
 let w=innerWidth,h=innerHeight;c.clearRect(0,0,w,h)
 for(let [u,v,f] of sparks){
 let x=(u+20-t*.000022*f)%1*w,y=(v+t*.00044*(f+.25))%1*h
 c.strokeStyle='rgba(213,238,247,'+f*.16+')';c.beginPath();c.moveTo(x,y);c.lineTo(x-4*f,y+14*f);c.stroke()
 if(u<.52)continue
 x=(u+Math.sin(t*.001+v*35)*.02)*w;y=(1-(v+t*.00007*f)%1)*h
 c.fillStyle='rgba(255,131,42,'+(.7*y/h)+')';c.fillRect(x,y,2*f,4*f)
 }
 }
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)requestAnimationFrame(draw)
}
