let ac,gain,noise,lowpass
export function sound(on){
 if(!window.AudioContext)return
 if(!ac){
 ac=new AudioContext();gain=ac.createGain();gain.connect(ac.destination);lowpass=ac.createBiquadFilter();lowpass.type="lowpass";lowpass.frequency.value=19000;lowpass.Q.value=-3;lowpass.connect(gain)
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
 let d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
 gain.gain.value=on?.32:0
}
export function tone(f=460,to=240,len=.07,vol=.14,wait=0,pan=0){
 if(!ac||!gain.gain.value)return
 let t=ac.currentTime+wait,g=ac.createGain(),s=f?ac.createOscillator():ac.createBufferSource()
 if(f){s.type='sine';s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(to,t+len)}
 else s.buffer=noise
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 let filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=f?5000:to
 s.connect(filter).connect(g)
 if(ac.createStereoPanner){let p=ac.createStereoPanner();p.pan.value=pan;g.connect(p).connect(lowpass)}
 else g.connect(lowpass)
 s.start(t);s.stop(t+len+.01)
}
export function blast(k,d,a){
 let v=1/(1+d*.19),p=Math.sin(a)*.88
 tone(0,d>10?1300:4900,.31,1.8*v,0,p)
 tone([162,213,116,186,96,81,249,138][k],38,.27,v*1.4,0,p)
 tone(0,720,.58,.88*v,.05,p);tone(0,3100,.16,.34*v,.09,p)
}

// Stereo transients, reflected tails and the lower impact arrive in layers.
export function detonation(kind,distance,bearing){
 const v=.97/(1+distance*.075),p=Math.sin(bearing)*.87,delay=distance/335
 if(kind===2){tone(0,2200,1.8,v*.79,delay,p);return}
 tone(0,kind?9940:4690,.16,1.74*v,delay,p)
 tone(0,kind?4300:1280,.49,1.42*v,delay+.016,p)
 tone(kind?860:138,kind?284:37,kind?.14:.63,1.28*v,delay+.006,p)
 if(!kind){
 tone(0,480,1.18,2.4*v,delay+.03,p)
 tone(71,29,.94,v*.98,delay+.038,p)
 for(let j=0;j<5;j++)tone(0,1650+j*740,.09,.31*v,delay+.092+.31*Math.random(),Math.random()*1.8-.9)
 }
 for(let j=0;j<3;j++)tone(0,kind?3450:1080,.42+j*.24,.53*v/(j+1),delay+.081*(j+1),j%2?p:-p*.77)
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
export function footfall(p,step,d=0,pan=0){
 const v=(p.duck>.5?.22:p.moving===2?.98:.66)/(1+d*.38)
 const side=pan||((step&1)?.13:-.13)
 tone(0,235+Math.random()*135,.19,v*1.25,0,side)
 tone(112+Math.random()*22,49,.115,v*.4,.004,side)
 tone(0,1180+Math.random()*850,.18,v*.31,.026,side)
 if(p.moving===2)tone(0,4210,.18,v*.13,.061,-side)
}

// Crossings are measured against the authoritative draw clock. Nothing is
// scheduled beyond the current beat, so a second switch cuts the old one.
export function equipmentSounds(fx,p,now,drawLength){
 if(!p.hp||p.drawAt<-4||p.reload)return
 const k=p.gun,t=(now-p.drawAt)/drawLength(k)
 if(t<0||t>=1)return
 const prev=fx.drawAt===p.drawAt&&fx.drawGun===k?fx.drawBeat:-1
 fx.drawAt=p.drawAt;fx.drawGun=k;fx.drawBeat=t
 const crossed=v=>prev<v&&t>=v
 if(crossed(.02))tone(0,860,.16,.29)
 if(k===8){
 if(crossed(.27)){tone(0,3720,.24,.22);tone(2440,1560,.13,.043)}
 if(crossed(.76))tone(0,720,.086,.23)
 }else{
 if(crossed(.3))tone(0,1410,.1,.21)
 if(crossed(.5)){tone(0,2450,.091,.36);tone(145,57,.078,.19)}
 if(crossed(.65)){tone(0,k>=6?5100:3980,.088,.29);tone(872,300,.05,.064)}
 }
}
