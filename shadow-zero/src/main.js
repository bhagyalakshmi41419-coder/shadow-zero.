import * as THREE from 'three';
import './style.css';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab8b8);
scene.fog = new THREE.FogExp2(0x9ab8b8, 0.0038);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 600);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
$('game').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9efff, 0x536044, 1.7));
const sun = new THREE.DirectionalLight(0xffe3bd, 3.0);
sun.position.set(-45, 75, 35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x526b43, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 100, 100), groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// Gentle rolling terrain using a vertex grid.
const pos = ground.geometry.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), y = pos.getY(i);
  const h = Math.sin(x * .035) * 1.2 + Math.cos(y * .027) * 1.5 + Math.sin((x+y)*.018) * 1.1;
  pos.setZ(i, h);
}
pos.needsUpdate = true; ground.geometry.computeVertexNormals();

function makeTree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16*s,.25*s,2.4*s,7), new THREE.MeshStandardMaterial({color:0x65452d,roughness:1}));
  trunk.position.y = 1.2*s; trunk.castShadow = true; g.add(trunk);
  for (let j=0;j<3;j++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry((1.15-j*.13)*s,2.5*s,7),new THREE.MeshStandardMaterial({color:j===0?0x315c3c:0x3d7046,roughness:1}));
    leaf.position.y=(2.5+j*.55)*s; leaf.castShadow=true; g.add(leaf);
  }
  g.position.set(x,0,z); scene.add(g);
}
let seed = 12345;
function rand(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
for(let i=0;i<260;i++){
  const x=(rand()-.5)*240, z=(rand()-.5)*240;
  if(Math.abs(x)<10 && Math.abs(z)<10) continue;
  makeTree(x,z,.65+rand()*.9);
}

// Distant ridgelines.
for(let i=0;i<24;i++){
  const m=new THREE.Mesh(new THREE.ConeGeometry(1,1,5),new THREE.MeshStandardMaterial({color:0x718b89,roughness:1}));
  const s=25+rand()*42; m.scale.set(s,s*1.3,s); m.position.set((rand()-.5)*300,s*.55,-125-rand()*100); m.castShadow=true; scene.add(m);
}

// A visible signal tower gives the first exploration objective.
const tower = new THREE.Group();
const towerMat = new THREE.MeshStandardMaterial({color:0x4a5350,metalness:.55,roughness:.55});
const mast = new THREE.Mesh(new THREE.CylinderGeometry(.28,.42,15,8),towerMat); mast.position.y=7.5; mast.castShadow=true; tower.add(mast);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(.65,16,16),new THREE.MeshStandardMaterial({color:0x8ee0ae,emissive:0x2c9b64,emissiveIntensity:2}));
beacon.position.y=15.4; tower.add(beacon);
for(let y=3;y<14;y+=3){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.08,6,16),towerMat);ring.rotation.x=Math.PI/2;ring.position.y=y;tower.add(ring);}
tower.position.set(0,0,-48); scene.add(tower);

// Player model.
function makePlayer(color=0x253747){
 const group=new THREE.Group();
 const suit=new THREE.MeshStandardMaterial({color,roughness:.82});
 const skin=new THREE.MeshStandardMaterial({color:0xb98262,roughness:.9});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,5,10),suit);torso.position.y=1.12;torso.castShadow=true;group.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,16),skin);head.position.y=1.92;head.castShadow=true;group.add(head);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.5,.65,.22),new THREE.MeshStandardMaterial({color:0x18231f}));pack.position.set(0,1.25,-.36);group.add(pack);
 return group;
}
const player=makePlayer();scene.add(player);
const remotePlayers=new Map();
let playerId=null, ws=null, networkReady=false;
let playerName=localStorage.getItem('sz-name')||'EXPLORER';
$('playerName').textContent=playerName.toUpperCase();
$('nameInput').value=playerName;

function connectMultiplayer(){
 const protocol=location.protocol==='https:'?'wss:':'ws:';
 ws=new WebSocket(`${protocol}//${location.host}/ws`);
 ws.onopen=()=>{networkReady=true;ws.send(JSON.stringify({type:'join',name:playerName,position:{x:player.position.x,z:player.position.z}}));showToast('CONNECTED TO FRONTIER');};
 ws.onmessage=(event)=>{
  let msg;try{msg=JSON.parse(event.data)}catch{return}
  if(msg.type==='welcome'){playerId=msg.id;syncRemotes(msg.players||[]);}
  if(msg.type==='state')syncRemotes(msg.players||[]);
  if(msg.type==='left'){removeRemote(msg.id);}
 };
 ws.onclose=()=>{networkReady=false;$('onlineCount').textContent='1';};
 ws.onerror=()=>{networkReady=false;};
}
function syncRemotes(players){
 const seen=new Set();
 for(const p of players){
  if(p.id===playerId)continue;
  seen.add(p.id);
  let r=remotePlayers.get(p.id);
  if(!r){r=makePlayer(0x8b9eaa);scene.add(r);remotePlayers.set(p.id,r);}
  r.position.set(p.x||0,0,p.z||0);
  r.rotation.y=p.rotation||0;
 }
 for(const id of remotePlayers.keys())if(!seen.has(id))removeRemote(id);
 $('onlineCount').textContent=String(remotePlayers.size+1);
}
function removeRemote(id){const r=remotePlayers.get(id);if(r){scene.remove(r);remotePlayers.delete(id);} $('onlineCount').textContent=String(remotePlayers.size+1);}
let lastSend=0;
function sendPosition(now){
 if(!ws||ws.readyState!==WebSocket.OPEN||now-lastSend<80)return;
 lastSend=now;ws.send(JSON.stringify({type:'move',x:player.position.x,z:player.position.z,rotation:player.rotation.y}));
}
connectMultiplayer();

