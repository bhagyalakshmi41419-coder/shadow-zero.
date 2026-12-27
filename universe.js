(()=> {
 const form=document.getElementById("worldForm"),input=document.getElementById("worldTopic");
 const panel=document.getElementById("worldConsole"),title=document.getElementById("consoleTitle"),description=document.getElementById("consoleDescription"),path=document.getElementById("discoveryPath"),progress=document.getElementById("worldProgress"),enter=document.getElementById("enterWorld");
 if(!form||!input||!panel)return;
 const worlds={
  "world-learn":{name:"Learning World",desc:"Turn a big subject into small discoveries. Build understanding one idea at a time.",href:"/classroom.html",steps:[["Start with the big picture","Get a simple overview and discover the key ideas."],["Explore an example","Connect the idea to a real-world example."],["Test your understanding","Answer a short question and explain your reasoning."]]},
  "world-create":{name:"Creation World",desc:"Turn imagination into something you can share, refine and improve.",href:"/creative.html",steps:[["Find an idea","Explore possibilities and choose a direction."],["Make a first draft","Create a poem, story, concept or design brief."],["Refine your creation","Improve clarity, originality and presentation."]]},
  "world-code":{name:"Coding World",desc:"Explore how software works, then turn your ideas into projects.",href:"/coding.html",steps:[["Understand the problem","Describe what your program should do."],["Build the logic","Break the task into clear steps and code."],["Test and improve","Check edge cases and refine your solution."]]},
  "world-research":{name:"Research World",desc:"Follow questions, connect evidence and build a clearer picture.",href:"/research.html",steps:[["Frame a question","Turn curiosity into a focused research question."],["Gather evidence","Compare trustworthy information and perspectives."],["Connect the findings","Summarise what the evidence supports."]]},
  "world-sports":{name:"Sports World",desc:"Explore sports knowledge, tactics, rules and performance analysis.",href:"/sports.html",steps:[["Choose a game","Set the sport, team or skill you want to understand."],["Study the strategy","Explore tactics, roles and decision-making."],["Review the play","Analyse a scenario and what could happen next."]]},
  "world-debate":{name:"Debate World",desc:"Examine a question from multiple sides and build reasoned arguments.",href:"/debate.html",steps:[["Set the motion","Define the question and what is being debated."],["Explore both sides","Find strong arguments and counterarguments."],["Build your case","Organise evidence into a clear position."]]},
  "world-math":{name:"Mathematics World",desc:"Move from a concept to a worked example and independent practice.",href:"/math.html",steps:[["Discover the concept","Understand the rule and why it works."],["Follow a worked example","See each step and the reasoning behind it."],["Try a challenge","Apply the idea to a new problem."]]},
  "world-papers":{name:"Paper Lab",desc:"Turn dense documents into structured, understandable insights.",href:"/paper-analysis.html",steps:[["Identify the purpose","Find the main question and document structure."],["Inspect key details","Separate claims, evidence and important terms."],["Summarise the meaning","Create a concise, balanced explanation."]]}
 };
 let active=null,selected=0;
 let state={};try{state=JSON.parse(localStorage.getItem("nexgpt-infinity-progress-v1")||"{}")||{}}catch(_){}
 const save=()=>{try{localStorage.setItem("nexgpt-infinity-progress-v1",JSON.stringify(state))}catch(_){}};
 function openWorld(key,custom){
  active=custom||worlds[key];if(!active)return;selected=0;
  document.querySelectorAll(".world").forEach(n=>{const on=n.classList.contains(key);n.setAttribute("aria-current",on?"true":"false")});
  title.textContent=active.name;description.textContent=active.desc;
  render();panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"nearest"});
 }
 function render(){
  const done=state[active.name]||[];
  path.replaceChildren();
  active.steps.forEach((step,i)=>{
   const b=document.createElement("button");b.type="button";b.className="discovery-step"+(done.includes(i)?" done":"");b.setAttribute("aria-pressed",String(selected===i));
   const num=document.createElement("span");num.className="step-number";num.textContent="DISCOVERY "+String(i+1).padStart(2,"0");
   const strong=document.createElement("strong");strong.textContent=step[0];
   const small=document.createElement("small");small.textContent=step[1];
   b.append(num,strong,small);b.addEventListener("click",()=>{selected=i;render()});path.append(b);
  });
  progress.textContent=done.length+" of "+active.steps.length+" discoveries completed";
  enter.textContent=done.includes(selected)?"Explore this step again ↗":"Start this discovery ↗";
 }
 document.querySelectorAll(".world").forEach(node=>{
  node.addEventListener("click",e=>{e.preventDefault();const key=[...node.classList].find(c=>worlds[c]);openWorld(key)});
  node.addEventListener("keydown",e=>{if(e.key===" "){e.preventDefault();node.click()}});
 });
 document.getElementById("closeWorld").addEventListener("click",()=>{panel.hidden=true;document.querySelectorAll(".world").forEach(n=>n.removeAttribute("aria-current"))});
 enter.addEventListener("click",()=>{
  if(!active)return;const step=active.steps[selected];const done=state[active.name]||[];
  if(!done.includes(selected)){done.push(selected);state[active.name]=done;save();render()}
  const ask="I am exploring "+active.name+". Help me with this discovery: "+step[0]+". "+step[1]+" Explain interactively in clear steps, give an example, then ask me one question to check my understanding.";
  window.location.href="/?ask="+encodeURIComponent(ask);
 });
 form.addEventListener("submit",e=>{
  e.preventDefault();const topic=input.value.trim();if(!topic)return;
  const custom={name:topic.slice(0,48),desc:"Your custom world is ready. Explore this topic through three connected discoveries.",href:"/",steps:[["Map the topic","Get an overview, identify the main ideas and see how they connect."],["Go deeper","Explore an important part with examples and explanations."],["Apply what you learned","Use your new understanding to solve a problem or create something."]]};
  openWorld("",custom);panel.scrollIntoView({behavior:"smooth",block:"center"});
 });
 document.querySelectorAll(".world").forEach((node,i)=>{node.style.animationDelay=(i*.12)+"s";node.classList.add("motion-reveal")});
})();