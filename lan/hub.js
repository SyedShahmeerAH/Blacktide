// Routes game messages by opaque room code. The host owns the simulation.
export class Hub{
 rooms=new Map()
 open(ws,kind,code,id){
 const send=(s,d)=>{if(s.readyState===1&&s.bufferedAmount<250000)s.send(JSON.stringify(d))}
 const host=kind==='host'
 if(!/^[A-Z2-9]{6}$/.test(code)||!/^[A-Z2-9]{6}$/.test(id))return ws.close(1008,'Bad code')
 let r=this.rooms.get(code)
 if(host){
 if(r||this.rooms.size>=24)return ws.close(1008,'Room not available')
 r={host:ws,guests:new Map()}
 this.rooms.set(code,r)
 }else{
 if(!r||r.guests.has(id)||r.guests.size>=11)return ws.close(1008,'No open slot')
 r.guests.set(id,ws)
 }
 let since=Date.now(),count=0
 ws.on('message',raw=>{
 if(Date.now()-since>1000){count=0;since=Date.now()}
 if(++count>(host?550:100))return ws.close(1008,'Slow down')
 let d
 try{d=JSON.parse(raw.toString())}catch{return}
 if(!d||typeof d.type!=='string')return
 if(host){const guest=r.guests.get(d.to);if(guest)send(guest,d.body)}
 else if(['hello','leave','input','action','ping'].includes(d.type)&&raw.length<1024)send(r.host,{from:id,body:d})
 })
 ws.on('close',()=>{
 if(host){this.rooms.delete(code);for(let guest of r.guests.values())guest.close()}
 else{r.guests.delete(id);send(r.host,{from:id,body:{type:'leave'}})}
 })
 send(ws,{type:'ok'})
 }
}
