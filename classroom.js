import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const host=document.querySelector("#scene");
if(!host) throw new Error("3D classroom scene element is missing");
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9fc9ed);
scene.fog=new THREE.Fog(0x9fc9ed,17,34);
const camera=new THREE.PerspectiveCamera(34,host.clientWidth/Math.max(host.clientHeight,1),.1,100);
camera.position.set(0,4.0,12.8);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setSize(host.clientWidth,host.clientHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
host.append(renderer.domElement);
const fallback=document.querySelector("#scene-fallback");
if(fallback) fallback.classList.add("is-hidden");
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.enablePan=false;controls.minDistance=9;controls.maxDistance=17;
controls.maxPolarAngle=Math.PI*.49;controls.target.set(0,1.65,0);

scene.add(new THREE.HemisphereLight(0xeaf5ff,0x52627d,2.0));
const key=new THREE.DirectionalLight(0xfff1df,3.2);key.position.set(-4,8,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key);
const fill=new THREE.DirectionalLight(0x8acbff,1.8);fill.position.set(5,4,3);scene.add(fill);
const rim=new THREE.PointLight(0x4bc8ff,28,18);rim.position.set(1,4,-4);scene.add(rim);
const mat=(color,roughness=.5,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const skin=mat(0x9b6248,.62),skinLight=mat(0xb87958,.58),hair=mat(0x11131b,.8),hairHi=mat(0x242a38,.72);
const navy=mat(0x1d365d,.38),navyLight=mat(0x294a77,.4),shirt=mat(0xf6f7f4,.56),tieMat=mat(0xc79a4c,.34,.28),trousers=mat(0x172b48,.56),shoeMat=mat(0x111722,.36,.12);
const add=(mesh,x,y,z,parent=scene)=>{mesh.position.set(x,y,z);parent.add(mesh);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;};
const ellipsoid=(parent,x,y,z,sx,sy,sz,material)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),material);m.scale.set(sx,sy,sz);return add(m,x,y,z,parent);};
const roundedBox=(parent,x,y,z,w,h,d,material,r=.08)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);return add(m,x,y,z,parent);};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),mat(0x31577f,.85));floor.rotation.x=-Math.PI/2;add(floor,0,-.08,0);
const grid=new THREE.GridHelper(30,30,0x9bcfff,0x6089b4);grid.position.y=-.065;scene.add(grid);

// A fully articulated, stylized teacher character with face, hair, hands and layered clothing.
const teacher=new THREE.Group();teacher.position.set(-1.0,0,1.8);scene.add(teacher);
const rig=new THREE.Group();teacher.add(rig);
const torso=new THREE.Group();rig.add(torso);
roundedBox(torso,0,1.72,0,.91,1.12,.48,navy,.14);
ellipsoid(torso,0,2.22,0,.47,.25,.27,navy);
roundedBox(torso,0,1.78,.252,.39,.91,.045,shirt,.035);
const lapelL=roundedBox(torso,-.22,1.98,.285,.19,.66,.055,navyLight,.025);lapelL.rotation.z=-.25;
const lapelR=roundedBox(torso,.22,1.98,.285,.19,.66,.055,navyLight,.025);lapelR.rotation.z=.25;
const tie=new THREE.Group();torso.add(tie);
const knot=new THREE.Mesh(new THREE.BoxGeometry(.13,.14,.07),tieMat);add(knot,0,2.18,.34,tie);
const tieShape=new THREE.Mesh(new THREE.ConeGeometry(.105,.67,4),tieMat);tieShape.rotation.z=Math.PI;add(tieShape,0,1.79,.34,tie);
for(let y=1.42;y<2.02;y+=.2)ellipsoid(torso,0,y,.29,.025,.025,.018,tieMat);

