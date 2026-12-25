import {build} from 'esbuild'
import {mkdirSync,readFileSync as read, writeFileSync as write, cpSync} from 'node:fs'
const r=await build({entryPoints:['src/app.js'],bundle:true,format:'iife',target:'es2020',write:false,minify:true,legalComments:'inline'})
const code=r.outputFiles[0].text
const css=read('src/style.css','utf8'),tpl=read('src/index.html','utf8')
cpSync('assets','dist',{recursive:true})
write('dist/index.html',tpl.replace('/*css*/',()=>css).replace('<!--code-->','<script src="game.js"></script>'))
write('dist/game.js',code)
const data=file=>'data:'+(file.endsWith('webp')?'image/webp':file.endsWith('mp3')?'audio/mpeg':'font/woff2')+';base64,'+read('assets/'+file).toString('base64')
let html=tpl.replace('/*css*/',()=>css).replace('<!--code-->',()=>'<script>'+code.replaceAll('</script','<\\/script')+'</script>')
for(let f of ['court.webp','quay.webp','horizons.webp','atelier.webp','field.mp3','fieldkit.webp','terrain.webp','facades.webp','ice.webp','sun.webp','port.webp','dock.webp','market.webp','burst.webp','operator.webp','sky.webp','cover.webp','anton.woff2','barlow-condensed.woff2','barlow.woff2'])html=html.replaceAll(f,()=>data(f))
const license=['three','peerjs','@fontsource/anton','@fontsource/barlow','@fontsource/barlow-condensed','webrtc-adapter','sdp','eventemitter3','peerjs-js-binarypack','@msgpack/msgpack'].map(p=>{for(let f of ['LICENSE','LICENSE.md','LICENSE.txt'])try{return p+'\n'+read('node_modules/'+p+'/'+f,'utf8')}catch{} return p}).join('\n\n')+'\n\n'+read('AUDIO.md','utf8')
write('dist/licenses.txt',license)
const out=process.env.OUTPUT_DIR || 'output'
mkdirSync(out,{recursive:true})
write(out+'/Blacktide.html',html+'\n<!--\n'+license.replaceAll('--','- -')+'\n-->')

cpSync(out+'/Blacktide.html',out+'/LAN/Blacktide.html')
for(const f of ['Start-LAN.cmd','README.txt'])cpSync('lan/'+f,out+'/LAN/'+f)
cpSync('node_modules/ws/LICENSE',out+'/LAN/ws-license.txt')
await build({entryPoints:['lan/server.js'],bundle:true,platform:'node',external:['bufferutil','utf-8-validate'],outfile:out+'/LAN/server.cjs'})
