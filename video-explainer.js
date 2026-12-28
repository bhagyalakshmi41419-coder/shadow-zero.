(()=>{"use strict";function maleVoices(){if(!("speechSynthesis" in window))return [];return speechSynthesis.getVoices().filter(v=>/^en([_-]|$)/i.test(v.lang)&&!/(female|woman|zira|samantha|susan|karen|victoria|sara|samantha|jenny|aria|ava|google uk english female)/i.test(v.name)&&(/\b(male|david|mark|james|daniel|george|ryan|christopher|aaron|matthew|thomas|fred|alex|guy|davis|gordon)\b/i.test(v.name)));}function applyPreferredVoice(u){const voices=maleVoices();let saved="";try{saved=localStorage.getItem("nexgpt_voice_uri")||""}catch(e){}const v=voices.find(x=>x.voiceURI===saved)||voices.find(x=>/en-IN/i.test(x.lang))||voices[0];if(!v)return false;u.voice=v;u.lang=v.lang;u.rate=0.88;u.pitch=0.95;return true;}
const clean=s=>String(s||"").replace(/\b(Sources:)[\s\S]*$/i,"").replace(/\s+/g," ").trim();
const split=s=>(s.match(/[^.!?]+[.!?]?/g)||[s]).map(x=>x.trim()).filter(Boolean).slice(0,10).map(x=>x.length>190?x.slice(0,187)+"…":x);
const candidates=()=>document.querySelectorAll(".message.assistant .bubble,.msg.ai,#chat .msg");
function attach(node){
 if(!node||node.dataset.videoExplainerReady)return;
 const label=node.querySelector("b,strong")?.textContent?.trim().toLowerCase()||"";
 if(node.matches("#chat .msg")&&(/^(you|user)$/.test(label)))return;
 const raw=clean(node.innerText||node.textContent||"");
 if(raw.length<55||/preparing your explanation|working on it|thinking…|couldn't get a response/i.test(raw))return;
 node.dataset.videoExplainerReady="1";
 const bar=document.createElement("div");bar.className="nex-video-actions";
 const btn=document.createElement("button");btn.type="button";btn.className="nex-video-create";btn.textContent="▶ Create video explanation";
 btn.addEventListener("click",()=>{if(bar.querySelector(".nex-video-player"))return;makePlayer(node,raw,bar)});
 bar.append(btn);node.append(bar);
}
function makePlayer(host,raw,bar){
 const scenes=split(raw);if(!scenes.length)return;
 const wrap=document.createElement("section");wrap.className="nex-video-player";
 const head=document.createElement("div");head.className="nex-video-head";head.innerHTML="<strong>✦ NexGPT Video Explanation</strong><span>Animated visual lesson</span>";
 const canvas=document.createElement("canvas");canvas.width=960;canvas.height=540;canvas.className="nex-video-canvas";canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Animated video explanation with key points");
 const caption=document.createElement("p");caption.className="nex-video-caption";
 const controls=document.createElement("div");controls.className="nex-video-controls";
 const play=document.createElement("button"),pause=document.createElement("button"),voice=document.createElement("button"),exportBtn=document.createElement("button"),close=document.createElement("button");
 play.textContent="▶ Play";pause.textContent="Ⅱ Pause";voice.textContent="🔊 Explain aloud";exportBtn.textContent="⬇ Export video";close.textContent="Close";
 [play,pause,voice,exportBtn,close].forEach(b=>{b.type="button";controls.append(b)});
 const status=document.createElement("small");status.className="nex-video-status";status.textContent="Ready · "+scenes.length+" visual scenes";
 wrap.append(head,canvas,caption,controls,status);bar.append(wrap);
 const ctx=canvas.getContext("2d");let index=0,started=0,raf=0,running=false,recorder=null,chunks=[],recording=false;
 function draw(now=0){
  const w=canvas.width,h=canvas.height,scene=scenes[index]||scenes[0],progress=Math.min(1,Math.max(0,(now-started)/3600));
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#08162f");g.addColorStop(1,"#153e66");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.globalAlpha=.22;for(let i=0;i<28;i++){const x=(i*137+now*.025)%w,y=(i*83+Math.sin(now*.001+i)*35)%h;ctx.fillStyle="#73d7ff";ctx.beginPath();ctx.arc(x,y,2+(i%4),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  ctx.fillStyle="#9de6ff";ctx.font="600 22px Arial";ctx.fillText("NEXGPT · VISUAL EXPLANATION",54,64);
  ctx.fillStyle="#fff";ctx.font="bold 38px Arial";const words=scene.split(" ");let line="",y=170;for(const word of words){const next=line?line+" "+word:word;if(ctx.measureText(next).width>820&&line){ctx.fillText(line,56,y);line=word;y+=52;}else line=next;}if(line)ctx.fillText(line,56,y);
  const cx=480,cy=390;ctx.strokeStyle="#5ac9ff";ctx.lineWidth=5;ctx.beginPath();ctx.arc(cx,cy,70+Math.sin(now*.003)*8,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#8de8ff";ctx.beginPath();ctx.arc(cx,cy,22,0,Math.PI*2);ctx.fill();
  for(let n=0;n<4;n++){const a=now*.001+n*Math.PI/2;ctx.fillStyle=["#ffc66d","#9d9bff","#6ce0bd","#ff8ca8"][n];ctx.beginPath();ctx.arc(cx+Math.cos(a)*118,cy+Math.sin(a)*58,11,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle="#c5e9ff";ctx.font="20px Arial";ctx.fillText("Scene "+(index+1)+" / "+scenes.length,56,492);
  ctx.fillStyle="#ffffff30";ctx.fillRect(56,510,848,7);ctx.fillStyle="#72dcff";ctx.fillRect(56,510,848*((index+progress)/scenes.length),7);
  caption.textContent=scene;
 }
 function stop(){running=false;cancelAnimationFrame(raf);if("speechSynthesis"in window)speechSynthesis.cancel();status.textContent="Paused · Scene "+(index+1)+" of "+scenes.length}
 function tick(now){if(!running)return;if(!started)started=now;const elapsed=now-started;index=Math.min(scenes.length-1,Math.floor(elapsed/3600));draw(elapsed);if(elapsed>=scenes.length*3600){running=false;started=0;status.textContent="Finished · Replay or export your video";if(recording&&recorder&&recorder.state!=="inactive")recorder.stop();return;}raf=requestAnimationFrame(tick)}
 function start(){if(running)return;running=true;started=0;status.textContent="Playing · Scene "+(index+1)+" of "+scenes.length;raf=requestAnimationFrame(tick)}
 play.onclick=()=>{index=0;draw(0);start()};pause.onclick=stop;
 voice.onclick=()=>{if(!("speechSynthesis"in window)){status.textContent="Voice narration is not supported in this browser.";return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(scenes.join(". "));u.rate=.94;u.lang="en-IN";if(!applyPreferredVoice(u)){status.textContent="Male English voice unavailable on this device.";return;}speechSynthesis.speak(u);status.textContent="Narrating the explanation aloud…"};
 exportBtn.onclick=()=>{if(!("MediaRecorder"in window)||!canvas.captureStream){status.textContent="Video export is not supported in this browser.";return;}if(recording)return;index=0;draw(0);chunks=[];const stream=canvas.captureStream(24);let mime="video/webm;codecs=vp9";if(!MediaRecorder.isTypeSupported(mime))mime="video/webm";try{recorder=new MediaRecorder(stream,{mimeType:mime});}catch(e){status.textContent="Could not start video export in this browser.";return;}recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{recording=false;stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:"video/webm"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="NexGPT-video-explanation.webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent="Video exported · WebM file downloaded"};recording=true;recorder.start();status.textContent="Recording video…";start()};
 close.onclick=()=>{stop();if(recorder&&recorder.state!=="inactive")recorder.stop();wrap.remove();bar.querySelector(".nex-video-create").focus()};
 draw(0);
}
function scan(){candidates().forEach(attach)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan);else scan();
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
})();