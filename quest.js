/* NexGPT daily mission: lightweight, local-only progress. */
(() => {
  const root=document.getElementById('nexQuest');
  if(!root)return;
  const day=new Date().toISOString().slice(0,10);
  const key='nexgpt-quest-v1';
  let state={day,xp:0,done:false};
  try{state.xp=Number(localStorage.getItem('nexgpt-total-xp-v1')||0)||0;}catch(_){}
  try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&saved.day===day)state={...state,...saved,xp:state.xp};}catch(_){}
  const title=document.getElementById('questTitle');
  const desc=document.getElementById('questDescription');
  const progress=document.getElementById('questProgress');
  const status=document.getElementById('questStatus');
  const xp=document.getElementById('questXp');
  const level=document.getElementById('questLevel');
  const missions=[
    ['Explore a new NexGPT mode','Open a specialist workspace and discover one new tool.'],
    ['Ask a curious question','Ask NexGPT something you have always wanted to understand.'],
    ['Create something new','Try a writing, coding, research or creative workspace.'],
    ['Learn one new concept','Use the AI Coach or Study mode to explore a topic.']
  ];
  const mission=missions[Math.floor(Date.now()/86400000)%missions.length];
  title.textContent=mission[0];desc.textContent=mission[1];
  function render(){
    const pct=state.done?100:0;
    progress.style.width=pct+'%';
    status.textContent=state.done?'Mission complete — great exploring!':'0 / 1 mission completed';
    xp.textContent=state.done?'+25 XP':'＋25';
    level.textContent='LEVEL '+(1+Math.floor(state.xp/100));
    root.classList.toggle('quest-done',state.done);
  }
  function save(){try{localStorage.setItem(key,JSON.stringify({day:state.day,done:state.done}));localStorage.setItem('nexgpt-total-xp-v1',String(state.xp));}catch(_){}}
  function complete(){
    if(state.done)return;
    state.done=true;state.xp+=25;save();render();
    const toast=document.createElement('div');
    toast.className='quest-toast';toast.setAttribute('role','status');
    toast.innerHTML='<span aria-hidden="true">✦</span><span><b>Mission complete!</b><small>+25 XP added on this device</small></span>';
    document.body.appendChild(toast);
    window.setTimeout(()=>toast.classList.add('show'),20);
    window.setTimeout(()=>toast.remove(),3600);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.mode-nav a,.special-workspaces a,.classroom-launch,.hub-grid a'))complete();
  });
  const prompt=document.getElementById('prompt');
  const send=document.getElementById('sendBtn');
  if(send)send.addEventListener('click',()=>{if(prompt&&prompt.value.trim())complete();});
  if(prompt)prompt.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&prompt.value.trim())complete();});
  render();
})();