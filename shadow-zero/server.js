import express from 'express';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const players = new Map();
let nextId = 1;

app.use(express.static(path.join(__dirname, 'dist')));
app.get('/health', (_req,res)=>res.json({ok:true,players:players.size}));

function snapshot(){
 return [...players.values()].map(p=>({id:p.id,name:p.name,x:p.x,z:p.z,rotation:p.rotation}));
}
function broadcast(data, except=null){
 const payload=JSON.stringify(data);
 for(const client of wss.clients){
  if(client!==except && client.readyState===1)client.send(payload);
 }
}
wss.on('connection', socket=>{
 const id=String(nextId++);
 const player={id,name:'EXPLORER',x:0,z:0,rotation:0};
 players.set(id,player);
 socket.send(JSON.stringify({type:'welcome',id,players:snapshot()}));
 broadcast({type:'state',players:snapshot()},socket);

 socket.on('message',raw=>{
  if(raw.length>2048)return;
  let msg;try{msg=JSON.parse(raw.toString())}catch{return}
  if(msg.type==='join'){
   player.name=String(msg.name||'EXPLORER').slice(0,16);
   if(msg.position){player.x=Number(msg.position.x)||0;player.z=Number(msg.position.z)||0;}
   broadcast({type:'state',players:snapshot()});
  }
  if(msg.type==='rename')player.name=String(msg.name||'EXPLORER').slice(0,16);
  if(msg.type==='move'){
   const x=Number(msg.x),z=Number(msg.z),rotation=Number(msg.rotation);
   if(Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<10000&&Math.abs(z)<10000){
    player.x=x;player.z=z;
   }
   if(Number.isFinite(rotation))player.rotation=rotation;
  }
 });
 socket.on('close',()=>{
  players.delete(id);
  broadcast({type:'left',id});
  broadcast({type:'state',players:snapshot()});
 });
});
const port=process.env.PORT||3000;
server.listen(port,'0.0.0.0',()=>console.log(`SHADOW ZERO server running on http://localhost:${port}`));