// Neck and head: facial proportions, ears, eyes, brows, nose, smile and animated mouth.
const neck=add(new THREE.Mesh(new THREE.CylinderGeometry(.15,.17,.28,24),skin),0,2.38,0,rig);
const head=new THREE.Group();head.position.set(0,2.93,.025);rig.add(head);
ellipsoid(head,0,-.025,0,.405,.515,.365,skin);
// Slightly tapered lower face for a closer, slimmer stylized likeness.
const jaw=ellipsoid(head,0,-.19,.035,.355,.30,.335,skin);
for(const s of [-1,1]){
 ellipsoid(head,s*.405,-.04,-.005,.09,.14,.085,skinLight);
 ellipsoid(head,s*.15,.07,.322,.078,.062,.035,mat(0xf7f6ef,.3));
 ellipsoid(head,s*.15,.07,.354,.036,.043,.02,mat(0x34251f,.25));
 ellipsoid(head,s*.15,.07,.371,.018,.027,.012,mat(0x111827,.2));
 ellipsoid(head,s*.15,.088,.384,.009,.01,.008,mat(0xffffff,.2));
 const brow=roundedBox(head,s*.15,.19,.326,.19,.052,.06,hair,.02);brow.rotation.z=s*.08;
}
ellipsoid(head,0,-.03,.375,.07,.095,.075,skinLight);
ellipsoid(head,0,-.105,.36,.05,.035,.045,skin);
const mouth=new THREE.Group();mouth.position.set(0,-.245,.355);head.add(mouth);
const mouthOuter=ellipsoid(mouth,0,0,0,.105,.035,.025,mat(0x552c2b,.45));
ellipsoid(mouth,0,-.006,.018,.068,.012,.012,mat(0xe9a3a0,.5));
// Hair cap and separate swept locks create a soft, voluminous silhouette.
ellipsoid(head,0,.365,-.045,.475,.265,.405,hair);
ellipsoid(head,-.20,.445,.095,.33,.205,.315,hairHi);
ellipsoid(head,.12,.485,.065,.34,.215,.315,hair);
ellipsoid(head,-.365,.30,.015,.145,.235,.205,hair);
ellipsoid(head,.345,.30,.015,.145,.205,.205,hair);
// Swept, layered front fringe with a high, softly curved silhouette.
for(let i=0;i<7;i++){
 const x=-.31+i*.105;
 const lock=ellipsoid(head,x,.545+Math.sin(i*.62)*.045,.205,.105,.145,.19,i%2?hair:hairHi);
 lock.rotation.z=-.38+i*.115;
}
const swept=ellipsoid(head,.12,.615,-.005,.30,.13,.25,hair);
swept.rotation.z=-.18;

// Legs and shoes.
const legs=[];
for(const s of [-1,1]){
 const leg=new THREE.Group();leg.position.set(s*.23,1.15,0);rig.add(leg);
 const thigh=add(new THREE.Mesh(new THREE.CapsuleGeometry(.145,.48,5,16),trousers),0,-.25,0,leg);
 const shoe=ellipsoid(leg,0,-.73,.14,.19,.105,.31,shoeMat);
 const sole=roundedBox(leg,0,-.80,.15,.35,.045,.53,mat(0x080d16,.5),.02);
 legs.push(leg);
}

// Shoulder pivots, upper arms, elbows, forearms, palms and fingers.
const arms=[];
for(const s of [-1,1]){
 const shoulder=new THREE.Group();shoulder.position.set(s*.49,2.14,0);rig.add(shoulder);
 const upper=add(new THREE.Mesh(new THREE.CapsuleGeometry(.13,.43,5,16),navy),s*.025,-.31,0,shoulder);
 const elbow=new THREE.Group();elbow.position.set(s*.04,-.58,.015);shoulder.add(elbow);
 add(new THREE.Mesh(new THREE.SphereGeometry(.135,20,16),navyLight),0,0,0,elbow);
 const fore=add(new THREE.Mesh(new THREE.CapsuleGeometry(.105,.40,5,16),navyLight),s*.015,-.28,.025,elbow);
 const cuff=add(new THREE.Mesh(new THREE.CylinderGeometry(.108,.108,.09,20),shirt),s*.015,-.49,.025,elbow);cuff.rotation.z=s*.04;
 const hand=new THREE.Group();hand.position.set(s*.015,-.57,.04);elbow.add(hand);
 ellipsoid(hand,0,-.045,.015,.105,.13,.09,skinLight);
 for(let i=0;i<4;i++)ellipsoid(hand,(i-1.5)*.045,-.16,.025,.025,.09,.028,skin);
 ellipsoid(hand,s*.11,-.07,.025,.035,.075,.035,skin);
 arms.push({shoulder,elbow,hand,side:s});
}

