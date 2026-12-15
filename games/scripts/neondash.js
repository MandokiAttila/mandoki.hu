/* Neon Dash – original silent rhythm platformer. Fixed-step physics. */
(()=>{'use strict';
const DT=1/120,SIZE=28,G=1900,JUMP=670,CHUNK=800;
const spike=(x,y=0)=>({kind:'spike',x,y,w:30,h:30});
const spikes=(x,n,y=0)=>Array.from({length:n},(_,i)=>spike(x+i*30,y));
const block=(x,w,h)=>({kind:'block',x,y:0,w,h});
const pad=x=>({kind:'pad',x,y:0,w:34,h:9});
const orb=(x,y)=>({kind:'orb',x,y,w:32,h:32});
const patterns={
 a:[...spikes(180,1),...spikes(480,2)],
 b:[...spikes(160,2),block(440,90,35)],
 c:[block(160,90,36),...spikes(460,2)],
 d:[...spikes(170,3),...spikes(520,1)],
 e:[pad(160),...spikes(225,5),...spikes(560,1)],
 f:[block(140,90,36),block(230,85,70),...spikes(520,2)],
 g:[...spikes(145,2),...spikes(385,2),...spikes(575,1)],
 h:[...spikes(170,2),orb(265,90),...spikes(320,2),...spikes(620,1)],
 i:[block(155,125,38),spike(235,38),...spikes(510,3)],
 j:[pad(150),...spikes(215,6),...spikes(525,2)],
 k:[...spikes(145,3),...spikes(400,3),...spikes(605,2)],
 l:[block(145,115,40),block(260,90,75),spike(315,75),...spikes(545,2)],
 m:[...spikes(145,2),orb(245,95),...spikes(300,4),...spikes(585,2)]
};
const specs=[
 {name:'Electric Dawn',difficulty:'Normál',speed:320,color:'#36d8ff',bg:'#102445',sequence:'abcadebcfgadeh'},
 {name:'Pulse Circuit',difficulty:'Nehéz',speed:360,color:'#f56cff',bg:'#321b52',sequence:'dgfheigjdhfkgiej'},
 {name:'Aftershock',difficulty:'Extrém',speed:390,color:'#ff9562',bg:'#431d3f',sequence:'kgmijlkhmgjlkmiheg'}
];
const classicLevels=specs.map(s=>({...s,objects:[...s.sequence].flatMap((key,i)=>patterns[key].map(o=>({...o,x:o.x+i*CHUNK+220}))),length:s.sequence.length*CHUNK+420}));
function state(x=0){return {x,y:0,vy:0,ground:true,used:-1,rotation:0};}
function advanceClassic(s,level,press,held){const oldX=s.x,oldY=s.y;const n={...s};n.x+=level.speed*DT;
 if(press&&!n.ground){const idx=level.objects.findIndex((o,i)=>o.kind==='orb'&&i!==n.used&&Math.hypot(n.x+SIZE/2-(o.x+16),n.y+SIZE/2-(o.y+16))<48);if(idx>=0){n.vy=760;n.used=idx;}}
 if(n.ground&&(press||held)){n.vy=JUMP;n.ground=false;}
 n.vy-=G*DT;n.y+=n.vy*DT;n.ground=false;
 if(n.y<=0){n.y=0;n.vy=0;n.ground=true;}
 for(let i=0;i<level.objects.length;i++){const o=level.objects[i];if(o.x>n.x+SIZE+3)break;if(o.x+o.w<n.x-3)continue;
  if(o.kind==='block'&&n.x+SIZE-2>o.x&&n.x+2<o.x+o.w){const top=o.y+o.h;if(oldY>=top-1&&n.y<=top&&n.vy<=0){n.y=top;n.vy=0;n.ground=true;}else if(n.y<top-2&&n.y+SIZE>o.y+2)return {s:n,dead:true};}
  if(o.kind==='pad'&&n.x+SIZE>o.x&&n.x<o.x+o.w&&n.y<=2&&n.vy<=0){n.vy=990;n.ground=false;n.y=1;}
  if(o.kind==='spike'){const left=Math.max(n.x+5,o.x+3),right=Math.min(n.x+SIZE-5,o.x+o.w-3);if(left<right&&n.y+SIZE-4>o.y){const center=o.x+o.w/2,peak=o.y+o.h*(1-Math.abs(Math.max(left,Math.min(right,center))-center)/(o.w/2));if(n.y+4<peak-2)return {s:n,dead:true};}}
 }
 n.rotation=n.ground?Math.round(n.rotation/(Math.PI/2))*(Math.PI/2):n.rotation+DT*8.6;
 return {s:n,dead:false,win:n.x>=level.length};
}
// Extended levels: all geometry is deterministic. World y grows upwards.
const CEIL=268;
const modeNames={cube:'Kocka',ship:'Űrhajó',wave:'Wave',ball:'Golyó',ufo:'UFO'};
const modeColors={cube:'#57f4aa',ship:'#f86ccf',wave:'#a987ff',ball:'#ffbf52',ufo:'#55dfff'};
const section=(kind,seq,opts={})=>({kind,seq,...opts});
// Hand-authored obstacle motifs. Numbers select the vertical centre of the flight gate.
const C=(seq,opts)=>section('cube',seq,opts), S=(seq,opts)=>section('ship',seq,opts), W=(seq,opts)=>section('wave',seq,opts), B=(seq,opts)=>section('ball',seq,opts), U=(seq,opts)=>section('ufo',seq,opts);
const extendedSpecs=[
 {name:'Neon Horizon',difficulty:'Könnyű',speed:320,color:'#49e9c2',bg:'#103f44',gap:154,spacing:440,sections:[C('abca'),S('13242'),C('bce'),U('12312'),B('btbtb'),W('13232'),C('abdf'),S('21312'),C('cabe')]},
 {name:'Skyline Rush',difficulty:'Normál',speed:345,color:'#54acff',bg:'#142d57',gap:140,spacing:420,sections:[C('acdf'),S('14324'),W('24132'),C('ebd',{gravity:-1}),B('btbtbt'),U('14231'),C('fgah',{mini:true}),S('31423',{speed:1.10}),C('debcf'),W('24213'),C('abde')]},
 {name:'Voltage Rift',difficulty:'Nehéz',speed:365,color:'#c58bff',bg:'#36215a',gap:126,spacing:410,sections:[C('dgfh'),S('142413',{mini:true}),B('btbtbtb'),C('eif',{gravity:-1}),W('241324'),U('143241'),C('fghjd'),S('314241',{gravity:-1}),W('314241',{speed:1.14,mini:true}),B('tbtbtb',{gravity:-1}),C('gjfde')]},
 {name:'Gravity Breaker',difficulty:'Nagyon nehéz',speed:385,color:'#ffb651',bg:'#4a2748',gap:112,spacing:400,sections:[C('dgkfh'),W('142413',{mini:true}),S('413241'),C('fgih',{gravity:-1}),B('btbtbtb'),U('314241',{gravity:-1}),C('gkfj',{mini:true}),S('241324',{speed:1.16}),W('413241',{gravity:-1}),B('tbtbtbt',{gravity:-1}),U('142314',{mini:true}),C('dgkjf')]},
 {name:'Overdrive',difficulty:'Extrém',speed:400,color:'#ff648e',bg:'#4d1836',gap:100,spacing:390,sections:[C('kgmjh'),S('1424132',{mini:true}),W('4132413',{speed:1.12}),B('btbtbtbt'),C('fgkij',{gravity:-1}),U('3142413'),S('4131424',{gravity:-1,speed:1.10}),C('gkfjh',{mini:true}),W('2413142',{mini:true,gravity:-1}),B('tbtbtbtb',{gravity:-1}),U('1423142',{mini:true,speed:1.10}),S('3142413'),C('gkmjfg')]}
];
function buildExtended(spec){let x=0,seconds=0;const objects=[],segments=[];for(const item of spec.sections){const seg={index:segments.length,start:x,mode:item.kind,gravity:item.gravity||1,mini:!!item.mini,speed:spec.speed*(item.speed||1),objects:[]};let local=[];
 if(item.kind==='cube'){
  const offset=200;for(const [i,p] of [...item.seq].entries())for(const o of patterns[p])local.push({...o,x:o.x+offset+i*CHUNK,flip:seg.gravity===-1});
  seg.length=offset+item.seq.length*CHUNK+180;
 }else if(item.kind==='ball'){
  const step=spec.spacing+70;[...item.seq].forEach((side,i)=>{const pos=310+i*step,top=side==='t',height=65+(i%3)*12;local.push({kind:'wall',x:pos,y:top?CEIL-height:0,w:95,h:height});if(i%3===2)local.push({kind:'saw',x:pos+28,y:top?CEIL-height-17:height-11,w:38,h:38,amplitude:5,phase:i*1.7});});seg.length=310+item.seq.length*step+180;
 }else{
  const step=spec.spacing, gap=spec.gap+(item.kind==='wave'?10:0);[...item.seq].forEach((code,i)=>{const pos=320+i*step, center=134+(Number(code)-2.5)*29, bottom=Math.round(center-gap/2),top=Math.round(center+gap/2),w=64+(i%3)*12;
   if(bottom>0)local.push({kind:'wall',x:pos,y:0,w,h:bottom});if(top<CEIL)local.push({kind:'wall',x:pos,y:top,w,h:CEIL-top});
   if(spec.gap<=126&&i%3===1){const onTop=i%2===0;local.push({kind:'saw',x:pos+w/2-15,y:onTop?top-18:bottom-12,w:30,h:30,amplitude:6,phase:i*1.4});}
  });seg.length=320+item.seq.length*step+160;
 }
 seg.end=x+seg.length;seg.objects=local.map(o=>({...o,x:o.x+x})).sort((a,b)=>a.x-b.x);objects.push(...seg.objects);segments.push(seg);seconds+=seg.length/seg.speed;x=seg.end;
 }return {...spec,modern:true,objects,segments,length:x,duration:seconds};}
const levels=[...classicLevels,...extendedSpecs.map(buildExtended)];
function enterSection(s,seg,x=seg.start){const size=seg.mini?20:SIZE;return {...s,x,y:seg.mode==='cube'||seg.mode==='ball'?(seg.gravity===1?0:CEIL-size):(CEIL-size)/2,vy:0,ground:seg.mode==='cube'||seg.mode==='ball',used:-1,rotation:0,segment:seg.index,form:seg.mode,gravity:seg.gravity,size,mini:seg.mini};}
function initialAt(level,x=0){if(!level.modern)return state(x);const seg=level.segments.find(v=>x>=v.start&&x<v.end)||level.segments[0];return enterSection(state(x),seg,x);}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function overlaps(s,o,margin=3){return s.x+s.size-margin>o.x&&s.x+margin<o.x+o.w&&s.y+s.size-margin>o.y&&s.y+margin<o.y+o.h;}
function sawY(o,x){return o.y+Math.sin(x*.018+o.phase)*o.amplitude;}
function advanceModern(s,level,press,held){const seg=level.segments[s.segment], n={...s},z=s.size; n.x+=seg.speed*DT;
 if(seg.index===level.segments.length-1&&n.x>=seg.end)return {s:n,dead:false,win:true};
 if(s.form==='cube'){
  // Inverted cube physics are solved in mirrored floor coordinates, then mapped to the world.
  const g=s.gravity,oldY=g===1?s.y:CEIL-s.y-z;let a=oldY,v=s.vy*g,ground=s.ground;
  if(press&&!ground){const idx=seg.objects.findIndex((o,i)=>o.kind==='orb'&&i!==s.used&&Math.hypot(n.x+z/2-(o.x+16),a+z/2-(o.y+16))<48);if(idx>=0){v=760;n.used=idx;}}
  if(ground&&(press||held)){v=JUMP;ground=false;}v-=G*DT;a+=v*DT;ground=false;if(a<=0){a=0;v=0;ground=true;}
  if(a+z>CEIL){a=CEIL-z;v=Math.min(0,v);}
  for(const o of seg.objects){if(o.x>n.x+z+3)break;if(o.x+o.w<n.x-3)continue;
   if(o.kind==='block'&&n.x+z-2>o.x&&n.x+2<o.x+o.w){const top=o.y+o.h;if(oldY>=top-1&&a<=top&&v<=0){a=top;v=0;ground=true;}else if(a<top-2&&a+z>o.y+2)return {s:n,dead:true};}
   if(o.kind==='pad'&&n.x+z>o.x&&n.x<o.x+o.w&&a<=2&&v<=0){v=990;ground=false;a=1;}
   if(o.kind==='spike'){const left=Math.max(n.x+4,o.x+3),right=Math.min(n.x+z-4,o.x+o.w-3);if(left<right&&a+z-3>o.y){const center=o.x+o.w/2,peak=o.y+o.h*(1-Math.abs(clamp(center,left,right)-center)/(o.w/2));if(a+4<peak-2)return {s:n,dead:true};}}
  }n.y=g===1?a:CEIL-a-z;n.vy=v*g;n.ground=ground;n.rotation=ground?Math.round(s.rotation/(Math.PI/2))*(Math.PI/2):s.rotation+DT*8.6*g;
 }else{
  if(s.form==='ship'){n.vy=clamp(s.vy+(held?950:-850)*s.gravity*DT,-390,390);n.y+=n.vy*DT;}
  if(s.form==='wave'){n.vy=(held?1:-1)*s.gravity*seg.speed*(s.mini?1.12:.84);n.y+=n.vy*DT;}
  if(s.form==='ufo'){n.vy=press?365*s.gravity:clamp(s.vy-880*s.gravity*DT,-430,430);n.y+=n.vy*DT;}
  if(s.form==='ball'){if(press&&s.ground){n.gravity=-s.gravity;n.ground=false;n.vy=0;}n.vy=clamp(n.vy-1750*n.gravity*DT,-570,570);n.y+=n.vy*DT;n.rotation=s.rotation+DT*9*n.gravity;}
  if(n.y<0||n.y+z>CEIL){if(s.form==='wave')return {s:n,dead:true};n.y=clamp(n.y,0,CEIL-z);n.vy=0;n.ground=true;}else if(s.form!=='ball'||n.y>0&&n.y+z<CEIL)n.ground=false;
  if(s.form==='ball'&&(n.y===0||n.y+z===CEIL))n.ground=true;
  if(s.form!=='ball')n.rotation=-Math.atan2(n.vy,seg.speed)*.7;
  for(const o of seg.objects){if(o.x>n.x+z+3)break;if(o.x+o.w<n.x-3)continue;if(o.kind==='wall'&&overlaps(n,o))return {s:n,dead:true};if(o.kind==='saw'){const cx=o.x+o.w/2,cy=sawY(o,n.x)+o.h/2,px=clamp(cx,n.x+4,n.x+z-4),py=clamp(cy,n.y+4,n.y+z-4);if(Math.hypot(cx-px,cy-py)<o.w*.41)return {s:n,dead:true};}}
 }
 if(seg.index<level.segments.length-1&&n.x+n.size>=seg.end-17){const next=level.segments[seg.index+1],size=next.mini?20:SIZE;const out=enterSection(n,next,n.x);out.y=clamp(n.y+(n.size-size)/2,0,CEIL-size);out.vy=clamp(n.vy,-390,390);out.ground=(next.mode==='cube'||next.mode==='ball')&&(next.gravity===1?out.y<=0:out.y+size>=CEIL);return {s:out,dead:false,win:false};}
 return {s:n,dead:false,win:false};
}
function advance(s,level,press,held){return level.modern?advanceModern(s,level,press,held):advanceClassic(s,level,press,held);}

if(typeof module!=='undefined'&&module.exports){module.exports={levels,advance,state,initialAt,DT,patterns,CHUNK,CEIL,enterSection};return;}
const $=id=>document.getElementById('nd-'+id),canvas=$('canvas'),ctx=canvas.getContext('2d');
let levelIndex=0,level=levels[0],player=state(),mode='ready',practice=false,attempt=0,checkpoint=0,held=false,press=false,raf=0,last=0,acc=0,particles=[],trail=[],bestRun=0,retryAt=0;
const key=()=>`games_neondash_best_${levelIndex}`;
const percent=()=>Math.min(100,Math.floor(player.x/level.length*100));
function hud(){const p=percent();$('progress').textContent=p+'%';$('bar').style.width=p+'%';$('best').textContent=(Number(gameRecordGet(key()))||0)+'%';$('attempt').textContent=attempt;$('checkpoint').textContent=practice?'Gyakorlás · '+Math.floor(checkpoint/level.length*100)+'%':'Normál menet';$('pause').textContent=mode==='paused'?'Folytatás':'Szünet';const form=player.form||'cube';$('form').textContent=modeNames[form]+(player.mini?' · Mini':'')+(player.gravity===-1?' · Fordítva':'');$('form').style.color=modeColors[form];}
function overlay(title,desc,button){$('title').textContent=title;$('description').textContent=desc;$('start').textContent=button;$('overlay').classList.add('active');}
function hide(){ $('overlay').classList.remove('active'); }
function release(){held=false;press=false;}
function resetReady(){mode='ready';attempt=0;checkpoint=0;player=initialAt(level);bestRun=0;release();trail=[];particles=[];hud();overlay(level.name,level.difficulty+' · '+Math.round(level.duration||level.length/level.speed)+' mp · '+(practice?'Gyakorlómód, XP és rekord nélkül.':'Juss el a pálya végéig!'),'Indítás');draw();}
function start(from=0){attempt++;player=initialAt(level,from);mode='running';last=0;acc=0;retryAt=0;release();trail=[];particles=[];hide();hud();schedule();}
function schedule(){if(!raf)raf=requestAnimationFrame(loop);}
function finish(win){if(mode!=='running')return;mode=win?'won':'dead';release();const p=win?100:Math.min(99,percent());bestRun=Math.max(bestRun,p);
 if(!practice){const old=Number(gameRecordGet(key()))||0;gameAccountResult(key(),p,win,true);if(p>old)gameRecordSet(key(),p);}
 for(let i=0;i<24;i++){const a=i*Math.PI/12;particles.push({x:player.x+14,y:player.y+14,vx:Math.cos(a)*(70+i*5),vy:Math.sin(a)*(70+i*5),life:.55});}
 hud();if(win)overlay('Pálya teljesítve!',`${attempt}. próbálkozás · 100%${practice?' · gyakorlás':''}`,'Újra');else {overlay('Ütközés!',`${p}% · ${practice?'Folytatás az ellenőrzőponttól':'Új próbálkozás a pálya elejéről'}`,'Újrapróbálás');retryAt=performance.now()+800;}
}
function toggle(){if(mode==='running'){mode='paused';release();overlay('Szünet','A menet megállt.','Folytatás');}else if(mode==='paused'){mode='running';last=0;acc=0;hide();schedule();}hud();}
function action(){if(mode==='ready'||mode==='dead'||mode==='won'){if(mode==='won')checkpoint=0;start(practice?checkpoint:0);return;}if(mode==='paused'){toggle();return;}press=true;held=true;}
function loop(t){raf=0;if(activeGame!=='neondash')return;const elapsed=last?Math.min(.075,(t-last)/1000):0;last=t;
 if(mode==='running'){acc+=elapsed;while(acc>=DT&&mode==='running'){const prevSeg=player.segment;const r=advance(player,level,press,held);press=false;player=r.s;if(level.modern&&prevSeg!==player.segment){trail=[];if(practice)checkpoint=level.segments[player.segment].start;}acc-=DT;if(r.dead){finish(false);break;}if(r.win){finish(true);break;}if(practice&&!level.modern&&player.ground&&player.y===0){const candidate=220+Math.floor((player.x-220)/CHUNK)*CHUNK;if(candidate>checkpoint&&player.x-candidate<55&&!level.objects.some(o=>o.x<candidate+100&&o.x+o.w>candidate-40))checkpoint=candidate;}}
 trail.push({x:player.x,y:player.y,life:.24});if(trail.length>24)trail.shift();hud();}
 for(const a of trail)a.life-=elapsed;trail=trail.filter(a=>a.life>0);for(const a of particles){a.life-=elapsed;a.x+=a.vx*elapsed;a.y+=a.vy*elapsed;a.vy-=300*elapsed;}particles=particles.filter(a=>a.life>0);draw();
 if(mode==='dead'&&retryAt&&t>=retryAt&&$('auto').checked){start(practice?checkpoint:0);return;}
 if(mode==='running'||particles.length||(mode==='dead'&&$('auto').checked))schedule();}
function draw(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const dpr=Math.min(matchMedia('(pointer:coarse)').matches?1.2:2,window.devicePixelRatio||1),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const scale=Math.min(w/(level.modern?650:560),h/(level.modern?344:340)),W=w/scale,H=h/scale,ground=level.modern?(H+CEIL)/2:H*.77,anchor=W*.23,cam=player.x-anchor,xx=x=>x-cam,yy=y=>ground-y;const seg=level.modern?level.segments[player.segment||0]:null;const tint=seg?modeColors[seg.mode]:level.color;ctx.setTransform(scale,0,0,scale,0,0);
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,level.bg);grad.addColorStop(1,'#080c1c');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle=level.color+'21';ctx.lineWidth=1;for(let x=-(cam*.35%48+48)%48;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,ground);ctx.stroke();}for(let y=ground;y>0;y-=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 ctx.fillStyle=level.color+'18';for(let i=-1;i<Math.ceil(W/100)+2;i++){let x=i*100-(cam*.18%100);ctx.beginPath();ctx.moveTo(x-70,ground);ctx.lineTo(x+10,ground-100-(i%3)*20);ctx.lineTo(x+80,ground);ctx.fill();}
 ctx.fillStyle='#11162d';ctx.fillRect(0,ground,W,H-ground);ctx.strokeStyle=tint;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,ground);ctx.lineTo(W,ground);ctx.stroke();ctx.strokeStyle=level.color+'30';ctx.lineWidth=1;for(let x=-(cam%40+40)%40;x<W;x+=40){ctx.strokeRect(x,ground+6,40,40);}
 if(level.modern){ctx.fillStyle='#11162d';ctx.fillRect(0,0,W,ground-CEIL);ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,ground-CEIL);ctx.lineTo(W,ground-CEIL);ctx.stroke();
  for(const next of level.segments.slice(1)){const x=xx(next.start);if(x<-60||x>W+60)continue;const color=modeColors[next.mode];ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color+'22';ctx.lineWidth=3;ctx.shadowColor=color;ctx.shadowBlur=10;ctx.beginPath();ctx.ellipse(x,yy(CEIL/2),17,CEIL/2-9,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.setLineDash([5,6]);ctx.strokeStyle=color+'88';ctx.beginPath();ctx.moveTo(x,yy(CEIL-5));ctx.lineTo(x,yy(5));ctx.stroke();ctx.setLineDash([]);ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(modeNames[next.mode]+(next.mini?' MINI':'')+(next.gravity===-1?' ↕':'')+(next.speed>level.speed?' »':''),x,yy(CEIL)+15);ctx.restore();}}
 for(const o of level.objects){let x=xx(o.x),y=yy(o.y);if(x+o.w<0)continue;if(x>W)break;ctx.save();if(o.flip){ctx.translate(0,2*ground-CEIL);ctx.scale(1,-1);}ctx.lineWidth=2;ctx.strokeStyle='#e7eaff';if(o.kind==='spike'){ctx.fillStyle='#ff537b';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+o.w/2,y-o.h);ctx.lineTo(x+o.w,y);ctx.closePath();ctx.fill();ctx.stroke();}else if(o.kind==='block'||o.kind==='wall'){ctx.fillStyle='#283856';ctx.strokeStyle=tint;ctx.fillRect(x,y-o.h,o.w,o.h);ctx.strokeRect(x+1,y-o.h+1,o.w-2,o.h-2);ctx.strokeStyle=tint+'55';for(let z=x+8;z<x+o.w-5;z+=20)ctx.strokeRect(z,y-o.h+7,12,Math.max(4,o.h-14));}else if(o.kind==='pad'){ctx.fillStyle='#ffe45f';ctx.fillRect(x,y-7,o.w,7);ctx.fillStyle='#fff5b0';ctx.fillRect(x+4,y-10,o.w-8,3);}else if(o.kind==='saw'){ctx.translate(x+o.w/2,yy(sawY(o,player.x)+o.h/2));ctx.rotate(player.x*.025);ctx.fillStyle='#ff537b';ctx.beginPath();for(let i=0;i<24;i++){let a=i*Math.PI/12,r=o.w*(i%2?.33:.5);let px=Math.cos(a)*r,py=Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#20243a';ctx.beginPath();ctx.arc(0,0,o.w*.15,0,Math.PI*2);ctx.fill();}else if(o.kind==='orb'){ctx.strokeStyle='#ffe45f';ctx.fillStyle='#ffe45f35';ctx.beginPath();ctx.arc(x+16,y-16,15,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(x+16,y-16,7,0,Math.PI*2);ctx.stroke();}ctx.restore();}
 if(practice&&checkpoint){const x=xx(checkpoint);ctx.fillStyle='#58f2b1';ctx.fillRect(x,ground-66,3,66);ctx.fillRect(x,ground-66,22,14);}
 const end=xx(level.length);if(end<W&&end>0){ctx.strokeStyle='#8effc1';ctx.lineWidth=5;ctx.strokeRect(end,ground-142,35,142);ctx.fillStyle='#8effc133';ctx.fillRect(end,ground-142,35,142);}
 for(const a of trail){ctx.globalAlpha=Math.max(0,a.life/.24)*.35;ctx.fillStyle=level.color;ctx.fillRect(xx(a.x)+6,yy(a.y)-SIZE+6,16,16);}ctx.globalAlpha=1;
 if(mode!=='dead'){const form=player.form||'cube',z=player.size||SIZE,r=z/2;ctx.save();ctx.translate(xx(player.x)+r,yy(player.y)-r);ctx.rotate(player.rotation);ctx.scale(z/SIZE,z/SIZE);ctx.shadowColor=tint;ctx.shadowBlur=10;ctx.fillStyle=tint;ctx.strokeStyle='#fff';ctx.lineWidth=2;
  if(form==='cube'){ctx.fillRect(-14,-14,28,28);ctx.shadowBlur=0;ctx.strokeRect(-13,-13,26,26);ctx.fillStyle='#10213a';ctx.fillRect(-8,-7,5,7);ctx.fillRect(3,-7,5,7);ctx.fillRect(-6,5,12,3);}
  else if(form==='ship'){ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-12,-11);ctx.lineTo(-7,0);ctx.lineTo(-12,11);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#10213a';ctx.fillRect(0,-3,6,6);}
  else if(form==='wave'){ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-10,-10);ctx.lineTo(-5,0);ctx.lineTo(-10,10);ctx.closePath();ctx.fill();ctx.stroke();}
  else if(form==='ball'){ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#10213a';ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.moveTo(0,-10);ctx.lineTo(0,10);ctx.stroke();}
  else {ctx.beginPath();ctx.ellipse(0,4,14,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,0,8,Math.PI,0);ctx.fill();ctx.stroke();}ctx.restore();}
 for(const a of particles){ctx.globalAlpha=Math.max(0,a.life/.55);ctx.fillStyle=level.color;ctx.fillRect(xx(a.x),yy(a.y),5,5);}ctx.globalAlpha=1;
}
$('start').onclick=()=>{action();release();};$('restart').onclick=()=>{checkpoint=0;start();};$('pause').onclick=toggle;$('level').onchange=()=>{levelIndex=Number($('level').value);level=levels[levelIndex];resetReady();};$('practice').onchange=()=>{practice=$('practice').checked;resetReady();};$('auto').onchange=()=>{if(mode==='dead'&&$('auto').checked){retryAt=performance.now()+800;schedule();}};
canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture?.(e.pointerId);action();});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
window.addEventListener('keydown',e=>{if(activeGame!=='neondash'||document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.ctrlKey||e.altKey||e.metaKey)return;if(['Space','ArrowUp','KeyW'].includes(e.code)){if(e.target?.tagName==='BUTTON'&&e.code==='Space')return;e.preventDefault();if(!e.repeat)action();}else if(e.code==='KeyP'&&!e.repeat){e.preventDefault();toggle();}});window.addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code))release();});window.addEventListener('blur',()=>{release();if(activeGame==='neondash'&&mode==='running')toggle();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeGame==='neondash'&&mode==='running')toggle();});
new ResizeObserver(()=>{if(activeGame==='neondash')draw();}).observe(canvas);
window.initNeonDash=()=>{levelIndex=Number($('level').value)||0;level=levels[levelIndex];practice=$('practice').checked;resetReady();};window.stopNeonDash=()=>{cancelAnimationFrame(raf);raf=0;mode='ready';release();};
})();
