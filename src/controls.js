// Physical codes keep movement independent of keyboard language.
export const groups=[
 ['Movement',[
 ['forward','Forward','KeyW'],['backward','Back','KeyS'],['left','Strafe left','KeyA'],['right','Strafe right','KeyD'],
 ['run','Sprint','ShiftLeft'],['jump','Jump','Space'],['crouch','Crouch','ControlLeft'],['duckAlt','Crouch alternate','KeyC']]],
 ['Combat',[
 ['fire','Fire / slash','Mouse0'],['altFire','Fire alternate','KeyT'],['ads','Aim / thrust','Mouse2'],['reload','Reload','KeyR'],
 ['primary','Primary','Digit1'],['sidearm','Pistol','Digit2'],['blade','Knife','Digit3'],['inspect','Inspect','KeyV'],['buy','Buy gear','KeyB'],
 ['use','Plant / defuse','KeyE'],['drop','Drop device','KeyJ'],
 ['frag','Frag grenade','KeyG'],['flash','Flashbang','KeyQ'],['smoke','Smoke grenade','KeyX']]],
 ['View & match',[
 ['lookLeft','Look left','ArrowLeft'],['lookRight','Look right','ArrowRight'],['lookUp','Look up','ArrowUp'],['lookDown','Look down','ArrowDown'],
 ['score','Scoreboard','Tab'],['full','Fullscreen','KeyF']]]
]
export const actions=groups.flatMap(g=>g[1])
export const defaults=Object.fromEntries(actions.map(([key,,code])=>[key,code]))
const valid=/^(Key[A-Z]|Digit\d|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Enter)|Arrow(Left|Right|Up|Down)|ControlLeft|ShiftLeft|AltLeft|Tab|CapsLock|Space|Enter|Backspace|Equal|Minus|Semicolon|Quote|Comma|Period|Slash|Backslash|Backquote|BracketLeft|BracketRight|Home|Insert|PageDown|PageUp|End|Delete|Mouse[0-4])$/
export const normalize=code=>code.replace(/^(Control|Shift|Alt)Right$/,'$1Left')
const labels={ControlLeft:'Ctrl',ShiftLeft:'Shift',AltLeft:'Alt',Mouse0:'LMB',Mouse1:'MMB',Mouse2:'RMB',Mouse3:'M4',Mouse4:'M5',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',BracketLeft:'[',BracketRight:']',Slash:'/',Backslash:'\\',Period:'.',Comma:',',Equal:'=',Minus:'−',Semicolon:';',CapsLock:'Caps',Backspace:'Bksp',PageDown:'PgDn',PageUp:'PgUp'}
export const label=code=>labels[code]||code.replace(/^(Key|Digit)/,'').replace('Numpad','N')
export function mapKey(bindings,action,code){
 if(!Object.hasOwn(defaults,action)||!valid.test(code))return false
 const prev=bindings[action],other=Object.keys(bindings).find(k=>bindings[k]===code)
 if(other)bindings[other]=prev
 bindings[action]=code
 return other===action?null:other
}
export function restore(data){
 const b={...defaults}
 if(data?.altFire==='KeyE'&&!data.use)data={...data,altFire:'KeyT'}
 if(data)for(const [k] of actions)if(typeof data[k]==='string')mapKey(b,k,data[k])
 return b
}
export function hints(b){
 const names=Object.fromEntries(Object.entries(b).map(([k,v])=>[k,label(v).toUpperCase()]))
 return {names,grenades:[names.frag,names.flash,names.smoke],line:[['forward','left','backward','right'].map(k=>names[k]).join(' ')+'   MOVE',names.run+'   SPRINT',names.crouch+'   CROUCH',names.fire+'   FIRE',names.ads+'   AIM',names.reload+'   RELOAD'].join('     •     ')}
}
export function bindingMenu(toggle,touch){
 return '<div class="keyHelp" aria-live="polite">Select an action, then press a key or mouse button. Shared keys swap.</div>'+
 '<label class="toggle">Crouch mode<select id="crouchMode"><option value="toggle" '+(toggle?'selected':'')+'>Toggle</option><option value="hold" '+(!toggle?'selected':'')+'>Hold</option></select></label>'+
 '<div class="keyGrid">'+groups.map(([name,items])=>'<div class="keyGroup"><h3>'+name+'</h3>'+items.map(([k,title])=>'<button class="bind" data-bind="'+k+'"><span>'+title+'</span><kbd></kbd></button>').join('')+'</div>').join('')+'</div>'+
 '<p class="helpNote">Esc opens the menu or cancels a change. Some browsers reserve Ctrl + W to close a tab. Tap Ctrl before moving or use your alternate crouch key.</p>'+
 (touch?'<p class="helpNote">Move with the stick and drag to look. Tap LOW to crouch and ADS to aim. Drag on FIRE to aim while shooting. Tap your cash to shop. Select Edge for SLASH and STAB.</p>':'')+
 '<div class="pair"><button class="outline" data-act="resetKeys">Restore defaults</button><button class="primary" data-act="close">Done</button></div>'
}
