import {interaction,role} from './sabotage.js'
import {maps,themeOf} from './maps.js'
import {pictures,atlas,loadout as kit,store} from './shop.js'
import {canShop,teams} from './arsenal.js'
import {setArena} from './sim.js'
import {actions as bindingActions,bindingMenu,normalize,label,hints,mapKey,restore} from './controls.js'
import {inspect} from './studio.js'
import {types,hotkeys} from './ordnance.js'
import {Game,modes,guns,dist,move,clamp,angle,input} from './sim.js'
import {Room} from './net.js'
import {View} from './scene.js'
import {hud,resize} from './hud.js'
import {Retina} from './flash.js'
import {drawLength} from './handling.js'
import {equipmentSounds,sound,play,ambience,impactSound,clickSound,blast,detonation,deafen,footfall} from './sound.js'
import {$,icon,art} from './menu.js'
import {primeMaterials} from './materials.js'
primeMaterials()
const lan=document.documentElement.hasAttribute('data-lan')
const home=$('#home'),overlay=$('#overlay'),world=$('#world'),mobile=$('#mobile')
let opt={map:0,pistol:6,toggleDuck:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,dim:matchMedia('(prefers-reduced-motion: reduce)').matches,quality:3,sens:100,fov:74,sound:true,gun:0,name:'Rook',mode:0,games:0,wins:0,kills:0,best:0,damage:0}
try{Object.assign(opt,JSON.parse(localStorage.getItem('blacktide3')||'{}'))}catch{}
opt.bindings=restore(opt.bindings)
let view,room,game,state,me,myId=0,playing=false,paused=false,finished=false,fill=true,screen='',mode=0,score=false,fx={},inputs={},touch=navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches
touch=opt.touch??touch
let taps={}
let simX,simY,simZ,lastUI=-100,frameCount=0,meterAt=0
let seq=0,kind=-1,sendCast=false,ending=0
let noLock=false,toastTimer,aim={},keys={},stick={},last=0,acc=0,lastNet=0,sendTick=0,clicked=false,frameTime=0,locked=false
const clean=v=>v.replace(/[^a-z0-9_-]/gi,'').slice(0,14)||'Rook'
const save=()=>{try{localStorage.setItem('blacktide3',JSON.stringify(opt))}catch{}}
const profile=()=>({name:clean(opt.name),gun:opt.gun,pistol:opt.pistol})
function sync(){
 save()
 $('#username').textContent=clean(opt.name)
 $('[data-act=sound]').innerHTML=icon(opt.sound?'sound':'mute')
 $('#modeTitle').textContent=modes[opt.mode]
 $('#meta').textContent=maps[opt.map].name+'   •   '+(opt.mode>=2?'6 vs 6':'12 operators')
 $('#region').style.setProperty('--city','url('+pictures[opt.map]+')')
 $('#modeIcon').innerHTML=icon(opt.mode?'ffa':'br')
 $('.subline').textContent=opt.mode===3?'Plant or defuse • First to four':opt.mode>=2?'First team to three rounds':opt.mode?'First to ten kills':'Last operator standing'
}
function notify(msg){let t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3600)}
const btn=(a,text,cls='outline')=>'<button class="'+cls+'" data-act="'+a+'">'+text+'</button>'
const row=(l,r)=>'<div class="row"><span>'+l+'</span><b>'+r+'</b></div>'
function modal(id,title,html,back='close'){
 capture=null;screen=id;overlay.hidden=false
 overlay.innerHTML='<section role="dialog" aria-modal="true" class="panel"><h2>'+title+(back?'<button aria-label="Close" data-act="'+back+'">'+icon('close')+'</button>':'')+'</h2>'+html+'</section>'
}
function hide(){capture=null;screen='';overlay.hidden=true;overlay.innerHTML=''}
function closeRoom(){room?.close();room=null}
function back(){
 if(screen==='ready'){hide();pause();return}
 if(screen==='shop')return exitShop()
 if(finished||screen==='results'||screen==='offline')return leave()
 if(playing)return paused&&screen==='pause'?resume():pause()
 closeRoom();hide()
}
const quality=['Performance','Balanced','High','Adaptive','Competitive · 120 FPS target']
function settings(){
 modal('settings','Settings','<label>Graphics<select id="quality">'+quality.map((v,i)=>'<option value="'+i+'" '+(opt.quality===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
 [['sens','Look sensitivity',25,225],['fov','Field of view',60,95]].map(([k,l,min,max])=>'<label>'+l+' <span id="'+k+'V">'+opt[k]+'</span><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" value="'+opt[k]+'"></label>').join('')+
 '<label>Touch controls<input id="touch" type="checkbox" '+(touch?'checked':'')+'></label><label>Reduce camera motion<input type="checkbox" id="reduce" '+(opt.reduce?'checked':'')+'></label><label>Dim flash effect<input type="checkbox" id="dim" '+(opt.dim?'checked':'')+'></label><label>Sound effects<input type="checkbox" id="audio" '+(opt.sound?'checked':'')+'></label>'+btn('controls','Map controls')+btn('close','Done','primary'))
 $('#quality').onchange=e=>{opt.quality=+e.target.value;view?.resize(opt.quality);if(view)resize($('#hud'),opt.quality===4);save()}
 for(let k of ['sens','fov'])$('#'+k).oninput=e=>{$('#'+k+'V').textContent=opt[k]=+e.target.value;save()}
 $('#touch').onchange=e=>{touch=opt.touch=e.target.checked;mobile.hidden=!playing||!touch;save()}
 $('#reduce').onchange=e=>{opt.reduce=e.target.checked;save()}
 $('#dim').onchange=e=>{opt.dim=e.target.checked;save()}
 $('#audio').onchange=()=>{opt.sound=!opt.sound;sound(opt.sound);clickSound();sync()}
}
function choose(i,selected,act,ico,label,desc){
 return btn(act+i,icon(ico)+'<span><b>'+label+'</b><small>'+desc+'</small></span>','choice '+(i===selected?'on':''))
}
let capture=null,held=new Set(),keyHints=hints(opt.bindings)
function showKeys(note){
 const help=$('.keyHelp')
 if(!help)return
 for(let b of overlay.querySelectorAll('[data-bind]')){
 const action=b.dataset.bind,active=capture===action
 b.classList.toggle('active',active)
 b.querySelector('kbd').textContent=active?'…':label(opt.bindings[action])
 }
 help.classList.toggle('listen',!!capture)
 help.textContent=note||'Select an action, then press a key or mouse button. Shared keys swap.'
}
function controls(){
 modal('controls','Controls',bindingMenu(opt.toggleDuck,touch))
 overlay.firstChild.classList.add('bindings')
 $('#crouchMode').onchange=e=>{opt.toggleDuck=e.target.value==='toggle';save()}
 for(let b of overlay.querySelectorAll('[data-bind]'))b.onclick=()=>{
 capture=b.dataset.bind
 showKeys('Choose a key or mouse button for '+b.firstChild.textContent+'. Esc cancels.')
 }
 showKeys()
}
function bindKey(code){
 const action=capture
 if(code==='Escape'){capture=null;showKeys();return}
 const other=mapKey(opt.bindings,action,code)
 if(other===false){showKeys('Choose a letter, number, modifier, navigation key or mouse button.');return}
 capture=null;keyHints=hints(opt.bindings);save()
 const name=k=>bindingActions.find(q=>q[0]===k)[1]
 showKeys(name(action)+' set to '+label(code)+(other?' · '+name(other)+' moved to '+label(opt.bindings[other]):'')+'.')
}
function resetKeys(){
 capture=null;opt.bindings=restore();opt.toggleDuck=true;keyHints=hints(opt.bindings);save()
 $('#crouchMode').value='toggle';showKeys('Default controls restored.')
}
function privateMenu(){
 modal('private','Private match','<p>Host a room or enter a friend’s code. Both players need Blacktide open. The host runs the match, so keep that tab active.</p>'+row('Mode',modes[opt.mode])+row('Map',maps[opt.map].name)+'<label>Fill empty slots with bots<input id="fill" type="checkbox" '+(fill?'checked':'')+'></label>'+btn('host','Create room','primary')+'<div class="section">Join a room</div><div class="pair"><input type="text" id="roomid" placeholder="Room code" maxlength="6" autocomplete="off" aria-label="Room code">'+btn('join','Join')+'</div><p>'+(lan?'Everyone must open the same LAN server in their browser.':'Online rooms use PeerJS and a direct peer connection. You can also play across tabs in this browser.')+'</p>')
 $('#fill').onchange=e=>fill=e.target.checked
}
function lobby(){
 if(!room||playing||finished)return
 let d=room.lobby
 if(room.host){
 d={type:'lobby',map:opt.map,mode:opt.mode,fill,players:[profile(),...Array.from(room.members.values(),m=>m.profile)]}
 room.broadcast(d)
 }
 modal('room',room.host?'Match lobby':'Join match','<div class="pair"><span id="code">'+room.code+'</span>'+btn('copy','Copy')+'</div><p>'+(room.host?room.status:d?(room.other?'Local tab':lan?'LAN':'WebRTC')+' connected · Waiting for host…':'Connecting…')+'</p>'+(d?row('Map',maps[d.map||0].name)+row(modes[d.mode],d.fill?'Bot fill on':'Bot fill off')+d.players.map((p,j)=>row(clean(p.name),j?'Ready':'Host')).join(''):'')+(room.host?btn('start','Deploy','primary'):'')+btn('close','Leave room'))
}
function connect(code){
 closeRoom()
 room=new Room(code,profile(),lobby,receive,msg=>{
 if(finished)return
 if(playing){leave();notify(msg)}else{closeRoom();privateMenu();notify(msg)}
 })
 lobby()
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>notify('Use your browser’s fullscreen control.'))
 else notify('Use your browser’s fullscreen control.')
}
function command(act,value){
 if(!playing||ending||me.hp<=0)return
 if(game)return game.action(myId,act,value)
 room?.send({type:'action',act,value})
}
function buyMenu(){
 if(!playing||ending||!canShop(state,me))return message('BUY AT THE START OF EACH ROUND')
 let scroll=screen==='shop'?overlay.firstChild.scrollTop:0
 clearInput();unlock()
 modal('shop','Buy gear',store(state,me)+btn('accept',mode>=2?'Ready':'Back to match','primary'))
 overlay.firstChild.classList.add('armory');overlay.firstChild.scrollTop=scroll
}
function exitShop(){
 hide();clearInput()
 if(touch||noLock)return
 if(navigator.userActivation?.isActive)lock()
 else modal('ready','Round live','<p>Capture your mouse to start aiming.</p>'+btn('ready','Enter match','primary'),null)
}
function gearAction(action){
 const slot=['primary','sidearm','blade'].indexOf(action)
 if(slot!==-1){
 if(me.slots[slot]<0)message('NO PRIMARY EQUIPPED')
 else if(slot!==me.slot){keys.ads=keys.fire=clicked=false;taps={};command('slot',slot)}
 }else if(action==='buy')buyMenu()
 else if(action==='drop')command('drop')
 else if(action==='inspect'){keys.ads=false;command('inspect')}
 else return false
 return true
}
const actions={
 maps(){modal('maps','Select map',atlas(opt.map));overlay.firstChild.classList.add('mapPanel')},
 accept(){if(mode>=2)command('ready');exitShop()},
 home:back,close:back,settings,controls,resetKeys,full:fullscreen,private:privateMenu,host:()=>connect(''),
 join(){let v=$('#roomid').value.trim().toUpperCase();if(/^[A-Z0-9]{6}$/.test(v))connect(v);else notify('Enter a six-character room code.')},
 async copy(){try{await navigator.clipboard.writeText(room.code);notify('Room code copied')}catch{notify('Room code   '+room.code)}},
 sound(){opt.sound=!opt.sound;sound(opt.sound);sync();clickSound()},
 operator(){
 modal('operator','Operator','<div class="turntable"><span>Drag to rotate</span></div><div class="stances"><button data-stance="0" aria-pressed="true">Stand</button><button data-stance="1" aria-pressed="false">Run</button><button data-stance="2" aria-pressed="false">Crouch</button></div><div class="pair"><button id="detail" class="outline">Zoom in</button><button id="fall" class="primary">Test ragdoll</button></div>')
 const box=overlay.firstChild;box.classList.add('studio');inspect(box)
 },
 career(){modal('career','Career',row('Callsign',clean(opt.name))+row('Matches played',opt.games)+row('Victories',opt.wins)+row('Eliminations',opt.kills)+row('Best match',opt.best+' kills')+row('Damage dealt',opt.damage)+'<p>Career totals are stored on this device.</p>')},
 name(){modal('name','Callsign','<input type="text" id="callsign" aria-label="Callsign" maxlength="14" value="'+clean(opt.name)+'"><p>Use letters, numbers, hyphens or underscores.</p>'+btn('save','Save','primary'));$('#callsign').select()},
 save(){opt.name=clean($('#callsign').value);sync();hide()},
 loadout(){const pos=screen==='loadout'?overlay.firstChild.scrollTop:0;modal('loadout','Loadout',kit(opt)+btn('close','Confirm','primary'));overlay.firstChild.classList.add('armory');overlay.firstChild.scrollTop=pos},
 modes(){modal('modes','Game mode',modes.map((m,i)=>choose(i,opt.mode,'mode',i?'ffa':'br',m,i===3?'Plant at A or B, or defend both sites. Switch sides after three rounds. First to four.':i===2?'Two teams. Buy gear before each round. First to three round wins.':i?'Race to 10 kills with unlimited respawns. Three-minute time limit.':'One life. Stay in the shrinking zone and be the last operator alive.')).join('')+'<p>Deploy to play against bots or open Private Match to invite friends.</p>')},
 deploy(){begin(false)},start(){if(!fill&&!room.members.size)return notify('Wait for another player or enable bot fill.');begin(true)},
 resume,leave,again(){leave();begin(false)},ready(){hide();lock();clearInput()}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.act
 if(!a){if(e.target===overlay&&screen!=='ready')back();return}
 sound(opt.sound);clickSound()
 if(a.startsWith('order')){command('buy',+a.slice(5));if(game)buyMenu()}
 else if(/^map[0-4]$/.test(a)){
 opt.map=+a[3]
 if(maps[opt.map].sites)opt.mode=3
 else if(opt.mode===3)opt.mode=2
 sync();hide()
 }
 else if(a.startsWith('gun')){const id=+a.slice(3);opt[guns[id].slot===1?'pistol':'gun']=id;sync();actions.loadout()}
 else if(/^mode\d$/.test(a)){opt.mode=+a[4]
 if(opt.mode===3&&!maps[opt.map].sites)opt.map=3
 if(opt.mode!==3&&maps[opt.map].sites)opt.map=0
 sync();hide()}
 else actions[a]?.()
})
function launchGrenade(k){
 if(!playing||screen||ending||!me||me.hp<=0||state.time<0||state.phase!=='live')return
 if(!me.stock[k])return message('NO '+types[k].toUpperCase()+' LEFT')
 if(me.ready>state.time)return
 seq++;kind=k;sendCast=true;keys.ads=false
}
function clearInput(){held.clear();taps={};keys={};$('[data-key=crouch]').classList.remove('down');stick={u:0,v:0};clicked=false;score=false;$('#pad i').style.transform=''}
let justLocked=false
function lock(){
 if(touch||noLock)return
 function fallback(){noLock=true;notify('Drag to look. Press '+keyHints.names.altFire+' to fire.')}
 try{world.requestPointerLock().catch(fallback)}catch{if(!world.requestPointerLock)fallback()}
}
function unlock(){locked=false;if(document.pointerLockElement)document.exitPointerLock()}
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===world){locked=true;justLocked=true}
 else if(locked){locked=false;if(playing&&!paused&&!screen)pause()}
})
function pause(){
 if(!playing||ending)return
 if(!room)ambience(false)
 paused=true;unlock();clearInput()
 modal('pause',room?'Match live':'Paused',(room?'<p>The match continues while this menu is open.</p>':'')+btn('resume','Resume','primary')+btn('controls','Controls')+btn('settings','Settings')+btn('leave','Leave match'),'resume')
}
function resume(){if(!room)ambience(true);paused=false;hide();clearInput();lock();last=performance.now()}
function leave(){
 ambience(false);playing=false;finished=false;paused=false;clearInput();unlock();closeRoom();hide();home.hidden=false;mobile.hidden=true;game=null;state=null
}
function setup(){
 try{if(!view)view=new View(world,opt.quality);view.resize(opt.quality);view.reset();resize($('#hud'),opt.quality===4)}
 catch(e){console.error(e);closeRoom();modal('offline','Graphics unavailable','<p>This game requires WebGL 2. Enable hardware acceleration in a recent desktop browser and reload the page.</p>');return false}
 return true
}
function begin(multi){
 setArena(opt.map)
 if(!setup())return
 mode=opt.mode;myId=0;inputs={}
 let humans=[profile()]
 if(multi){room.started=true;for(let m of room.members.values()){m.index=humans.length;humans.push(m.profile)}}
 game=new Game(humans,mode,!multi||fill,opt.map)
 state=game.snap()
 if(multi)for(let m of room.members.values())m.send({type:'start',id:m.index,mode,s:state})
 launch(true)
}
function launch(host){
 seq=0;kind=-1;sendCast=false;ending=0;me=state.players[myId];aim={a:me.a,b:me.b}
 fx={retina:new Retina(),canvas:world,steps:[],hurt:0,flash:0,msgTime:0,feed:[],hit:0,step:0,from:null}
 ambience(true);playing=true;finished=false;paused=false;clearInput();hide();home.hidden=true;mobile.hidden=!touch
 simX=me.x;simY=me.y;simZ=me.z;lastUI=-100
 view.warmSlots(me.slots)
 last=performance.now();frameTime=last;meterAt=last;frameCount=0;acc=0;lastNet=0;sendTick=0
 if(mode>=2){fx.round=state.round;buyMenu()}else if(host)lock();else if(!touch)modal('ready','Match live','<p>Capture your mouse to start aiming.</p>'+btn('ready','Enter match','primary'),null)
 requestAnimationFrame(loop)
}
function receive(d,id){
 if(d.type==='start'&&!playing){
 setArena(d.s.map)
 if(!setup())return
 state=d.s;game=null;mode=d.mode;myId=d.id;launch(false)
 }else if(playing){
 if(d.type==='left'){
 let q=game.players[id];q.gone=true;q.hp=0;q.dead=Infinity;inputs[id]={};notify(q.name+' left the match')
 }else if(d.type==='action'&&game)game.action(id,d.act,d.value)
 else if(d.type==='input'&&d.i)inputs[id]={...input(d.i),received:game.time}
 else if(d.type==='frame'||d.type==='finish'){
 let prev=me;state=d.s;me=state.players[myId]
 if(prev.hp>0&&me.hp>0&&dist(prev,me)<2){
 me.x=me.x*.24+prev.x*.76;me.z=me.z*.24+prev.z*.76
 }
 frameTime=performance.now();events(state.events)
 if(state.done)ending=performance.now()+1250
 }
 }}
