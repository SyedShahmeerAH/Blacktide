import {themeOf} from './maps.js'
// Software rasterizer for browsers without WebGL 2. Reuses the scene graph,
// drawing near-clipped triangles with a reciprocal-depth buffer and perspective UVs.
import {Matrix4,Color,Vector3,Frustum,Box3} from 'three'
import {arena} from './sim.js'
const tmp=new Color(),normal=new Vector3(),matrix=new Matrix4(),clip=new Frustum()
const texCache=new WeakMap(),palette=new WeakMap(),staticPlanes=new WeakMap()
const inv=new Matrix4(),localEye=new Vector3()
const localClip=new Frustum(),projection=new Matrix4(),handBounds=new WeakMap()
// Cull complete sections of the forearm and stock that are below or
// behind the view. These meshes move as rigid pieces during an inspection.
function sections(g){
 let list=handBounds.get(g)
 if(list)return list
 list=[]
 const p=g.attributes.position,q=new Vector3()
 for(let i=0;i<p.count;i+=96){
 const b=new Box3(),last=Math.min(p.count,i+96)
 for(let j=i;j<last;j++)b.expandByPoint(q.fromBufferAttribute(p,j))
 list.push(b)
 }
 handBounds.set(g,list)
 return list
}
// A static triangle can be rejected by testing the eye against its plane
// before projecting vertices or reading UVs. Cache area for subpixel LOD.
function planes(g){
 if(staticPlanes.has(g))return staticPlanes.get(g)
 const pos=g.attributes.position,p=new Float32Array(pos.count/3*5)
 const A=new Vector3(),B=new Vector3(),C=new Vector3()
 for(let i=0,j=0;i<pos.count;i+=3,j+=5){
 A.fromBufferAttribute(pos,i);B.fromBufferAttribute(pos,i+1).sub(A)
 C.fromBufferAttribute(pos,i+2).sub(A);B.cross(C)
 p[j+4]=B.length()
 B.normalize().toArray(p,j);p[j+3]=A.dot(B)
 }
 staticPlanes.set(g,p);return p
}
function rgb(o,col){
 const key=col||o.material
 let v=palette.get(key)
 if(v)return v
 if(!col){
 v=tmp.copy(o.material.color).convertLinearToSRGB().toArray()
 }else{
 v=new Float32Array(col.length)
 for(let i=0;i<v.length;i+=3)tmp.fromArray(col,i).convertLinearToSRGB().toArray(v,i)
 }
 palette.set(key,v)
 return v
}
function pixels(map,floor=false){
 if(!map?.image?.width)return null
 const prior=texCache.get(map)
 if(prior&&prior.version===map.version)return prior
 let src=map.image
 if(map.userData.tile){
 // Pre-mirror once. The hot path only needs a bit mask for repeating UVs.
 const o=document.createElement('canvas');o.width=o.height=1024
 const g=o.getContext('2d',{willReadFrequently:true})
 for(const i of [-1,1])for(const j of [-1,1]){
 g.setTransform(i,0,0,j,512,512);g.drawImage(src,0,0,512,512)
 }
 src=o
 }
 let w=src.width,h=src.height
 if(!src.getContext){
 let o=document.createElement('canvas');o.width=w;o.height=h
 o.getContext('2d').drawImage(src,0,0);src=o
 }
 let data=map.userData.tile?null:new Uint32Array(src.getContext('2d').getImageData(0,0,w,h).data.buffer)
 let tx={w,h,data,horizon:map.userData.horizon,version:map.version,tile:map.userData.tile===true}
 if(floor||tx.tile){
 const mip=document.createElement('canvas');const side=floor?768:256;mip.width=mip.height=side
 const context=mip.getContext('2d',{willReadFrequently:true})
 context.imageSmoothingQuality='high';context.drawImage(src,0,0,side,side)
 tx.small=new Uint32Array(context.getImageData(0,0,side,side).data.buffer)
 };texCache.set(map,tx);return tx
}
const vertex=()=>({x:0,y:0,z:0,u:0,v:0})
function transform(v,n,p,uv,m){
 let i=n*3,x=p[i],y=p[i+1],z=p[i+2]
 v.x=m[0]*x+m[4]*y+m[8]*z+m[12]
 v.y=m[1]*x+m[5]*y+m[9]*z+m[13]
 v.z=-(m[2]*x+m[6]*y+m[10]*z+m[14])
 v.u=uv[2*n];v.v=1-uv[2*n+1]
}
function cut(out,a,b,z){
 let t=(z-a.z)/(b.z-a.z)
 out.x=a.x+t*(b.x-a.x);out.y=a.y+t*(b.y-a.y);out.z=z
 out.u=a.u+t*(b.u-a.u);out.v=a.v+t*(b.v-a.v)
}
const va0=vertex(),vb0=vertex(),vd0=vertex(),ab=vertex(),bd=vertex(),da=vertex()
export class SoftRenderer{
 constructor(canvas,alpha=false){
 this.alpha=alpha;this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha})
 this.shadowMap={};this.ratio=1;this.isSoft=true
 }
 setSize(w,h){
 this.cssW=w;this.cssH=h
 let k=Math.min(this.ratio,Math.sqrt(660000/(w*h)))
 this.w=this.canvas.width=Math.ceil(w*k);this.h=this.canvas.height=Math.ceil(h*k)
 this.image=this.ctx.createImageData(this.w,this.h);this.buf=new Uint32Array(this.image.data.buffer)
 this.z=new Float32Array(this.buf.length)
 }
 setPixelRatio(v){if(this.ratio!==v){this.ratio=v;if(this.cssW)this.setSize(this.cssW,this.cssH)}}
 clear(){this.z.fill(0);this.gun=false}
 clearDepth(){this.z.fill(0);this.gun=true}
 sky(cam,t){
 if(!t)return
 let {w,h,f,buf}=this
 let u0=(.5+(-cam.rotation.y+.4)/(Math.PI*2))*t.w
 for(let y=0;y<h;y++){
 let v=Math.floor(((t.horizon||.8)-Math.atan((h*.5-y)/f+Math.tan(cam.rotation.x))*.5)*t.h)
 let row=Math.max(0,Math.min(v,t.h-1))*t.w
 let step=t.w/(f*6.28),u=((u0-step*w*.5)%t.w+t.w)%t.w
 for(let i=y*w;i<(y+1)*w;i++,u+=step){
 if(u>=t.w)u-=t.w
 buf[i]=t.data[row+(u|0)]
 }
 }}
 render(s,cam){
 this.f=this.h*.5*cam.projectionMatrix.elements[5]
 s.updateMatrixWorld();cam.updateMatrixWorld()
 clip.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 if(!this.gun){if(s.userData.sky)this.sky(cam,pixels(s.userData.sky));else if(!this.alpha)this.buf.fill(0xffae977b)}
 s.traverseVisible(o=>{
 if(!o.isMesh||o.material.fog===false&&o.material.map&&!o.userData.rounds||(o.frustumCulled&&!clip.intersectsObject(o)))return
 const g=o.geometry,m=o.material,attrs=g.attributes,idx=g.index?.array
 if(m.transparent&&!o.userData.zone&&!o.userData.smoke)return
 this.smoke=!!o.userData.smoke;this.opacity=m.opacity;this.floor=!!o.userData.floor
 const zone=!!o.userData.zone,tx=zone?null:pixels(m.map,o.userData.floor)
 const p=attrs.position.array,uv=attrs.uv.array,n=attrs.normal?.array,col=attrs.color?.array
 const rounds=!!o.userData.rounds
 if(!rounds&&col&&attrs.color.usage!==35044&&attrs.color.version!==o.userData.paletteVersion){palette.delete(col);o.userData.paletteVersion=attrs.color.version}
 const shades=rounds?null:rgb(o,col)
 const e=matrix.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld).elements
 if(o.userData.bill){this.billboard(e,tx,uv,o.scale,m.opacity);return}
 let count=idx?idx.length:(g.drawRange.count===Infinity?p.length/3:g.drawRange.count),near=cam.near,xf=this.w*.51/this.f,yf=this.h*.51/this.f
 const local=this.gun&&o.userData.contact&&count>=192
 const bounds=local?localClip.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,matrix)):clip
 const batches=local?sections(g):o.userData.batches,fixed=o.userData.light
 const cool=themeOf(arena)===0&&!m.isMeshBasicMaterial
 const tintR=cool?(this.gun?.94:.69):1,tintG=cool?(this.gun?1:.8):1,tintB=cool?(this.gun?1.14:.96):1
 const gunLight=1.1*(this.gunLight||1)
 const contact=o.userData.contact

 const pruned=this.fast&&!idx&&m.side===0&&!this.smoke&&(fixed||this.gun)
 const plane=pruned?planes(g):null
 if(plane)localEye.setFromMatrixPosition(inv.fromArray(e).invert())
 const limit=.39/(this.f*this.f)
 const indexed=idx&&count>128&&!this.smoke
 if(indexed){
 // Vertices are shared by neighboring skinned strips. Only transform once.
 const cache=this.cache??=[]
 for(let i=0;i<p.length/3;i++)transform(cache[i]??=vertex(),i,p,uv,e)
 }
 let a=va0,b=vb0,d=vd0
 for(let i=0;i<count;i+=3){
 if(batches&&i%96===0&&!bounds.intersectsBox(batches[i/96])){i+=93;continue}
 let j=idx?idx[i]:i
 if(plane){
 const h=i/3*5
 if(localEye.x*plane[h]+localEye.y*plane[h+1]+localEye.z*plane[h+2]<=plane[h+3])continue
 const k=j*3,z=e[2]*p[k]+e[6]*p[k+1]+e[10]*p[k+2]+e[14]
 if(plane[h+4]<z*z*limit)continue
 }
 if(indexed){a=this.cache[j];b=this.cache[idx[i+1]];d=this.cache[idx[i+2]]}
 else{transform(a,j,p,uv,e);transform(b,idx?idx[i+1]:i+1,p,uv,e);transform(d,idx?idx[i+2]:i+2,p,uv,e)}
 let mask=(a.z<near?1:0)|(b.z<near?2:0)|(d.z<near?4:0)
 if(mask===7)continue
 if((a.x<-a.z*xf&&b.x<-b.z*xf&&d.x<-d.z*xf)||(a.x>a.z*xf&&b.x>b.z*xf&&d.x>d.z*xf)||(a.y<-a.z*yf&&b.y<-b.z*yf&&d.y<-d.z*yf)||(a.y>a.z*yf&&b.y>b.z*yf&&d.y>d.z*yf))continue
 if(!plane&&m.side===0&&((a.x*b.y-b.x*a.y)*d.z+(b.x*d.y-d.x*b.y)*a.z+(d.x*a.y-a.x*d.y)*b.z)<=0)continue
 let light
 if(fixed)light=fixed[i/3]
 else if(m.isMeshBasicMaterial)light=1
 else{
 normal.fromArray(n,j*3).transformDirection(o.matrixWorld)
 light=.76+.46*Math.max(0,-.54*normal.x+.70*normal.y+.4*normal.z)+normal.y*.081
 }
 if(this.gun){
 light*=gunLight*(contact?contact[i/3]:1)
 if(!m.isMeshBasicMaterial&&m.metalness>.1){
 const nd=.48*normal.x+.57*normal.y+.66*normal.z
 const a=Math.max(0,nd),b=Math.max(0,-.84*normal.x+.53*normal.z)
 const a3=a*a*a,b4=b*b*b*b
 light+=m.metalness*(.32+2.8*a3*a3*a3*a3+1.32*b4*b4*b)
 }
 }
 const k=col?j*3:0
 if(rounds)this.opacity=col[4*j+3]
 else{
 this.r=shades[k]*light*tintR
 this.g=shades[k+1]*light*tintG
 this.b=shades[k+2]*light*tintB
 }
 this.tex=tx;this.zone=zone
 let fog=this.gun?0:Math.min(.68,Math.max(0,(a.z+b.z+d.z)/3-6)*.007)
 this.fog=fog
 if(mask){
 if((mask&1)!==((mask&2)>>1))cut(ab,a,b,near)
 if(((mask&2)>>1)!==((mask&4)>>2))cut(bd,b,d,near)
 if((mask&1)!==((mask&4)>>2))cut(da,d,a,near)
 switch(mask){
 case 1:this.tri(ab,b,d);this.tri(ab,d,da);break
 case 2:this.tri(a,ab,bd);this.tri(a,bd,d);break
 case 4:this.tri(a,b,bd);this.tri(a,bd,da);break
 case 3:this.tri(da,bd,d);break
 case 5:this.tri(ab,b,bd);break
 case 6:this.tri(a,ab,da);break
 }
 }else this.tri(a,b,d)
 }
 })
 if(this.gun)this.ctx.putImageData(this.image,0,0)
 }
 // Camera-facing sprites have a constant depth. Scan clipped spans directly,
 // resolving occlusion against solid geometry without two perspective triangles.
 billboard(e,tex,uv,scale,alpha){
 const {w,h,z,f,buf}=this
 if(!tex||e[14]>-.08)return
 const d=-1/e[14],ratio=f*d
 const width=scale.x*ratio,height=scale.y*ratio
 const left=w*.5+ratio*e[12]-width*.5,top=h*.5-ratio*e[13]-height*.5
 const x0=Math.max(0,Math.ceil(left)),x1=Math.min(w,Math.ceil(left+width))
 const y0=Math.max(0,Math.ceil(top)),y1=Math.min(h,Math.ceil(top+height))
 if(x0>=x1||y0>=y1)return
 const du=(uv[2]-uv[0])*(tex.w-1)/width,dv=(uv[1]-uv[5])*(tex.h-1)/height
 const u0=uv[0]*(tex.w-1)+(x0-left)*du,v0=(1-uv[1])*(tex.h-1)+(y0-top)*dv
 const data=tex.data
 // Feather the last fraction of a metre near a solid surface.
 const near=d*d*.42,threshold=d-near
 for(let y=y0,v=v0;y<y1;y++,v+=dv){
 let i=y*w+x0,u=u0,end=y*w+x1,base=(v|0)*tex.w
 for(;i<end;i++,u+=du){
 if(z[i]>=d)continue
 const fg=data[base+(u|0)],a=((fg>>>24)*(z[i]<threshold?alpha:alpha*(d-z[i])/near))|0
 if(a<3)continue
 if(a>=251){buf[i]=fg|0xff000000;continue}
 const bg=buf[i],inv=256-a
 buf[i]=0xff000000|((((fg&0xff00ff)*a+(bg&0xff00ff)*inv)>>>8)&0xff00ff)|((((fg&0xff00)*a+(bg&0xff00)*inv)>>>8)&0xff00)
 }
 }
 }
 tri(A,B,C){
 const {w,h,f,buf,z,tex,zone,fog}=this
 let za=1/A.z,zb=1/B.z,zc=1/C.z
 let ay=h*.5-f*A.y*za,by=h*.5-f*B.y*zb,cy=h*.5-f*C.y*zc
 const ymin=Math.max(0,Math.ceil(Math.min(ay,by,cy))),ymax=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
 if(ymin>ymax)return
 let ax=w*.5+f*A.x*za,bx=w*.5+f*B.x*zb,cx=w*.5+f*C.x*zc
 let det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
 if(Math.abs(det)<(this.fast&&!this.smoke?.31:.03))return
 let xmin=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),xmax=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
 if(xmin>xmax)return
 let ua=A.u*za,ub=B.u*zb,uc=C.u*zc,va=A.v*za,vb=B.v*zb,vc=C.v*zc
 let k=(cy-ay)/det,l=(ay-by)/det,m=(ax-cx)/det,n=(bx-ax)/det
 let dx=(zb-za)*k+(zc-za)*l,du=(ub-ua)*k+(uc-ua)*l,dv=(vb-va)*k+(vc-va)*l
 let dy=(zb-za)*m+(zc-za)*n,eu=(ub-ua)*m+(uc-ua)*n,ev=(vb-va)*m+(vc-va)*n
 let r=this.r*(1-fog),g=this.g*(1-fog),b=this.b*(1-fog),red=fog*(themeOf(arena)?181:89),green=fog*(themeOf(arena)?199:118),blue=fog*(themeOf(arena)?209:148)
 let solid=0xff000000|Math.min(255,255*r+red)|Math.min(255,255*g+green)<<8|Math.min(255,255*b+blue)<<16
 for(let y=ymin;y<=ymax;y++){
 let x1=Infinity,x2=-Infinity
 if((y>=ay)!==(y>=by)){let t=ax+(y-ay)*(bx-ax)/(by-ay);x1=t;x2=t}
 if((y>=by)!==(y>=cy)){let t=bx+(y-by)*(cx-bx)/(cy-by);x1=Math.min(x1,t);x2=Math.max(x2,t)}
 if((y>=cy)!==(y>=ay)){let t=cx+(y-cy)*(ax-cx)/(ay-cy);x1=Math.min(x1,t);x2=Math.max(x2,t)}
 let start=Math.max(xmin,Math.ceil(x1-.001)),end=Math.min(xmax,Math.floor(x2+.001))
 let q=za+(start-ax)*dx+(y-ay)*dy,u=ua+(start-ax)*du+(y-ay)*eu,v=va+(start-ax)*dv+(y-ay)*ev
 if(start>end)continue
 let i=y*w+start,stop=y*w+end
 if(!tex){
 if(!zone){for(;i<=stop;i++,q+=dx)if(q>z[i]){z[i]=q;buf[i]=solid}}
 else for(;i<=stop;i++,q+=dx)if(q>z[i]){z[i]=q;buf[i]=0xff000000|(((buf[i]&0xfcfcfc)>>>2)*3+0x08163f)}
 continue
 }
 const tw=tex.w,th=tex.h
 if(this.floor){
 // Power-of-two overhead atlas. Choose one mip for level-camera spans.
 if(Math.abs(dx)<1e-9){
 const side=q>.115?2048:768,pixels=q>.115?tex.data:tex.small
 const k=(side-.01)/q,su=du*k,sv=dv*k
 let U=u*k,V=v*k
 for(;i<=stop;i++,U+=su,V+=sv)if(q>z[i]){
 z[i]=q;buf[i]=pixels[(V|0)*side+(U|0)]
 }
 }else for(;i<=stop;i++,q+=dx,u+=du,v+=dv)if(q>z[i]){
 z[i]=q
 const side=q>.115?2048:768,k=(side-.01)/q
 buf[i]=(q>.115?tex.data:tex.small)[((v*k)|0)*side+((u*k)|0)]
 }
 continue
 }
 if(this.smoke){
 for(;i<=stop;i++,q+=dx,u+=du,v+=dv){
 if(q<=z[i])continue
 const iq=1/q,fg=tex.data[((v*(th-1)*iq)|0)*tw+((u*(tw-1)*iq)|0)],alpha=((fg>>>24)*this.opacity)|0
 if(alpha>250)buf[i]=fg
 else if(alpha>0){
 const bg=buf[i],inv=255-alpha
 buf[i]=0xff000000|((((fg&0xff00ff)*alpha+(bg&0xff00ff)*inv)>>>8)&0xff00ff)|((((fg&0xff00)*alpha+(bg&0xff00)*inv)>>>8)&0xff00)
 }
 }
 continue
 }
 for(;i<=stop;i++,q+=dx,u+=du,v+=dv){
 if(q<=z[i])continue
 z[i]=q
 const inv=1/q
 let px=tex.tile?tex.small[(((v*128*inv+128)&255)<<8)|((u*128*inv+128)&255)]:tex.data[((v*(th-1)*inv)|0)*tw+((u*(tw-1)*inv)|0)]
 buf[i]=0xff000000|Math.min(255,(px&255)*r+red)|Math.min(255,((px>>8)&255)*g+green)<<8|Math.min(255,((px>>16)&255)*b+blue)<<16

 }
 }
 }
 }
