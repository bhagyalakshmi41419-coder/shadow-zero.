/* NexGPT ambient particle field. Pauses when hidden and honours reduced motion. */
(() => {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  const start = () => {
    if (document.getElementById('nex-motion-canvas')) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'nex-motion-canvas';
    canvas.setAttribute('aria-hidden','true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d', {alpha:true});
    if (!ctx) { canvas.remove(); return; }
    let width=0,height=0,raf=0,particles=[],dpr=1;
    const pointer={x:-1000,y:-1000};
    const resize=()=>{
      dpr=Math.min(window.devicePixelRatio||1,1.5);
      width=window.innerWidth;height=window.innerHeight;
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      canvas.style.width=width+'px';canvas.style.height=height+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const count=Math.min(54,Math.max(18,Math.round(width*height/26000)));
      particles=Array.from({length:count},()=>({x:Math.random()*width,y:Math.random()*height,vx:(Math.random()-.5)*.22,vy:(Math.random()-.5)*.22,r:Math.random()*1.7+.6}));
    };
    const draw=()=>{
      if(document.hidden){raf=0;return;}
      ctx.clearRect(0,0,width,height);
      for(let i=0;i<particles.length;i++){
        const p=particles[i];p.x+=p.vx;p.y+=p.vy;
        if(p.x<-12)p.x=width+12;if(p.x>width+12)p.x=-12;
        if(p.y<-12)p.y=height+12;if(p.y>height+12)p.y=-12;
        const dx=p.x-pointer.x,dy=p.y-pointer.y,dist=Math.hypot(dx,dy);
        if(dist<115&&dist>0){p.x+=dx/dist*.10;p.y+=dy/dist*.10;}
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='rgba(59,130,246,.42)';ctx.fill();
        for(let j=i+1;j<particles.length;j++){
          const q=particles[j],d=Math.hypot(p.x-q.x,p.y-q.y);
          if(d<112){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle='rgba(96,165,250,'+((1-d/112)*.13)+')';ctx.lineWidth=.7;ctx.stroke();}
        }
      }
      raf=requestAnimationFrame(draw);
    };
    const resume=()=>{if(!document.hidden&&!raf)raf=requestAnimationFrame(draw);};
    const pause=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}};
    window.addEventListener('resize',resize,{passive:true});
    window.addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY;},{passive:true});
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
    resize();resume();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
