import {guns,stock,reason,teams} from './arsenal.js'
import {maps} from './maps.js'
export const pictures=['port.webp','sun.webp','ice.webp','dock.webp','market.webp']
export function atlas(index){
 return '<div class="atlas">'+maps.map((m,i)=>'<button class="district'+(i===index?' on':'')+'" data-act="map'+i+'" style="--city:url('+pictures[i]+');--tint:'+m.color+'"><small>0'+(i+1)+' &nbsp; / &nbsp; '+(m.sites?'Sabotage · ':'')+m.area+'</small><strong>'+m.name+'</strong><em>'+m.hint+'</em></button>').join('')+'</div>'
}
const art=[
 'M0 9h21l5-3h45l3 4h24v3H70l-2 4H52l4 12H44l-4-12h-7l-3 11h-7l2-13L0 23zM33 3h14v4H33z',
 'M8 9h23l5-3h35v3h16v5H64v4h-9l-3 13h-7l1-13h-9l-3 9h-8l3-13H12v7H8z',
 'M1 12h21l6-4h36l4 3h29v3H59l-6 3H42v9H32v-9h-6l-4 9h-6l2-10L2 22zM26 1h25v5H26z',
 'M3 9h20l4-3h42v2h25v8H68v-2H49l2 11h-9l-3-9H30l-4 11h-7l2-12-18 6z',
 'M1 11h19l9-3h69v4H82v3H72v4H48v-4H32l-9 12h-8l3-10-17 5z',
 'M0 10h22l5-3h39v3h33v3H64l-4 3H48v8h-9v-8h-8l-5 10h-7l2-10L0 22zM24 0h8v1h11V0h11v6H24z',
 'M28 4h45v7H51l-2 6h-8l-3 11H26l5-15-4-2zM42 12v3h5l1-3z',
 'M20 3h57v8H58v3h-7l-3 5H37l-2 10H20l6-16-5-3zM39 13l-1 4h8l2-4z',
 'M7 12h26V7h4v4h56l-19 9H37v4h-4v-5H7z',
 'M35 2l8-2 7 6 7-6 8 2-2 11 4 4-4 12H37l-4-12 4-4z',
 'M44 1h12v4l6 5 3 10-7 9H43l-7-9 2-10 6-5zM57 1h6l6 13h-3z',
 'M44 0h12v4H44zM41 6h18v23H41zM46 10v3h8v-3zM46 16v3h8v-3zM46 22v3h8v-3z',
 'M43 0h13v4H43zM40 5h20v24H40zM42 13v8h16v-8z',
 'M6 8h21l4-3h40v3h22v7H68v2H53l4 12h-7l-5-12H35l-4 10h-8l4-13H10v8H6zM30 2h4v3h-4z',
 'M1 10h21l6-4h31l8 2h9v2h22v3H75v3H50l2 11H41l-2-11h-9l-4 12h-7l3-13L1 22zM70 4h3v5h-3z',
 'M4 7h46l10 4h37v3H67l-3 11h-5V15H48l-6 12h-7l3-11H25l2 12h-8l-3-11-12 5zM19 1h24v4H19z',
 'M29 7h13V2h16v5h13v22H29zM45 5v2h10V5zM47 11v5h-5v5h5v5h6v-5h5v-5h-5v-5z'
]
function badge(id){return '<svg aria-hidden="true" viewBox="0 -1 100 33"><path fill="currentColor" fill-rule="evenodd" d="'+art[id]+'"/></svg>'}
function tile(g,load,tag){
 return '<button class="offer'+(tag==='Selected'?' selected':'')+'" data-act="'+(load?'gun':'order')+g.id+'" '+(!load&&tag?'disabled':'')+'>'+badge(load&&g.id>8?g.id+4:g.id)+'<strong>'+g.name+'</strong><span>'+(load?g.type+' · '+g.mag+' rd':g.desc)+'</span><b>'+(tag||(load?g.dmg+(g.pellets>1?' × 8':'')+' DMG':'$'+g.price))+'</b></button>'
}
export function loadout(opt){
 return '<p>For Battle Royale and Free For All. In Strike and Sabotage, buy your gear at the start of each round.</p><div class="offers">'+guns.filter(g=>g.slot!==2).map(g=>tile(g,true,[opt.gun,opt.pistol].includes(g.id)?'Selected':'')).join('')+'</div><div class="blade">'+badge(8)+'Edge &nbsp; / &nbsp; Slash or thrust</div>'
}
export function store(s,p){
 const strike=s.mode>=2,d=s.device,defending=d&&p.team!==d.attack
 const objective=!d?'':defending?'Defend A and B':d.carrier===p.id?'Plant at A or B':'Escort the carrier'
 const offers=stock.filter(g=>g.id!==16||defending)
 return '<div class="till"><strong>$'+p.cash+'</strong><span>'+(strike?(objective||teams[p.team])+' · Round '+s.round+(p.checked?' · Ready':''):'Match live')+'</span><b id="timer">'+(strike?Math.ceil(s.deadline-s.time)+'s':'')+'</b></div><div class="offers">'+offers.map(g=>tile(g,false,reason(s,p,g.id))).join('')+'</div><div class="receipt">'+[...p.slots.map(id=>guns[id]?.name||'No primary'),Math.ceil(p.armor)+' armor'+(p.kit?' + kit':'')].join(' &nbsp; / &nbsp; ')+'</div>'
}