function message(m){fx.msg=m;fx.msgTime=1.5}
function events(ev){
 for(let e of ev){
 let [kind,j,q]=e,p=state.players[j],local=j===myId
 if(kind==='cast'){
 if(local){message(types[q].toUpperCase()+' OUT');play('lever',.33,.14,.93);play('swing',.31,-.1,1.09,.053)}
 }else if(kind==='bounce'){
 const d=Math.hypot(e[2]-me.x,e[4]-me.z)
 if(d<23)play('metal',.37,Math.sin(Math.atan2(e[2]-me.x,me.z-e[4])-aim.a)*.83,.63,0,d)
 }else if(kind==='burst'){
 const d=Math.hypot(e[3]-me.x,e[5]-me.z)
 view.fx.burst(e)
 detonation(q,d,Math.atan2(e[3]-me.x,me.z-e[5])-aim.a)
 if(q===0&&d<15&&!opt.reduce)view.motion.impulse((1-d/15)**1.5*1.9)
 }else if(kind==='blind'&&local){
 fx.retina.trigger(e[2],e[3],e[4]);deafen(e[2],e[4]-e[3])
 }else if(kind==='shot'){
 if(local){view.kick=1;view.blocked=!!e[3]}
 blast(q,local?0:dist(me,p),local?0:angle(me,p)-aim.a)
 if(local){fx.flash=.13;aim.b=clamp(aim.b+guns[q].kick*(fx.ads?.62:1),-1,1)}
 }else if(kind==='impact'){
 const d=Math.hypot(e[2]-me.x,e[4]-me.z)
 if(d<28){view.impact(e);impactSound(e,d,Math.atan2(e[2]-me.x,me.z-e[4])-aim.a)}
 }else if(kind==='slash'&&(local||dist(me,p)<6)){
 const d=local?0:dist(me,p),pan=local?.12:Math.sin(angle(me,p)-aim.a)
 play('swing',.47,pan,q?1.23:1.65,0,d);play('blade2',.19,pan,1.51,.015,d)
 if(e[3])play('hit',.66,pan,.91,.04,d)
 }else if(kind==='bought'&&local){
 play('mag',.25,0,1.44)
 if(!game&&screen==='shop')buyMenu()
 }else if(kind==='using'){
 if(local||dist(me,p)<12)play('lever',.47,0,1.36,0,dist(me,p))
 }else if(kind==='planted'){
 message('PLANTED AT '+maps[state.map].sites[q].name);play('rack',.46)
 }else if(kind==='picked'&&p.team===me.team){
 message(local?'DEVICE RECOVERED':p.name.toUpperCase()+' HAS THE DEVICE')
 }else if(kind==='dropped'&&p.team===me.team){
 message('DEVICE DROPPED')
 }else if(kind==='go'){message('ROUND '+state.round+'   /   '+(state.device?role(state,me):teams[me.team]).toUpperCase());play('rack',.28)
 }else if(kind==='hit'){
 if(local){fx.hit=.17;fx.kill=e[4];fx.shield=e[5];play(e[5]?'metal':'hit',.47,0,e[3]?1.34:1.1)}
 if(q===myId){fx.hurt=.56;fx.from=angle(me,p);play('hit',.72,Math.sin(fx.from-aim.a),.71)}
 }else if(kind==='kill'){
 let name=state.players[q].name
 fx.feed.push({msg:(p?.name||(state.device?'Blast':'Zone'))+'   ×   '+name,col:local||q===myId?'#ff9157':'#fff',end:state.time+4.2})
 if(local&&q!==myId){message('ELIMINATED   '+name.toUpperCase());play('lever',.27,0,1.18)}
 }else if(!local&&kind==='reload'&&dist(me,p)<12){
 play('eject',.35,Math.sin(angle(me,p)-aim.a),1.06,0,dist(me,p))
 }
 else if(local&&kind==='item'){message(q?'HEALTH RESTORED':'ARMOR RESTORED');play('mag',.27,0,1.3)}
 else if(local&&kind==='spawn'){aim.a=me.a;aim.b=0;clearInput()}
 }}
