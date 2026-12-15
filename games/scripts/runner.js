
(() => {
  const canvas=document.getElementById('runner-canvas'), ctx=canvas.getContext('2d');
  const el=id=>document.getElementById('runner-'+id), W=480,H=600,FAR=150, SLIDE_TIME=.58, GRAVITY=1150, JUMP_VELOCITY=425, DIVE_VELOCITY=780, JUMP_BUFFER=.22;
  let raf=0,last=0, running=false, lane=0, pos=0, air=0, verticalVelocity=0, dive=false, crouchBlend=0, slide=0, jumpBuffer=0, distance=0, coins=0, score=0, best=0, speed=29, next=0, objects=[], gesture=null, nextLane=0, cameraLane=0, runPhase=0, lastPattern="", patternRun=0, lastSafeAction="free", heldVertical=null, heldKeys=new Map(), crashedKind="";
  try {best=Math.max(0,Number(gameRecordGet('games_runner_best'))||0);}catch{}
  const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)], clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  // Pinhole camera: all props, road markings and the player use the same world coordinates.
  const CAMERA_Z=24, FOCAL=330, LANE_WIDTH=9.2, CAMERA_HEIGHT=26.4;
  function horizon(){return 146+(running&&air===0&&verticalVelocity===0&&slide===0?Math.cos(runPhase*2)*.7:0);}
  function project(l,z){
    const depth=Math.max(9,CAMERA_Z+z), scale=CAMERA_Z/depth;
    return {x:W/2+(l-cameraLane)*LANE_WIDTH*FOCAL/depth,
      y:horizon()+CAMERA_HEIGHT*FOCAL/depth,scale,half:1.5*LANE_WIDTH*FOCAL/depth};
  }
  function nearGround(){return CAMERA_HEIGHT*FOCAL/(H-horizon())-CAMERA_Z;}
  function groundQuad(left,right,near,far,fill){
    const a=project(left,far),b=project(right,far),c=project(right,near),d=project(left,near);
    poly([[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],fill);
  }
  function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
  function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
  function line(a,b,color,width=1){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
  function sky(){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#708da2');g.addColorStop(.28,'#b9c9cd');g.addColorStop(.65,'#71807e');g.addColorStop(1,'#596565');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ellipse(345-cameraLane*5,65,28,28,'#eddbbd');
    // Distant skyline follows the camera only slightly, never scrolls vertically.
    for(let i=0;i<18;i++){const x=i*31-25-cameraLane*9,h=24+(i*53%76),y=horizon()+8-h;rect(x,y,28,h,i%2?'#81939a':'#93a2a7',2);}
  }
  function road(){
    const near=nearGround(),far=900;
    const g=ctx.createLinearGradient(0,horizon(),0,H);g.addColorStop(0,'#84908e');g.addColorStop(.38,'#657375');g.addColorStop(1,'#49575d');
    groundQuad(-1.5,1.5,near,far,g);
    for(const sign of [-1,1]){
      const left=sign<0?-2.13:1.5,right=sign<0?-1.5:2.13;
      groundQuad(left,right,near,far,'#a1aaa5');
      groundQuad(sign<0?-1.53:1.5,sign<0?-1.5:1.53,near,far,'#c7c9bd');
      // Fixed world coordinates ensure markings accelerate in perspective, not as a flat scrolling image.
      const period=13;
      for(let k=Math.floor((distance+far)/period);k>=Math.floor((distance+near)/period);k--){
        const z=k*period-distance, a=Math.max(near,z),b=Math.min(far,z+5.6);if(b<=a)continue;
        groundQuad(sign*.5-.013,sign*.5+.013,a,b,'#c8d0ccbd');
      }
      for(let k=Math.floor((distance+170)/7);k>=Math.floor((distance+near)/7);k--){
        const z=k*7-distance;if(z<near||z>170)continue;
        const a=project(left,z),b=project(right,z);line([a.x,a.y],[b.x,b.y],'#75817c70',Math.max(.5,a.scale));
      }
    }
  }
  function scenery(){
    const near=nearGround()-2,spacing=24;
    for(let k=Math.floor((distance+FAR+spacing)/spacing);k>=Math.floor((distance+near)/spacing);k--){
      const z=k*spacing-distance;if(z<near||z>FAR+spacing)continue;
      for(const side of [-1,1]){
        const p=project(side*2.52,z),s=p.scale,x=p.x,y=p.y;
        const v=((k%5)+5)%5,h=(104+v*13)*s,w=65*s;
        const back=project(side*2.52,z+10),backScale=back.scale;
        const frontCol=side<0?'#687a7b':'#758282';
        poly([[x-w/2,y-h],[back.x-32.5*backScale,back.y-(104+v*13)*backScale],[back.x+32.5*backScale,back.y-(104+v*13)*backScale],[x+w/2,y-h]],'#9ba6a1');
        const edge=side<0?1:-1;
        poly([[x+edge*w/2,y],[x+edge*w/2,y-h],[back.x+edge*32.5*backScale,back.y-(104+v*13)*backScale],[back.x+edge*32.5*backScale,back.y]],'#52666b');
        rect(x-w/2,y-h,w,h,frontCol,1*s);rect(x-w/2,y-h,w,5*s,'#899891');
        for(let row=0;row<3;row++)for(let col=0;col<2;col++)rect(x-23*s+col*25*s,y-h+16*s+row*24*s,14*s,13*s,'#9bafb1',1*s);
        const lp=project(side*1.83,z+3),pole=lp.x,base=lp.y,ls=lp.scale;
        line([pole,base],[pole,base-73*ls],'#50646b',Math.max(.7,3*ls));line([pole,base-73*ls],[pole-side*12*ls,base-73*ls],'#50646b',Math.max(.7,3*ls));rect(pole-side*12*ls-5*ls,base-75*ls,10*ls,4*ls,'#e5deca',1*ls);
      }
    }
  }
  function obstacle(o){const p=project(o.l,o.z),s=p.scale,x=p.x,y=p.y;
    if(o.kind==='coin'){ellipse(x,y-35*s,12*s,15*s,'#bd8b38');ellipse(x,y-36*s,9*s,12*s,'#e8c46b');line([x,y-42*s],[x,y-29*s],'#b48b3b',Math.max(.7,1.8*s));return;}
    const w=104*s,h=(o.kind==='jump'?42:o.kind==='slide'?82:104)*s;
    ellipse(x,y,w*.55,9*s,'#18262d55');
    if(o.kind==='slide'){
      rect(x-w/2,y-h,8*s,h,'#667579',2*s);rect(x+w/2-8*s,y-h,8*s,h,'#667579',2*s);
      rect(x-w/2,y-h,w,h*.36,'#ae4b36',4*s);
      rect(x-w/2+6*s,y-h+5*s,w-12*s,4*s,'#f2c578',1*s);
      for(let i=0;i<3;i++){const xx=x-w*.27+i*w*.27;poly([[xx-5*s,y-h+13*s],[xx+5*s,y-h+13*s],[xx,y-h+20*s]],'#e4e6d9');}return;
    }
    const low=o.kind==='jump';
    poly([[x-w/2,y-h],[x-w/2+12*s,y-h-12*s],[x+w/2+12*s,y-h-12*s],[x+w/2,y-h]],low?'#d8b27e':'#8c9ea4');
    poly([[x+w/2,y-h],[x+w/2+12*s,y-h-12*s],[x+w/2+12*s,y-12*s],[x+w/2,y]],low?'#99704c':'#435964');
    rect(x-w/2,y-h,w,h,low?'#c48a39':'#647e8b',3*s);
    if(low){for(let i=0;i<3;i++)rect(x-w*.37+i*w*.27,y-h*.72,w*.15,h*.25,'#ead5aa',1*s);}
    else{rect(x-w*.37,y-h*.86,w*.74,h*.25,'#a6babf',3*s);rect(x-2*s,y-h*.86,4*s,h*.25,'#647e8b');rect(x-w*.34,y-h*.19,13*s,8*s,'#e0cba5',2*s);rect(x+w*.34-13*s,y-h*.19,13*s,8*s,'#e0cba5',2*s);}
  }
  function player(){
    const p=project(pos,0),x=p.x,y=p.y;
    const airborne=air>0||verticalVelocity>0;
    const grounded=running&&!airborne&&slide===0;
    const phase=runPhase,bob=grounded?Math.abs(Math.sin(phase))*4:0;
    ellipse(x,y+3,23*(1-air/300),6,'#23383f60');
    ctx.save();ctx.translate(x,y-air-bob);ctx.rotate(clamp(lane-pos,-1,1)*.12);
    const crouch=1-.57*crouchBlend;ctx.scale(1,crouch);
    function leg(side,ph,color){
      const swing=grounded?Math.sin(ph):airborne?side*.55:0;
      const lift=grounded?Math.max(0,Math.cos(ph))*12:airborne?9:0;
      const hx=side*8,kx=side*10+swing*5,fx=side*11+swing*8,ky=-22+swing*7,fy=-4-lift;
      ctx.lineCap='round';line([hx,-38],[kx,ky],color,10);line([kx,ky],[fx,fy],color,8);
      rect(fx-8,fy-3,16,7,'#e0e3de',3);rect(fx-7,fy+2,14,2,'#9aa7a7',1);
    }
    const a=phase,b=phase+Math.PI;
    if(Math.sin(a)>0){leg(-1,a,'#35444e');leg(1,b,'#53636f');}else{leg(1,b,'#53636f');leg(-1,a,'#35444e');}
    for(const side of [-1,1]){const swing=grounded?Math.sin(phase+(side===1?Math.PI:0)):0;const ex=side*(20+swing*2),ey=-48+swing*8;line([side*15,-66],[ex,ey],'#60938e',9);line([ex,ey],[side*17,-37-swing*9],'#77a7a0',8);ellipse(side*17,-37-swing*9,4,5,'#d7ad8e');}
    rect(-18,-75,36,39,'#78aaa3',9);rect(-12,-68,24,27,'#c09265',6);rect(-10,-94,20,23,'#e7b894',8);rect(-14,-101,28,14,'#526d84',6);rect(-15,-91,30,7,'#839bad',3);ctx.restore();
  }
  function render(){
    if(!ctx)return;ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);sky();road();scenery();
    const sorted=objects.slice().sort((a,b)=>b.z-a.z);
    for(const o of sorted)if(o.z>=0&&o.z<=FAR){ctx.save();ctx.globalAlpha=clamp((FAR-o.z)/14,0,1);obstacle(o);ctx.restore();}
    player();for(const o of sorted)if(o.z<0&&o.z>-8)obstacle(o);
  }
  function hud(){el('score').textContent=score;el('coins').textContent=coins;el('best').textContent=best;const v=el('speed');if(v)v.textContent=(speed/29).toFixed(1).replace('.',',')+'×';}
  // Rows have a guaranteed reachable route, not necessarily a free lane.
  // At higher speeds, two blocked lanes force a jump or slide in the third.
  const difficulty=()=>clamp(distance/1100,0,1);
  function spawn(z){
    const lanes=[-1,0,1], d=difficulty();
    const safe=pick(lanes.filter(l=>Math.abs(l-nextLane)<=1));nextLane=safe;
    const other=lanes.filter(l=>l!==safe), r=Math.random();
    let pattern=r<.22-d*.15?'single':r<.47-d*.16?'mixed':r<.72-d*.15?'forced':r<.88?'choice':'zigzag';
    if(pattern===lastPattern&&patternRun>=2)pattern=pick(['mixed','forced','choice','zigzag'].filter(v=>v!==lastPattern));
    patternRun=pattern===lastPattern?patternRun+1:1;lastPattern=pattern;
    const kind=()=>pick(['wall','jump','slide']);
    const add=(l,depth,type)=>objects.push({l,z:depth,kind:type,checked:false});
    let safeAction='free';
    const challenge=()=>lastSafeAction==='jump'&&Math.random()<.70?'slide':lastSafeAction==='slide'&&Math.random()<.70?'jump':pick(['jump','slide']);
    if(pattern==='single'){add(pick(other),z,kind());}
    else if(pattern==='mixed'){const k=kind();add(other[0],z,k);add(other[1],z,pick(['wall','jump','slide'].filter(v=>v!==k)));}
    else if(pattern==='forced'){safeAction=challenge();add(safe,z,safeAction);for(const l of other)add(l,z,'wall');}
    else if(pattern==='choice'){safeAction=challenge();add(safe,z,safeAction);add(other[0],z,safeAction==='jump'?'slide':'jump');add(other[1],z,'wall');}
    else {add(other[0],z,kind());add(other[1],z,kind());if(Math.random()<.72){safeAction=challenge();add(safe,z,safeAction);}}
    lastSafeAction=safeAction;
    // Coins can suggest the route but never sit inside a solid obstacle.
    if(Math.random()<.72){const count=Math.floor(rand(2,5));for(let i=0;i<count;i++)add(safe,z-5-i*3.1,'coin');}
    return {safe,safeAction,pattern};
  }
  // Spacing scales with speed: enough time for a lane change plus a vertical move.
  function spawnGap(){const d=difficulty();return speed*rand(1.13-.31*d,1.67-.40*d);}
  function beginSlide(){dive=false;air=0;verticalVelocity=0;slide=SLIDE_TIME;jumpBuffer=0;}
  function beginJump(){slide=0;dive=false;verticalVelocity=JUMP_VELOCITY;jumpBuffer=0;}
  function updateMotion(dt){
    jumpBuffer=Math.max(0,jumpBuffer-dt);
    slide=Math.max(0,slide-dt);
    if(air>0||verticalVelocity>0){
      air+=verticalVelocity*dt-.5*GRAVITY*dt*dt;verticalVelocity-=GRAVITY*dt;
      if(air<=0&&verticalVelocity<=0){air=0;verticalVelocity=0;if(jumpBuffer>0||heldVertical==='up')beginJump();else if(dive)beginSlide();}
    }else if(slide===0){if(heldVertical==='down')beginSlide();else if(jumpBuffer>0||heldVertical==='up')beginJump();}
    const target=slide>0?1:dive?.62:0;
    crouchBlend+=(target-crouchBlend)*(1-Math.exp(-dt*30));
  }
  function stop(){running=false;if(raf)cancelAnimationFrame(raf);raf=0;last=0;gesture=null;heldKeys.clear();heldVertical=null;jumpBuffer=0;}
  function finish(){stop();gameAccountResult("games_runner_best",score);const record=score>best;if(record){best=score;try{gameRecordSet('games_runner_best',String(best));}catch{}}hud();el('title').textContent=record?'Új rekord!':'Játék vége!';el('description').textContent=`Pontszám: ${score} · Érmék: ${coins}. ${crashedKind==='jump'?'Ugorj át az alacsony akadályon!':crashedKind==='slide'?'Csússz át a felső akadály alatt!':'Válts sávot a jármű előtt!'}`;el('badge').className='overlay-badge '+(record?'win':'over');el('badge').innerHTML=record?'<i class="fa-solid fa-trophy"></i>':'<i class="fa-solid fa-person-running"></i>';el('start').textContent='Új játék';el('overlay').classList.add('active');}
  function frame(now){
    if(!running||activeGame!=='runner'){stop();return;}
    const dt=last?Math.min(.045,(now-last)/1000):0;last=now;
    speed=Math.min(68,29+distance*.031);const step=dt*speed;distance+=step;next-=step;
    pos+=(lane-pos)*(1-Math.exp(-dt*19));cameraLane+=(pos*.18-cameraLane)*(1-Math.exp(-dt*7));runPhase+=dt*(8+speed*.10);updateMotion(dt);
    for(const o of objects)o.z-=step;
    if(next<=0){spawn(FAR-6+next);next+=spawnGap();}
    for(const o of objects){
      if(o.checked||o.z>2.6)continue;o.checked=true;
      if(Math.abs(o.l-pos)>.46)continue;
      if(o.kind==='coin'){coins++;o.z=-100;continue;}
      if((o.kind==='jump'&&air>32)||(o.kind==='slide'&&slide>0))continue;
      crashedKind=o.kind;score=Math.floor(distance)+coins*10;render();finish();return;
    }
    objects=objects.filter(o=>o.z>-9);score=Math.floor(distance)+coins*10;hud();render();raf=requestAnimationFrame(frame);
  }
  function init(){
    stop();best=Number(gameRecordGet('games_runner_best'))||0;lane=pos=cameraLane=runPhase=air=verticalVelocity=crouchBlend=slide=jumpBuffer=distance=coins=score=0;dive=false;speed=29;objects=[];nextLane=0;lastPattern='';patternRun=0;lastSafeAction='free';crashedKind='';
    const first=rand(45,53),second=first+spawnGap();spawn(first);spawn(second);next=second+spawnGap()-(FAR-6);hud();render();
    el('title').textContent='City Runner';el('description').textContent='Három sáv, egyre gyorsabb tempó. Ugorj, csússz, válts sávot – néha csak egyetlen jó út marad!';el('badge').className='overlay-badge';el('badge').innerHTML='<i class="fa-solid fa-person-running"></i>';el('start').textContent='Indítás';el('overlay').classList.add('active');
  }
  function start(){init();el('overlay').classList.remove('active');running=true;hud();raf=requestAnimationFrame(frame);}
  function action(dir){
    if(!running)return;
    if(dir==='left')lane=Math.max(-1,lane-1);
    else if(dir==='right')lane=Math.min(1,lane+1);
    else if(dir==='up'){
      if(air<=0&&verticalVelocity===0)beginJump();
      else jumpBuffer=JUMP_BUFFER;
    }else if(dir==='down'){
      jumpBuffer=0;
      if(air>0){dive=true;verticalVelocity=-Math.max(DIVE_VELOCITY,Math.abs(verticalVelocity));}
      else beginSlide();
    }
  }
  window.initRunner=init;window.stopRunner=stop;el('start').addEventListener('click',start);
  document.querySelectorAll('[data-runner]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.runner)));
  const direction=key=>({arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',' ':'up',arrowdown:'down',s:'down'})[key.toLowerCase()];
  window.addEventListener('keydown',e=>{
    if(activeGame!=='runner'||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
    const dir=direction(e.key);if(!dir)return;e.preventDefault();if(e.repeat)return;
    if(!running){if(dir==='up')start();return;}
    if(dir==='up'||dir==='down'){heldKeys.set(e.code,dir);heldVertical=dir;}
    action(dir);
  });
  window.addEventListener('keyup',e=>{if(heldKeys.delete(e.code))heldVertical=Array.from(heldKeys.values()).pop()||null;});
  window.addEventListener('blur',()=>{heldKeys.clear();heldVertical=null;jumpBuffer=0;});
  canvas.addEventListener('pointerdown',e=>{if(!running||!e.isPrimary)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch{}});
  canvas.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;action(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down'));});
  canvas.addEventListener('pointercancel',()=>gesture=null);document.addEventListener('visibilitychange',()=>{last=0;heldKeys.clear();heldVertical=null;jumpBuffer=0;});
  function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const d=Math.min(matchMedia('(pointer:coarse)').matches?1.2:2,window.devicePixelRatio||1);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);render();}
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);
  hud();render();
})();

