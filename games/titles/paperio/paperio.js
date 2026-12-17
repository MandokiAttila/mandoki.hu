
(() => {
  'use strict';
  const $=s=>document.getElementById('pio-'+s), canvas=$('canvas'), ctx=canvas.getContext('2d');
  const KEY='games_paperio_best', N=84, TOTAL=N*N, DIR=[[1,0],[0,1],[-1,0],[0,-1]], STEP=.115;
  const COLORS=['#60a5fa','#a78bfa','#2dd4bf','#f59e0b','#f472b6','#818cf8','#fb7185','#34d399','#e879f9','#facc15','#38bdf8','#fb923c'];
  const DEFAULT_NAMES=['N. Alex','K. Krisz','Törpe S.','Petik','Andus','Daddy','Mommy','MÁNDOKI','BandiBS','Atlas','Pulse'];
  let owner=new Int16Array(TOTAL), trail=new Int16Array(TOTAL), agents=[], player, phase='ready', raf=0,last=0,acc=0,peak=0,best=0,camX=N/2,camY=N/2,clock=0,gesture=null;
  const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const idx=(x,y)=>y*N+x, inside=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
  const pct=n=>(n/100).toFixed(2).replace('.',',')+'%', score=a=>Math.round(a.area*10000/TOTAL);
  function recount(){for(const a of agents)a.area=0;for(const id of owner)if(id&&agents[id-1])agents[id-1].area++;if(player?.alive)peak=Math.max(peak,score(player));}
  function spawn(a,initial=false){const size=a===player?2:initial?rand(1,4):2;let x,y,found=false;
    for(let i=0;i<180;i++){x=rand(size+2,N-size-3);y=rand(size+2,N-size-3);if(a===player){x=Math.floor(N/2);y=Math.floor(N/2);}
      found=true;for(let yy=y-size-1;yy<=y+size+1&&found;yy++)for(let xx=x-size-1;xx<=x+size+1;xx++)if(owner[idx(xx,yy)]||trail[idx(xx,yy)]){found=false;break;}
      if(found&&agents.every(b=>b===a||!b.alive||Math.hypot(x-b.x,y-b.y)>size+6))break;found=false;
    }
    if(!found)return false;Object.assign(a,{x,y,px:x,py:y,d:rand(0,3),next:null,alive:true,path:[],plan:[],respawn:0});for(let yy=y-size;yy<=y+size;yy++)for(let xx=x-size;xx<=x+size;xx++)owner[idx(xx,yy)]=a.id;return true;
  }
  function build(){const names=window.MandokiGames?.botNames('paperio',DEFAULT_NAMES)||DEFAULT_NAMES;stop();owner.fill(0);trail.fill(0);clock=peak=0;best=Number(gameRecordGet(KEY))||0;agents=Array.from({length:12},(_,i)=>({id:i+1,name:i?names[(i-1)%names.length]:'Te',color:COLORS[i],skill:i? .38+Math.random()*.61:1,alive:false,area:0,respawn:1,path:[],plan:[]}));player=agents[0];spawn(player,true);for(const a of agents.slice(1))spawn(a,true);recount();camX=player.x;camY=player.y;hud();}
  function capture(a){if(!a.path.length)return;for(const p of a.path){if(trail[p]===a.id){owner[p]=a.id;trail[p]=0;}}a.path=[];
    const seen=new Uint8Array(TOTAL), q=new Int32Array(TOTAL);let head=0,tail=0;function add(p){if(!seen[p]&&owner[p]!==a.id){seen[p]=1;q[tail++]=p;}}
    for(let i=0;i<N;i++){add(i);add((N-1)*N+i);add(i*N);add(i*N+N-1);}
    while(head<tail){const p=q[head++],x=p%N,y=Math.floor(p/N);if(x>0)add(p-1);if(x<N-1)add(p+1);if(y>0)add(p-N);if(y<N-1)add(p+N);}
    for(let p=0;p<TOTAL;p++)if(!seen[p])owner[p]=a.id;
  }
  // Only a surviving cutter inherits a defeated rival's already owned tiles.
  function eliminate(a,winner=null){if(!a.alive)return;a.alive=false;a.respawn=1.5+Math.random()*2;for(let i=0;i<TOTAL;i++){if(owner[i]===a.id)owner[i]=winner?winner.id:0;if(trail[i]===a.id)trail[i]=0;}a.path=[];a.plan=[];}
  const md=(x,y,b)=>Math.abs(x-b.x)+Math.abs(y-b.y);
  function safe(a,d){const [dx,dy]=DIR[d],x=a.x+dx,y=a.y+dy;return inside(x,y)&&trail[idx(x,y)]!==a.id;}
  function dangerAt(a,x,y){let v=Infinity;for(const b of agents){if(b!==a&&b.alive)v=Math.min(v,md(x,y,b));}return v;}
  // Bounded BFS finds real traversable routes rather than steering blindly.
  function route(a,goal,limit=24,avoidHeads=false){
    const start=idx(a.x,a.y), seen=new Uint8Array(TOTAL), first=new Int8Array(TOTAL), depth=new Uint8Array(TOTAL), q=[start];seen[start]=1;first[start]=-1;
    for(let j=0;j<q.length&&j<2400;j++){const pos=q[j],x=pos%N,y=Math.floor(pos/N);if(depth[pos]>=limit)continue;
      for(let d=0;d<4;d++){if(pos===start&&d===(a.d+2)%4)continue;const nx=x+DIR[d][0],ny=y+DIR[d][1];if(!inside(nx,ny))continue;const k=idx(nx,ny);if(seen[k]||trail[k]===a.id)continue;
        if(avoidHeads&&depth[pos]<2&&dangerAt(a,nx,ny)<=1)continue;
        seen[k]=1;first[k]=pos===start?d:first[pos];depth[k]=depth[pos]+1;
        if(goal(k,depth[k]))return {d:first[k],dist:depth[k],p:k};q.push(k);
      }
    }return null;
  }
  function routeHome(a){return route(a,k=>owner[k]===a.id,55,true)||route(a,k=>owner[k]===a.id,65);}
  function trailDanger(a){let risk=Infinity;for(const k of a.path){const x=k%N,y=Math.floor(k/N);risk=Math.min(risk,dangerAt(a,x,y));if(risk<=1)break;}return risk;}
  function planLoop(a){let bestPlan=[],quality=-Infinity;const skill=a.skill;
    for(let t=0;t<24+Math.floor(skill*24);t++){
      const d=rand(0,3),side=(d+(Math.random()<.5?1:3))%4;if(d===(a.d+2)%4)continue;
      const w=rand(3,Math.round(6+8*skill)),h=rand(3,Math.round(5+7*skill));
      const plan=[...Array(w).fill(d),...Array(h).fill(side),...Array(w).fill((d+2)%4),...Array(h).fill((side+2)%4)];
      let x=a.x,y=a.y,out=0,enemy=0,ok=true,exposed=false,closest=Infinity;const visited=new Set(),accepted=[];
      for(const v of plan){x+=DIR[v][0];y+=DIR[v][1];if(!inside(x,y)){ok=false;break;}const k=idx(x,y);if(trail[k]===a.id||visited.has(k)&&owner[k]!==a.id){ok=false;break;}accepted.push(v);
        if(owner[k]!==a.id){exposed=true;visited.add(k);out++;if(owner[k])enemy++;closest=Math.min(closest,dangerAt(a,x,y));}
        else if(exposed)break;
      }
      if(!ok||!out||owner[idx(x,y)]!==a.id)continue;
      const area=w*h, danger=Math.max(0,Math.min(accepted.length,16)-closest);
      const q=out+Math.min(area,out*out*.18)*.22+enemy*.55-danger*(.65+skill*1.4)-accepted.length*.15+Math.random()*7*(1-skill);
      if(q>quality){quality=q;bestPlan=accepted;}
    }return bestPlan;}
  function botDirection(a){const outside=owner[idx(a.x,a.y)]!==a.id, skill=a.skill;
    const options=[a.d,(a.d+1)%4,(a.d+3)%4].filter(d=>safe(a,d));if(!options.length)return a.d;
    const home=outside?routeHome(a):null;
    const threat=outside?trailDanger(a):Infinity;
    if(outside&&home&&(threat<=Math.max(3,home.dist+1+skill*3)||a.path.length>12+skill*13)) {a.plan=[];return home.d;}
    // Opportunistic cuts: evaluate enemy trails, including those of other bots.
    if(skill>.45&&(!outside||threat>6)&&agents.some(b=>b!==a&&b.alive&&b.path.length)){
      const attack=route(a,(k,d)=>{const id=trail[k];if(!id||id===a.id)return false;const victim=agents[id-1];if(!victim?.alive)return false;
        const x=k%N,y=Math.floor(k/N);return d<=2||md(x,y,victim)>d*.6||victim.path.length>d+2;
      },Math.floor(4+skill*9),true);
      if(attack&&(!outside||attack.dist<=Math.min(threat-2,(home?.dist??3)+3))){a.plan=[];return attack.d;}
    }
    if(!outside&&!a.plan.length)a.plan=planLoop(a);
    if(a.plan.length){const d=a.plan.shift();if(options.includes(d)){const x=a.x+DIR[d][0],y=a.y+DIR[d][1];if(dangerAt(a,x,y)>1||skill<.55)return d;}a.plan=[];}
    if(outside&&home)return home.d;
    let bestDir=options[0],quality=-Infinity;for(const d of options){const x=a.x+DIR[d][0],y=a.y+DIR[d][1],k=idx(x,y);let q=Math.min(12,dangerAt(a,x,y))*1.5+(owner[k]===a.id?5:1)+(trail[k]&&trail[k]!==a.id?12:0)+Math.random()*4*(1-skill);if(q>quality){quality=q;bestDir=d;}}return bestDir;
  }
  function hud(){if(!player)return;const ranking=agents.filter(a=>a.alive).sort((a,b)=>b.area-a.area);$('score').textContent=pct(score(player));$('best').textContent=pct(Math.max(best,peak));$('rank').textContent=player.alive?`${ranking.indexOf(player)+1}/${ranking.length}`:'–';const root=$('leaders');root.replaceChildren();for(const a of ranking.slice(0,5)){const li=document.createElement('li');li.textContent=`${a.name} · ${pct(score(a))}`;li.style.color=a.color;root.append(li);}}
  function finish(win,reason){if(phase!=='playing')return;stop();phase='ended';best=Math.max(best,Number(gameRecordGet(KEY))||0);const record=peak>best;gameAccountResult(KEY,peak,win);if(record){best=peak;gameRecordSet(KEY,String(best));}hud();panel(win?'Arénagyőzelem!':record?'Új rekord!':'Játék vége!',`${reason} Legnagyobb területed: ${pct(peak)}.`,'Új játék');draw();}
  function step(){clock+=STEP;for(const a of agents)if(!a.alive&&a!==player){a.respawn-=STEP;if(a.respawn<=0)spawn(a);}
    const moves=[],dead=new Set(), cutters=new Map();for(const a of agents){if(!a.alive)continue;let d=a===player?(a.next??a.d):botDirection(a);if(d===(a.d+2)%4)d=a.d;a.next=null;a.d=d;const x=a.x+DIR[d][0],y=a.y+DIR[d][1];if(!inside(x,y)){dead.add(a);continue;}const p=idx(x,y),hit=trail[p];if(hit===a.id)dead.add(a);else if(hit){const victim=agents[hit-1];dead.add(victim);if(!cutters.has(victim))cutters.set(victim,[]);cutters.get(victim).push(a);}moves.push({a,x,y,p});}
    for(let i=0;i<moves.length;i++)for(let j=i+1;j<moves.length;j++){const m=moves[i],n=moves[j];if(m.p===n.p||(m.x===n.a.x&&m.y===n.a.y&&n.x===m.a.x&&n.y===m.a.y)){dead.add(m.a);dead.add(n.a);}}
    for(const a of dead){const winner=(cutters.get(a)||[]).filter(b=>b.alive&&!dead.has(b)).sort((x,y)=>x.id-y.id)[0]||null;eliminate(a,winner);}
    if(!player.alive){recount();finish(false,'Elvágták a nyomvonalad, vagy ütköztél!');return;}
    for(const m of moves){const a=m.a;if(!a.alive)continue;a.px=a.x;a.py=a.y;a.x=m.x;a.y=m.y;if(owner[m.p]===a.id){capture(a);}else{trail[m.p]=a.id;a.path.push(m.p);}}
    recount();hud();if(score(player)>=7500)finish(true,'Elfoglaltad az aréna legalább 75%-át!');
  }
  function panel(t,d,b){$('title').textContent=t;$('description').textContent=d;$('start').textContent=b;$('overlay').classList.add('active');}
  function stop(){cancelAnimationFrame(raf);raf=last=acc=0;gesture=null;}
  function reset(){build();phase='ready';panel('Paper.io','Hódíts meg új területeket! Vágd el egy ellenfél nyomvonalát, és megszerzed az összes területét, ha túléled a támadást.','Indítás');resize();}
  function start(){build();phase='playing';window.MandokiSetGamePause?.('paperio',false);$('overlay').classList.remove('active');raf=requestAnimationFrame(frame);}
  function pause(){if(phase!=='playing')return;stop();phase='paused';window.MandokiSetGamePause?.('paperio',true);panel('Szünet','A játék megállt.','Folytatás');}
  function resume(){if(phase!=='paused')return;phase='playing';window.MandokiSetGamePause?.('paperio',false);$('overlay').classList.remove('active');raf=requestAnimationFrame(frame);}
  function frame(t){if(phase!=='playing'||activeGame!=='paperio'){stop();return;}acc+=last?Math.min(.25,(t-last)/1000):0;last=t;while(acc>=STEP&&phase==='playing'){acc-=STEP;step();}draw();if(phase==='playing')raf=requestAnimationFrame(frame);}
  function draw(){const w=canvas.width,h=canvas.height;if(!w||!h||!player)return;const s=Math.min(w,h)/29, alpha=phase==='playing'?clamp(acc/STEP,0,1):1, px=player.px+(player.x-player.px)*alpha,py=player.py+(player.y-player.py)*alpha;camX=px;camY=py;const ox=w/2-(camX+.5)*s,oy=h/2-(camY+.5)*s;ctx.fillStyle='#080d1b';ctx.fillRect(0,0,w,h);const x0=Math.max(0,Math.floor(-ox/s)),y0=Math.max(0,Math.floor(-oy/s)),x1=Math.min(N-1,Math.ceil((w-ox)/s)),y1=Math.min(N-1,Math.ceil((h-oy)/s));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=idx(x,y),xx=ox+x*s,yy=oy+y*s,id=owner[i],tr=trail[i];ctx.fillStyle=id?agents[id-1].color+ '70':(x+y)%2?'#111a30':'#131e35';ctx.fillRect(xx,yy,s+.5,s+.5);if(tr){ctx.fillStyle=agents[tr-1].color;ctx.fillRect(xx+s*.19,yy+s*.19,s*.62,s*.62);} }
    ctx.strokeStyle='#6578ad';ctx.lineWidth=2;ctx.strokeRect(ox,oy,N*s,N*s);
    for(const a of agents){if(!a.alive)continue;const x=ox+(a.px+(a.x-a.px)*alpha+.5)*s,y=oy+(a.py+(a.y-a.py)*alpha+.5)*s;ctx.save();ctx.translate(x,y);ctx.shadowBlur=s*.5;ctx.shadowColor=a.color;ctx.fillStyle=a.color;ctx.fillRect(-s*.44,-s*.44,s*.88,s*.88);ctx.shadowBlur=0;ctx.strokeStyle=a===player?'#fff':'#ffffff88';ctx.lineWidth=1.5;ctx.strokeRect(-s*.44,-s*.44,s*.88,s*.88);ctx.fillStyle='#0b1021';ctx.rotate(a.d*Math.PI/2);ctx.fillRect(s*.06,-s*.23,s*.12,s*.13);ctx.fillRect(s*.06,s*.10,s*.12,s*.13);ctx.restore();ctx.font=`600 ${Math.max(10,s*.62)}px Inter, sans-serif`;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(a.name,x,y-s*.65);}
  }
  function resize(){const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;const d=Math.min(matchMedia('(pointer:coarse)').matches?1.2:2,window.devicePixelRatio||1);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);draw();}
  function turn(d){if(phase==='playing'&&d!==(player.d+2)%4)player.next=d;}
  const map={arrowright:0,d:0,arrowdown:1,s:1,arrowleft:2,a:2,arrowup:3,w:3};
  window.addEventListener('keydown',e=>{if(activeGame!=='paperio'||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k in map){e.preventDefault();turn(map[k]);}else if(k==='p'&&!e.repeat){e.preventDefault();phase==='paused'?resume():pause();}else if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();phase==='paused'?resume():phase==='playing'?pause():start();}});
  canvas.addEventListener('pointerdown',e=>{if(phase!=='playing')return;const r=canvas.getBoundingClientRect();if(e.pointerType==='mouse'){const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;turn(Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3);return;}e.preventDefault();canvas.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
  canvas.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=13){turn(Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3);gesture.x=e.clientX;gesture.y=e.clientY;}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(gesture?.id===e.pointerId)gesture=null;});
  document.querySelectorAll('[data-pio-dir]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();turn(Number(b.dataset.pioDir));}));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});$('start').onclick=()=>phase==='paused'?resume():start();$('restart').onclick=start;$('pause').onclick=()=>phase==='paused'?resume():pause();window.initPaperIO=reset;window.stopPaperIO=stop;if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);reset();
})();
