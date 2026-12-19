import {WebSocketServer} from 'ws'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Hub} from './hub.js'
const port=Number(process.env.PORT||8080),hub=new Hub()
const page=readFileSync(join(__dirname,'Blacktide.html'),'utf8').replace('<html lang="en">','<html lang="en" data-lan>')
const srv=createServer((req,res)=>{
 if(req.url!=='/'&&req.url!=='/index.html'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'})
 res.end(page)
})
const sockets=new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false})
srv.on('upgrade',(req,sock,head)=>{
 const m=req.url.match(/^\/arena\/(host|join)\/([A-Z2-9]{6})\/([A-Z2-9]{6})$/)
 if(!m||req.headers.origin!=='http://'+req.headers.host)return sock.destroy()
 sockets.handleUpgrade(req,sock,head,ws=>{
 ws.on('error',()=>ws.terminate());hub.open(ws,m[1],m[2],m[3])
 })
})
srv.listen(port,'0.0.0.0',()=>{
 console.log('Blacktide LAN • Keep this terminal open. Press Ctrl+C to stop.')
 console.log('This PC     http://localhost:'+port)
 for(let card of Object.values(networkInterfaces()))for(let address of card||[])if(!address.internal&&address.family==='IPv4')console.log('Same Wi-Fi  http://'+address.address+':'+port)
})
