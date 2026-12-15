
(() => {
  'use strict';
  const $ = id => document.getElementById('slope-'+id), canvas=$('canvas'), ctx=canvas.getContext('2d');
  const KEY='games_slope_best', SEG=7, TAU=Math.PI*2;
  let phase='ready', raf=0, last=0, z=0, x=0, vx=0, speed=15, score=0, best=0, spin=0, seed=1, cause='', fall=0, fallTimer=0;
  let lift=0, vy=0, boost=0, jumpLock=false;
  const keys=new Set(), touches=new Map();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const isMobile=()=>window.matchMedia('(max-width: 640px)').matches;
  function hash(n){let a=Math.imul(n+seed,0x45d9f3b);a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296;}
  function center(s){return smooth((s-22)/42)*(2.2*Math.sin(s*.042)+1.4*Math.sin(s*.079));}
  function half(s){return 3.65-smooth((s-35)/430)*.82-.65*smooth((s-25)/35)*(.5+.5*Math.sin(s*.052+1));}
  function height(s){return -s*.12+smooth(s/25)*(1.55*Math.sin(s*.064)+.65*Math.sin(s*.15));}
  function obstacle(i){if(i<9||i%3!==0||hash(i)<.18)return null;const p=(i+.5)*SEG;return {z:p,x:center(p)+(hash(i+532)<.5?-1:1)*half(p)*.49,w:.57+hash(i+32)*.20,h:.95+hash(i+94)*.45};}
  function boostPad(i){if(i<8||i%4!==2||hash(i+180)<.40||obstacle(i))return null;const p=(i+.46)*SEG;return {z:p,x:center(p)+(hash(i+91)-.5)*half(p)*.38,w:.78+hash(i+11)*.28,l:1.7};}
  function ramp(i){if(i<10||i%5!==1||hash(i+360)<.46||obstacle(i)||boostPad(i))return null;const p=(i+.5)*SEG;return {z:p,x:center(p)+(hash(i+201)-.5)*half(p)*.34,w:.92+hash(i+37)*.18,h:.78+hash(i+65)*.18,l:1.9,power:8.8+hash(i+77)*1.2};}
  function hud(){ $('score').textContent=score; $('best').textContent=best; $('speed').textContent=Math.round(speed*3.6); }
  function clearInput(){keys.clear();touches.clear();document.querySelectorAll('[data-slope-dir],[data-slope-jump]').forEach(b=>b.classList.remove('held'));}
  function stop(){cancelAnimationFrame(raf);raf=0;last=0;clearInput();}
  function panel(title,desc,button){$('title').textContent=title;$('description').textContent=desc;$('start').textContent=button;$('overlay').classList.add('active');}
  function reset(){stop();phase='ready';z=x=vx=spin=score=fall=fallTimer=lift=vy=boost=0;jumpLock=false;speed=15;best=Number(gameRecordGet(KEY))||0;seed=1+Math.floor(Math.random()*1000000);hud();panel('Neon Slope','Használd a gyorsítókat és rámpákat, ugord át a piros akadályokat!','Indítás');resize();}
  function start(){stop();z=x=vx=spin=score=fall=fallTimer=lift=vy=boost=0;jumpLock=false;speed=15;best=Number(gameRecordGet(KEY))||0;seed=1+Math.floor(Math.random()*1000000);phase='playing';window.MandokiSetGamePause?.('slope',false);$('overlay').classList.remove('active');hud();raf=requestAnimationFrame(frame);}
  function pause(){if(phase!=='playing')return;stop();phase='paused';window.MandokiSetGamePause?.('slope',true);panel('Szünet','A játék megállt. Folytasd, amikor készen állsz.','Folytatás');}
  function resume(){if(phase!=='paused')return;phase='playing';window.MandokiSetGamePause?.('slope',false);$('overlay').classList.remove('active');raf=requestAnimationFrame(frame);}
  function end(why){if(phase!=='playing'&&phase!=='falling')return;stop();phase='ended';best=Math.max(best,Number(gameRecordGet(KEY))||0);const record=score>best;gameAccountResult(KEY,score);if(record){best=score;gameRecordSet(KEY,String(best));}hud();panel(record?'Új rekord!':'Játék vége!',`${why} Pontszámod: ${score}.`,'Új játék');draw();}
  function requestJump(power=9.4){if(phase!=='playing')return false;if(lift>.03||vy>.12)return false;vy=power;return true;}
  function tick(dt){
    if(phase==='falling'){fallTimer+=dt;fall+=dt*(2+fallTimer*22);if(fallTimer>.62)end(cause);return;}
    const steerRight=keys.has('right')||[...touches.values()].includes(1);
    const steerLeft=keys.has('left')||[...touches.values()].includes(-1);
    const wantsJump=keys.has('jump')||[...touches.values()].includes(2);
    if(wantsJump&&!jumpLock){requestJump(9.5);jumpLock=true;} else if(!wantsJump){jumpLock=false;}
    if(boost>0)boost=Math.max(0,boost-dt);
    const old=z;
    const baseSpeed=Math.min(43,15+z*.035);
    const boostFactor=boost>0?6.2*smooth(boost/.95):0;
    speed=baseSpeed+boostFactor;
    z+=speed*dt;
    spin+=speed*dt/.42;
    const dir=Number(steerRight)-Number(steerLeft);
    const target=dir*(5.8+speed*.105);
    vx+=(target-vx)*(1-Math.exp(-dt*26));
    x+=vx*dt;
    vy-=23*dt;
    lift=Math.max(0,lift+vy*dt);
    if(lift===0&&vy<0)vy=0;
    score=Math.min(10000000,Math.floor(z/4));
    if(Math.abs(x-center(z))>half(z)-.20){phase='falling';cause='Leestél a pályáról!';fall=0;fallTimer=0;clearInput();hud();return;}
    for(let i=Math.floor((old-1)/SEG);i<=Math.floor((z+1.5)/SEG);i++){
      const r=ramp(i);
      if(r&&old<=r.z+.75&&z>=r.z-.75&&Math.abs(x-r.x)<r.w+.38&&lift<.05){requestJump(r.power);boost=Math.max(boost,.38);}
      const b=boostPad(i);
      if(b&&old<=b.z+.55&&z>=b.z-.55&&Math.abs(x-b.x)<b.w+.34){boost=Math.max(boost,.95);}
      const o=obstacle(i);
      if(o&&old<=o.z+.85&&z>=o.z-.85&&Math.abs(x-o.x)<o.w+.40&&lift<o.h+.04){end('Nekiütköztél egy piros akadálynak!');return;}
    }
    hud();
  }
  function frame(now){if(activeGame!=='slope'||!['playing','falling'].includes(phase)){stop();return;}const dt=last?Math.min(.045,(now-last)/1000):0;last=now;tick(dt);draw();if(['playing','falling'].includes(phase))raf=requestAnimationFrame(frame);}
  function draw(){
    const W=canvas.width,H=canvas.height;if(!W||!H)return;
    const f=Math.min(W*.84,H*.88), horizon=H*.32, camX=x*.65+center(z)*.35, camY=height(z)+3.6;
    const project=(wx,wy,wz)=>{const d=Math.max(.15,wz-z+7);return [W/2+(wx-camX)*f/d,horizon+(camY-wy)*f/d];};
    function poly(points,fill,stroke,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function line(a,b,color,width){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    function P(xx,yy,zz){return project(xx,yy,zz);}
    let bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#090d1b');bg.addColorStop(.52,'#17213b');bg.addColorStop(1,'#0a0c15');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(W*.5,horizon,0,W*.5,horizon,W*.63);glow.addColorStop(0,'#6556c94a');glow.addColorStop(1,'#11112200');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    for(let i=0;i<65;i++){const sx=hash(i+7000)*W,sy=hash(i+9000)*horizon;ctx.fillStyle=i%4===0?'#abacff80':'#6378c34a';ctx.fillRect(sx,sy,i%4===0?2:1,1);}
    const edge=(s,side)=>project(center(s)+side*half(s),height(s),s);
    const first=Math.floor(z/SEG), far=first+30;
    function drawObstacle(o){const a=o.z-.55,b=o.z+.55,l=o.x-o.w,r=o.x+o.w,y=height(o.z),t=y+o.h;poly([P(l,t,a),P(r,t,a),P(r,t,b),P(l,t,b)],'#ef4444','#fecaca',1.2);poly([P(r,y,a),P(r,y,b),P(r,t,b),P(r,t,a)],'#991b1b','#f87171',1.1);poly([P(l,y,a),P(r,y,a),P(r,t,a),P(l,t,a)],'#b91c1c','#fecaca',1.3);line(P(l,y,a),P(r,t,a),'#ffe4e680',1);line(P(r,y,a),P(l,t,a),'#ffe4e680',1);}
    function drawBoost(b){const a=b.z-b.l*.5, c=b.z+b.l*.5, l=b.x-b.w, r=b.x+b.w, y=height(b.z)+.03;poly([P(l,y,a),P(r,y,a),P(r*.18+b.x*.82,y,c),P(b.x,y,c+.45),P(l*.18+b.x*.82,y,c)],'rgba(59,130,246,.42)','#93c5fd',1.2);line(P(l*.4+b.x*.6,y,a+.2),P(b.x,y,c-.05),'#dbeafe',1.1);line(P(r*.4+b.x*.6,y,a+.2),P(b.x,y,c-.05),'#dbeafe',1.1);}
    function drawRamp(rp){const a=rp.z-rp.l*.5,b=rp.z+rp.l*.5,l=rp.x-rp.w,r=rp.x+rp.w,y=height(rp.z)+.02,t=y+rp.h;poly([P(l,y,a),P(r,y,a),P(r,t,b),P(l,t,b)],'#4f46e5','#c4b5fd',1.2);poly([P(r,y,a),P(r,y,b),P(r,t,b)],'#312e81','#a78bfa',1.1);poly([P(l,y,a),P(r,y,a),P(r,t,b),P(l,t,b)],null,'#ddd6fe',1.1);line(P(rp.x,y+.08,a+.25),P(rp.x,y+rp.h*.85,b-.15),'#eef2ff',1.2);}
    for(let i=far;i>=first-1;i--){const a=Math.max(i*SEG,z-6.5),b=(i+1)*SEG;if(b<=a)continue;
      for(let j=3;j>=0;j--){const s=a+(b-a)*j/4,t=a+(b-a)*(j+1)/4;const L=edge(s,-1),R=edge(s,1),LT=edge(t,-1),RT=edge(t,1);
        const sl=project(center(s)-half(s),height(s)-.30,s),tl=project(center(t)-half(t),height(t)-.30,t),sr=project(center(s)+half(s),height(s)-.30,s),tr=project(center(t)+half(t),height(t)-.30,t);
        poly([L,LT,tl,sl],'#25254e','#5b55aa',.7);poly([R,RT,tr,sr],'#25254e','#5b55aa',.7);poly([L,R,RT,LT],i%2===0?'#151d33':'#19233c',null);
        const width=clamp(f/(t-z+7)*.035,.5,3.8);line(L,LT,'#5299f6',width);line(R,RT,'#a78bfa',width);
        for(const lane of [-.5,0,.5])line(project(center(s)+half(s)*lane,height(s)+.015,s),project(center(t)+half(t)*lane,height(t)+.015,t),lane===0?'#7771c98a':'#3b5f9766',.8);
        if(j===0)line(L,R,'#638ad875',1);
      }
      if(i%5===3&&a>z-1){const s=(i+.37)*SEG,t=s+.9;const p=(u,v)=>project(center(v)+u*half(v),height(v)+.02,v);poly([p(-.34,s),p(0,t),p(.34,s),p(.34,s+.34),p(0,t+.34),p(-.34,s+.34)],'#4c8ee455',null);}
      const bp=boostPad(i);if(bp&&bp.z>z-5.8)drawBoost(bp);
      const rp=ramp(i);if(rp&&rp.z>z-5.8)drawRamp(rp);
      const o=obstacle(i);if(o&&o.z>z-5.8)drawObstacle(o);
    }
    const b=project(x,height(z)+.52+lift-fall,z), r=f*.44/7, ground=project(x,height(z)+.05,z);
    if(!fall){ctx.fillStyle='rgba(4,9,22,.55)';ctx.beginPath();ctx.ellipse(ground[0],ground[1],r*1.15,r*.34,0,0,TAU);ctx.fill();}
    ctx.save();ctx.translate(...b);ctx.rotate(spin*.68+x*.18);ctx.shadowBlur=r*.82;ctx.shadowColor='#6ea8ff';
    const shell=ctx.createRadialGradient(-r*.28,-r*.34,r*.08,0,0,r);shell.addColorStop(0,'#ffffff');shell.addColorStop(.18,'#dbeafe');shell.addColorStop(.42,'#9ac5ff');shell.addColorStop(.72,'#4f46e5');shell.addColorStop(1,'#1e1b4b');
    ctx.fillStyle=shell;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(224,231,255,.92)';ctx.lineWidth=Math.max(1.2,r*.06);
    for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(0,0,r*.34,r*.98,i*Math.PI/4,0,TAU);ctx.stroke();}
    ctx.beginPath();ctx.arc(0,0,r*.62,0,TAU);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.72)';ctx.beginPath();ctx.arc(-r*.22,-r*.24,r*.16,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(219,234,254,.95)';ctx.beginPath();ctx.arc(0,0,r*.12,0,TAU);ctx.fill();
    ctx.restore();
  }
  function resize(){const rect=canvas.getBoundingClientRect();if(rect.width<2||rect.height<2)return;const dpr=Math.min(matchMedia('(pointer:coarse)').matches?1.2:2,window.devicePixelRatio||1);canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);draw();}
  $('start').onclick=()=>phase==='paused'?resume():start();$('restart').onclick=start;$('pause').onclick=()=>phase==='paused'?resume():pause();
  const keyMap={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'jump',w:'jump'};
  window.addEventListener('keydown',e=>{if(activeGame!=='slope'||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(e.target.tagName)&&e.code==='Space')return;const k=e.key.toLowerCase();if(keyMap[k]){e.preventDefault();if(phase==='playing')keys.add(keyMap[k]);}else if(e.code==='Space'&&!e.repeat){e.preventDefault();if(phase==='ready'||phase==='ended')start();else if(phase==='paused')resume();else pause();}else if(k==='p'&&!e.repeat){e.preventDefault();phase==='paused'?resume():pause();}});
  window.addEventListener('keyup',e=>{const mapped=keyMap[e.key.toLowerCase()];if(mapped)keys.delete(mapped);});
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  document.querySelectorAll('[data-slope-dir]').forEach(button=>{const dir=Number(button.dataset.slopeDir);button.addEventListener('pointerdown',e=>{if(phase!=='playing')return;e.preventDefault();button.setPointerCapture(e.pointerId);touches.set(e.pointerId,dir);button.classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{touches.delete(e.pointerId);button.classList.remove('held');});});
  document.querySelectorAll('[data-slope-jump]').forEach(button=>{button.addEventListener('pointerdown',e=>{if(phase!=='playing')return;e.preventDefault();button.setPointerCapture(e.pointerId);touches.set(e.pointerId,2);button.classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{touches.delete(e.pointerId);button.classList.remove('held');});});
  function touchSide(e){const r=canvas.getBoundingClientRect();const left=r.left+r.width*.34,right=r.left+r.width*.66;if(e.clientX<left)touches.set(e.pointerId,-1);else if(e.clientX>right)touches.set(e.pointerId,1);else touches.set(e.pointerId,2);}
  canvas.addEventListener('pointerdown',e=>{if(phase!=='playing'||e.pointerType==='mouse')return;e.preventDefault();canvas.setPointerCapture(e.pointerId);touchSide(e);});canvas.addEventListener('pointermove',e=>{if(touches.has(e.pointerId))touchSide(e);});for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>touches.delete(e.pointerId));
  window.initSlope=reset;window.stopSlope=stop;if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);
  reset();
})();