function end(){
 if(!playing)return
 ambience(false);playing=false;finished=true;unlock();mobile.hidden=true
 let won=state.winner===(mode>=2?me.team:myId)
 opt.games++;opt.kills+=me.k;opt.damage+=Math.round(me.damage);opt.best=Math.max(opt.best,me.k);if(won)opt.wins++;save()
 let order=state.players.slice().sort((a,b)=>b.k-a.k||b.damage-a.damage)
 let rank=mode?order.indexOf(me)+1:won?1:me.rank||1
 let msg=won?'Victory':mode?'Time out':me.hp<=0?'Eliminated':'Match over'
 if(mode&&!won&&order[0].k>=10)msg='Match over'
 if(mode>=2&&!won)msg=state.winner<0?'Draw':'Defeat'
 play('rack',.33,0,won?1.19:.83)
 modal('results',msg,'<div class="section">'+modes[mode]+'  /  '+maps[state.map].name+'</div>'+(mode>=2?row('Azure  /  Ember',state.scores.join('   –   ')):row('Placement','#'+rank+' / '+state.players.length))+row('Eliminations',me.k)+row('Damage dealt',Math.round(me.damage))+row('Time',Math.floor(state.time)+' s')+(state.winner>=0?row('Winner',mode>=2?teams[state.winner]:state.players[state.winner].name):'')+(!room?btn('again','Play again','primary'):'')+btn('leave','Return to lobby',room?'primary':'outline'))
}
function loop(now){
 if(!playing)return
 let dt=Math.max(0,Math.min(.15,(now-last)/1000));last=now
 if(ending){
 if(now>=ending){end();return}
 state.time+=dt
 view.draw(state,me,{a:me.a,b:me.b},dt,opt)
 hud(state,me,fx,mode,touch)
 requestAnimationFrame(loop);return
 }
 if(paused&&!room){meterAt=now;frameCount=0;requestAnimationFrame(loop);return}
 if(!paused){
 aim.a+=(+!!keys.lookRight-!!keys.lookLeft)*dt*(keys.ads?.7:1.72)
 aim.b=clamp(aim.b+(+!!keys.lookUp-!!keys.lookDown)*dt*.84,-1,1)
 }
 let i={...aim,kind,seq,use:!!keys.use,u:stick.u||(+!!keys.right-!!keys.left),v:stick.v||(+!!keys.forward-!!keys.backward),jump:!!(keys.jump||taps.jump),fire:!!(keys.fire||keys.altFire||clicked),ads:!!(keys.ads||taps.stab),reload:!!(keys.reload||taps.reload)}
 i.crouch=!!(keys.toggled||(!opt.toggleDuck&&(keys.crouch||keys.duckAlt)))
 i.run=!!(keys.run||stick.run)&&!i.fire&&!i.ads&&!i.crouch
 if(screen){i.u=0;i.v=0;i.jump=i.fire=i.ads=i.reload=i.use=false}
 inputs[myId]=i;fx.fov=opt.fov;fx.ads=i.ads&&me.gun!==8&&!me.reload;fx.score=score;fx.dim=opt.dim;fx.keys=keyHints
 if(game){
 acc+=dt
 while(acc>=1/60&&!game.done){
 simX=me.x;simY=me.y;simZ=me.z
 game.step(1/60,inputs);acc-=1/60;clicked=false;if(taps.jump||taps.reload||taps.stab)taps={}
 }
 // Interpolate only the camera between fixed simulation ticks. Mouse aim,
 // hit tests and network positions stay on the current authoritative state.
 if(dt<.015&&Math.abs(simX-me.x)+Math.abs(simZ-me.z)<.45){
 const lag=1-acc*60
 i.viewX=(simX-me.x)*lag;i.viewY=(simY-me.y)*lag;i.viewZ=(simZ-me.z)*lag
 }
 Object.assign(state,game.status())
 if(game.events.length>sendTick){events(game.events.slice(sendTick));sendTick=game.events.length}
 if(!room){game.events.length=0;sendTick=0}
 else if(now-lastNet>=48||game.done){
 let s=game.snap();sendTick=0
 if(room)room.broadcast({type:game.done?'finish':'frame',s})
 lastNet=now
 }
 }else{
 if(now-lastNet>=30||clicked||sendCast||taps.jump||taps.stab||taps.reload){
 taps={}
 room.send({type:'input',i});sendCast=false;lastNet=now;clicked=false
 }
 if(me.hp>0&&state.phase==='live'&&!me.using&&state.time>0&&now-frameTime<350)move(me,i,dt)
 }
 if(mode>=2&&state.phase==='buy'&&fx.round!==state.round&&!paused){
 fx.round=state.round;view.reset();aim.a=me.a;aim.b=0;buyMenu()
 }
 if(screen==='shop'){
 if(!canShop(state,me)){if(me.hp>0)exitShop();else hide()}
 else if(mode>=2)$('#timer').textContent=Math.ceil(state.deadline-state.time)+'s'
 }
 me.a=aim.a;me.b=aim.b
 while(fx.feed.length&&fx.feed[0].end<=state.time)fx.feed.shift()
 for(let k of ['hit','hurt','flash','msgTime','step'])fx[k]=Math.max(0,fx[k]-dt)
 for(const q of state.players){
 const step=Math.floor((q.stride||0)/Math.PI),previous=fx.steps[q.id];fx.steps[q.id]=step
 if(previous==null||step<=previous||!q.ground||!q.moving||q.hp<=0)continue
 if(q===me)footfall(q,step,0,0,themeOf(state.map))
 else if(dist(q,me)<14)footfall(q,step,dist(q,me),Math.sin(angle(me,q)-aim.a)*.88,themeOf(state.map))
 }
 if(state.device?.state==='planted'&&state.phase==='live'&&state.time>=(fx.pulse??0)){
 const left=state.deadline-state.time
 play('lever',.62,0,left<8?2.15:1.8,0,dist(state.device,me))
 fx.pulse=state.time+clamp(left/21,.16,1)
 }
 let watch=me.hp<=0?state.players.find(q=>q.hp>0&&((room&&!mode)||(mode>=2&&me.team===q.team))):null
 fx.watch=!!watch
 if(!watch&&!screen)equipmentSounds(fx,me,state.time,drawLength)
 const drawUI=!view.fast||now-lastUI>=15.6||me.blind>state.time||fx.hit>.154||fx.hurt>.544
 if(touch&&drawUI)refreshBelt()
 view.draw(state,watch||me,watch?{a:watch.a,b:watch.b}:i,dt,opt)
 if(view.fast){
 frameCount++
 if(now-meterAt>=750){
 fx.rate=Math.round(frameCount*1000/(now-meterAt))
 meterAt=now;frameCount=0
 }
 }else{fx.rate=0;meterAt=now;frameCount=0}
 fx.lens=view.ads
 if(drawUI){lastUI=now;hud(state,watch||me,fx,mode,touch)}
 if(state.done||(!room&&!mode&&me.hp<=0))ending=now+1250
 requestAnimationFrame(loop)
}
window.addEventListener('resize',()=>{if(view){view.resize(opt.quality);resize($('#hud'),opt.quality===4)}})
addEventListener('blur',()=>{clearInput();if(playing&&!paused&&!screen)pause()})
const mouseCode=e=>'Mouse'+e.button
function press(code){
 if(held.has(code))return
 const action=Object.keys(opt.bindings).find(k=>opt.bindings[k]===code)
 if(!action)return
 if(action==='full'){fullscreen();return}
 if(!playing||screen)return
 if(gearAction(action))return
 held.add(code)
 if(action==='crouch'||action==='duckAlt'){
 if(opt.toggleDuck)keys.toggled=!keys.toggled
 }
 if(action==='fire'||action==='altFire')clicked=true
 if(action==='ads'&&me.gun===8)taps.stab=true
 if(action==='jump'||action==='reload')taps[action]=true
 if(action==='score')score=true
 const type=['frag','flash','smoke'].indexOf(action)
 if(type!==-1)launchGrenade(type)
 keys[action]=true
}
function release(code){
 held.delete(code)
 const action=Object.keys(opt.bindings).find(k=>opt.bindings[k]===code)
 if(!action)return
 keys[action]=false
 if(action==='score')score=false
}
addEventListener('keydown',e=>{
 const code=normalize(e.code)
 if(capture){
 e.preventDefault();e.stopPropagation()
 if(!e.repeat)bindKey(code)
 return
 }
 if(screen==='shop'&&!e.repeat&&(e.code==='Escape'||code===opt.bindings.buy)){e.preventDefault();exitShop();return}
 if(e.code==='Escape'&&!e.repeat){if(playing&&!paused)pause();else if(screen)back();return}
 if(e.target.tagName==='INPUT'){if(e.key==='Enter'){if(screen==='name')actions.save();if(screen==='private')actions.join()}return}
 if(screen||(!playing&&code!==opt.bindings.full))return
 if(Object.values(opt.bindings).includes(code))e.preventDefault()
 if(!e.repeat)press(code)
})
addEventListener('keyup',e=>release(normalize(e.code)))
let swallow=false
addEventListener('mousedown',e=>{
 if(!capture)return
 if(e.target.closest('button[data-act],select')){capture=null;showKeys();return}
 e.preventDefault();e.stopImmediatePropagation();swallow=true
 bindKey(mouseCode(e))
},true)
addEventListener('click',e=>{if(swallow){e.preventDefault();e.stopImmediatePropagation();swallow=false}},true)
addEventListener('mouseup',e=>{
 release(mouseCode(e))
 if(swallow)setTimeout(()=>swallow=false,0)
})
addEventListener('contextmenu',e=>{if(screen==='controls'||playing&&!screen)e.preventDefault()})
addEventListener('auxclick',e=>{if(screen==='controls'||playing&&!screen)e.preventDefault()})
function look(x,y){
 if(!playing||screen)return
 let sens=.0021*opt.sens/100*(keys.ads?(me.gun===5?.25:me.gun===2?.35:me.gun===11?.46:.62):1)
 aim.a+=x*sens;aim.b=clamp(aim.b-y*sens,-1,1)
}
document.addEventListener('mousemove',e=>{
 if(locked&&justLocked){
 justLocked=false
 if(Math.abs(e.movementX)>innerWidth*.25||Math.abs(e.movementY)>innerHeight*.25)return
 }
 if(locked||(!touch&&e.buttons&&e.target===world))look(e.movementX,e.movementY)
})
world.oncontextmenu=e=>e.preventDefault()
world.onmousedown=e=>{
 if(touch||!playing||screen)return
 if(!locked)lock()
 e.preventDefault()
 press(mouseCode(e))
}
world.addEventListener('wheel',e=>{
 if(!playing||screen||!e.deltaY)return
 e.preventDefault()
 const d=e.deltaY>0?1:2
 let slot=(me.slot+d)%3
 if(me.slots[slot]<0)slot=(slot+d)%3
 gearAction(['primary','sidearm','blade'][slot])
},{passive:false})
const grenades=mobile.querySelectorAll('.nades button'),belt=mobile.querySelectorAll('.belt button')
const fireButton=$('[data-key=fire]'),aimButton=$('[data-key=ads]'),buyButton=$('[data-key=buy]')
const useButton=$('[data-key=use]'),dropButton=$('[data-key=drop]')
function refreshBelt(){
 const task=interaction(state,me)
 if(!task)keys.use=false
 useButton.hidden=!task
 if(task&&useButton.textContent!==task)useButton.textContent=task
 dropButton.hidden=state.phase!=='live'||state.device?.carrier!==me.id||me.hp<=0||!!task
 const blade=me.gun===8
 for(let j=0;j<3;j++){
 const b=grenades[j],w=belt[j],id=me.slots[j]
 if(+b.dataset.count!==me.stock[j])b.dataset.count=me.stock[j]
 if(+w.dataset.id!==id){w.dataset.id=id;w.textContent=guns[id]?.name||'—';w.disabled=id<0}
 w.classList.toggle('down',me.slot===j)
 }
 if(fx.lastGun!==me.gun){
 fx.lastGun=me.gun;fireButton.textContent=blade?'SLASH':'FIRE';aimButton.textContent=blade?'STAB':'ADS'
 $('[data-key=reload]').hidden=blade
 }
 aimButton.classList.toggle('down',!!keys.ads)
 if(fx.cash!==me.cash){buyButton.textContent='$'+me.cash;fx.cash=me.cash}
 buyButton.disabled=!canShop(state,me)
}
let finger,prevX,prevY
world.onpointerdown=e=>{if(touch){finger=e.pointerId;prevX=e.clientX;prevY=e.clientY;world.setPointerCapture(finger)}}
world.onpointermove=e=>{if(touch&&finger===e.pointerId){look((e.clientX-prevX)*1.85,(e.clientY-prevY)*1.85);prevX=e.clientX;prevY=e.clientY}}
world.onpointerup=world.onpointercancel=e=>{if(e.pointerId===finger)finger=null}
for(let b of mobile.querySelectorAll('button')){
 let k=b.dataset.key
 b.onpointerdown=e=>{
 b.setPointerCapture(e.pointerId)
 if(gearAction(k))return
 if(hotkeys.includes(k))launchGrenade(hotkeys.indexOf(k))
 else if(k==='use'){keys.use=true;keys.ads=false}
 else if(k==='pause')pause()
 else if(k==='ads'){keys.ads=me.gun===8||!keys.ads;if(me.gun===8)taps.stab=true}
 else if(k==='crouch'){keys.toggled=!keys.toggled;b.classList.toggle('down',!!keys.toggled)}
 else if(k==='reload')taps.reload=keys.reload=true
 else if(k==='jump')taps.jump=keys.jump=true
 else {keys.fire=clicked=true;finger=e.pointerId;prevX=e.clientX;prevY=e.clientY}
 }
 if(k==='fire')b.onpointermove=world.onpointermove
 b.onpointerup=b.onpointercancel=e=>{if(k==='use')keys.use=false;if(k==='fire'&&finger===e.pointerId)finger=null;if(k==='ads'&&me?.gun===8)keys.ads=false;if(k==='fire')keys.fire=false;if(k==='reload')keys.reload=false;if(k==='jump')keys.jump=false}
}
const pad=$('#pad')
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(!pad.hasPointerCapture(e.pointerId))return
 let p=pad.getBoundingClientRect(),x=e.clientX-p.x-p.width/2,y=e.clientY-p.y-p.height/2,d=Math.max(38,Math.hypot(x,y))
 stick={u:x/d,v:-y/d,run:d>53};pad.firstChild.style.transform='translate('+x/d*38+'px,'+y/d*38+'px)'
}
pad.onpointerup=pad.onpointercancel=()=>{stick={};pad.firstChild.style.transform=''}
addEventListener('pagehide',closeRoom)
if(lan)$('#status').textContent='LAN edition'
art();sync()
