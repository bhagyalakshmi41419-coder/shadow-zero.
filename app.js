const $=s=>document.querySelector(s);
const sidebar=$("#sidebar"),backdrop=$("#sidebarBackdrop"),prompt=$("#prompt"),conversation=$("#conversation"),welcome=$("#welcome"),historyList=$("#historyList"),sendBtn=$("#sendBtn");
const API_URL="https://nexgpt-api.bhagyalakshmi41419.workers.dev/chat";
let chats=JSON.parse(localStorage.getItem("nexgpt_chats")||"[]"),activeId=null,busy=false,webSearch=false;
if(window.matchMedia("(max-width:760px)").matches)sidebar.classList.add("closed");
function closeSidebar(){sidebar.classList.add("closed");backdrop.classList.remove("visible")}
function openSidebar(){sidebar.classList.remove("closed");backdrop.classList.add("visible")}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function save(){localStorage.setItem("nexgpt_chats",JSON.stringify(chats));renderHistory()}
function renderHistory(){historyList.innerHTML="";if(!chats.length){historyList.innerHTML='<div class="history-empty">Your recent chats will appear here.</div>';return}chats.slice().reverse().forEach(c=>{const b=document.createElement("button");b.className="history-item";b.textContent=c.title;b.onclick=()=>openChat(c.id);historyList.append(b)})}
function openChat(id){const c=chats.find(x=>x.id===id);if(!c)return;closeSidebar();activeId=id;conversation.innerHTML="";c.messages.forEach(m=>addMessage(m.role,m.text,false));welcome.style.display="none";conversation.classList.add("visible");conversation.scrollTop=conversation.scrollHeight}
function addMessage(role,text,scroll=true){const row=document.createElement("div");row.className="message "+role;const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;if(role==="assistant"){const av=document.createElement("div");av.className="message-avatar";av.textContent="N";row.append(av)}row.append(bubble);conversation.append(row);if(scroll)conversation.scrollTop=conversation.scrollHeight;return bubble}
function newChat(){if(busy)return;closeSidebar();activeId=null;conversation.innerHTML="";conversation.classList.remove("visible");welcome.style.display="block";prompt.value="";prompt.focus()}
async function send(){
 const text=prompt.value.trim();if(!text||busy)return;
 if(!activeId){activeId=String(Date.now());chats.push({id:activeId,title:text.slice(0,42),messages:[]})}
 const c=chats.find(x=>x.id===activeId);c.messages.push({role:"user",text});addMessage("user",text);welcome.style.display="none";conversation.classList.add("visible");prompt.value="";prompt.style.height="auto";busy=true;sendBtn.disabled=true;const loading=addMessage("assistant","Thinking…");save();
 try{
  const response=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:c.messages.slice(-16).map(m=>({role:m.role,content:m.text})),webSearch})});
  const data=await response.json();if(!response.ok||!data.reply)throw new Error(data.detail||data.error||"The AI service did not return a reply.");
  loading.textContent=data.reply;if(Array.isArray(data.sources)&&data.sources.length){const list=document.createElement("div");list.className="source-list";const heading=document.createElement("div");heading.className="source-heading";heading.textContent="Web sources";list.append(heading);data.sources.forEach((source,i)=>{const a=document.createElement("a");a.className="source-link";a.href=source.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=(i+1)+". "+source.title;list.append(a)});loading.append(list)}c.messages.push({role:"assistant",text:data.reply});save();
 }catch(err){const message="Sorry — NexGPT couldn't reply just now. "+(err.message||"Please try again in a moment.");loading.textContent=message;c.messages.push({role:"assistant",text:message});save();toast("AI connection error")}
 finally{busy=false;sendBtn.disabled=!prompt.value.trim();conversation.scrollTop=conversation.scrollHeight}
}
$("#newChat").onclick=newChat;$("#sendBtn").onclick=send;
prompt.addEventListener("input",()=>{prompt.style.height="auto";prompt.style.height=Math.min(prompt.scrollHeight,180)+"px";sendBtn.disabled=busy||!prompt.value.trim()});
prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
$("#collapseBtn").onclick=closeSidebar;backdrop.onclick=closeSidebar;$("#menuBtn").onclick=()=>sidebar.classList.contains("closed")?openSidebar():closeSidebar();document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSidebar()});
$("#shareBtn").onclick=()=>{if(navigator.share)navigator.share({title:"NexGPT",url:location.href}).catch(()=>{});else{navigator.clipboard?.writeText(location.href);toast("Link copied")}};
$("#webSearchBtn").onclick=()=>{webSearch=!webSearch;const b=$("#webSearchBtn");b.classList.toggle("active",webSearch);b.setAttribute("aria-pressed",String(webSearch));toast(webSearch?"Web search enabled for your next messages":"Web search turned off")};$("#attachBtn").onclick=()=>toast("File uploads will be enabled in a future update.");$("#toolsBtn").onclick=()=>toast("More tools are coming soon.");$("#modelPicker").onclick=()=>toast("NexGPT model selection is coming soon.");$("#upgradeBtn").onclick=()=>toast("More NexGPT features are coming soon.");$("#profileBtn").onclick=()=>toast("Personal workspace");$("#moreBtn").onclick=()=>toast("More options coming soon.");
document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");if(b.dataset.view!=="chat")toast(b.textContent.trim()+" is coming soon.");else newChat()});
renderHistory();sendBtn.disabled=true;
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
