import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab0ad);
scene.fog = new THREE.FogExp2(0x9ab0ad, 0.009);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 500);
camera.position.set(0,5,9);

scene.add(new THREE.HemisphereLight(0xd8e9e5,0x344139,2.0));
const sun = new THREE.DirectionalLight(0xffe3bd,2.5);
sun.position.set(-35,55,25); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;
scene.add(sun);

const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x596c50), rockMat=mat(0x59615c), trunkMat=mat(0x44382d), leafMat=mat(0x344c3b);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500,80,80),groundMat);
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function terrainHeight(x,z){return Math.sin(x*.045)*1.4+Math.cos(z*.052)*1.1+Math.sin((x+z)*.025)*2.0;}
const pos=ground.geometry.attributes.position;
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);pos.setZ(i,terrainHeight(x,z));}
ground.geometry.computeVertexNormals();

const player=new THREE.Group();scene.add(player);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,5,10),mat(0x283c42));
body.position.y=1.0;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),mat(0xc69a78));head.position.y=1.75;head.castShadow=true;player.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.52,.58,.25),mat(0x9b7044));pack.position.set(0,1.12,.34);pack.castShadow=true;player.add(pack);

const tower=new THREE.Group();tower.position.set(0,0,-48);scene.add(tower);
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.22,.45,17,8),mat(0x4d5553));pole.position.y=8.5;pole.castShadow=true;tower.add(pole);
for(let y=3;y<16;y+=3){const ring=new THREE.Mesh(new THREE.TorusGeometry(.55,.08,6,8),mat(0x9a9f8d));ring.rotation.x=Math.PI/2;ring.position.y=y;tower.add(ring);}
const beacon=new THREE.Mesh(new THREE.SphereGeometry(.7,16,12),new THREE.MeshBasicMaterial({color:0x9cf4df}));beacon.position.y=17.5;tower.add(beacon);
const beaconLight=new THREE.PointLight(0x7fffd9,12,30);beaconLight.position.copy(beacon.position);tower.add(beaconLight);

let seed=9137;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<180;i++){
  const x=(rand()-.5)*210,z=(rand()-.5)*210;
  if(Math.hypot(x,z)<8||Math.hypot(x,z+48)<8)continue;
  const h=2.5+rand()*4;
  const tree=new THREE.Group();tree.position.set(x,terrainHeight(x,z),z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.15,.27,h*.55,6),trunkMat);trunk.position.y=h*.27;trunk.castShadow=true;tree.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(1.5+rand(),h,7),leafMat);crown.position.y=h*.78;crown.castShadow=true;tree.add(crown);
  scene.add(tree);
}
for(let i=0;i<70;i++){
  const x=(rand()-.5)*180,z=(rand()-.5)*180;
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.4+rand()*1.2,0),rockMat);
  rock.position.set(x,terrainHeight(x,z)+.2,z);rock.rotation.set(rand(),rand(),rand());rock.castShadow=true;scene.add(rock);
}
// distant mountain silhouettes
for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=125+rand()*25,h=12+rand()*25;const m=new THREE.Mesh(new THREE.ConeGeometry(10+rand()*9,h,5),mat(0x647873));m.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);scene.add(m);}

const keys={};let started=false,yaw=0,pitch=.2,vertical=0,grounded=true;
let joystick={x:0,y:0};
addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointermove',e=>{if(!dragging||!started)return;yaw-=(e.clientX-lastX)*.004;pitch=Math.max(-.15,Math.min(.75,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY;});
const joy=document.querySelector('#joystick'),stick=document.querySelector('#stick');
let joyActive=false;
joy.addEventListener('pointerdown',e=>{joyActive=true;joy.setPointerCapture(e.pointerId);});
joy.addEventListener('pointermove',e=>{if(!joyActive)return;const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,45/len);joystick.x=dx/r.width*2*scale;joystick.y=dy/r.height*2*scale;stick.style.transform=`translate(${joystick.x*40}px,${joystick.y*40}px)`;});
const stopJoy=()=>{joyActive=false;joystick={x:0,y:0};stick.style.transform='';};
joy.addEventListener('pointerup',stopJoy);joy.addEventListener('pointercancel',stopJoy);
document.querySelector('#jumpBtn').addEventListener('pointerdown',()=>{if(grounded){vertical=8;grounded=false;}});
document.querySelector('#playBtn').addEventListener('click',()=>{started=true;document.querySelector('#menu').classList.add('hidden');document.querySelector('#toast').classList.add('show');setTimeout(()=>document.querySelector('#toast').classList.remove('show'),2500);connectNetwork();});