// Classroom board with a bright framed display.
const board=new THREE.Group();board.position.set(1.9,2.25,-3.1);scene.add(board);
roundedBox(board,0,0,0,6.8,3.8,.16,mat(0x203e64,.32,.3),.08);
roundedBox(board,0,0,.1,6.55,3.55,.035,mat(0x102c4c,.4,.2),.035);
const frame=mat(0x9bcfff,.3,.65);
for(const [x,y,w,h] of [[0,1.83,6.7,.035],[0,-1.83,6.7,.035],[-3.35,0,.035,3.7],[3.35,0,.035,3.7]])roundedBox(board,x,y,.13,w,h,.045,frame,.01);
const boardText=(text,x,y,size=0.24,color="#d8f2ff")=>{const c=document.createElement("canvas");c.width=1024;c.height=180;const ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);ctx.font="700 64px Arial";ctx.fillStyle=color;ctx.fillText(text,20,110);const tex=new THREE.CanvasTexture(c);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size*4.4,size*.8),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));add(mesh,x,y,.145,board);};
boardText("SCIENCE  •  MATHEMATICS",-2.8,1.15,.2);
boardText("Explore. Understand. Imagine.",-2.8,.7,.17,"#9dd7ff");
const atom=new THREE.Group();atom.position.set(3.7,2.4,-2.7);scene.add(atom);
ellipsoid(atom,0,0,0,.18,.18,.18,mat(0xffc36a,.3,.2));
for(let i=0;i<3;i++){const o=new THREE.Mesh(new THREE.TorusGeometry(.65,.018,10,80),new THREE.MeshBasicMaterial({color:[0x9be7ff,0x79b8ff,0xb4a2ff][i]}));o.rotation.set(i*.9,i*1.05,0);atom.add(o);const e=ellipsoid(atom,.65,0,0,.07,.07,.07,mat(0xffdc8b));e.position.applyEuler(o.rotation);}
const cube=new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.72),new THREE.MeshStandardMaterial({color:0x929bff,wireframe:true}));add(cube,4.0,1.0,-2.6);
const orb=ellipsoid(scene,3.1,1.25,-1.7,.38,.38,.38,mat(0x50c5ff,.25,.18));
const ring=new THREE.Mesh(new THREE.TorusGeometry(.56,.018,8,80),new THREE.MeshBasicMaterial({color:0xa9eaff}));add(ring,3.1,1.25,-1.7);ring.rotation.x=1.1;

