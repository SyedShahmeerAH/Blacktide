// All dimensions and balance values are game units. Slots are primary, sidearm, blade.
export const guns=[
 ['AR-15','Assault rifle',2450,30,29,.105,1.73,.010,.013,295,37],
 ['Carl Gustaf m/45','SMG',1150,40,20,.071,1.33,.006,.02,230,19],
 ['SKS','Marksman',3100,12,67,.39,2,.024,.011,360,55],
 ['AK-47','Assault rifle',1850,24,32,.127,1.61,.008,.011,305,39],
 ['Mossberg 500','Shotgun',1550,7,17,.73,2.28,.037,.096,200,8],
 ['Tikka T3','Bolt rifle',4150,5,112,1.14,2.63,.055,.022,425,80],
 ['Walther PPQ','Sidearm',0,15,28,.19,1.23,.012,.016,240,21],
 ['M1911','Heavy pistol',700,8,51,.32,1.53,.021,.014,281,30],
 ['Edge','Combat knife',0,0,45,.4,0,0,0,0,0],
 ['MP5SD','Suppressed SMG',1550,30,23,.077,1.82,.006,.016,228,22],
 ['FAL','Battle rifle',2850,20,48,.179,2.16,.021,.015,333,49],
 ['AUG A3','Bullpup rifle',3250,30,32,.116,2.05,.011,.011,306,43]
].map(([name,type,price,mag,dmg,rate,reload,kick,spread,speed,range],id)=>({id,name,type,price,mag,dmg,rate,reload,kick,spread,speed,range,slot:id===8?2:id===6||id===7?1:0,pellets:id===4?8:1}))
export const primaryIds=guns.filter(g=>g.slot===0).map(g=>g.id)
export const isPistol=k=>k===6||k===7
// Gear keeps its existing shop ids 9–12 on the wire. New firearm offers
// carry an explicit weapon id so the inventory never sees a shop code.
export const stock=[
 ...guns.filter(q=>q.price).map(g=>({...g,id:g.id>8?g.id+4:g.id,weapon:g.id,desc:g.type+' · '+g.mag+' rounds'})),
 {id:9,name:'Body armor',price:500,desc:'Restore 50 armor'},
 {id:10,name:'Frag',price:300,desc:'Explosive · Max 2'},
 {id:11,name:'Flashbang',price:200,desc:'Blind · Max 1'},
 {id:12,name:'Smoke',price:250,desc:'Conceal · Max 1'},
 {id:16,name:'Defuse kit',price:400,desc:'Defuse in 5 seconds'}]
export function equip(p,slot,now,instant=false){
 if(!Number.isInteger(slot)||slot<0||slot>2||p.slots[slot]<0||p.hp<=0)return false
 if(!instant&&p.slot===slot)return false
 if(p.slot!=null)p.clips[p.slot]=p.mag
 p.slot=slot;p.heavy=false;p.swingAt=-9;p.gun=p.slots[slot];p.mag=p.clips[slot];p.reload=0
 p.drawAt=now;p.inspectAt=-9;p.heat=0
 if(!instant)p.cd=Math.max(.21,p.cd)
 return true
}
export function gear(p,primary,sidearm=6){
 p.slots=[primary,sidearm,8]
 p.clips=p.slots.map(id=>guns[id]?.mag||0)
 p.slot=null;equip(p,primary<0?1:0,-5,true)
}
export const canShop=(g,p)=>p.hp>0&&!g.done&&(g.mode<2||g.phase==='buy')
export function reason(g,p,id){
 const offer=stock.find(o=>o.id===id)
 if(!offer||!canShop(g,p))return 'Closed'
 if(id===16){
 if(!g.device||g.device.attack===p.team)return 'Defense only'
 if(p.kit)return 'Equipped'
 }
 if(offer.weapon!=null&&p.slots[offer.slot]===offer.weapon)return 'Equipped'
 if(id===9&&p.armor>=50||id>=10&&id<=12&&p.stock[id-10]>=(id===10?2:1))return 'Full'
 if(p.cash<offer.price)return 'Need $'+(offer.price-p.cash)
 return ''
}
export function purchase(g,p,id){
 if(reason(g,p,id))return false
 const offer=stock.find(o=>o.id===id)
 p.cash-=offer.price
 if(offer.weapon!=null){
 p.slots[offer.slot]=offer.weapon
 if(p.slot===offer.slot)p.slot=null
 p.clips[offer.slot]=offer.mag
 equip(p,offer.slot,g.time,true);p.cd=Math.max(.22,p.cd)
 }else if(id===16)p.kit=true
 else if(id===9)p.armor=50
 else p.stock[id-10]++
 g.event('bought',p.id,id)
 return true
}
export const allies=(a,b)=>a.team!=null&&a.team===b.team
export const teams=['Azure','Ember']
