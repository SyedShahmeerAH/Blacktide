import {TorusGeometry} from 'three'
import {loft} from './craft.js'

// Shared materials, different silhouettes. Parts stay in model coordinates
// until the renderer batches each finish. Moving magazines remain separate.
export function receiver(id,{main,slide,kit,soft,part,mesh,box,contour,span,pin,barrel,post,fastener,stamp}){
 const {black,mid,steel,grip,walnut}=kit
 const ring=(m,y,z,r,w)=>mesh(main,new TorusGeometry(r,w,soft?4:8,soft?20:40),m,0,y,z)
 const aperture=(y,z,r)=>{
 part(black,0,y*.53,z,.056,y*.53,.05,.008)
 ring(black,y,z,r,.006)
 ring(mid,y,z+.005,r+.002,.0025)
 for(const s of [-1,1])fastener(s*.019,y-.039,z+.026,.004)
 }
 if(id===9){
 // Compact curved receiver, diopter, ribbed forearm and satin shroud.
 span(mid,0,-.049,.31,.044)
 span(black,0,-.078,-.041,.047)
 span(mid,0,-.082,-.077,.038)
 ring(black,0,.082,.029,.003)
 fastener(0,.003,.083,.009)
 part(grip,0,-.035,.153,.072,.093,.167,.027).rotation.x=.23
 part(black,0,-.043,-.119,.081,.077,.282,.017)
 part(mid,0,-.086,-.209,.064,.077,.083,.007)
 span(mid,.042,.015,.524,.019)
 for(const s of [-1,1]){
 part(black,.041*s,.009,-.134,.007,.017,.292)
 part(mid,.044*s,-.02,-.12,.005,.013,.21)
 }
 for(const z of [.018,-.063,-.176,-.255])pin(-.043,-.041,z)
 contour(grip,[[-.286,-.014,.036,.048],[-.31,-.012,.051,.061],[-.48,-.013,.05,.059],[-.522,-.012,.04,.052]],.92)
 for(let i=0;i<14;i++)span(black,-.013,.317+i*.013,.323+i*.013,.054)
 span(black,0,.513,.766,.038)
 span(mid,0,.54,.747,.039)
 span(black,0,.758,.771,.033)
 for(const z of [.548,.554,.56,.726,.732])span(black,0,z,z+.003,.0397)
 part(black,0,.066,-.064,.064,.024,.076,.006)
 aperture(.107,-.058,.027)
 ring(black,.107,-.508,.031,.005)
 post(-.508,.102)
 box(slide,mid,-.052,.041,-.276,.064,.017,.027)
 box(slide,grip,-.081,.041,-.276,.024,.026,.051)
 stamp(-.0416,-.053,-.117,.076,.02)
 }else if(id===10){
 // Long tapered furniture, tangent gas block and graduated rear leaf.
 contour(walnut,[[.009,-.032,.036,.055],[.051,-.039,.034,.052],[.134,-.061,.038,.056],[.25,-.084,.048,.083]],.82)
 part(mid,0,-.028,-.123,.095,.109,.349,.012)
 contour(black,[[.036,.019,.035,.031],[.021,.019,.046,.041],[-.274,.018,.046,.041],[-.307,.011,.035,.034]],.91)
 part(mid,0,-.067,-.227,.096,.071,.131,.011)
 part(black,-.047,-.003,-.122,.006,.012,.251)
 for(const z of [-.045,-.156,-.259])pin(-.048,-.046,z)
 box(slide,steel,-.052,.005,-.189,.023,.012,.046)
 box(slide,black,-.067,.008,-.192,.025,.037,.023)
 span(mid,0,.29,.964,.019)
 span(black,.036,.286,.729,.014)
 span(black,0,.929,1.019,.026)
 for(let i=0;i<4;i++)span(mid,0,.937+i*.009,.94+i*.009,.027)
 contour(walnut,[[-.304,0,.04,.046],[-.32,0,.054,.06],[-.495,.002,.051,.055],[-.671,.009,.036,.038],[-.681,.009,.032,.037]],.76)
 for(const s of [-1,1])for(let i=0;i<5;i++){
 part(black,s*(.051-.003*i),.015,-.468-.042*i,.006,.016,.035).rotation.y=s*.085
 }
 part(mid,0,.02,-.706,.055,.077,.04,.011)
 post(-.705,.103)
 part(mid,0,.059,-.06,.062,.018,.171,.005)
 for(let j=0;j<7;j++)part(steel,-.021,.069,-.054-.011*j,.011,.002,.002)
 aperture(.104,-.014,.023)
 stamp(-.048,-.026,-.121,.084,.019)
 }else{
 // Bullpup with an olive composite shell, high spine and rear magazine.
 const shell=grip.clone()
 shell.color.setHex(0xcac7a0);shell.roughness=.72
 contour(shell,[[.248,-.047,.053,.095],[.22,-.047,.059,.099],[.103,-.03,.055,.085],[.018,-.025,.052,.081],[-.113,-.023,.054,.075],[-.25,-.007,.049,.056],[-.33,.003,.039,.041]],.63)
 part(black,0,-.014,.161,.112,.054,.174,.015)
 part(mid,0,.012,-.269,.085,.084,.237,.018)
 part(black,0,.061,-.123,.067,.02,.386)
 for(let n=0;n<18;n++)part(mid,0,.075,.046-.019*n,.072,.013,.012,.004)
 part(black,-.048,.021,-.261,.005,.019,.16)
 for(const z of [.041,-.034,-.16,-.31])pin(-.054,-.023,z)
 part(black,-.056,-.039,.106,.005,.041,.097)
 box(slide,mid,-.063,.035,-.238,.052,.013,.032)
 box(slide,grip,-.084,.038,-.241,.022,.036,.06)
 span(mid,0,.334,.803,.023)
 span(black,0,.355,.551,.035)
 span(black,0,.731,.82,.029)
 for(const z of [.379,.412,.434,.456,.746,.756])span(mid,0,z,z+.006,.037)
 part(shell,0,-.089,-.414,.066,.168,.073,.019).rotation.x=.26
 part(shell,0,-.042,-.203,.088,.037,.164,.012)
 loft(main,shell,[[0,-.192,.033,.036,.017],[0,-.213,-.03,.034,.017],[0,-.205,-.128,.03,.017],[0,-.17,-.179,.026,.015],[0,-.056,-.224,.026,.02]],[1,0,0],10,.69)
 stamp(-.055,-.051,-.07,.091,.019)
 }
}
export function magazine(id,g,kit,part){
 const smg=id===9,rear=id===11
 const mag=smg?[[0,-.094,-.211],[0,-.176,-.214],[0,-.25,-.227],[0,-.324,-.25]]:
 rear?[[0,-.105,.142],[0,-.195,.144],[0,-.262,.131],[0,-.326,.101]]:
 [[0,-.087,-.226],[0,-.19,-.226],[0,-.257,-.238]]
 const w=smg?.023:.037,h=smg?.031:.055
 loft(g,kit.mid,mag.map(t=>[...t,w,h]),[1,0,0],12,.39)
 for(const side of [-1,1])for(const j of [-1,1]){
 loft(g,kit.black,mag.map(([,y,z])=>[side*w,y,z+j*h*.46,.002,.004]),[1,0,0],5)
 }
 const [,y,z]=mag.at(-1)
 part(kit.black,0,y,z,2*w+.006,.013,2*h+.008,.004).rotation.x=rear?.37:smg?.25:.09
}