const status=document.querySelector(".teacher small");
let speaking=false,talkPulse=0,lastFrame=0,blink=0,nextBlink=2.5;
const eyes=head.children.filter(o=>o.geometry&&o.geometry.type==="SphereGeometry").slice(0,0);
const eyeWhites=[];
head.traverse(o=>{if(o.isMesh&&o.geometry.type==="SphereGeometry"&&Math.abs(o.position.x)>.1&&o.position.y>.02&&o.position.y<.12&&o.position.z>.3)eyeWhites.push(o);});
function animate(ms){
 requestAnimationFrame(animate);const t=ms*.001,dt=Math.min((ms-lastFrame)/1000,.05);lastFrame=ms;
 atom.rotation.y=t*.45;cube.rotation.x=t*.42;cube.rotation.y=t*.58;orb.position.y=1.25+Math.sin(t*1.5)*.14;ring.rotation.z=t*.55;
 rig.position.y=Math.sin(t*1.8)*.025;torso.rotation.z=Math.sin(t*.65)*.018;head.rotation.y=Math.sin(t*.55)*.055;head.rotation.x=Math.sin(t*.9)*.018 + (speaking?Math.sin(t*2.1)*.012:0);
 if(speaking){talkPulse=.45+.55*Math.abs(Math.sin(t*10)+.35*Math.sin(t*16));}else talkPulse+=(0-talkPulse)*Math.min(dt*8,1);
 mouth.scale.y=.55+talkPulse*2.3;
 if(t>nextBlink){blink=1;nextBlink=t+2.4+Math.random()*3;}
 if(blink>0){const k=Math.min(blink*9,1);eyeWhites.forEach(e=>e.scale.y=.043*(1-k*.85));blink-=dt;if(blink<=0)eyeWhites.forEach(e=>e.scale.y=.043);}
 arms.forEach(({shoulder,elbow,side})=>{
  if(speaking){shoulder.rotation.z=side<0?-.58+Math.sin(t*3.4)*.16:.24+Math.sin(t*2.8+1)*.12;shoulder.rotation.x=-.22+Math.sin(t*3)*.12;elbow.rotation.z=side<0?-.35+Math.sin(t*4)*.13:.5+Math.sin(t*3.5)*.15;}
  else{shoulder.rotation.z=(side<0?-.12:.12)+Math.sin(t*1.35+side)*.035;shoulder.rotation.x=Math.sin(t*.8+side)*.025;elbow.rotation.z=side<0?-.08:.08;}
 });
 controls.update();renderer.render(scene,camera);
}
requestAnimationFrame(animate);
const resizeScene=()=>{const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
if("ResizeObserver" in window)new ResizeObserver(resizeScene).observe(host);else window.addEventListener("resize",resizeScene);

const API="https://nexgpt-api.bhagyalakshmi41419.workers.dev",chat=document.querySelector("#chat"),form=document.querySelector("#form"),input=document.querySelector("#question");let voice=true;
function deviceId(){let id=localStorage.getItem("nexgpt_device_id");if(!id||!/^[a-f0-9-]{36}$/i.test(id)){id=crypto.randomUUID();localStorage.setItem("nexgpt_device_id",id);}return id;}
function message(who,text){const d=document.createElement("div");d.className="msg";const b=document.createElement("b"),p=document.createElement("p");b.textContent=who;p.textContent=text;d.append(b,p);chat.append(d);chat.scrollTop=chat.scrollHeight;return d;}
async function ask(q){
 message("You",q);const loading=message("Himakarthik","Preparing your explanation…");speaking=true;if(status)status.textContent="Teaching in progress";
 try{
  const mode=document.querySelector("#subject").value,level=document.querySelector("#level").value,subject=mode==="math"?"Mathematics":"Science";
  const prompt="You are Himakarthik, a friendly virtual teacher in NexGPT. Teach "+subject+" at "+level+" level. Explain clearly in simple language, step by step, give one real-world example, describe diagrams verbally, and end with one short practice question. Question: "+q;
  const response=await fetch(API+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId:deviceId(),messages:[{role:"user",content:prompt}],webSearch:false,mode})});
  const data=await response.json();if(!response.ok||!data.reply)throw new Error(data.detail||data.error||"AI service unavailable");
  loading.querySelector("p").textContent=data.reply;
  if(voice&&"speechSynthesis"in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(data.reply);u.lang="en-IN";u.rate=.94;u.pitch=1.02;u.onboundary=()=>{talkPulse=1;};u.onend=()=>{speaking=false;if(status)status.textContent="Ready for your next question";};u.onerror=()=>{speaking=false;if(status)status.textContent="Ready for your next question";};speechSynthesis.speak(u);}
  else{speaking=false;if(status)status.textContent="Ready for your next question";}
 }catch(e){loading.querySelector("p").textContent="I couldn't connect to the AI teacher: "+e.message;speaking=false;if(status)status.textContent="Connection issue — try again";}
}
form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q){input.value="";ask(q);}};
document.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{document.querySelector("#subject").value=b.dataset.mode;ask(b.dataset.q);});
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
document.querySelector("#mic").onclick=()=>{if(!Recognition){message("Himakarthik","Voice input is not supported in this browser. Type your question instead.");return;}const r=new Recognition();r.lang="en-IN";r.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};r.onerror=()=>message("Himakarthik","I couldn't hear that clearly. Please try again or type your question.");r.start();};
document.querySelector("#speak").onclick=()=>{voice=!voice;document.querySelector("#speak").textContent=voice?"🔊 Voice replies on":"🔇 Voice replies off";if(!voice&&"speechSynthesis"in window){speechSynthesis.cancel();speaking=false;}};