// Input and camera orbit.
const keys={};let yaw=0,pitch=.25,dragging=false,lastX=0,lastY=0;
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);}});
renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.006;pitch=Math.max(-.05,Math.min(.8,pitch+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY;});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointercancel',()=>dragging=false);

// Mobile joystick.
let joy={x:0,y:0},joyActive=false;
const joyEl=$('joystick'),stick=$('stick');
function updateJoy(e){
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max;}
 joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;
}
joyEl.addEventListener('pointerdown',e=>{joyActive=true;joyEl.setPointerCapture(e.pointerId);updateJoy(e);});
joyEl.addEventListener('pointermove',e=>{if(joyActive)updateJoy(e);});
function endJoy(){joyActive=false;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)';}
joyEl.addEventListener('pointerup',endJoy);joyEl.addEventListener('pointercancel',endJoy);
let jumpUntil=0;
$('jumpBtn').addEventListener('pointerdown',()=>{jumpUntil=performance.now()+450;});
function showToast(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),2300);}
$('playBtn').onclick=()=>{$('menu').classList.add('hidden');$('hud').classList.remove('hidden');showToast('WELCOME TO THE FRONTIER');};
$('howBtn').onclick=()=>$('howPanel').classList.toggle('hidden');
$('settingsBtn').onclick=()=>$('settings').classList.remove('hidden');
$('closeSettings').onclick=()=>$('settings').classList.add('hidden');
$('saveSettings').onclick=()=>{
 playerName=($('nameInput').value.trim()||'EXPLORER').slice(0,16);
 localStorage.setItem('sz-name',playerName);$('playerName').textContent=playerName.toUpperCase();
 if(ws&&ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'rename',name:playerName}));
 renderer.setPixelRatio(Math.min(devicePixelRatio,$('quality').value==='low'?1:$('quality').value==='medium'?1.3:1.7));
 $('settings').classList.add('hidden');showToast('SETTINGS SAVED');
};

// Mission completion: approach the signal tower.
let missionDone=false,verticalVelocity=0,playerY=0;
const clock=new THREE.Clock();
function animate(now=0){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.05);
 let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
 let side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
 const magnitude=Math.hypot(forward,side);
 if(magnitude>1){forward/=magnitude;side/=magnitude;}
 const sprint=keys.ShiftLeft||keys.ShiftRight;
 const speed=(sprint?11:6)*dt;
 if(magnitude>.05){
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const dx=side*cos+forward*sin;
  const dz=-side*sin+forward*cos;
  player.position.x+=dx*speed;player.position.z-=dz*speed;
  player.rotation.y=Math.atan2(dx,-dz);
 }
 if((keys.Space||now<jumpUntil)&&playerY===0)verticalVelocity=6.5;
 verticalVelocity-=18*dt;playerY=Math.max(0,playerY+verticalVelocity*dt);
 if(playerY===0)verticalVelocity=0;
 player.position.y=playerY;
 const desired=new THREE.Vector3(
  player.position.x+Math.sin(yaw)*9,
  player.position.y+5+pitch*4,
  player.position.z+Math.cos(yaw)*9
 );
 camera.position.lerp(desired,1-Math.exp(-5*dt));
 camera.lookAt(player.position.x,player.position.y+1.1,player.position.z);
 beacon.material.emissiveIntensity=1.5+Math.sin(now*.004)*.6;
 if(!missionDone&&Math.hypot(player.position.x,player.position.z+48)<7){
  missionDone=true;$('missionProgress').style.width='100%';$('missionText').textContent='1 / 1 DISCOVERED';showToast('SIGNAL TOWER DISCOVERED · OBJECTIVE COMPLETE');
 }
 $('coordinates').textContent=`X ${Math.round(player.position.x).toString().padStart(3,'0')} · Z ${Math.round(player.position.z).toString().padStart(3,'0')}`;
 sendPosition(now);
 renderer.render(scene,camera);
}
camera.position.set(0,5,9);animate();

addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
setTimeout(()=>{$('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),750);},1000);
