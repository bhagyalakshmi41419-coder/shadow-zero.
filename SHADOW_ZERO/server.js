import express from 'express';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const app=express();
const dist=path.join(__dirname,'dist');
app.use(express.static(dist));
app.get('/health',(req,res)=>res.json({ok:true,game:'SHADOW ZERO'}));
app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));
const server=createServer(app);
const wss=new WebSocketServer({server,path:'/ws'});
const players=new Map();
function broadcast(){
  const payload=JSON.stringify({type:'state',players:[...players.values()]});
  for(const client of wss.clients){if(client.readyState===1)client.send(payload);}
}
wss.on('connection',ws=>{
  const id=randomUUID();players.set(id,{id,x:0,y:0,z:0});
  ws.send(JSON.stringify({type:'welcome',id}));
  ws.on('message',raw=>{
    try{const msg=JSON.parse(raw.toString());if(msg.type==='move'){
      const p=players.get(id);if(!p)return;
      p.x=Number.isFinite(msg.x)?Math.max(-220,Math.min(220,msg.x)):p.x;
      p.y=Number.isFinite(msg.y)?Math.max(0,Math.min(30,msg.y)):p.y;
      p.z=Number.isFinite(msg.z)?Math.max(-220,Math.min(220,msg.z)):p.z;
    }}catch{}
  });
  ws.on('close',()=>{players.delete(id);broadcast();});
});
setInterval(broadcast,100);
const port=process.env.PORT||3000;
server.listen(port,'0.0.0.0',()=>console.log(`SHADOW ZERO listening on ${port}`));
