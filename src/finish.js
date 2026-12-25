import * as T from 'three'
// An occupancy grid approximates contact shadows in the resting grip. Sample
// the curved faces, not just the corners of a large flat receiver panel.
// The small grid is reused across the loadout. No frame-time AO pass.
const size=0.012, grid=new Uint8Array(80*64*128)
const cell=(x,y,z)=>Math.floor(x/size+40)+80*(Math.floor(y/size+36)+64*Math.floor(z/size+96))
const weights=[]
for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
 const d=Math.sqrt(x*x+y*y+z*z)
 if(d>0&&d<=2.3)weights.push([x/d,y/d,z/d,x+80*(y+64*z),1/d])
}
export function contactShade(model,soft){
 grid.fill(0)
 model.traverse(o=>{
 if(!o.isMesh||!o.material.isMeshStandardMaterial)return
 const v=o.geometry.attributes.position.array
 for(let i=0;i<v.length;i+=9){
 const x=v[i],y=v[i+1],z=v[i+2]
 const a=v[i+3]-x,b=v[i+4]-y,c=v[i+5]-z,d=v[i+6]-x,e=v[i+7]-y,f=v[i+8]-z
 const m=Math.min(26,1+Math.floor(Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d),Math.abs(e),Math.abs(f))/size))
 for(let j=0;j<=m;j++){
 const p=j/m
 for(let l=0;l<=m-j;l++){
 const q=l/m
 grid[cell(x+a*p+d*q,y+b*p+e*q,z+c*p+f*q)]=1
 }
 }
 }
 })
 model.traverse(o=>{
 if(!o.isMesh||!o.material.isMeshStandardMaterial)return
 const {position,normal}=o.geometry.attributes
 const v=position.array,n=normal.array,colors=soft?new Float32Array(position.count/3):new Float32Array(v.length)
 for(let i=0;i<v.length;i+=soft?9:3){
 const j=cell(v[i],v[i+1],v[i+2]),x=n[i],y=n[i+1],z=n[i+2]
 let occ=0
 for(let h=0;h<weights.length;h++){
 const w=weights[h]
 if(grid[j+w[3]])occ+=Math.max(0,x*w[0]+y*w[1]+z*w[2]-.17)*w[4]
 }
 const shade=1-Math.min(.67,Math.max(0,occ-1.12)*.126)
 if(soft)colors[i/9]=Math.sqrt(shade)
 else colors[i]=colors[i+1]=colors[i+2]=shade
 }
 if(soft)o.userData.contact=colors
 else{o.geometry.setAttribute('color',new T.BufferAttribute(colors,3));o.material.vertexColors=true}
 })
}
// Room-scale reflections for small machined surfaces. Broad light banks read
// on a moving bevel even on devices without screen-space reflections.
export function studioMap(){
 const w=128,h=64,data=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++){
 const u=(i%w+.5)/w,v=(Math.floor(i/w)+.5)/h
 let l=v>.48?.22+.48*(v-.48):.033
 if(v>.49&&v<.56)l+=.26
 if(v>.46&&v<.76&&Math.abs(u-.12)<.031||v>.32&&v<.64&&Math.abs(u-.82)<.023)l=.98
 if(v>.72&&v<.81)l=.91
 if(v<.46&&v>.43&&u>.47&&u<.59)l=.4
 data[i*4]=l*203;data[i*4+1]=l*227;data[i*4+2]=l*255;data[i*4+3]=255
 }
 const map=new T.DataTexture(data,w,h,T.RGBAFormat)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
 return map
}
const lightSets=[
 [0xbdd8ff,0xffcb94,0xccdeff,0x625f69,3.55,2.24,1.09],
 [0xffe1bc,0xc3dfff,0xffedd1,0xb58c64,3.68,1.72,1.37],
 [0xd4eaff,0xb9cfe6,0xe3f1ff,0x899eb3,3.58,1.95,1.63]
]
export function illuminate(view,id){
 const [key,rim,sky,bounce,k,r,a]=lightSets[id]
 view.key.color.setHex(key);view.key.intensity=view.keyLevel=k
 view.rim.color.setHex(rim);view.rim.intensity=view.rimLevel=r
 view.fill.color.setHex(sky);view.fill.groundColor.setHex(bounce);view.fill.intensity=a
 view.vm.environmentIntensity=.38
}
