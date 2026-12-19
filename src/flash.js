// Snapshot only at detonation. Keep a small frozen reference while vision
// recovers instead of copying or blurring full-resolution frames every tick.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export function exposure(time,start,end,power){
 const duration=end-start
 if(duration<=0||time>=end||time<start)return {veil:0,ghost:0}
 const t=(time-start)/duration
 const hold=.095+.23*power
 const veil=(.4+.6*smooth(power*1.85))*(1-smooth((t-hold)/(1-hold)))
 const ghost=Math.sin(Math.PI*t)*(.36+.54*power)
 return {veil,ghost}
}
export class Retina{
 trigger(power,start,end){
 this.power=power;this.start=start;this.end=end;this.fresh=true
 }
 render(ctx,canvas,w,h,time,dim){
 const {veil,ghost}=exposure(time,this.start,this.end,this.power)
 if(!veil&&!ghost)return
 if(this.fresh&&canvas){
 this.fresh=false
 const shot=this.shot??=document.createElement('canvas')
 shot.width=Math.min(480,canvas.width);shot.height=Math.max(1,Math.round(shot.width*h/w))
 const layer=shot.getContext('2d')
 layer.filter='grayscale(92%) contrast(125%) blur(1px)'
 layer.drawImage(canvas,0,0,shot.width,shot.height)
 }
 ctx.save()
 ctx.globalAlpha=veil
 ctx.fillStyle=dim?'#21262c':'#fffef6'
 ctx.fillRect(0,0,w,h)
 if(this.shot&&ghost>.001){
 const shift=ghost*w*.013
 ctx.globalAlpha=ghost*(1-veil*.92)
 ctx.globalCompositeOperation=dim?'source-over':'screen'
 ctx.drawImage(this.shot,-shift,-shift,w+shift*2,h+shift*2)
 ctx.globalAlpha=ghost*.36*(1-veil*.94)
 ctx.globalCompositeOperation='source-over'
 ctx.drawImage(this.shot,shift,0,w,h)
 }
 ctx.restore()
 }
}
