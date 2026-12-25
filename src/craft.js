import * as T from 'three'
const V=T.Vector3,pi=Math.PI
// Join cross-sections along a centerline. The pinned tangent frame keeps
// fabric panel seams on the same side of a bent finger.
export function loft(parent,mat,rows,pin,res=10,power=.83,closed=true){
 const pos=[],uv=[],idx=[],points=rows.map(r=>new V(...r)),axis=new V(...pin)
 const end=points.length-1,stride=res+1
 // Parameterize along the surface by length so folds and seams retain
 // their scale over the bend and the much shorter fingertip segments.
 const arc=[0]
 for(let i=1;i<=end;i++)arc.push(arc[i-1]+points[i].distanceTo(points[i-1]))
 for(let i=0;i<=end;i++){
 const [,,,a,b=a,tilt=0]=rows[i]
 const dir=new V().subVectors(points[Math.min(i+1,end)],points[Math.max(0,i-1)]).normalize()
 const v=new V().crossVectors(dir,axis).normalize()
 const u=new V().crossVectors(v,dir).normalize()
 if(tilt){u.applyAxisAngle(dir,tilt);v.applyAxisAngle(dir,tilt)}
 for(let j=0;j<=res;j++){
 const th=pi*2*(j%res)/res,curve=x=>Math.sign(x)*Math.abs(x)**power
 const x=a*curve(Math.cos(th)),y=b*curve(Math.sin(th))
 const p=points[i].clone().addScaledVector(u,x).addScaledVector(v,y)
 pos.push(p.x,p.y,p.z);uv.push(j/res,arc[i]/arc[end])
 if(j===res)continue
 const m=i*stride+j,n=m+1
 if(i<end)idx.push(m,n,m+stride,n,n+stride,m+stride)
 if(closed&&j>0&&j<res-1){
 if(!i)idx.push(0,n,m)
 if(i===end)idx.push(end*stride,m,n)
 }
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 // Share normals across the UV cut while keeping 0 and 1 distinct.
 const normals=geo.attributes.normal,avg=new V(),other=new V()
 for(let j=0;j<points.length;j++){
 const a=j*stride,b=a+res
 avg.fromBufferAttribute(normals,a).add(other.fromBufferAttribute(normals,b)).normalize()
 normals.setXYZ(a,avg.x,avg.y,avg.z);normals.setXYZ(b,avg.x,avg.y,avg.z)
 }
 const obj=new T.Mesh(geo,mat);parent.add(obj);return obj
}
// The stitched panel spans all four metacarpals. Rings roll down on both
// sides of the hand. Raise each guard underneath its patch on the atlas.
function panel(parent,material,rows,out,soft){
 const pos=[],uv=[],idx=[],cols=soft?16:32,N=rows.length-1
 for(let i=0;i<=N;i++){
 const [x,y,z,dx,dy,dz,roll,v]=rows[i]
 for(let j=0;j<=cols;j++){
 const u=j/cols,w=u*2-1,r=(u*4%1-.5)*2
 const dome=Math.exp(-((v-.245)**2)/.009)*Math.max(0,1-r*r)**.65
 const rise=.009*dome-roll*(1-Math.sqrt(1-.96*w*w))
 pos.push(x+w*dx+out[0]*rise,y+w*dy+out[1]*rise,z+w*dz+out[2]*rise)
 uv.push(.006+.988*u,1-v)
 const a=i*(cols+1)+j,b=a+cols+1
 if(i<N&&j<cols)idx.push(a,b,a+1,b,b+1,a+1)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const point=i=>new V().fromArray(pos,i*3)
 const a=point(cols/2)
 if(point(cols+1+cols/2).sub(a).cross(point(cols/2+1).sub(a)).dot(new V(...out))<0)idx.reverse()
 g.setIndex(idx);g.computeVertexNormals()
 parent.add(new T.Mesh(g,material))
}
export function gloves(parent,kit,pose,soft){
 const {hide,dorsal,glove,grip,seam}=kit,X=[1,0,0],Z=[0,0,1],Y=[0,1,0]
 const sweep=(m,pts,axis,power=.9,n=soft?10:16)=>loft(parent,m,pts,axis,n,power)
 const bound=(pts,axis,r=.0011,m=seam)=>sweep(m,pts.map(p=>[...p,r]),axis,1,soft?4:6)
 const back=(rows,normal)=>panel(parent,dorsal,rows,normal,soft)
 // Fit a raised, stitched fabric pad to a section of the finger itself.
 // The borders follow the same curved mesh as the leather underneath.
 function pad(digit,first,last,angle,width=1.12){
 const geom=digit.geometry.attributes,N=soft?10:16,cols=soft?4:8
 const points=[],tex=[],idx=[]
 for(let i=first;i<=last;i++){
 const t=(i-first)/(last-first)
 for(let j=0;j<=cols;j++){
 const u=j/cols,edge=Math.sin(t*pi),f=(angle+width*(u*2-1)*(.72+.28*edge))/(pi*2)
 const a=(f-Math.floor(f))*N,k=Math.floor(a),n=i*(N+1)+k
 const read=attr=>new V().fromBufferAttribute(attr,n).lerp(new V().fromBufferAttribute(attr,n+1),a-k)
 const v=read(geom.position).addScaledVector(read(geom.normal).normalize(),.0007+.0026*edge*Math.sin(pi*u))
 points.push(v.x,v.y,v.z);tex.push(u,1-t)
 const b=(i-first)*(cols+1)+j
 if(j<cols&&i<last)idx.push(b,b+1,b+cols+1,b+1,b+cols+2,b+cols+1)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(idx);g.computeVertexNormals()
 parent.add(new T.Mesh(g,kit.pad))
 }
 if(pose==='rifle'||pose==='high'){
 sweep(glove,[[-.126,-.129,-.292,.059,.061],[-.101,-.103,-.329,.065,.066],[-.075,-.085,-.391,.071,.061],[-.06,-.081,-.44,.061,.055],[-.046,-.071,-.481,.041,.041]],X)
 for(let j=0;j<4;j++){
 const z=-.474+j*.039,r=[.019,.021,.019,.016][j],lift=[0,-.002,.001,.008][j]
 sweep(hide,[[-.099,-.086,z,r,.027],[-.07,-.104,z,r,.024],[-.026,-.111,z,r,.022],[.011,-.106,z,r,.02],[.034,-.091,z,r,.021],[.052,-.063,z,r,.017],[.059,-.039-lift,z,r*.84,.015],[.058,-.023-lift,z,r*.54,.01],[.056,-.02-lift,z,r*.28,.006]],Z)
 }
 back([[-.076,-.123,-.418,.008,0,.076,.028,.006],[-.109,-.118,-.416,.004,-.008,.082,.033,.1],[-.13,-.103,-.411,.002,-.01,.086,.034,.18],[-.142,-.093,-.406,-.004,-.008,.085,.035,.25],[-.148,-.08,-.4,-.007,-.007,.084,.033,.328],[-.15,-.069,-.395,-.013,-.005,.079,.029,.414],[-.153,-.06,-.376,-.018,-.006,.069,.03,.56],[-.156,-.055,-.35,-.022,-.012,.058,.035,.72],[-.16,-.057,-.331,-.026,-.019,.048,.035,.818],[-.168,-.069,-.315,-.031,-.024,.036,.038,.928],[-.166,-.079,-.302,-.035,-.025,.03,.035,.996]],[-.94,.34,0])
 // The web joins the thumb base to the outside of the glove.
 const high=pose==='high'
 sweep(glove,[[-.133,-.091,-.299,.054,.052],[-.11,-.062,-.333,.057,.056],[-.094,-.044,-.369,.052,.052],[-.081,high?-.012:-.027,-.398,.042,.042],[-.066,high?.019:-.006,-.419,.034,.034]],X)

 if(high){
 // A high grip for optics. Leave the lower iron-sight line free on
 // weapons whose sight is directly over the fore-end.
 const thumb=sweep(hide,[[-.119,-.062,-.341,.031,.035],[-.109,-.028,-.357,.041,.039],[-.096,.006,-.378,.04,.038],[-.083,.032,-.4,.036,.033],[-.071,.053,-.422,.032,.028],[-.056,.067,-.44,.028,.025],[-.038,.075,-.456,.025,.023],[-.017,.079,-.47,.024,.021],[.005,.077,-.481,.02,.018],[.017,.073,-.486,.014,.013],[.023,.07,-.489,.006,.006]],X)
 pad(thumb,1,5,-2.51,1.18)
 bound([[-.149,-.029,-.352],[-.134,.009,-.368],[-.116,.038,-.39],[-.103,.058,-.411],[-.085,.077,-.433],[-.059,.091,-.454],[-.031,.097,-.466],[-.004,.095,-.48]],Z,.001)
 }else{
 const thumb=sweep(hide,[[-.12,-.068,-.334,.035,.035],[-.112,-.038,-.349,.042,.043],[-.096,-.015,-.374,.036,.038],[-.081,.002,-.402,.03,.032],[-.072,.011,-.428,.026,.029],[-.068,.016,-.445,.023,.025],[-.064,.021,-.464,.024,.024],[-.056,.025,-.486,.022,.02],[-.049,.026,-.497,.015,.014],[-.047,.026,-.501,.007,.007]],X)
 pad(thumb,1,5,-2.56,1.28)

 bound([[-.144,-.015,-.345],[-.124,.009,-.375],[-.104,.025,-.404],[-.092,.031,-.432],[-.079,.038,-.463],[-.067,.041,-.485],[-.056,.039,-.493]],X,.0009)
 bound([[-.151,-.045,-.341],[-.138,-.026,-.361],[-.12,-.01,-.391],[-.105,.002,-.418],[-.094,.004,-.439]],X,.002,grip)
 }
 // A gusset wraps the thumb saddle over the outside of the wrist.
 back([[-.101,-.009,-.376,.031,-.01,.009,.025,.421],[-.11,-.002,-.362,.041,-.011,.012,.034,.48],[-.116,-.008,-.35,.047,-.015,.014,.039,.544],[-.122,-.019,-.332,.052,-.019,.017,.038,.61],[-.125,-.033,-.314,.053,-.022,.02,.038,.69],[-.129,-.042,-.301,.057,-.023,.021,.038,.76],[-.132,-.048,-.29,.06,-.025,.022,.043,.815],[-.137,-.054,-.275,.062,-.029,.023,.044,.863],[-.145,-.069,-.261,.063,-.03,.024,.047,.945],[-.153,-.077,-.252,.063,-.031,.024,.048,.996]],[-.14,.84,.52])
 }else if(pose==='blade'){
 sweep(hide,[[.096,-.078,.075,.064,.063],[.067,-.051,.069,.062,.062],[.047,-.032,.065,.056,.058],[.027,-.022,.073,.049,.038],[.011,-.015,.064,.046,.032]],Y)
 sweep(glove,[[.092,-.057,.061,.061,.063],[.072,-.027,.032,.068,.074],[.059,.007,.004,.059,.082],[.045,.043,-.005,.039,.073]],X)
 for(let j=0;j<4;j++){
 const z=-.068+j*.042,r=[.0205,.0215,.02,.0185][j],y=[.003,.008,.003,-.007][j]
 const finger=sweep(hide,[[.066,.021,z,r,.027],[.041,.05+y,z,r,.022],[.006,.055+y,z,r,.021],[-.019,.049+y,z,r*.97,.019],[-.035,.042+y,z,r*.93,.018],[-.048,.032+y,z,r,.020],[-.055,.014+y,z,r,.0185],[-.05,-.012+y,z,r*.95,.018],[-.039,-.031+y,z,r*.9,.016],[-.018,-.044+y,z,r*.62,.012],[-.012,-.044+y,z,r*.36,.007]],Z,.77)
 pad(finger,2,5,1.39,.98)

 }
 back([[-.029,.049,-.005,.002,-.005,.078,.02,.004],[-.017,.068,-.006,.004,-.004,.082,.017,.11],[.001,.078,-.007,.003,-.005,.084,.017,.184],[.021,.079,-.007,.005,-.006,.085,.02,.252],[.041,.076,-.006,.009,-.004,.084,.019,.34],[.058,.069,-.002,.01,-.004,.081,.017,.415],[.079,.061,.009,.009,-.005,.074,.018,.55],[.098,.044,.022,.006,-.009,.072,.023,.68],[.112,.023,.032,.003,-.014,.068,.03,.77],[.119,.006,.047,-.012,-.016,.064,.032,.87],[.13,-.015,.056,-.018,-.02,.06,.03,.994]],[.35,.94,0])
 const thumb=sweep(hide,[[.077,-.046,.054,.049,.041],[.034,-.055,.064,.039,.037],[-.008,-.054,.058,.033,.034],[-.046,-.043,.042,.03,.029],[-.068,-.022,.019,.027,.026],[-.076,-.009,-.017,.023,.024],[-.077,.004,-.04,.024,.022],[-.073,.014,-.056,.02,.019],[-.066,.019,-.066,.013,.012],[-.062,.021,-.068,.006,.006]],Y)
 pad(thumb,2,5,-2.21)

 bound([[-.014,-.081,.062],[-.045,-.072,.042],[-.079,-.048,.018],[-.096,-.029,-.007],[-.098,-.013,-.039],[-.088,.004,-.059]],Y)
 }else if(pose==='pistol'||pose==='trigger'){
 sweep(glove,[[.069,-.157,.067,.056,.061],[.05,-.111,.037,.057,.072],[.042,-.075,.018,.047,.073],[.026,-.05,.015,.034,.056]],X)
 if(pose==='trigger'){
 sweep(hide,[[.059,-.073,.011,.019,.022],[.055,-.069,-.026,.018,.021],[.04,-.064,-.061,.017,.019],[.026,-.058,-.082,.017,.018],[.001,-.055,-.091,.015,.017],[-.016,-.055,-.089,.012,.014],[-.024,-.056,-.08,.008,.009]],Y)
 }
 for(let i=pose==='trigger'?1:0;i<4;i++){
 const y=-.061-i*.034,r=i===3?.014:.0175
 sweep(hide,[[.065,y,.014,r,.021],[.058,y,-.036,r,.022],[.036,y,-.06,r,.02],[-.012,y,-.066,r,.018],[-.042,y,-.039,r*.8,.014]],Y)
 }
 const thumb=sweep(hide,[[.055,-.091,.07,.039,.043],[.027,-.073,.076,.033,.036],[-.009,-.054,.059,.028,.031],[-.037,-.044,.036,.025,.026],[-.049,-.037,.013,.021,.024],[-.052,-.03,-.012,.019,.022],[-.05,-.026,-.036,.019,.018],[-.047,-.028,-.055,.01,.01]],Y)

 pad(thumb,3,6,-1.05)
 bound([[.026,-.055,.102],[-.002,-.039,.084],[-.039,-.025,.052],[-.061,-.022,.027],[-.068,-.02,-.002]],Y)
 }else{
 sweep(glove,[[-.112,-.178,.065,.057,.06],[-.084,-.144,.023,.06,.066],[-.077,-.115,-.016,.053,.061],[-.07,-.094,-.05,.042,.044]],X)
 for(let i=0;i<3;i++){
 const y=-.097-i*.034,r=i===2?.015:.017
 sweep(hide,[[-.079,y,.021,r,.037],[-.084,y,-.036,r,.029],[-.065,y,-.073,r,.022],[-.022,y,-.09,r,.02],[.031,y,-.082,r,.017],[.051,y,-.057,r*.72,.012]],Y)
 }
 back([[-.08,-.135,-.079,-.009,.069,.001,.014,.003],[-.103,-.132,-.064,.008,.073,.004,.021,.12],[-.12,-.131,-.045,.011,.075,.009,.023,.192],[-.127,-.13,-.023,.008,.075,.009,.028,.25],[-.136,-.13,-.006,.009,.073,.007,.029,.34],[-.145,-.133,.012,.012,.072,.004,.034,.44],[-.151,-.142,.037,.016,.063,.008,.04,.596],[-.16,-.153,.055,.021,.058,.015,.04,.75],[-.169,-.16,.075,.026,.054,.022,.042,.83],[-.178,-.177,.092,.026,.051,.025,.034,.995]],[-.96,.02,.27])
 const thumb=sweep(hide,[[-.107,-.112,.04,.041,.034],[-.101,-.085,.018,.032,.033],[-.089,-.066,-.018,.027,.027],[-.076,-.056,-.048,.023,.022],[-.067,-.051,-.071,.021,.021],[-.06,-.047,-.093,.019,.021],[-.054,-.045,-.111,.017,.015],[-.051,-.046,-.118,.01,.008]],Y)
 pad(thumb,0,3,-.98)

 bound([[-.13,-.063,.017],[-.11,-.045,-.014],[-.092,-.038,-.041],[-.08,-.036,-.065],[-.07,-.032,-.09]],Y)
 }
}
// Grind facets meet along the cutting edge. The belly and swedge taper
// in width as well as thickness so the tip also works in profile.
export function blade(parent,kit){
 const {mid,edge,steel,black}=kit
 steel.emissive.setHex(0x384350)
 const rows=[[-.143,.033,-.032,.005],[-.17,.037,-.033,.005],[-.2,.037,-.039,.005],[-.334,.035,-.038,.0048],[-.399,.033,-.033,.0043],[-.452,.031,-.02,.0036],[-.494,.024,-.006,.0024],[-.55,.016,.016,.0001]]
 const strips=[[0,.08,.42,.98,steel],[.08,.47,.98,1,mid],[.47,.923,1,.23,steel],[.923,1,.23,.015,edge]]
 for(const sign of [-1,1])for(const [lo,hi,a,b,m] of strips){
 const pos=[],uv=[],ix=[]
 for(let j=0;j<rows.length;j++){
 const [z,top,bottom,w]=rows[j]
 for(const [f,t] of [[lo,a],[hi,b]]){
 pos.push(sign*w*t,top+(bottom-top)*f,z);uv.push(j/rows.length,f)
 }
 if(j){let n=j*2;ix.push(n-2,n-1,n,n,n-1,n+1)}
 }
 if(sign<0)ix.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 parent.add(new T.Mesh(geo,m))
 }
 const spine=rows.slice(0,-1).map(([z,top,,w])=>[0,top-.001,z,w*.56,.0016])
 loft(parent,edge,spine,[1,0,0],6)
 loft(parent,black,[[0,-.069,-.146,.01,.009],[0,-.058,-.138,.019,.011],[0,-.036,-.133,.028,.013],[0,.038,-.133,.028,.013],[0,.058,-.145,.018,.011],[0,.062,-.156,.012,.006]],[1,0,0],10,.72)
}
