/* Neon Jump — endless vertical arcade platformer. World y grows upward. */
(() => {
  'use strict';
  const $ = id => document.getElementById('nj-'+id), canvas=$('canvas'), ctx=canvas.getContext('2d');
  const W=400,H=600,G=1500,JUMP=650,BOOST=940,MAX_VX=285,ACCEL=2350,R=12,KEY='games_neonjump_best';
  const colors={normal:'#5be5a1',fragile:'#fbbf55',danger:'#ff527c',boost:'#52d9ff'};
  const rand=(a,b)=>a+Math.random()*(b-a), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  let phase='ready',raf=0,last=0,acc=0,player,platforms=[],top=0,routeX=W/2,peak=0,camera=-75,best=0,score=0,depth=0,particles=[],held=new Set(),pointers=new Map(),flash=0;
  const difficulty=y=>clamp(y/2200,0,1);
  function add(x,y,w,type,route=false){const p={x,y,w,type,route,used:false};platforms.push(p);return p;}
  function generate(){
    while(top<camera+H+370){
      const d=difficulty(top);const gap=rand(89+d*17,116+d*13);top+=gap;depth++;
      const w=rand(61-d*23,82-d*28);
      // Prefer a distinct horizontal lane, without exceeding normal jump reach.
      const minShift=76+d*14,maxShift=108+d*8,lo=w/2+8,hi=W-w/2-8;
      const choices=[];
      for(const sign of [-1,1]){
        const a=Math.max(lo,Math.min(routeX+sign*minShift,routeX+sign*maxShift));
        const b=Math.min(hi,Math.max(routeX+sign*minShift,routeX+sign*maxShift));
        if(a<=b)choices.push([a,b]);
      }
      const lane=choices[Math.floor(Math.random()*choices.length)];
      const x=lane?rand(...lane):clamp(routeX+(routeX<W/2?minShift:-minShift),lo,hi);
      const roll=Math.random(),type=depth<3?'normal':roll<.07?'boost':roll<.49+d*.20?'fragile':'normal';
      add(x,top,w,type,true);routeX=x;
      // Independent side routes and traps. The main route never contains a lethal platform.
      if(Math.random()<.74-d*.16){
        const sw=rand(46,70),minDist=(w+sw)/2+22;let sx=rand(sw/2+8,W-sw/2-8);
        const below=platforms.filter(p=>p.y<top&&top-p.y<145);
        for(let i=0;i<8;i++){const candidate=rand(sw/2+8,W-sw/2-8);if(Math.abs(candidate-x)>=minDist&&below.every(p=>Math.abs(candidate-p.x)>=(sw+p.w)/2+8)){sx=candidate;break;}}
        if(Math.abs(sx-x)<minDist){const choices=[x-minDist,x+minDist].filter(v=>v>=sw/2+8&&v<=W-sw/2-8);sx=choices.length?choices[Math.floor(Math.random()*choices.length)]:-100;}
        if(sx>=0){const r=Math.random();add(sx,top,sw,r<.32+d*.24?'danger':r<.61+d*.13?'fragile':r<.87?'normal':'boost');}
      }
    }
  }
  function hud(){ $('score').textContent=String(score);$('best').textContent=String(best);$('level').textContent=String(1+Math.floor(peak/650)); }
  function clear(){held.clear();pointers.clear();document.querySelectorAll('[data-nj-dir]').forEach(b=>b.classList.remove('held'));}
  function stop(){cancelAnimationFrame(raf);raf=0;last=acc=0;clear();}
  function overlay(title,desc,button){$('title').textContent=title;$('description').textContent=desc;$('start').textContent=button;$('overlay').classList.add('active');window.MandokiSetGamePause?.('neonjump',phase==='paused');$('pause').disabled=!['playing','paused'].includes(phase);}
  function setup(){stop();platforms=[];particles=[];top=depth=peak=score=flash=0;camera=-75;routeX=W/2;player={x:W/2,y:R+3,vx:0,vy:JUMP};best=Number(gameRecordGet(KEY))||0;add(W/2,0,126,'normal',true);generate();hud();}
  function init(){setup();phase='ready';overlay('Neon Jump','Ugrálj egyre magasabbra! A zöld tartós, a sárga egyszer használható, a kék (+) szuperugrást ad, csak a piros tüskés veszélyes.','Indítás');draw();}
  function start(){if(window.MandokiSaves?.begin('neonjump')===false)return;setup();phase='playing';$('overlay').classList.remove('active');window.MandokiSetGamePause?.('neonjump',false);$('pause').disabled=false;raf=requestAnimationFrame(frame);}
  function pause(){if(phase==='playing'){stop();phase='paused';overlay('Szünet','A játék folytatható.','Folytatás');window.MandokiSaves?.flushActive();}else if(phase==='paused'){phase='playing';$('overlay').classList.remove('active');window.MandokiSetGamePause?.('neonjump',false);$('pause').disabled=false;last=acc=0;raf=requestAnimationFrame(frame);}}
  function end(reason){if(phase!=='playing')return;stop();phase='ended';best=Math.max(best,Number(gameRecordGet(KEY))||0);const record=score>best;gameAccountResult(KEY,score,false,true);if(record){best=score;gameRecordSet(KEY,best);}hud();overlay(record?'Új rekord!':'Játék vége!',`${reason} Pontszámod: ${score}.`,'Új játék');draw();}
  function burst(p){for(let i=0;i<12;i++)particles.push({x:player.x,y:p.y,vx:rand(-115,115),vy:rand(20,170),life:rand(.22,.47),color:colors[p.type]});}
  function direction(){return Number(held.has('right')||[...pointers.values()].includes(1))-Number(held.has('left')||[...pointers.values()].includes(-1));}
  function step(dt){
    const dir=direction(),target=dir*MAX_VX;player.vx+=clamp(target-player.vx,-ACCEL*dt,ACCEL*dt);player.x+=player.vx*dt;
    if(player.x<R||player.x>W-R){player.x=clamp(player.x,R,W-R);player.vx=0;}
    const prevFoot=player.y-R;player.vy-=G*dt;player.y+=player.vy*dt;
    if(player.vy<0){const nextFoot=player.y-R;const hits=platforms.filter(p=>!p.used&&prevFoot>=p.y&&nextFoot<=p.y&&Math.abs(player.x-p.x)<p.w/2+R*.68).sort((a,b)=>b.y-a.y);
      if(hits.length){const p=hits[0];player.y=p.y+R;burst(p);if(p.type==='danger'){end('Piros platformra érkeztél!');return;}player.vy=p.type==='boost'?BOOST:JUMP;if(p.type==='fragile')p.used=true;if(p.type==='boost')flash=.36;}
    }
    peak=Math.max(peak,player.y-R);score=Math.max(0,Math.floor(peak/5));camera=Math.max(camera,player.y-H*.60);generate();platforms=platforms.filter(p=>p.y>camera-100);
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=500*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);flash=Math.max(0,flash-dt);
    if(player.y+R<camera-12){end('Leestél a pályáról!');return;}
  }
  const sy=y=>H-(y-camera);
  function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function draw(){
    const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#101d37');bg.addColorStop(.55,'#111528');bg.addColorStop(1,'#211331');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#4b78b21d';ctx.lineWidth=1;for(let x=0;x<=W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}for(let y=-(camera%40+40)%40;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    ctx.font='bold 11px system-ui';ctx.textAlign='right';for(let y=Math.max(0,Math.ceil(camera/250)*250);y<camera+H;y+=250){ctx.fillStyle='#8495b755';ctx.fillText(Math.floor(y/5)+' pont',W-10,sy(y)-8);ctx.strokeStyle='#7289b136';ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(0,sy(y));ctx.lineTo(W,sy(y));ctx.stroke();ctx.setLineDash([]);}
    for(const p of platforms){if(p.used)continue;const y=sy(p.y),x=p.x-p.w/2,c=colors[p.type];if(y<-18||y>H+18)continue;ctx.shadowColor=c;ctx.shadowBlur=12;rounded(x,y,p.w,10,4);ctx.fillStyle=c;ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#071326cc';rounded(x+3,y+3,p.w-6,4,2);ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle=c;ctx.fillStyle=c;
      if(p.type==='danger'){for(let i=6;i<p.w-5;i+=12){ctx.beginPath();ctx.moveTo(x+i-4,y);ctx.lineTo(x+i,y-8);ctx.lineTo(x+i+4,y);ctx.fill();}}
      if(p.type==='fragile'){for(let i=12;i<p.w-5;i+=16){ctx.beginPath();ctx.moveTo(x+i,y+1);ctx.lineTo(x+i-3,y+5);ctx.lineTo(x+i+2,y+9);ctx.stroke();}}
      if(p.type==='boost'){
        // A safe, smooth boost pad: a rounded capsule with a white plus, no spike-like geometry.
        ctx.shadowColor=c;ctx.shadowBlur=15;rounded(x,y,p.w,10,5);ctx.fillStyle=c;ctx.fill();ctx.shadowBlur=0;
        rounded(p.x-10,y-2,20,14,7);ctx.fillStyle='#14659a';ctx.fill();
        ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-3,y+5);ctx.lineTo(p.x+3,y+5);ctx.moveTo(p.x,y+2);ctx.lineTo(p.x,y+8);ctx.stroke();ctx.lineCap='butt';
      }
    }
    for(const p of particles){ctx.globalAlpha=clamp(p.life*3,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,sy(p.y),3,3);}ctx.globalAlpha=1;
    if(player){const y=sy(player.y),c=flash?'#58eaff':'#b293ff';ctx.shadowColor=c;ctx.shadowBlur=18;rounded(player.x-R,y-R,2*R,2*R,7);ctx.fillStyle=c;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#e6e9ff';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#141b36';ctx.fillRect(player.x-5,y-3,3,4);ctx.fillRect(player.x+3,y-3,3,4);}
  }
  function frame(t){if(phase!=='playing')return;const dt=last?Math.min(.075,(t-last)/1000):0;last=t;acc+=dt;while(acc>=1/120&&phase==='playing'){step(1/120);acc-=1/120;}if(phase!=='playing')return;hud();draw();raf=requestAnimationFrame(frame);}
  const keydir=e=>['ArrowLeft','a','A'].includes(e.key)?'left':['ArrowRight','d','D'].includes(e.key)?'right':null;
  window.addEventListener('keydown',e=>{if(activeGame!=='neonjump'||document.querySelector('dialog[open]'))return;const d=keydir(e);if(d){e.preventDefault();if(phase==='playing')held.add(d);}else if((e.code==='Space'||e.key.toLowerCase()==='p')&&!e.repeat&&!['BUTTON','INPUT','TEXTAREA'].includes(e.target?.tagName)){e.preventDefault();if(phase==='ready'||phase==='ended')start();else pause();}});
  window.addEventListener('keyup',e=>{const d=keydir(e);if(d)held.delete(d);});window.addEventListener('blur',()=>{if(activeGame==='neonjump'&&phase==='playing')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeGame==='neonjump'&&phase==='playing')pause();});
  for(const b of document.querySelectorAll('[data-nj-dir]')){const dir=Number(b.dataset.njDir);b.addEventListener('pointerdown',e=>{if(phase!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,dir);b.classList.add('held');});for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{pointers.delete(e.pointerId);b.classList.remove('held');});}
  // Touching or dragging on either half of the playfield steers the jumper.
  const touchSteer=e=>{const rect=canvas.getBoundingClientRect();pointers.set(e.pointerId,e.clientX<rect.left+rect.width/2?-1:1);};
  canvas.addEventListener('pointerdown',e=>{if(phase!=='playing'||e.pointerType==='mouse')return;e.preventDefault();canvas.setPointerCapture(e.pointerId);touchSteer(e);});canvas.addEventListener('pointermove',e=>{if(pointers.has(e.pointerId))touchSteer(e);});for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>pointers.delete(e.pointerId));
  $('start').onclick=()=>phase==='paused'?pause():start();$('restart').onclick=start;$('pause').onclick=pause;
  window.initNeonJump=init;window.stopNeonJump=()=>{stop();phase='ready';};
window.MandokiSaves?.register('neonjump',{get:()=>['playing','paused'].includes(phase)?{player,platforms,top,routeX,peak,camera,score,depth}:null,restore:x=>{if(!x.player||!Array.isArray(x.platforms))throw Error('Érvénytelen pálya');stop();({player,platforms,top,routeX,peak,camera,score,depth}=x);particles=[];flash=0;phase='paused';hud();draw();overlay('Mentett játék','Folytasd a mentett pályát.','Folytatás');}});
})();