const clock=new THREE.Clock();let networkSocket=null,playerId=null,remotePlayers=new Map(),lastNetwork=0;
function connectNetwork(){
  const protocol=location.protocol==='https:'?'wss':'ws';
  try{networkSocket=new WebSocket(`${protocol}://${location.host}/ws`);
    networkSocket.onopen=()=>document.querySelector('#connection').textContent='ONLINE';
    networkSocket.onclose=()=>document.querySelector('#connection').textContent='OFFLINE · SOLO';
    networkSocket.onerror=()=>document.querySelector('#connection').textContent='SOLO MODE';
    networkSocket.onmessage=e=>{const data=JSON.parse(e.data);if(data.type==='welcome')playerId=data.id;if(data.type==='state')updateRemote(data.players||[]);};
  }catch{document.querySelector('#connection').textContent='SOLO MODE';}
}
function updateRemote(players){
  const alive=new Set();
  for(const p of players){if(p.id===playerId)continue;alive.add(p.id);let obj=remotePlayers.get(p.id);
    if(!obj){obj=new THREE.Group();const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(.4,.8,4,8),mat(0x9a7660));mesh.position.y=1;obj.add(mesh);scene.add(obj);remotePlayers.set(p.id,obj);}
    obj.position.set(p.x,p.y||0,p.z);
  }
  for(const [id,obj] of remotePlayers){if(!alive.has(id)){scene.remove(obj);remotePlayers.delete(id);}}
}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
  if(started){
    const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joystick.y;
    const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joystick.x;
    const speed=(keys.ShiftLeft||keys.ShiftRight?10:6);
    const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
    const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const move=dir.multiplyScalar(forward).add(right.multiplyScalar(side));
    if(move.lengthSq()>1)move.normalize();player.position.addScaledVector(move,speed*dt);
    if((keys.Space||keys.KeyE)&&grounded){vertical=8;grounded=false;}
    vertical-=19*dt;player.position.y+=vertical*dt;
    const floor=terrainHeight(player.position.x,player.position.z);
    if(player.position.y<floor){player.position.y=floor;vertical=0;grounded=true;}
    player.position.x=THREE.MathUtils.clamp(player.position.x,-220,220);player.position.z=THREE.MathUtils.clamp(player.position.z,-220,220);
    const target=new THREE.Vector3(player.position.x,player.position.y+1.5,player.position.z);
    const camOffset=new THREE.Vector3(Math.sin(yaw)*8,3.4+pitch*5,Math.cos(yaw)*8);
    camera.position.lerp(target.clone().add(camOffset),1-Math.pow(.001,dt));camera.lookAt(target);
    document.querySelector('#coords').textContent=`X ${Math.round(player.position.x)} · Z ${Math.round(player.position.z)}`;
    if(networkSocket?.readyState===WebSocket.OPEN&&performance.now()-lastNetwork>70){lastNetwork=performance.now();networkSocket.send(JSON.stringify({type:'move',x:player.position.x,y:player.position.y,z:player.position.z}));}
  }else{camera.position.set(Math.sin(clock.elapsedTime*.08)*5,4,10);camera.lookAt(0,2,-12);}
  beacon.material.opacity=.7+Math.sin(clock.elapsedTime*2)*.3;renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));});
