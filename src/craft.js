import * as T from 'three'
const V=T.Vector3,pi=Math.PI
// Join cross-sections along a centerline. The pinned tangent frame keeps
// fabric panel seams on the same side of a bent finger.
export function loft(parent,mat,rows,pin,res=10,power=.83,closed=true){
 const pos=[],uv=[],idx=[],points=rows.map(r=>new V(...r)),axis=new V(...pin)
 const end=points.length-1
 for(let i=0;i<=end;i++){
 const [,,,a,b=a,tilt=0]=rows[i]
 const dir=new V().subVectors(points[Math.min(i+1,end)],points[Math.max(0,i-1)]).normalize()
 const v=new V().crossVectors(dir,axis).normalize()
 const u=new V().crossVectors(v,dir).normalize()
 if(tilt){u.applyAxisAngle(dir,tilt);v.applyAxisAngle(dir,tilt)}
 for(let j=0;j<res;j++){
 const th=pi*2*j/res,curve=x=>Math.sign(x)*Math.abs(x)**power
 const x=a*curve(Math.cos(th)),y=b*curve(Math.sin(th))
 const p=points[i].clone().addScaledVector(u,x).addScaledVector(v,y)
 pos.push(p.x,p.y,p.z);uv.push(j/res,i/end)
 const m=i*res+j,n=i*res+(j+1)%res
 if(i<end)idx.push(m,n,m+res,n,n+res,m+res)
 if(closed&&j>0&&j<res-1){
 if(!i)idx.push(0,n,m)
 if(i===end)idx.push(end*res,m,n)
 }
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const obj=new T.Mesh(geo,mat);parent.add(obj);return obj
}
// Each finger wraps the handle along a separate centerline. The support
// thumb rests along the fore-end, with the other digits curled underneath.
export function gloves(parent,kit,pose,soft){
 const {glove,grip,black,seam}=kit
 const X=[1,0,0],Z=[0,0,1],Y=[0,1,0]
 const sweep=(m,pts,axis,n=soft?8:12,power=.82)=>loft(parent,m,pts,axis,n,power)
 const pad=(m,pts,axis)=>sweep(m,pts,axis,soft?6:10,.68)
 const seamLine=(pts,axis,r=.0012)=>sweep(seam,pts.map(p=>[...p,r]),axis,soft?3:5,1)
 if(pose==='rifle'){
 sweep(glove,[[-.123,-.123,-.29,.061,.058],[-.091,-.095,-.339,.069,.067],[-.072,-.078,-.398,.076,.067],[-.055,-.072,-.45,.063,.053],[-.045,-.072,-.479,.046,.038]],X)
 for(let j=0;j<4;j++){
 const z=-.46+j*.034,r=[.018,.019,.018,.015][j]
 sweep(grip,[[-.085,-.087,z,r,.029],[-.048,-.104,z,r,.024],[.012,-.093,z,r,.023],[.051,-.072,z,r,.019],[.061,-.046,z,r,.016],[.06,-.023+j*.004,z,r*.74,.012]],Z)
 }
 pad(grip,[[-.166,-.094,-.309,.031,.005],[-.155,-.085,-.342,.046,.01],[-.141,-.069,-.405,.046,.01],[-.122,-.06,-.452,.036,.004]],Y)
 for(let i=0;i<3;i++){
 const z=-.357-i*.028
 pad(black,[[-.152+i*.007,-.106+i*.006,z,.009,.003],[-.16+i*.007,-.082+i*.006,z,.011,.006],[-.155+i*.007,-.055+i*.006,z,.009,.003]],Z)
 }
 seamLine([[-.153,-.037,-.342],[-.14,-.024,-.387],[-.123,-.021,-.435]],Y)
 // Opposed thumb crossing the handguard and its stitched leather overlay.
 sweep(glove,[[-.114,-.053,-.346,.043,.04],[-.104,-.016,-.372,.037,.037],[-.088,.012,-.401,.029,.032],[-.078,.026,-.433,.026,.028],[-.069,.033,-.458,.025,.023],[-.057,.041,-.488,.018,.02],[-.053,.042,-.495,.011,.013]],X)
 pad(grip,[[-.131,-.009,-.369,.013,.006],[-.115,.014,-.404,.019,.008],[-.102,.027,-.431,.018,.005]],Y)
 pad(grip,[[-.099,.029,-.436,.013,.005],[-.091,.035,-.46,.017,.008],[-.077,.041,-.482,.014,.006]],Y)
 seamLine([[-.125,.015,-.383],[-.105,.039,-.416],[-.094,.047,-.435],[-.08,.054,-.464]],Y,.001)
 }else if(pose==='blade'){
 sweep(glove,[[.076,-.056,.056,.06,.065],[.062,-.022,.023,.077,.087],[.058,.012,.001,.058,.084],[.047,.047,-.004,.036,.072]],X)
 for(let j=0;j<4;j++){
 const z=-.063+j*.038,r=[.019,.021,.02,.017][j],y=[.004,.007,.004,-.002][j]
 sweep(glove,[[.066,.02,z,r,.027],[.046,.048+y,z,r,.022],[.006,.054+y,z,r,.02],[-.031,.039+y,z,r,.021],[-.051,.006+y,z,r,.02],[-.044,-.029+y,z,r,.017],[-.021,-.045+y,z,r*.64,.012]],Z)
 pad(grip,[[.049,.064+y,z,r*.7,.004],[.02,.074+y,z,r*.88,.006],[-.008,.07+y,z,r*.86,.003]],Z)
 pad(grip,[[-.04,.051+y,z,r*.63,.004],[-.06,.028+y,z,r*.83,.006],[-.069,.008+y,z,r*.7,.003]],Z)
 }
 sweep(glove,[[.059,-.047,.042,.046,.034],[.009,-.057,.053,.041,.032],[-.05,-.048,.032,.031,.028],[-.07,-.025,.003,.026,.025],[-.076,-.006,-.031,.026,.024],[-.071,.012,-.055,.021,.021],[-.068,.016,-.065,.014,.015]],Y)
 pad(grip,[[-.092,-.022,.005,.013,.004],[-.101,-.007,-.027,.016,.005],[-.09,.013,-.055,.011,.004]],Y)
 seamLine([[-.067,-.065,.043],[-.087,-.043,.013],[-.099,-.023,-.023],[-.095,-.009,-.052]],Y)
 }else if(pose==='pistol'){
 sweep(glove,[[.069,-.157,.067,.056,.061],[.05,-.111,.037,.057,.072],[.042,-.075,.018,.047,.073],[.026,-.05,.015,.034,.056]],X)
 for(let i=0;i<4;i++){
 const y=-.062-i*.031,r=i===3?.014:.017
 sweep(grip,[[.065,y,.014,r,.021],[.058,y,-.036,r,.022],[.036,y,-.06,r,.02],[-.012,y,-.066,r,.018],[-.042,y,-.039,r*.8,.014]],Y)
 }
 sweep(glove,[[.028,-.079,.061,.036,.04],[-.019,-.061,.049,.032,.033],[-.042,-.046,.019,.024,.023],[-.052,-.036,-.027,.019,.02],[-.047,-.032,-.051,.012,.011]],Y)
 pad(grip,[[-.017,-.046,.074,.014,.004],[-.045,-.029,.042,.018,.006],[-.054,-.025,.007,.013,.005]],Y)
 }else{
 sweep(glove,[[-.112,-.178,.065,.057,.06],[-.084,-.144,.023,.06,.066],[-.077,-.115,-.016,.053,.061],[-.07,-.094,-.05,.042,.044]],X)
 for(let i=0;i<3;i++){
 const y=-.097-i*.032,r=i===2?.015:.017
 sweep(glove,[[-.079,y,.021,r,.037],[-.084,y,-.036,r,.029],[-.065,y,-.073,r,.022],[-.022,y,-.09,r,.02],[.031,y,-.082,r,.017],[.051,y,-.057,r*.72,.012]],Y)
 pad(grip,[[-.104,y,-.026,.011,.006],[-.102,y,-.05,.013,.008],[-.084,y,-.077,.01,.005]],Y)
 }
 sweep(glove,[[-.1,-.111,.039,.042,.031],[-.096,-.082,.006,.033,.028],[-.081,-.067,-.033,.026,.023],[-.067,-.061,-.066,.022,.021],[-.057,-.053,-.099,.02,.019],[-.05,-.049,-.116,.014,.012]],Y)
 pad(grip,[[-.119,-.079,.006,.02,.006],[-.103,-.061,-.032,.018,.006],[-.094,-.053,-.052,.011,.004]],Y)
 seamLine([[-.119,-.06,.012],[-.1,-.047,-.025],[-.082,-.043,-.056]],Y)
 pad(grip,[[-.147,-.171,.06,.03,.005],[-.143,-.136,.032,.038,.007],[-.132,-.111,.004,.022,.005]],Y)
 }
}
// Grind facets meet along the cutting edge. The belly and swedge taper
// in width as well as thickness so the tip also works in profile.
export function blade(parent,kit){
 const {mid,edge,steel,black}=kit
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
