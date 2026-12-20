// Render cost and display cadence are separate. Browsers can limit RAF to
// 60 Hz even when a frame costs only a few milliseconds. Stop stepping down
// at a steady refresh plateau instead of chasing it to minimum resolution.
export class Governor{
 constructor(quality,soft,w,h,dpr){
 this.fast=quality===4
 this.auto=this.fast||quality===3
 this.target=this.fast?120:60
 const limit=pixels=>Math.sqrt(pixels/(w*h))
 this.upper=Math.min(dpr,soft?[.45,.62,.86,.78,.52][quality]:[.72,1,1.4,1,.91][quality],limit([950000,2100000,3500000,1800000,soft?235000:930000][quality]))
 this.lower=Math.min(this.upper,this.fast?Math.max(soft?.21:.34,limit(soft?103000:232000)):soft?.37:.54)
 this.scale=this.auto?Math.min(this.upper,Math.max(this.lower,this.fast?(soft?.39:.72):(soft?.65:1))):this.upper
 this.reset()
 }
 reset(){
 this.fps=this.frames=this.total=this.work=this.time=this.previous=this.cool=0
 this.plateau=false
 }
 sample(dt,ms){
 if(dt<=0||dt>.5)return this.scale
 this.time+=dt;this.frames++;this.total+=dt;this.work+=ms
 if(this.total<.68)return this.scale
 const fps=this.fps=this.frames/this.total,cost=this.work/this.frames
 this.total=0;this.frames=0;this.work=0
 if(!this.auto||this.time<1.2||this.time<this.cool){this.previous=fps;return this.scale}
 const capped=this.fast&&fps>=55&&fps<108&&cost<7.2&&Math.abs(fps-this.previous)<2.8
 this.plateau=capped||this.plateau&&fps>=55&&fps<108&&cost<7.8
 this.previous=fps
 const over=fps<this.target*.89&&!this.plateau
 const under=fps>=this.target*.975&&cost<790/this.target
 const next=Math.max(this.lower,Math.min(this.upper,this.scale*(over?fps<this.target*.61?.82:.91:under?1.055:1)))
 if(Math.abs(next-this.scale)>.009){
 this.scale=next
 this.cool=this.time+(under?2.8:1.1)
 }
 return this.scale
 }
}
