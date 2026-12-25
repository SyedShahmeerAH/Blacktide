import {primaryIds} from './arsenal.js'
import PeerModule from 'peerjs'
const Peer=typeof PeerModule==='function'?PeerModule:PeerModule.Peer
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEGHJKLMNPQRSTUVWXYZ23456789'[v%31]).join('')
export class Room{
 constructor(code,profile,update,data,fail,PeerClass=Peer){
 this.code=code||random();this.host=!code;this.id=random();this.members=new Map();this.profile=profile;this.update=update;this.data=data;this.fail=fail;this.status='Connecting…';this.last=Date.now()
 if(globalThis.document?.documentElement.hasAttribute('data-lan')){
 this.lanConnect()
 return
 }
 const name='blktd-siege-v7-'+this.code
 try{
 this.local=new BroadcastChannel(name)
 this.local.onmessage=({data:m})=>{
 if(this.closed||m.from===this.id||m.to&&m.to!==this.id)return
 if(this.host){
 if(m.body.type==='hello'&&!this.members.has(m.from))this.accept(m.from,m.body.profile,d=>this.localSend(m.from,d))
 else if(this.members.has(m.from))this.receive(m.from,m.body)
 }else if(m.to===this.id&&!this.remote){
 this.other=m.from;this.receive('',m.body)
 }}
 if(!this.host)this.fallback=setTimeout(()=>this.tryLocal(),12900)
 }catch{}
 this.timer=setInterval(()=>this.ping(),1500)
 this.boot=setTimeout(()=>{
 if(this.closed||this.other)return
 try{
 const peer=this.peer=new PeerClass(this.host?name:'blktd-guest-'+this.id,{debug:0})
 peer.on('open',()=>{
 if(this.host){this.status='Online · Share this room code';this.online=true;this.update()}
 else if(!this.other){
 const c=peer.connect(name,{reliable:true,serialization:'json'})
 c.on('open',()=>{if(this.other)return c.close();this.remote=c;c.send({type:'hello',profile})})
 c.on('data',d=>{if(!this.other)this.receive('',d)})
 c.on('close',()=>{if(!this.closed&&!this.other)this.fail('Host disconnected')})
 }})
 peer.on('connection',c=>{
 if(!this.host||this.started)return c.close()
 c.on('data',d=>{
 if(!d)return
 if(d.type==='hello'&&!this.members.has(c.peer))this.accept(c.peer,d.profile,m=>c.send(m))
 else if(this.members.has(c.peer))this.receive(c.peer,d)})
 c.on('close',()=>this.remove(c.peer))
 })
 peer.on('error',()=>this.offline())
 peer.on('disconnected',()=>{if(!this.started)this.offline()})
 }catch{this.offline()}
 },0)
 this.timeout=setTimeout(()=>{if(!this.online&&!this.other&&!this.closed)this.offline()},14800)
 }
 lanConnect(){
 let url='ws://'+location.host+'/arena/'+(this.host?'host':'join')+'/'+this.code+'/'+this.id
 let ws=this.socket=new WebSocket(url)
 this.timer=setInterval(()=>this.ping(),1500)
 const post=d=>{if(ws.readyState===1&&ws.bufferedAmount<250000)ws.send(JSON.stringify(d))}
 if(!this.host)this.remote={send:post}
 ws.onmessage=e=>{
 if(this.closed)return
 let d=JSON.parse(e.data)
 if(d.type==='ok'){
 if(this.host){this.online=true;this.status='LAN ready · Share this room code';this.update()}
 else post({type:'hello',profile:this.profile})
 }else if(this.host){
 if(d.body.type==='hello'&&!this.members.has(d.from))this.accept(d.from,d.body.profile,body=>post({type:'relay',to:d.from,body}))
 else this.receive(d.from,d.body)
 }else this.receive('',d)
 }
 ws.onclose=()=>{if(!this.closed)this.fail('LAN room unavailable or closed. Check the code.')}
 }
 tryLocal(){
 if(this.started||this.closed||this.remote||this.other||this.triedLocal)return
 this.triedLocal=true
 this.localSend('',{type:'hello',profile:this.profile})
 }
 offline(){
 if(this.closed||this.started||this.other)return
 if(!this.host){
 if(this.online)return
 this.tryLocal()
 if(!this.giveUp)this.giveUp=setTimeout(()=>{if(!this.closed&&!this.other&&!this.online)this.fail('Room unavailable. Check the code and network.')},900)
 return
 }
 this.status='Online unavailable · Same-browser tabs only';this.update()
 }
 localSend(to,body){this.local?.postMessage({from:this.id,to,body})}
 accept(id,p,send){
 if(this.started||this.members.size>=11)return send({type:'closed'})
 let name=String(p?.name||'Guest').replace(/[^a-z0-9_-]/gi,'').slice(0,14)||'Guest'
 const used=[this.profile.name,...Array.from(this.members.values(),m=>m.profile.name)].map(s=>s.toLowerCase())
 for(let i=2,base=name;used.includes(name.toLowerCase());i++)name=base.slice(0,11)+'-'+i
 this.members.set(id,{profile:{name,pistol:p?.pistol===7?7:6,gun:primaryIds.includes(p?.gun)?p.gun:0},send,last:Date.now()})
 this.update()
 }
 receive(id,d){
 if(!d||this.closed)return
 if(this.host){
 let m=this.members.get(id)
 if(!m)return
 m.last=Date.now()
 if(d.type==='leave')return this.remove(id)
 if((d.type==='input'||d.type==='action')&&this.started)this.data(d,m.index)
 }else{
 this.last=Date.now()
 if(d.type==='closed')return this.fail('Room closed or full')
 if(d.type==='lobby'){this.online=true;this.lobby=d;this.update()}
 else if(d.type==='start'||d.type==='frame'||d.type==='finish'){this.started=true;this.data(d)}
 }}
 remove(id){
 const m=this.members.get(id);if(!m)return
 this.members.delete(id)
 if(!this.closed){if(this.started)this.data({type:'left'},m.index);else this.update()}
 }
 ping(){
 if(this.host){for(let [id,m] of this.members)if(Date.now()-m.last>13000)this.remove(id);else m.send({type:'ping'})}
 else if(this.other||this.remote){if(Date.now()-this.last>13000)this.fail('Host connection lost');else this.send({type:'ping'})}
 }
 send(d){if(this.other)this.localSend(this.other,d);else this.remote?.send(d)}
 broadcast(d){for(let m of this.members.values())m.send(d)}
 close(){
 this.closed=true;clearTimeout(this.fallback);clearTimeout(this.giveUp);clearInterval(this.timer);clearTimeout(this.boot);clearTimeout(this.timeout)
 if(this.host)this.broadcast({type:'closed'});else this.send({type:'leave'})
 this.socket?.close();this.local?.close();this.peer?.destroy()
 }
}
