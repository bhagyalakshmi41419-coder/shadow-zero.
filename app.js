const $=s=>document.querySelector(s);
const sidebar=$("#sidebar"),backdrop=$("#sidebarBackdrop"),prompt=$("#prompt"),conversation=$("#conversation"),welcome=$("#welcome"),historyList=$("#historyList"),sendBtn=$("#sendBtn");
const API_URL="https://nexgpt-api.bhagyalakshmi41419.workers.dev";
function speak(text){if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=navigator.language||"en-US";window.speechSynthesis.speak(u)}
async function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error("Could not load required document reader."));document.head.append(s)})}
async function extractPdf(file){
 if(!window.pdfjsLib){await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"}
 const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let out="",ocrPages=0;
 for(let p=1;p<=Math.min(pdf.numPages,35);p++){
  const page=await pdf.getPage(p),content=await page.getTextContent();let pageText=content.items.map(x=>x.str).join(" ").trim();
  if(pageText.length<25&&ocrPages<15){
   if(!window.Tesseract)await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
   const viewport=page.getViewport({scale:1.6}),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   await page.render({canvasContext:ctx,viewport}).promise;
   toast("OCR reading scanned PDF page "+p+"…");
   const result=await window.Tesseract.recognize(canvas,"eng");
   pageText=result.data.text||"";ocrPages++;
   canvas.width=canvas.height=1;
  }
  out+="[Page "+p+"] "+pageText+"\n";
  if(out.length>22000)break;
 }
 return out.slice(0,22000);
}
const CLIENT_ID=localStorage.getItem("nexgpt_device_id")||(()=>{const id=crypto.randomUUID();localStorage.setItem("nexgpt_device_id",id);return id})();
let chats=JSON.parse(localStorage.getItem("nexgpt_chats")||"[]"),activeId=null,busy=false,webSearch=false,imageMode=false,videoMode=false,attachedText="",speakReplies=false,syncTimer=null,syncing=false;
if(window.matchMedia("(max-width:760px)").matches)sidebar.classList.add("closed");
function closeSidebar(){sidebar.classList.add("closed");backdrop.classList.remove("visible")}
function openSidebar(){sidebar.classList.remove("closed");backdrop.classList.add("visible")}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function save(){localStorage.setItem("nexgpt_chats",JSON.stringify(chats));renderHistory();clearTimeout(syncTimer);syncTimer=setTimeout(syncCloudMemory,900)}
async function syncCloudMemory(){if(syncing)return;syncing=true;try{const payload={chats:chats.slice(-35).map(c=>({...c,messages:(c.messages||[]).slice(-35).map(m=>({role:m.role,text:String(m.text||"").slice(0,5000)}))}))};const r=await fetch(API_URL+"/memory?clientId="+encodeURIComponent(CLIENT_ID),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({memory:payload})});if(!r.ok)throw new Error("Cloud sync unavailable");localStorage.setItem("nexgpt_cloud_sync","ok")}catch(e){localStorage.setItem("nexgpt_cloud_sync","pending")}finally{syncing=false}}
function timestampValue(value){if(typeof value==="number"&&Number.isFinite(value))return value;if(typeof value==="string"){const numeric=Number(value);if(Number.isFinite(numeric)&&value.trim()!=="")return numeric;const parsed=Date.parse(value);if(Number.isFinite(parsed))return parsed}return 0}
async function restoreCloudMemory(){try{const r=await fetch(API_URL+"/memory?clientId="+encodeURIComponent(CLIENT_ID));if(!r.ok)return;const data=await r.json();if(!Array.isArray(data.memory?.chats)||!data.memory.chats.length)return;const byId=new Map(chats.map(c=>[c.id,c]));for(const remote of data.memory.chats){if(!remote||remote.id==null)continue;const local=byId.get(remote.id);if(!local||timestampValue(remote.updatedAt)>timestampValue(local.updatedAt))byId.set(remote.id,remote)}chats=Array.from(byId.values()).sort((a,b)=>timestampValue(a.updatedAt)-timestampValue(b.updatedAt)).slice(-50);localStorage.setItem("nexgpt_chats",JSON.stringify(chats));renderHistory()}catch(e){/* local history remains available offline */}}
function renderHistory(){historyList.innerHTML="";if(!chats.length){historyList.innerHTML='<div class="history-empty">Your recent chats will appear here.</div>';return}chats.slice().reverse().forEach(c=>{const b=document.createElement("button");b.className="history-item";b.textContent=c.title;b.onclick=()=>openChat(c.id);historyList.append(b)})}
function downloadFile(name,blob){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function addArtifactActions(bubble,reply,mode){const wrap=document.createElement("div");wrap.className="artifact-actions";const add=(label,fn)=>{const b=document.createElement("button");b.className="artifact-btn";b.textContent=label;b.onclick=fn;wrap.append(b)};if(mode==="document")add("Download document",()=>{const safe=reply.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");const html="<!doctype html><meta charset=utf-8><article style=\"font:16px/1.6 Arial;max-width:800px;margin:40px auto;white-space:pre-wrap\">"+safe+"</article>";downloadFile("NexGPT-document.doc",new Blob([html],{type:"application/msword"}))});if(mode==="presentation")add("Export PowerPoint",async()=>{try{if(!window.PptxGenJS)await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";s.onload=resolve;s.onerror=reject;document.head.append(s)});const pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";pptx.author="NexGPT";const chunks=reply.split(/(?=^#{1,3}\s*Slide\s*\d+)/im).filter(x=>x.trim());(chunks.length?chunks:[reply]).slice(0,15).forEach((chunk,i)=>{const lines=chunk.trim().split("\n"),title=(lines.shift()||"Slide "+(i+1)).replace(/^#+\s*/,"").replace(/^Slide\s*\d+[:.-]?\s*/i,"");const slide=pptx.addSlide();slide.addText(title||"Slide "+(i+1),{x:.6,y:.45,w:12,h:.8,fontSize:27,bold:true,color:"17324D"});slide.addText(lines.join("\n").slice(0,1800),{x:.8,y:1.5,w:11.5,h:5.1,fontSize:18,color:"263238",valign:"top",fit:"shrink"})});await pptx.writeFile({fileName:"NexGPT-presentation.pptx"});toast("PowerPoint exported")}catch(e){toast("PowerPoint export unavailable: "+(e.message||e))}});if(mode==="video")add("Download storyboard",()=>downloadFile("NexGPT-video-storyboard.txt",new Blob([reply],{type:"text/plain"})));if(wrap.children.length)bubble.append(wrap)}
function renderMermaid(bubble,reply){const m=reply.match(/```mermaid\s*([\s\S]*?)```/i);if(!m)return;const code=m[1].trim(),panel=document.createElement("div");panel.className="diagram-preview";panel.textContent=code;bubble.append(panel);(async()=>{try{if(!window.mermaid)await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";s.onload=resolve;s.onerror=reject;document.head.append(s)});window.mermaid.initialize({startOnLoad:false,securityLevel:"strict"});const r=await window.mermaid.render("nexgpt-diagram-"+Date.now(),code);panel.innerHTML=r.svg}catch(e){panel.textContent="Diagram source (preview unavailable):\n"+code}})()}
function addImage(bubble,url){const img=document.createElement("img");img.className="generated-image";img.alt="Image generated by NexGPT";img.src=url;bubble.append(img)}
function addVideo(bubble,url){const v=document.createElement("video");v.className="generated-image";v.controls=true;v.playsInline=true;v.src=url;v.preload="metadata";bubble.append(v);const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.className="source-link";a.textContent="Open generated video (temporary link)";bubble.append(a)}
function openChat(id){const c=chats.find(x=>x.id===id);if(!c)return;closeSidebar();activeId=id;conversation.innerHTML="";c.messages.forEach(m=>{const b=addMessage(m.role,m.text,false);if(m.imagePlaceholder){const note=document.createElement("div");note.className="image-not-saved";note.textContent="Generated image (not saved in chat history).";b.append(note)}if(m.videoUrl)addVideo(b,m.videoUrl)});welcome.style.display="none";conversation.classList.add("visible");conversation.scrollTop=conversation.scrollHeight}
function renderReply(target,text){if(window.marked&&window.DOMPurify){window.marked.setOptions({gfm:true,breaks:true});target.innerHTML=window.DOMPurify.sanitize(window.marked.parse(String(text||"")))}else{target.textContent=String(text||"")}}
function addMessage(role,text,scroll=true){const row=document.createElement("div");row.className="message "+role;const bubble=document.createElement("div");bubble.className="bubble";if(role==="assistant")renderReply(bubble,text);else bubble.textContent=text;if(role==="assistant"){const av=document.createElement("div");av.className="message-avatar";av.textContent="N";row.append(av)}row.append(bubble);conversation.append(row);if(scroll)conversation.scrollTop=conversation.scrollHeight;return bubble}
function newChat(){if(busy)return;closeSidebar();activeId=null;conversation.innerHTML="";conversation.classList.remove("visible");welcome.style.display="block";prompt.value="";prompt.focus()}
async function send(){
 let text=prompt.value.trim();if(!text||busy)return;
 const documentText=attachedText;attachedText="";
 if(documentText)text+="\n\n[Attached document: "+documentText.slice(0,22000)+"]";
 if(!activeId){activeId=String(Date.now());chats.push({id:activeId,title:text.slice(0,42),messages:[]})}
 const c=chats.find(x=>x.id===activeId);c.updatedAt=Date.now();c.messages.push({role:"user",text});addMessage("user",text);welcome.style.display="none";conversation.classList.add("visible");prompt.value="";prompt.style.height="auto";busy=true;sendBtn.disabled=true;const loading=addMessage("assistant",imageMode?"Creating your image…":"Thinking…");save();
 try{
  if(imageMode){
   const response=await fetch(API_URL+"/generate-image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:text,clientId:CLIENT_ID})});
   const data=await response.json();if(!response.ok||!data.dataURI)throw new Error(data.detail||data.error||"The image service did not return an image.");
   loading.textContent="Here’s your generated image.";addImage(loading,data.dataURI);c.messages.push({role:"assistant",text:"Generated an image.",imagePlaceholder:true});save();
  }else if(videoMode){
   const response=await fetch(API_URL+"/generate-video",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:text,clientId:CLIENT_ID})});
   const data=await response.json();if(!response.ok||!data.video)throw new Error(data.error||"The video service is not enabled yet.");
   loading.textContent="Your 5-second video is ready.";addVideo(loading,data.video);c.messages.push({role:"assistant",text:"Generated video (temporary link).",videoUrl:data.video});save();
  }else{
   const response=await fetch(API_URL+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId:CLIENT_ID,messages:(()=>{const selected=$("#modePicker").value;const guides={sports:"You are Sports AI. Give clear cricket and other sports analysis, explain rules, compare players carefully, and verify live scores or current news with web search when needed. Separate facts from opinions.",debate:"You are Debate AI. Build balanced arguments for both sides, then give a clear structured case with claims, reasoning, examples, rebuttals and a fair conclusion. Do not invent evidence.",paper_analysis:"You are Paper Analysis AI. When a paper or document is attached, analyze its structure, key ideas, important questions, repeated themes, difficulty, and study priorities. If no paper is attached, ask the user to upload or paste it. Never pretend to have read a missing file."};const items=c.messages.slice(-16).map(m=>({role:m.role,content:m.text}));if(items.length){const last=items.length-1;const coach="You are Himakarthik AI Coach, NexGPT’s professional AI explanation coach. Help the learner understand clearly and confidently across every subject and mode. Be accurate, patient, structured and age-appropriate. Explain unfamiliar terms in plain language; break complex ideas into numbered steps; use relevant examples or analogies; show working for calculations and code; distinguish facts, assumptions and opinions; never invent sources or pretend to perform unavailable actions. Adapt depth to the learner’s level. When useful, finish with a short recap and one check-for-understanding question. Do not overwhelm the learner with unnecessary detail.";items[last]={...items[last],content:"[HIMAKARTHIK AI COACH — GLOBAL EXPLANATION STANDARD: "+coach+"]\\n\\n"+(guides[selected]?"[MODE INSTRUCTIONS: "+guides[selected]+"]\\n\\n":"")+items[last].content};}return items;})(),webSearch,mode:$("#modePicker").value})});
   const data=await response.json();if(!response.ok||!data.reply)throw new Error(data.detail||data.error||"The AI service did not return a reply.");
   renderReply(loading,data.reply);const engineTag=document.createElement("div");engineTag.className="engine-status";engineTag.textContent=data.engine==="openai"?"NexGPT · primary AI active":String(data.engine||"").startsWith("cloudflare-fallback")?"NexGPT · Cloudflare AI active":"NexGPT · AI engine status unavailable";loading.append(engineTag);if(speakReplies)speak(data.reply);const activeMode=$("#modePicker").value;if(["presentation","document","video"].includes(activeMode))addArtifactActions(loading,data.reply,activeMode);if(activeMode==="diagram")renderMermaid(loading,data.reply);if(Array.isArray(data.sources)&&data.sources.length){const list=document.createElement("div");list.className="source-list";const heading=document.createElement("div");heading.className="source-heading";heading.textContent="Web sources";list.append(heading);data.sources.forEach((source,i)=>{const a=document.createElement("a");a.className="source-link";a.href=source.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=(i+1)+". "+source.title;list.append(a);const meta=document.createElement("div");meta.className="source-meta";meta.textContent=source.verification==="search_citation"?"Web search citation · publication date not independently verified":source.pageChecked?(source.date?"Page fetched · metadata date "+source.date+" · claim not independently verified":"Page fetched · publication date not verified · claim not independently verified"):"Not verified · source page unavailable";;if(source.dateEvidence)meta.title="Date metadata: "+source.dateEvidence;list.append(meta)});loading.append(list)}c.messages.push({role:"assistant",text:data.reply});save();
  }
 }catch(err){const message="Sorry — NexGPT couldn't "+(imageMode?"create an image. ":videoMode?"create a video. ":"reply just now. ")+(err.message||"Please try again in a moment.");loading.textContent=message;c.messages.push({role:"assistant",text:message});save();toast(imageMode?"Image generation error":videoMode?"Video generation unavailable":"AI connection error")}
 finally{busy=false;sendBtn.disabled=!prompt.value.trim();conversation.scrollTop=conversation.scrollHeight}
}
$("#newChat").onclick=newChat;$("#sendBtn").onclick=send;
prompt.addEventListener("input",()=>{prompt.style.height="auto";prompt.style.height=Math.min(prompt.scrollHeight,180)+"px";sendBtn.disabled=busy||!prompt.value.trim()});
prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
$("#collapseBtn").onclick=closeSidebar;backdrop.onclick=closeSidebar;$("#menuBtn").onclick=()=>sidebar.classList.contains("closed")?openSidebar():closeSidebar();document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSidebar();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();newChat()}});
$("#shareBtn").onclick=()=>{if(navigator.share)navigator.share({title:"NexGPT",url:location.href}).catch(()=>{});else{navigator.clipboard?.writeText(location.href);toast("Link copied")}};
$("#webSearchBtn").onclick=()=>{if(imageMode)return;webSearch=!webSearch;const b=$("#webSearchBtn");b.classList.toggle("active",webSearch);b.setAttribute("aria-pressed",String(webSearch));toast(webSearch?"Web search enabled for your next messages":"Web search turned off")};
$("#videoGenBtn").onclick=()=>{videoMode=!videoMode;if(videoMode){imageMode=false;$("#imageGenBtn").classList.remove("active");$("#imageGenBtn").setAttribute("aria-pressed","false");webSearch=false;$("#webSearchBtn").classList.remove("active");$("#webSearchBtn").setAttribute("aria-pressed","false")}const b=$("#videoGenBtn");b.classList.toggle("active",videoMode);b.setAttribute("aria-pressed",String(videoMode));prompt.placeholder=videoMode?"Describe a 5-second video…":"Message NexGPT";toast(videoMode?"Video mode enabled (account-owner activation required)":"Video mode off");prompt.focus()};
$("#imageGenBtn").onclick=()=>{imageMode=!imageMode;if(imageMode){videoMode=false;$("#videoGenBtn").classList.remove("active");$("#videoGenBtn").setAttribute("aria-pressed","false");webSearch=false;$("#webSearchBtn").classList.remove("active");$("#webSearchBtn").setAttribute("aria-pressed","false")}const b=$("#imageGenBtn");b.classList.toggle("active",imageMode);b.setAttribute("aria-pressed",String(imageMode));prompt.placeholder=imageMode?"Describe the image you want to create…":videoMode?"Describe a 5-second video…":"Message NexGPT";toast(imageMode?"Image creation mode enabled":"Chat mode enabled");prompt.focus()};
$("#attachBtn").onclick=()=>$("#fileInput").click();$("#fileInput").onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{toast("Reading "+file.name+"…");if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf"))attachedText=await extractPdf(file);else if(/\.(txt|md|csv)$/i.test(file.name))attachedText=(await file.text()).slice(0,22000);else throw new Error("Supported files: PDF, TXT, MD and CSV.");toast("Attached "+file.name+" — ask a question about it.");prompt.placeholder="Ask about "+file.name+"…"}catch(err){toast(err.message||"Could not read that file.")}e.target.value=""};
$("#voiceBtn").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast("Voice input is not supported in this browser.");return}const rec=new SR();rec.lang=navigator.language||"en-US";rec.interimResults=false;rec.onresult=e=>{prompt.value+=(prompt.value?" ":"")+e.results[0][0].transcript;prompt.dispatchEvent(new Event("input"))};rec.onerror=()=>toast("Voice input was unavailable. Check microphone permission.");rec.start();toast("Listening…")};
$("#speakBtn").onclick=()=>{speakReplies=!speakReplies;$("#speakBtn").classList.toggle("active",speakReplies);$("#speakBtn").setAttribute("aria-pressed",String(speakReplies));if(!speakReplies&&window.speechSynthesis)window.speechSynthesis.cancel();toast(speakReplies?"Read-aloud enabled":"Read-aloud disabled")};$("#modelPicker").onclick=async()=>{const b=$("#modelPicker");b.disabled=true;try{const r=await fetch(API_URL+"/health");const h=await r.json();if(!r.ok||!h.ok)throw new Error("Service unavailable");toast("NexGPT 2.2 · Cloud memory active · 80 chats and 10 images per day · "+(h.primaryModelReady?"Primary AI configured":"Cloudflare AI active"));}catch(e){toast("Could not check AI status right now.")}finally{b.disabled=false}};$("#upgradeBtn").onclick=()=>toast("More NexGPT features are coming soon.");$("#profileBtn").onclick=()=>toast("Personal workspace");$("#moreBtn").onclick=()=>toast("More options coming soon.");
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",e=>{if(b.dataset.mode){e.preventDefault();document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#modePicker").value=b.dataset.mode;newChat();toast(b.textContent.trim()+" selected");return;}if(b.dataset.view){document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");if(b.dataset.view==="chat")newChat();else toast(b.textContent.trim()+" is not connected yet.");}}));
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{prompt.value=b.dataset.prompt||"";prompt.dispatchEvent(new Event("input"));prompt.focus()}));
renderHistory();restoreCloudMemory();sendBtn.disabled=true;

/* Progressive Web App installation */
let nexInstallPrompt=null;
const nexInstallButton=document.querySelector("#installBtn");
const nexIsStandalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
if(nexInstallButton){
  if(nexIsStandalone()){nexInstallButton.hidden=true;}
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();
    nexInstallPrompt=event;
    nexInstallButton.hidden=false;
  });
  window.addEventListener("appinstalled",()=>{
    nexInstallPrompt=null;
    nexInstallButton.hidden=true;
    toast("NexGPT is installed!");
  });
  nexInstallButton.addEventListener("click",async()=>{
    if(nexIsStandalone()){nexInstallButton.hidden=true;toast("NexGPT is already installed.");return;}
    if(nexInstallPrompt){
      const promptEvent=nexInstallPrompt;
      nexInstallPrompt=null;
      await promptEvent.prompt();
      const result=await promptEvent.userChoice;
      if(result&&result.outcome==="accepted"){nexInstallButton.hidden=true;toast("NexGPT installation started.");}
      return;
    }
    const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
    toast(isIOS?"To install: tap Share, then Add to Home Screen.":"To install: open your browser menu and choose Install app or Add to Home screen.");
  });
}

if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
