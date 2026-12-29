const $=s=>document.querySelector(s);
const sidebar=$("#sidebar"),backdrop=$("#sidebarBackdrop"),prompt=$("#prompt"),conversation=$("#conversation"),welcome=$("#welcome"),historyList=$("#historyList"),sendBtn=$("#sendBtn");
const API_URL="https://nexgpt-api.bhagyalakshmi41419.workers.dev";
function availableEnglishVoices(){if(!("speechSynthesis" in window))return [];return speechSynthesis.getVoices().filter(v=>/^en([_-]|$)/i.test(v.lang)).sort((a,b)=>a.lang.localeCompare(b.lang)||a.name.localeCompare(b.name));}
function savedVoiceUri(){try{return localStorage.getItem("nexgpt_voice_uri")||""}catch(e){return ""}}
function applyPreferredVoice(u){const voices=availableEnglishVoices(),saved=savedVoiceUri();const v=voices.find(x=>x.voiceURI===saved)||voices.find(x=>/^en-IN/i.test(x.lang))||voices.find(x=>/^en(-|_)(US|GB)/i.test(x.lang))||voices[0];u.lang=v?.lang||"en-IN";if(v)u.voice=v;u.rate=0.9;u.pitch=1;return !!v;}
function setupVoicePicker(select){if(!select)return;const fill=()=>{const voices=availableEnglishVoices(),saved=savedVoiceUri();select.replaceChildren();select.add(new Option("Automatic device voice",""));if(!voices.length){select.disabled=false;select.title="No English voices reported yet. NexGPT will use your device's default voice.";select.value="";return;}select.disabled=false;voices.forEach(v=>select.add(new Option(v.name+" · "+v.lang,v.voiceURI)));select.value=voices.some(v=>v.voiceURI===saved)?saved:"";};fill();if("speechSynthesis" in window){speechSynthesis.addEventListener?.("voiceschanged",fill);if(!speechSynthesis.addEventListener)speechSynthesis.onvoiceschanged=fill;}select.onchange=()=>{try{if(select.value)localStorage.setItem("nexgpt_voice_uri",select.value);else localStorage.removeItem("nexgpt_voice_uri")}catch(e){};};}
function speak(text){if(!("speechSynthesis" in window)){toast("Read aloud is not supported in this browser.");return;}const clean=String(text||"").trim();if(!clean)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(clean);applyPreferredVoice(u);u.onstart=()=>{};u.onerror=e=>{if(e.error!=="canceled"&&e.error!=="interrupted")toast("Device speech playback failed. Check your phone's text-to-speech settings.");};window.speechSynthesis.speak(u);}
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
let chats=JSON.parse(localStorage.getItem("nexgpt_chats")||"[]"),activeId=null,busy=false,webSearch=false,imageMode=false,attachedText="",speakReplies=false,syncTimer=null,syncing=false;
if(window.matchMedia("(max-width:760px)").matches)sidebar.classList.add("closed");
function closeSidebar(){sidebar.classList.add("closed");backdrop.classList.remove("visible")}
function openSidebar(){sidebar.classList.remove("closed");backdrop.classList.add("visible")}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function save(){localStorage.setItem("nexgpt_chats",JSON.stringify(chats));renderHistory();clearTimeout(syncTimer);syncTimer=setTimeout(syncCloudMemory,900)}
async function syncCloudMemory(){if(syncing)return;syncing=true;try{const payload={chats:chats.slice(-35).map(c=>({...c,messages:(c.messages||[]).slice(-35).map(m=>({role:m.role,text:String(m.text||"").slice(0,5000)}))}))};const r=await fetch(API_URL+"/memory?clientId="+encodeURIComponent(CLIENT_ID),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({memory:payload})});if(!r.ok)throw new Error("Cloud sync unavailable");localStorage.setItem("nexgpt_cloud_sync","ok")}catch(e){localStorage.setItem("nexgpt_cloud_sync","pending")}finally{syncing=false}}
function timestampValue(value){if(typeof value==="number"&&Number.isFinite(value))return value;if(typeof value==="string"){const numeric=Number(value);if(Number.isFinite(numeric)&&value.trim()!=="")return numeric;const parsed=Date.parse(value);if(Number.isFinite(parsed))return parsed}return 0}
async function restoreCloudMemory(){try{const r=await fetch(API_URL+"/memory?clientId="+encodeURIComponent(CLIENT_ID));if(!r.ok)return;const data=await r.json();if(!Array.isArray(data.memory?.chats)||!data.memory.chats.length)return;const byId=new Map(chats.map(c=>[c.id,c]));for(const remote of data.memory.chats){if(!remote||remote.id==null)continue;const local=byId.get(remote.id);if(!local||timestampValue(remote.updatedAt)>timestampValue(local.updatedAt))byId.set(remote.id,remote)}chats=Array.from(byId.values()).sort((a,b)=>timestampValue(a.updatedAt)-timestampValue(b.updatedAt)).slice(-50);localStorage.setItem("nexgpt_chats",JSON.stringify(chats));renderHistory()}catch(e){/* local history remains available offline */}}
function renderHistory(){
 historyList.replaceChildren();
 const query=($("#historySearch")?.value||"").trim().toLowerCase();
 const ordered=chats.slice().reverse();
 const visible=ordered.filter(c=>!query||(c.title||"").toLowerCase().includes(query)||(c.messages||[]).some(m=>String(m.text||"").toLowerCase().includes(query)));
 if(!visible.length){const empty=document.createElement("div");empty.className="history-empty";empty.textContent=query?"No conversations match your search.":"Your recent chats will appear here.";historyList.append(empty);return}
 visible.forEach(c=>{
  const row=document.createElement("div");row.className="history-row";
  const open=document.createElement("button");open.type="button";open.className="history-item";open.textContent=c.title||"Untitled chat";open.title=c.title||"Untitled chat";open.setAttribute("aria-label","Open chat: "+(c.title||"Untitled chat"));open.onclick=()=>openChat(c.id);
  const remove=document.createElement("button");remove.type="button";remove.className="history-delete";remove.textContent="×";remove.title="Delete conversation";remove.setAttribute("aria-label","Delete chat: "+(c.title||"Untitled chat"));remove.onclick=()=>deleteChat(c.id);
  row.append(open,remove);historyList.append(row);
 });
}
function deleteChat(id){
 if(busy&&activeId===id){toast("Wait for the current reply to finish before deleting this chat.");return}
 const target=chats.find(c=>c.id===id);if(!target)return;
 if(!confirm("Delete '"+(target.title||"this conversation")+"' from this browser and its linked cloud backup? This cannot be undone."))return;
 chats=chats.filter(c=>c.id!==id);
 if(activeId===id){activeId=null;conversation.replaceChildren();conversation.classList.remove("visible");welcome.style.display="block";$("#hubPanel").hidden=true}
 save();toast("Conversation deleted");
}
function downloadFile(name,blob){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function addArtifactActions(bubble,reply,mode){const wrap=document.createElement("div");wrap.className="artifact-actions";const add=(label,fn)=>{const b=document.createElement("button");b.className="artifact-btn";b.textContent=label;b.onclick=fn;wrap.append(b)};if(mode==="document")add("Download document",()=>{const safe=reply.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");const html="<!doctype html><meta charset=utf-8><article style=\"font:16px/1.6 Arial;max-width:800px;margin:40px auto;white-space:pre-wrap\">"+safe+"</article>";downloadFile("NexGPT-document.doc",new Blob([html],{type:"application/msword"}))});if(mode==="presentation")add("Export PowerPoint",async()=>{try{if(!window.PptxGenJS)await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";s.onload=resolve;s.onerror=reject;document.head.append(s)});const pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";pptx.author="NexGPT";const chunks=reply.split(/(?=^#{1,3}\s*Slide\s*\d+)/im).filter(x=>x.trim());(chunks.length?chunks:[reply]).slice(0,15).forEach((chunk,i)=>{const lines=chunk.trim().split("\n"),title=(lines.shift()||"Slide "+(i+1)).replace(/^#+\s*/,"").replace(/^Slide\s*\d+[:.-]?\s*/i,"");const slide=pptx.addSlide();slide.addText(title||"Slide "+(i+1),{x:.6,y:.45,w:12,h:.8,fontSize:27,bold:true,color:"17324D"});slide.addText(lines.join("\n").slice(0,1800),{x:.8,y:1.5,w:11.5,h:5.1,fontSize:18,color:"263238",valign:"top",fit:"shrink"})});await pptx.writeFile({fileName:"NexGPT-presentation.pptx"});toast("PowerPoint exported")}catch(e){toast("PowerPoint export unavailable: "+(e.message||e))}});if(wrap.children.length)bubble.append(wrap)}
let mermaidLoader;
function normalizeMermaid(source){
 return String(source||"").replace(/\r/g,"").replace(/\|([^|\n]+)\|>\s*/g,"|$1| ").trim();
}
async function ensureMermaid(){
 if(window.mermaid)return window.mermaid;
 if(!mermaidLoader)mermaidLoader=new Promise((resolve,reject)=>{
  const existing=document.querySelector('script[data-nexgpt-mermaid]');
  if(existing){if(window.mermaid)return resolve(window.mermaid);existing.addEventListener("load",()=>resolve(window.mermaid),{once:true});existing.addEventListener("error",()=>reject(new Error("The Mermaid diagram library could not be loaded.")),{once:true});return;}
  const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";script.dataset.nexgptMermaid="true";script.onload=()=>resolve(window.mermaid);script.onerror=()=>reject(new Error("The Mermaid diagram library could not be loaded. Check your internet connection and try again."));document.head.append(script);
 });
 return mermaidLoader;
}
async function renderMermaid(target,reply){
 const blocks=[...String(reply||"").matchAll(new RegExp("\\x60{3}mermaid\\s*([\\s\\S]*?)\\x60{3}","gi"))];
 if(!blocks.length)return;
 const rendered=Array.from(target.querySelectorAll("pre")).filter(pre=>pre.querySelector("code.language-mermaid,code.lang-mermaid"));
 for(let i=0;i<blocks.length;i++){
  const source=normalizeMermaid(blocks[i][1]);
  const panel=document.createElement("section");panel.className="diagram-preview";
  const heading=document.createElement("div");heading.className="diagram-heading";heading.textContent="Diagram preview";
  const canvas=document.createElement("div");canvas.className="diagram-canvas";canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Rendered educational diagram");
  panel.append(heading,canvas);
  const pre=rendered[i];
  if(pre)pre.replaceWith(panel);else target.append(panel);
  try{
   const mermaid=await ensureMermaid();
   mermaid.initialize({startOnLoad:false,securityLevel:"strict",theme:"default",flowchart:{useMaxWidth:true,htmlLabels:false},fontFamily:"Arial, sans-serif"});
   const id="nexgpt-diagram-"+Date.now()+"-"+i+"-"+Math.random().toString(36).slice(2,8);
   const result=await mermaid.render(id,source);
   canvas.innerHTML=result.svg;
   if(result.bindFunctions)result.bindFunctions(canvas);
  }catch(error){
   canvas.removeAttribute("role");canvas.textContent="";
   const message=document.createElement("p");message.className="diagram-error";message.textContent="This diagram couldn't be rendered. NexGPT corrected a common syntax issue, but the remaining source may need a small change.";
   const details=document.createElement("details");const summary=document.createElement("summary");summary.textContent="View diagram source and error";
   const code=document.createElement("pre");code.textContent=source;
   const reason=document.createElement("p");reason.className="diagram-error-detail";reason.textContent=String(error&&error.message||error||"Unknown rendering error");
   details.append(summary,code,reason);canvas.append(message,details);
  }
 } 
}
function addImage(bubble,url){const img=document.createElement("img");img.className="generated-image";img.alt="Image generated by NexGPT";img.src=url;bubble.append(img)}
function addVideo(bubble,url){const v=document.createElement("video");v.className="generated-image";v.controls=true;v.playsInline=true;v.src=url;v.preload="metadata";bubble.append(v);const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.className="source-link";a.textContent="Open generated video (temporary link)";bubble.append(a)}
function openChat(id){const c=chats.find(x=>x.id===id);if(!c)return;closeSidebar();$("#hubPanel").hidden=true;activeId=id;conversation.innerHTML="";c.messages.forEach(m=>{const b=addMessage(m.role,m.text,false);if(m.role==="assistant")renderMermaid(b,m.text);if(m.imagePlaceholder){const note=document.createElement("div");note.className="image-not-saved";note.textContent="Generated image (not saved in chat history).";b.append(note)}if(m.videoUrl)addVideo(b,m.videoUrl)});welcome.style.display="none";conversation.classList.add("visible");conversation.scrollTop=conversation.scrollHeight}
function renderReply(target,text){if(window.marked&&window.DOMPurify){window.marked.setOptions({gfm:true,breaks:true});target.innerHTML=window.DOMPurify.sanitize(window.marked.parse(String(text||"")))}else{target.textContent=String(text||"")}}
function addMessage(role,text,scroll=true){const row=document.createElement("div");row.className="message "+role;const bubble=document.createElement("div");bubble.className="bubble";if(role==="assistant")renderReply(bubble,text);else bubble.textContent=text;if(role==="assistant"){const av=document.createElement("div");av.className="message-avatar";av.textContent="N";row.append(av)}row.append(bubble);conversation.append(row);if(scroll)conversation.scrollTop=conversation.scrollHeight;return bubble}
function newChat(){if(busy)return;closeSidebar();activeId=null;conversation.innerHTML="";conversation.classList.remove("visible");$("#hubPanel").hidden=true;welcome.style.display="block";prompt.value="";prompt.focus()}
function showHub(kind){if(busy)return;closeSidebar();welcome.style.display="none";conversation.classList.remove("visible");conversation.innerHTML="";const panel=$("#hubPanel"),grid=$("#hubGrid");panel.hidden=false;grid.innerHTML="";const explore=[["Voice Chat","Speak to NexGPT and hear replies","/voice-chat","🎙"],["Study AI","Learn topics step by step","/classroom.html","📚"],["Sports AI","Rules, tactics and sports knowledge","/sports.html","🏅"],["Debate AI","Balanced arguments and rebuttals","/debate.html","⚖"],["Paper Analysis","Understand papers and prepare revision","/paper-analysis.html","📄"],["Research AI","Explore topics with sources","/research.html","⌕"],["Coding AI","Learn and build with code","/coding.html","⌘"],["Math AI","Worked explanations and practice","/math.html","∑"],["Creative Studio","Poems, stories and ideas","/creative.html","✍"],["Presentation Studio","Plan clear slide decks","/presentation.html","▤"],["Document Studio","Create structured documents","/document.html","📝"],["Diagram Studio","Create flowcharts and diagrams","/"],];$("#hubTitle").textContent=kind==="explore"?"Explore NexGPT":"Your Library";$("#hubDescription").textContent=kind==="explore"?"Open a specialist workspace. All workspaces use your NexGPT AI service.":"Your saved conversations are stored in this browser and synced when cloud backup is available.";if(kind==="explore"){explore.forEach(([name,desc,url,icon])=>{const card=document.createElement("a");card.className="hub-card";card.href=url;const mark=document.createElement("span");mark.className="hub-card-icon";mark.textContent=icon;const title=document.createElement("strong");title.textContent=name;const detail=document.createElement("small");detail.textContent=desc;card.append(mark,title,detail);if(url==="/"){card.href="#";card.onclick=e=>{e.preventDefault();$("#modePicker").value="diagram";newChat();}}else if(url==="/voice-chat"){card.href="#";card.onclick=e=>{e.preventDefault();newChat();$("#voiceBtn").click();}}grid.append(card)})}else{if(!chats.length){const empty=document.createElement("p");empty.className="hub-empty";empty.textContent="No saved chats yet. Start a conversation and it will appear here.";grid.append(empty)}chats.slice().reverse().forEach(chat=>{const card=document.createElement("button");card.type="button";card.className="hub-card library-card";const title=document.createElement("strong");title.textContent=chat.title||"Untitled chat";const detail=document.createElement("small");detail.textContent=(chat.messages||[]).length+" messages · "+(chat.updatedAt?new Date(timestampValue(chat.updatedAt)).toLocaleString():"Saved locally");card.append(title,detail);card.onclick=()=>{panel.hidden=true;openChat(chat.id)};grid.append(card)})}}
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
  }else{
   const response=await fetch(API_URL+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId:CLIENT_ID,modelPreference:localStorage.getItem("nexgpt_model_preference")||"auto",messages:(()=>{const selected=$("#modePicker").value;const guides={sports:"You are Sports AI. Give clear cricket and other sports analysis, explain rules, compare players carefully, and verify live scores or current news with web search when needed. Separate facts from opinions.",debate:"You are Debate AI. Build balanced arguments for both sides, then give a clear structured case with claims, reasoning, examples, rebuttals and a fair conclusion. Do not invent evidence.",paper_analysis:"You are Paper Analysis AI. When a paper or document is attached, analyze its structure, key ideas, important questions, repeated themes, difficulty, and study priorities. If no paper is attached, ask the user to upload or paste it. Never pretend to have read a missing file."};const items=c.messages.slice(-16).map(m=>({role:m.role,content:m.text}));if(items.length){const last=items.length-1;const coach="You are Himakarthik AI Coach, NexGPT’s professional AI explanation coach. When the user asks to learn, understand, or have something explained, teach rather than merely reading or restating text: introduce the basic idea in plain language, explain why and how in clear steps, define unfamiliar terms, demonstrate with a relevant example or worked solution, and finish with a short recap. For sports, explain rules and tactics with a simple play example; for debate, explain claims, reasoning and rebuttals with a sample argument; for paper analysis, explain what each pattern means and why it matters; for coding, walk through code line by line. Be accurate, patient, structured and age-appropriate. Show working for calculations and code; distinguish facts, assumptions and opinions; never invent sources or pretend to perform unavailable actions. Adapt depth to the learner’s level. Ask one brief check-for-understanding question when useful, but do not force a quiz on creative or practical requests.";const customInstructions=(localStorage.getItem("nexgpt_custom_instructions")||"").trim().slice(0,1200);items[last]={...items[last],content:(customInstructions?"[USER CUSTOM INSTRUCTIONS: "+customInstructions+"]\\n\\n":"")+"[HIMAKARTHIK AI COACH — GLOBAL EXPLANATION STANDARD: "+coach+"]\\n\\n"+(guides[selected]?"[MODE INSTRUCTIONS: "+guides[selected]+"]\\n\\n":"")+items[last].content};}return items;})(),webSearch,mode:$("#modePicker").value})});
   const data=await response.json();if(!response.ok||!data.reply)throw new Error(data.detail||data.error||"The AI service did not return a reply.");
   renderReply(loading,data.reply);const engineTag=document.createElement("div");engineTag.className="engine-status";engineTag.textContent=data.engine==="openai"?"NexGPT · primary AI active":String(data.engine||"").startsWith("cloudflare-fallback")?"NexGPT · Cloudflare AI active":"NexGPT · AI engine status unavailable";loading.append(engineTag);if(speakReplies)speak(data.reply);const activeMode=$("#modePicker").value;if(["presentation","document"].includes(activeMode))addArtifactActions(loading,data.reply,activeMode);renderMermaid(loading,data.reply);if(Array.isArray(data.sources)&&data.sources.length){const list=document.createElement("div");list.className="source-list";const heading=document.createElement("div");heading.className="source-heading";heading.textContent="Web sources";list.append(heading);data.sources.forEach((source,i)=>{const a=document.createElement("a");a.className="source-link";a.href=source.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=(i+1)+". "+source.title;list.append(a);const meta=document.createElement("div");meta.className="source-meta";meta.textContent=source.verification==="search_citation"?"Web search citation · publication date not independently verified":source.pageChecked?(source.date?"Page fetched · metadata date "+source.date+" · claim not independently verified":"Page fetched · publication date not verified · claim not independently verified"):"Not verified · source page unavailable";;if(source.dateEvidence)meta.title="Date metadata: "+source.dateEvidence;list.append(meta)});loading.append(list)}c.messages.push({role:"assistant",text:data.reply});save();
  }
 }catch(err){const message="Sorry — NexGPT couldn't "+(imageMode?"create an image. ":"reply just now. ")+(err.message||"Please try again in a moment.");loading.textContent=message;c.messages.push({role:"assistant",text:message});save();toast(imageMode?"Image generation error":"AI connection error")}
 finally{busy=false;sendBtn.disabled=!prompt.value.trim();conversation.scrollTop=conversation.scrollHeight}
}
$("#newChat").onclick=newChat;$("#sendBtn").onclick=send;
prompt.addEventListener("input",()=>{prompt.style.height="auto";prompt.style.height=Math.min(prompt.scrollHeight,180)+"px";sendBtn.disabled=busy||!prompt.value.trim()});
prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
$("#collapseBtn").onclick=closeSidebar;backdrop.onclick=closeSidebar;$("#menuBtn").onclick=()=>sidebar.classList.contains("closed")?openSidebar():closeSidebar();document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSidebar();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();newChat()}});
$("#shareBtn").onclick=()=>{if(navigator.share)navigator.share({title:"NexGPT",url:location.href}).catch(()=>{});else{navigator.clipboard?.writeText(location.href);toast("Link copied")}};
$("#webSearchBtn").onclick=()=>{if(imageMode)return;webSearch=!webSearch;const b=$("#webSearchBtn");b.classList.toggle("active",webSearch);b.setAttribute("aria-pressed",String(webSearch));toast(webSearch?"Web search enabled for your next messages":"Web search turned off")};
$("#imageGenBtn").onclick=()=>{imageMode=!imageMode;if(imageMode){webSearch=false;$("#webSearchBtn").classList.remove("active");$("#webSearchBtn").setAttribute("aria-pressed","false")}const b=$("#imageGenBtn");b.classList.toggle("active",imageMode);b.setAttribute("aria-pressed",String(imageMode));prompt.placeholder=imageMode?"Describe the image you want to create…":"Message NexGPT";toast(imageMode?"Image creation mode enabled":"Chat mode enabled");prompt.focus()};
$("#attachBtn").onclick=()=>$("#fileInput").click();$("#fileInput").onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{toast("Reading "+file.name+"…");if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf"))attachedText=await extractPdf(file);else if(/\.(txt|md|csv)$/i.test(file.name))attachedText=(await file.text()).slice(0,22000);else throw new Error("Supported files: PDF, TXT, MD and CSV.");toast("Attached "+file.name+" — ask a question about it.");prompt.placeholder="Ask about "+file.name+"…"}catch(err){toast(err.message||"Could not read that file.")}e.target.value=""};
$("#voiceBtn").onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast("Voice input is not supported in this browser. Try Chrome and allow microphone access.");return}const rec=new SR();rec.lang=navigator.language||"en-IN";rec.interimResults=true;rec.maxAlternatives=1;rec.onresult=e=>{let transcript="";for(let i=e.resultIndex;i<e.results.length;i++)transcript+=e.results[i][0].transcript;if(transcript){prompt.value=transcript;prompt.dispatchEvent(new Event("input"))}if(e.results[e.results.length-1].isFinal){speakReplies=true;$("#speakBtn").classList.add("active");$("#speakBtn").setAttribute("aria-pressed","true");setTimeout(()=>send(),120)}};rec.onerror=e=>toast(e.error==="not-allowed"?"Allow microphone permission to use Voice Chat.":"Voice input unavailable: "+e.error);rec.onend=()=>{$("#voiceBtn").classList.remove("active");$("#voiceBtn").setAttribute("aria-pressed","false")};rec.start();$("#voiceBtn").classList.add("active");$("#voiceBtn").setAttribute("aria-pressed","true");toast("Voice Chat listening — speak your question.");};
$("#speakBtn").onclick=()=>{speakReplies=!speakReplies;$("#speakBtn").classList.toggle("active",speakReplies);$("#speakBtn").setAttribute("aria-pressed",String(speakReplies));if(!speakReplies&&window.speechSynthesis)window.speechSynthesis.cancel();toast(speakReplies?"Read-aloud enabled":"Read-aloud disabled")};$("#modelPicker").onclick=async()=>{const b=$("#modelPicker");b.disabled=true;try{const r=await fetch(API_URL+"/health");const h=await r.json();if(!r.ok||!h.ok)throw new Error("Service unavailable");toast("NexGPT 2.2 · Cloud memory active · 80 chats and 10 images per day · "+(h.primaryModelReady?"Primary AI configured":"Cloudflare AI active"));}catch(e){toast("Could not check AI status right now.")}finally{b.disabled=false}};$("#upgradeBtn").onclick=()=>openSettings();$("#profileBtn").onclick=()=>openSettings();$("#moreBtn").onclick=()=>openSettings();
function openSettings(){const d=$("#settingsDialog");$("#customInstructions").value=localStorage.getItem("nexgpt_custom_instructions")||"";$("#themeSelect").value=localStorage.getItem("nexgpt_theme")||"system";$("#modelPreference").value=localStorage.getItem("nexgpt_model_preference")||"auto";if(!d.open)d.showModal()}
function applyTheme(){const pref=localStorage.getItem("nexgpt_theme")||"system";const dark=pref==="dark"||(pref==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.body.dataset.theme=dark?"dark":"light"}
$("#saveSettingsBtn").onclick=()=>{localStorage.setItem("nexgpt_custom_instructions",$("#customInstructions").value.trim().slice(0,1200));localStorage.setItem("nexgpt_theme",$("#themeSelect").value);localStorage.setItem("nexgpt_model_preference",$("#modelPreference").value);applyTheme();$("#settingsDialog").close();toast("Settings saved on this device")};
$("#checkEngineBtn").onclick=async()=>{const b=$("#checkEngineBtn"),status=$("#modelStatus");b.disabled=true;status.textContent="Checking AI engine…";try{const r=await fetch(API_URL+"/health"),h=await r.json();if(!r.ok||!h.ok)throw new Error("Service unavailable");$("#modelPreference").querySelector('option[value="openai"]').disabled=!h.primaryModelReady;status.textContent="Available: "+(h.primaryModelReady?"OpenAI API and Cloudflare Workers AI":"Cloudflare Workers AI")+". Choose Automatic or Cloudflare AI; OpenAI appears only when configured."}catch(e){status.textContent="Could not reach the AI service. Try again later."}finally{b.disabled=false}};
$("#exportChatsBtn").onclick=()=>{const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),chats},null,2)],{type:"application/json"});downloadFile("NexGPT-chat-history.json",blob);toast("Chat history export prepared")};
$("#clearChatsBtn").onclick=async()=>{if(!confirm("Clear all saved chats from this browser and its linked cloud backup? This cannot be undone."))return;chats=[];activeId=null;localStorage.removeItem("nexgpt_chats");renderHistory();conversation.innerHTML="";conversation.classList.remove("visible");$("#hubPanel").hidden=true;welcome.style.display="block";try{await fetch(API_URL+"/memory?clientId="+encodeURIComponent(CLIENT_ID),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({memory:{chats:[]}})});toast("Chat history cleared")}catch(e){toast("Local history cleared; cloud backup could not be updated")}};
applyTheme();if(window.matchMedia)window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{if((localStorage.getItem("nexgpt_theme")||"system")==="system")applyTheme()});
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",e=>{if(b.dataset.mode){e.preventDefault();document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#modePicker").value=b.dataset.mode;newChat();toast(b.textContent.trim()+" selected");return;}if(b.dataset.view){document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");if(b.dataset.view==="chat")newChat();else showHub(b.dataset.view==="library"?"library":"explore");}}));$("#hubClose").onclick=newChat;
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{prompt.value=b.dataset.prompt||"";prompt.dispatchEvent(new Event("input"));prompt.focus()}));
$("#historySearch")?.addEventListener("input",renderHistory);setupVoicePicker($("#voicePicker"));renderHistory();restoreCloudMemory();sendBtn.disabled=true;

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

const infinityAsk=new URLSearchParams(location.search).get("ask");if(infinityAsk){prompt.value=infinityAsk;prompt.dispatchEvent(new Event("input"));prompt.focus();}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
