
(() => {
  'use strict';
  const $=id=>document.getElementById('sio-'+id), canvas=$('canvas'), ctx=canvas.getContext('2d');
  const KEY='games_snakeio_best', SIZE=2800, TAU=2*Math.PI, STEP=1/60, COLORS=['#60a5fa','#a78bfa','#2dd4bf','#f59e0b','#f472b6','#818cf8','#38bdf8','#fb7185'];
  const PLAYER_START_MASS=8, BOT_MIN_MASS=20, PLAYER_BOOST_SPEED=245, BOT_BOOST_SPEED=225, BOOST_DRAIN=6;
  const minMass=s=>s===player?PLAYER_START_MASS:BOT_MIN_MASS;
  const canBoost=s=>s.mass>minMass(s);
  const moveSpeed=(s,fast=s.boost)=>(fast&&canBoost(s)?(s===player?PLAYER_BOOST_SPEED:BOT_BOOST_SPEED):128)-Math.min(26,s.mass*.05);
  const DEFAULT_NAMES=['N. Alex','K. Krisz','Törpe S.','Petik','Andus','Daddy','Mommy','MÁNDOKI','BandiBS','Atlas','Pulse','Cosmo','Nexus','Spark','Drift','Zen','Flux','Iris'];
  let phase='ready', raf=0,last=0,acc=0, clock=0, snakes=[], food=[], player=null, peak=0,best=0,camX=SIZE/2,camY=SIZE/2,zoom=1,aim=null,pointer=null,boostTouch=false, nextHud=0, serial=0;
  const keys=new Set();
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  let inputMode='pointer';
  const choices=[...document.querySelectorAll('[data-sio-mode]')];
  if(touch){
    $('pointer-label').textContent='Érintés';
    $('pointer-info').textContent='Húzás / egér';
    $('key-label').textContent='Iránygombok';
  }
  function selectInput(value){
    if(phase!=='ready')return;
    inputMode=value;
    for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.sioMode===value));
    $('description').textContent=value==='keyboard'?
      (touch?'Kormányozz a képernyő nyilaival vagy billentyűzettel.':'Irányítás WASD-vel vagy nyilakkal. Gyorsítás szóközzel.'):
      (touch?'Húzd az ujjad a pályán. A villámgombbal gyorsíthatsz.':'A kígyó a kurzor felé fordul. Tartsd lenyomva az egérgombot a gyorsításhoz.');
  }
  for(const button of choices)button.onclick=()=>selectInput(button.dataset.sioMode);
  function showPad(){ $('pad').hidden=!(phase==='playing'&&touch&&inputMode==='keyboard'); }
  for(const button of document.querySelectorAll('[data-sio-arrow]')){
    const key=button.dataset.sioArrow;
    button.addEventListener('pointerdown',e=>{
      if(phase!=='playing'||inputMode!=='keyboard')return;
      e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(key);controls();
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>keys.delete(key));
  }
  function focusArena(){canvas.tabIndex=-1;canvas.focus({preventScroll:true});showPad();}

  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), random=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const radius=s=>clamp(8+Math.sqrt(s.mass)*.26,9,23), length=s=>clamp(60+s.mass*2.7,70,1000);
  const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function pellet(x=random(30,SIZE-30),y=random(30,SIZE-30),value=1,color=COLORS[Math.floor(Math.random()*COLORS.length)]){food.push({x:clamp(x,12,SIZE-12),y:clamp(y,12,SIZE-12),value,color});}
  function makeSnake(isPlayer=false,slot=0){
    const mass=isPlayer?PLAYER_START_MASS:Math.round(random(15,slot%4===0?250:slot%4===1?120:70));
    const a=random(-Math.PI,Math.PI), len=clamp(60+mass*2.7,70,1000);let x,y;
    for(let i=0;i<80;i++){x=random(220,SIZE-220);y=random(220,SIZE-220);if(snakes.every(s=>!s.alive||s.body.every(p=>Math.hypot(x-p.x,y-p.y)>145)))break;}
    if(isPlayer){x=SIZE/2;y=SIZE/2;}
    const body=[]; for(let d=0;d<=len;d+=8)body.push({x:clamp(x-Math.cos(a)*d,15,SIZE-15),y:clamp(y-Math.sin(a)*d,15,SIZE-15)});
    const names=window.MandokiGames?.botNames('snakeio',DEFAULT_NAMES)||DEFAULT_NAMES;
    return {id:++serial,slot,name:isPlayer?'Te':names[slot%names.length],x,y,a,target:a,mass,body,alive:true,skill:isPlayer?1:random(.38,.99),style:slot%3,color:isPlayer?'#60a5fa':COLORS[(slot+1)%COLORS.length],aiAt:0,boost:false,trail:0,respawn:0,grace:isPlayer?1.5:2};
  }
  function stop(){cancelAnimationFrame(raf);raf=0;last=0;acc=0;keys.clear();pointer=null;boostTouch=false;}
  function panel(t,d,b){
    $('modes').hidden=phase!=='ready';$('change').hidden=phase!=='ended';showPad();
    $('overlay').scrollTop=0;$('title').textContent=t;$('description').textContent=d;$('start').textContent=b;$('overlay').classList.add('active');}
  function build(){stop();clock=0;nextHud=0;snakes=[];food=[];aim=null;player=makeSnake(true);snakes.push(player);for(let i=0;i<16;i++)snakes.push(makeSnake(false,i));for(let i=0;i<850;i++)pellet();peak=player.mass;best=Number(gameRecordGet(KEY))||0;camX=player.x;camY=player.y;zoom=1;hud();}
  function reset(){
    build();phase='ready';window.MandokiSetGamePause?.('snakeio',false);
    panel('Snake.io','','Játék indítása');selectInput(inputMode);resize();
    if(activeGame==='snakeio')choices.find(b=>b.dataset.sioMode===inputMode)?.focus({preventScroll:true});
  }
  function start(){build();phase='playing';window.MandokiSetGamePause?.('snakeio',false);$('overlay').classList.remove('active');focusArena();raf=requestAnimationFrame(frame);}
  function pause(){if(phase!=='playing')return;stop();phase='paused';window.MandokiSetGamePause?.('snakeio',true);panel('Szünet','Folytasd a játékot, amikor szeretnéd.','Folytatás');}
  function resume(){if(phase!=='paused')return;phase='playing';window.MandokiSetGamePause?.('snakeio',false);$('overlay').classList.remove('active');focusArena();raf=requestAnimationFrame(frame);}
  function hud(){const sorted=snakes.filter(s=>s.alive).sort((a,b)=>b.mass-a.mass);$('score').textContent=Math.floor(player.mass);$('best').textContent=best;$('rank').textContent=player.alive?`${sorted.indexOf(player)+1}/${sorted.length}`:'–';const root=$('leaders');root.replaceChildren();sorted.slice(0,5).forEach((s,i)=>{const li=document.createElement('li');li.textContent=`${i+1}. ${s.name} · ${Math.floor(s.mass)}`;if(s===player)li.className='sio-me';root.append(li);});$('boost').disabled=!canBoost(player);}
  function die(s,reason){if(!s.alive)return;s.alive=false;for(let i=0;i<s.body.length;i+=3){const p=s.body[i];pellet(p.x+random(-7,7),p.y+random(-7,7),3,s.color);}if(s===player){stop();phase='ended';const score=Math.floor(peak);best=Math.max(best,Number(gameRecordGet(KEY))||0);const record=score>best;gameAccountResult(KEY,score);if(record){best=score;gameRecordSet(KEY,String(best));}hud();panel(record?'Új rekord!':'Játék vége',`${reason} Legnagyobb méreted: ${score}.`,'Újra');}else s.respawn=clock+random(1.5,4);}
  // A bot predicts its own turning arc and the movement of nearby heads.
  function steer(s){
    if(clock<s.aiAt)return;
    const skill=s.skill, r=radius(s), turn=2.5+skill*2;
    s.aiAt=clock+.045+(1-skill)*.22;
    const nearby=[], foes=[];
    for(const o of snakes){if(o===s||!o.alive||o.grace>0)continue;
      const rr=r+radius(o)*.85;
      if(dist(s,o)<500)foes.push({o,rr});
      for(let j=0;j<o.body.length;j+=2){const p=o.body[j];if(Math.abs(p.x-s.x)<340&&Math.abs(p.y-s.y)<340)nearby.push({x:p.x,y:p.y,rr});}
    }
    let desired=s.a, foodQuality=-Infinity;
    for(const f of food){const dx=f.x-s.x,dy=f.y-s.y,d=Math.hypot(dx,dy);if(d>520)continue;
      const angle=Math.atan2(dy,dx), q=(f.value*26+25)/(1+d*.009)-Math.abs(delta(s.a,angle))*4;
      if(q>foodQuality){foodQuality=q;desired=angle;}
    }
    if(foodQuality===-Infinity)desired=Math.atan2(SIZE/2-s.y,SIZE/2-s.x);
    // Stronger bots choose an interception point beside and ahead of a rival, not its head.
    let hunt=null,huntQuality=-Infinity;
    if(skill>.56&&s.mass>30){for(const {o,rr} of foes){const d=dist(s,o);if(d<rr+24||d>430||o.mass>s.mass*2.7&&s.style!==1)continue;
      const v=moveSpeed(o);
      const lead=clamp(d/200,.35,1.35)*v+rr*2.0;
      const side=Math.sign((s.x-o.x)*-Math.sin(o.a)+(s.y-o.y)*Math.cos(o.a))||1;
      const tx=o.x+Math.cos(o.a)*lead-Math.sin(o.a)*side*rr*.65,ty=o.y+Math.sin(o.a)*lead+Math.cos(o.a)*side*rr*.65;
      if(tx<45||tx>SIZE-45||ty<45||ty>SIZE-45)continue;
      const angle=Math.atan2(ty-s.y,tx-s.x),q=skill*35+(s.style===1?13:0)-d*.045-Math.abs(delta(s.a,angle))*9+(o===player?4:0);
      if(q>huntQuality){huntQuality=q;hunt={angle,d};}
    }}
    if(hunt&&huntQuality>Math.max(3,foodQuality*.55))desired=hunt.angle;else hunt=null;
    desired+=random(-1,1)*(1-skill)*.55;
    let choice=s.a, useBoost=false, max=-Infinity;
    const headings=[desired,s.a,...Array.from({length:16},(_,i)=>s.a+i*TAU/16)];
    const horizon=.63+skill*.49, steps=9, dt=horizon/steps;
    for(const target of headings){for(const fast of (s.mass>34&&skill>.57?[false,true]:[false])){
      let x=s.x,y=s.y,a=s.a, risk=0, fatal=false;
      const speed=moveSpeed(s,fast);
      for(let k=1;k<=steps;k++){
        a+=clamp(delta(a,target),-turn*dt,turn*dt);x+=Math.cos(a)*speed*dt;y+=Math.sin(a)*speed*dt;
        const edge=Math.min(x,y,SIZE-x,SIZE-y)-r;
        if(edge<4){fatal=true;risk+=400+(4-edge)*8;}else if(edge<55)risk+=(55-edge)*.75;
        for(const p of nearby){const dx=x-p.x,dy=y-p.y,margin=p.rr+18;if(Math.abs(dx)>margin||Math.abs(dy)>margin)continue;const clearance=Math.hypot(dx,dy)-p.rr;if(clearance<1){fatal=true;risk+=280;}else if(clearance<18)risk+=(18-clearance)*2.1;}
        for(const {o,rr} of foes){const v=moveSpeed(o),t=k*dt;
          const ox=o.x+Math.cos(o.a)*v*t,oy=o.y+Math.sin(o.a)*v*t;
          const clearance=Math.hypot(x-ox,y-oy)-rr;if(clearance<4){fatal=true;risk+=320;}else if(clearance<25)risk+=(25-clearance)*1.6;
        }
      }
      let val=95-Math.abs(delta(desired,target))*23-Math.abs(delta(s.a,target))*8-risk*(.68+skill*.52)-(fatal?500:0);
      if(fast)val+=hunt?12:-12;
      if(val>max){max=val;choice=target;useBoost=fast&&!fatal;}
    }}
    s.target=choice;s.boost=useBoost&&max>25;
  }
  function controls(){const dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));if(inputMode==='keyboard'&&(dx||dy))player.target=Math.atan2(dy,dx);else if(inputMode==='pointer'&&aim!==null)player.target=aim;player.boost=(boostTouch||keys.has(' '))&&canBoost(player);}
  function move(s,dt){s.grace=Math.max(0,s.grace-dt);const turn=s===player?4.6:2.5+s.skill*2; s.a+=clamp(delta(s.a,s.target),-turn*dt,turn*dt);const speed=moveSpeed(s);s.x+=Math.cos(s.a)*speed*dt;s.y+=Math.sin(s.a)*speed*dt;
    const head={x:s.x,y:s.y};if(dist(head,s.body[0])>=7)s.body.unshift(head);
    const boosting=s.boost&&canBoost(s);
    if(boosting){s.mass=Math.max(minMass(s),s.mass-dt*BOOST_DRAIN);s.trail+=dt;}
    const maxPts=Math.ceil(length(s)/7);if(s.body.length>maxPts)s.body.length=maxPts;
    if(boosting&&s.trail>.3){const p=s.body[s.body.length-1];pellet(p.x,p.y,1,s.color);s.trail=0;}
    if(!canBoost(s)){s.boost=false;s.trail=0;}
  }
  function update(dt){clock+=dt;controls();for(let i=0;i<snakes.length;i++){let s=snakes[i];if(!s.alive){if(s!==player&&clock>=s.respawn)snakes[i]=makeSnake(false,s.slot);continue;}if(s!==player)steer(s);move(s,dt);}
    for(const s of snakes){if(!s.alive)continue;const r=radius(s);if(s.x<r||s.x>SIZE-r||s.y<r||s.y>SIZE-r){die(s,'Elérted az aréna szélét!');if(s===player)return;continue;}
      if(s.grace===0){for(const other of snakes){if(other===s||!other.alive||other.grace>0)continue;const rr=r+radius(other)*.85;let hit=false;for(let i=0;i<other.body.length;i++){const p=other.body[i];if((p.x-s.x)**2+(p.y-s.y)**2<rr*rr){hit=true;break;}}if(hit){die(s,'Nekiütköztél egy másik kígyónak!');break;}}}
      if(!s.alive){if(s===player)return;continue;}for(let i=food.length-1;i>=0;i--){const f=food[i],rr=r+8;if((f.x-s.x)**2+(f.y-s.y)**2<rr*rr){s.mass=Math.min(100000,s.mass+f.value);food.splice(i,1);}}
    }
    while(food.length<850)pellet();if(food.length>1800)food.splice(0,food.length-1800);peak=Math.max(peak,player.mass);camX+=(player.x-camX)*Math.min(1,dt*9);camY+=(player.y-camY)*Math.min(1,dt*9);zoom+=(clamp(1.12-player.mass*.00065,.66,1.1)-zoom)*dt*2;if(clock>=nextHud){hud();nextHud=clock+.18;}
  }
  function frame(t){if(phase!=='playing'||activeGame!=='snakeio'){stop();return;}acc+=last?Math.min(.08,(t-last)/1000):0;last=t;while(acc>=STEP&&phase==='playing'){update(STEP);acc-=STEP;}draw();if(phase==='playing')raf=requestAnimationFrame(frame);}
  function draw(){if(!player||!canvas.width||!canvas.height)return;const w=canvas.width,h=canvas.height,rect=canvas.getBoundingClientRect(),dpr=w/Math.max(1,rect.width),scale=dpr*zoom*Math.min(1.1,Math.max(.7,rect.width/600));ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0a1020';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-camX,-camY);const l=camX-w/(2*scale),r=camX+w/(2*scale),t=camY-h/(2*scale),b=camY+h/(2*scale);ctx.fillStyle='#111b31';ctx.fillRect(0,0,SIZE,SIZE);ctx.strokeStyle='#26395b';ctx.lineWidth=1;ctx.beginPath();for(let x=Math.max(0,Math.floor(l/48)*48);x<=Math.min(SIZE,r);x+=48){ctx.moveTo(x,Math.max(0,t));ctx.lineTo(x,Math.min(SIZE,b));}for(let y=Math.max(0,Math.floor(t/48)*48);y<=Math.min(SIZE,b);y+=48){ctx.moveTo(Math.max(0,l),y);ctx.lineTo(Math.min(SIZE,r),y);}ctx.stroke();ctx.strokeStyle='#fb7185';ctx.lineWidth=6;ctx.strokeRect(0,0,SIZE,SIZE);
    for(const f of food){if(f.x<l-12||f.x>r+12||f.y<t-12||f.y>b+12)continue;const rr=f.value>1?5:3.1;ctx.fillStyle=f.color;ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(f.x,f.y,rr*2.1,0,TAU);ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(f.x,f.y,rr,0,TAU);ctx.fill();}
    for(const s of [...snakes].sort((a,b)=>a===player?1:b===player?-1:a.mass-b.mass)){if(!s.alive&&s!==player)continue;const rr=radius(s);ctx.globalAlpha=s.alive?(s.grace>0?.66+.34*Math.abs(Math.sin(clock*8)):1):.55;for(let i=s.body.length-1;i>=0;i--){const p=s.body[i];if(p.x<l-rr*2||p.x>r+rr*2||p.y<t-rr*2||p.y>b+rr*2)continue;ctx.fillStyle=i%5===0?s.color:'#141e39';ctx.beginPath();ctx.arc(p.x,p.y,rr,0,TAU);ctx.fill();ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.stroke();}ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(0,0,rr+1,0,TAU);ctx.fill();for(const sign of [-1,1]){ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.arc(rr*.38,sign*rr*.48,rr*.33,0,TAU);ctx.fill();ctx.fillStyle='#101827';ctx.beginPath();ctx.arc(rr*.50,sign*rr*.48,rr*.16,0,TAU);ctx.fill();}ctx.restore();ctx.font='600 12px Inter, sans-serif';ctx.textAlign='center';ctx.fillStyle='#e2e8f0';ctx.fillText(s.name,s.x,s.y-rr-8);ctx.globalAlpha=1;}
    ctx.restore();if(pointer&&pointer.touch){ctx.strokeStyle='#b8c5ed88';ctx.lineWidth=2*dpr;ctx.beginPath();ctx.arc(pointer.x*dpr,pointer.y*dpr,25*dpr,0,TAU);ctx.stroke();if(aim!==null){ctx.fillStyle='#a78bfa99';ctx.beginPath();ctx.arc((pointer.x+Math.cos(aim)*16)*dpr,(pointer.y+Math.sin(aim)*16)*dpr,8*dpr,0,TAU);ctx.fill();}}
    const m=72*dpr,ox=w-m-10*dpr,oy=h-m-10*dpr;ctx.fillStyle='#0b1021ce';ctx.fillRect(ox,oy,m,m);ctx.strokeStyle='#52638b';ctx.lineWidth=dpr;ctx.strokeRect(ox,oy,m,m);for(const s of snakes){if(!s.alive)continue;ctx.fillStyle=s===player?'#fff':s.color;ctx.beginPath();ctx.arc(ox+s.x/SIZE*m,oy+s.y/SIZE*m,(s===player?2.8:1.6)*dpr,0,TAU);ctx.fill();}
  }
  function resize(){const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;const dpr=Math.min(matchMedia('(pointer:coarse)').matches?1.2:2,window.devicePixelRatio||1);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);draw();}
  function steerPointer(e,anchor){const r=canvas.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top;const dx=x-(anchor?anchor.x:r.width/2),dy=y-(anchor?anchor.y:r.height/2);if(Math.hypot(dx,dy)>7)aim=Math.atan2(dy,dx);}
  canvas.addEventListener('pointerdown',e=>{if(phase!=='playing'||inputMode!=='pointer')return;e.preventDefault();const r=canvas.getBoundingClientRect();if(e.pointerType==='mouse'){steerPointer(e);boostTouch=true;canvas.setPointerCapture(e.pointerId);}else if(!pointer){pointer={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,touch:true};canvas.setPointerCapture(e.pointerId);steerPointer(e);}});
  canvas.addEventListener('pointermove',e=>{if(phase!=='playing'||inputMode!=='pointer')return;if(e.pointerType==='mouse')steerPointer(e);else if(pointer?.id===e.pointerId)steerPointer(e,pointer);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointer?.id===e.pointerId)pointer=null;if(e.pointerType==='mouse')boostTouch=false;});
  $('boost').addEventListener('pointerdown',e=>{if(phase!=='playing')return;e.preventDefault();$('boost').setPointerCapture(e.pointerId);boostTouch=true;});for(const type of ['pointerup','pointercancel','lostpointercapture'])$('boost').addEventListener(type,()=>boostTouch=false);
  window.addEventListener('keydown',e=>{if(activeGame!=='snakeio'||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)&&e.code==='Space')return;const k=e.key.toLowerCase();if(k==='p'||k==='escape'){if(!e.repeat){e.preventDefault();phase==='paused'?resume():pause();}return;}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)){e.preventDefault();if(phase==='playing'){if(inputMode==='keyboard'||k===' ')keys.add(k);}else if(k===' '&&!e.repeat){phase==='paused'?resume():start();}}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  $('start').onclick=()=>phase==='paused'?resume():start();$('restart').onclick=()=>phase==='ended'?start():reset();$('change').onclick=reset;$('pause').onclick=()=>phase==='paused'?resume():pause();window.initSnakeIO=reset;window.stopSnakeIO=stop;new ResizeObserver(()=>{if(player)resize();}).observe(canvas);
})();

