import {isPistol} from './arsenal.js'
import {clips} from './samples.js'
import {guns} from './arsenal.js'
// Decode one mono bank on first user interaction. No per-shot downloads or
// decoding and no work in the render loop for continuous sounds.
const getBank=()=>fetch('field.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
let recording=getBank(),loading=false
const voices=new Set(),variants=new Uint8Array(8)
let ac,gain,lowpass,bank,enabled=false,live=false,wind,impactAt=-1
const vary=amount=>1+(Math.random()-.5)*amount
function syncWind(){
 if(wind){wind.stop();wind=null}
 if(!enabled||!bank||!live)return
 const [start,duration]=clips.wind
 wind=ac.createBufferSource();wind.buffer=bank;wind.loop=true
 wind.loopStart=start;wind.loopEnd=start+duration
 const g=ac.createGain();g.gain.value=.048
 wind.connect(g).connect(lowpass);wind.start(0,start)
}
export function ambience(on){
 live=on
 if(!on){
 for(const v of voices)v.stop()
 voices.clear()
 if(ac){lowpass.frequency.cancelScheduledValues(ac.currentTime);lowpass.frequency.value=19000}
 }
 syncWind()
}
export function sound(on){
 if(!window.AudioContext)return
 if(!ac){
 ac=new AudioContext()
 gain=ac.createGain()
 const limit=ac.createDynamicsCompressor()
 limit.threshold.value=-12;limit.ratio.value=6;limit.knee.value=12;limit.attack.value=.003;limit.release.value=.16
 gain.connect(limit).connect(ac.destination)
 lowpass=ac.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=19000;lowpass.Q.value=-3;lowpass.connect(gain)
 }
 if(on&&!bank&&!loading){
 loading=true
 const data=recording||getBank()
 recording=null
 data.then(bytes=>bytes&&ac.decodeAudioData(bytes)).then(b=>{bank=b;syncWind()}).catch(()=>{}).finally(()=>{loading=false})
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 if(enabled!==on||!on){enabled=on;gain.gain.value=enabled?.78:0;syncWind()}
}
export function play(name,volume=.35,pan=0,rate=1,wait=0,distance=0,priority=false){
 if(!enabled||!bank||!clips[name]||volume<.008)return
 // Leave headroom for local shots under heavy automatic fire.
 if(voices.size>=(priority?40:30)){
 if(!priority)return
 const oldest=voices.values().next().value
 voices.delete(oldest);oldest.stop()
 }
 const [offset,duration]=clips[name],v=ac.createBufferSource()
 v.buffer=bank;v.playbackRate.value=rate
 let end=v
 if(distance>5){
 const eq=ac.createBiquadFilter();eq.type='lowpass';eq.Q.value=-2
 eq.frequency.value=Math.max(1320,16200/(1+.119*distance))
 end=end.connect(eq)
 }
 const level=ac.createGain()
 level.gain.value=volume/(1+distance*.136)
 end=end.connect(level)
 if(pan&&ac.createStereoPanner){
 const lr=ac.createStereoPanner()
 lr.pan.value=Math.max(-1,Math.min(1,pan));end=end.connect(lr)
 }
 end.connect(lowpass)
 voices.add(v)
 v.onended=()=>{voices.delete(v);v.disconnect()}
 const start=ac.currentTime+wait+distance/343
 v.start(start,offset,duration)
 v.stop(start+duration/rate+.003)
}
// Interface clicks and announcements use a short recorded latch.
export function clickSound(){play('lever',.16,0,1.36*vary(.1))}
export function blast(k,d,a){
 const variant=k
 if(k>=9)k=[1,2,0][k-9]
 const pan=Math.sin(a)*.9
 play('shot'+k+(variants[k]++%2?'b':'a'),[.99,.78,1,.98,1.18,1.2,.85,1.02][k]*(variant===9?.61:1),pan,vary(.044)*(variant===9?.79:variant===10?.86:variant===11?1.13:1),0,d,!d)
 if(d>12)return
 if(k===4||k===5){
 if(k===4){
 play('pump',.52,pan,.93,.145,d);play('lever',.49,pan,1,.359,d)
 }else play('bolt',.44,pan,1.43,.142,d)
 }else if(!d)play('lever',.17,.17,1.49,.024)
 if(!d||d<4)play('shell',k===4?.106:.175,.55+Math.random()*.28,vary(.23),.38+Math.random()*.19+(k===4||k===5?.17:0),d)
}
export function impactSound(e,d,bearing){
 if(!enabled||d>28||ac.currentTime-impactAt<.032)return
 impactAt=ac.currentTime
 const pan=Math.sin(bearing)*.91
 const m=e[6]
 play(['stone','metal','wood','stone'][m]||'stone',.44,pan,vary(.27),0,d)
 if((m===1||m===3)&&Math.random()<.19)play('ping',.21,pan,vary(.24),.015,d)
}
export function detonation(kind,d,bearing){
 const p=Math.sin(bearing)*.87
 if(kind===2){
 play('gas',.46,p,1,0,d)
 play('hiss',.37,p,.58,.26,d);return
 }
 play('blast',1.29,p,kind?1.53:.87,0,d,true)
 play('far',kind?.55:1.28,-p*.54,kind?1.33:.68,.082,d,true)
 if(!kind)play('stone',.44,p*.65,.75,.16,d)
}

export function deafen(power,duration){
 if(!ac||!gain.gain.value)return
 const t=ac.currentTime,c=lowpass.frequency
 c.cancelScheduledValues(t)
 c.setValueAtTime(19000,t)
 c.exponentialRampToValueAtTime(350+1300*(1-power),t+.055)
 c.setValueAtTime(350+1300*(1-power),t+duration*.4)
 c.exponentialRampToValueAtTime(19000,t+duration+.31)
 if(power>.14){
 const osc=ac.createOscillator(),vol=ac.createGain()
 osc.frequency.setValueAtTime(2610,t);osc.frequency.linearRampToValueAtTime(2270,t+duration)
 vol.gain.setValueAtTime(.001,t);vol.gain.linearRampToValueAtTime(.049*power,t+.055)
 vol.gain.exponentialRampToValueAtTime(.0001,t+duration+.33)
 osc.connect(vol).connect(gain);osc.start(t);osc.stop(t+duration+.4)
 }
}
export function footfall(p,step,d=0,pan=0,map=0){
 const v=(p.duck>.5?.105:p.moving===2?.41:.284)/(1+d*.18)
 const side=pan||((step&1)?.12:-.12)
 play(['Stone','Sand','Snow'][map]+((step&1)?'R':'L'),v,side,vary(.125)*(p.moving===2?1.1:.96),0,d)
 if(p.moving===2&&!d)play('cloth',.082,-side,vary(.2)*1.43,.015)
}
export function equipmentSounds(fx,p,now,drawLength){
 if(!p.hp)return
 if(fx.ground!==undefined&&fx.ground!==p.ground){
 if(p.ground)play('hit',.27,0,.8)
 play('cloth',.2,0,p.ground?1.2:.91)
 }
 fx.ground=p.ground
 if(fx.inspect!==p.inspectAt&&now-p.inspectAt<.42)play('cloth',.19,-.13,.88)
 fx.inspect=p.inspectAt
 const k=p.gun,re=p.reload>0
 if(!re&&p.drawAt<-4){fx.reloading=false;return}
 const t=re?1-p.reload/guns[k].reload:(now-p.drawAt)/drawLength(k)
 if(t<0||t>=1)return
 const prev=fx.drawAt===p.drawAt&&fx.drawGun===k&&fx.reloading===re&&fx.drawBeat<=t?fx.drawBeat:-1
 fx.drawAt=p.drawAt;fx.drawGun=k;fx.drawBeat=t;fx.reloading=re
 const crossed=v=>prev<v&&t>=v
 if(crossed(.012))play('cloth',.26,-.13,1.23)
 if(k===8){
 if(crossed(.22))play('blade',.43,.15,1.22)
 if(crossed(.73))play('cloth',.15,.15,1.4)
 }else{
 if(crossed(re?.224:.285))play(k===4?'lever':'eject',.39,-.15,re?1.06:1.38)
 if(crossed(re?.565:.448))play('mag',.48,-.12,re?1:1.52)
 if(crossed(re?.744:.62))play(k===4?'pump':isPistol(k)?'gun':'rack',.39,.2,re?1.04:1.36)
 }
}
