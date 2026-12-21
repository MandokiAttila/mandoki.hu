/* V47: original, local Battle Royale rules + landscape for Mandoki Arena.
   The 1v1 engine remains responsible for grid building, physics, the player
   camera, settings and rendering. This mode does not write ranked results. */
(function(root){
'use strict';
const HALF=165, PLAYERS=30, BOT_COUNT=PLAYERS-1, COST=10;
const MATERIALS=['wood','brick','metal'];
const MATERIAL_LABEL={wood:'Fa',brick:'Tégla',metal:'Fém'};
const COLORS=['#8c99a3','#63b981','#58a9e5','#af86f0','#f4bd4e'];
const RARITY=['Alap','Ritka','Kiváló','Epikus','Legendás'];
const MULT=[.9,1,1.08,1.15,1.23];
const PROFILES={
 rifle:{label:'Gépkarabély',short:'Karabély',capacity:30,delay:.112,reload:1.55,damage:24,head:40,structure:28,visual:'rifle',recoil:.013,kick:.006,side:.004,reserve:75},
 shotgun:{label:'Sörétes',short:'Sörétes',capacity:6,delay:.73,reload:2.05,damage:14,head:20,structure:10,visual:'shotgun',pellets:9,recoil:.035,kick:.016,side:.008,reserve:18},
 sniper:{label:'Mesterlövész',short:'Mesterlövész',capacity:3,delay:1.25,reload:2.6,damage:85,head:150,structure:70,visual:'sniper',recoil:.043,kick:.023,side:.009,reserve:9},
 pistol:{label:'Marokfegyver',short:'Pisztoly',capacity:12,delay:.25,reload:1.1,damage:28,head:43,structure:22,visual:'rifle',recoil:.018,kick:.008,side:.006,reserve:42},
 smg:{label:'Kompakt automata',short:'SMG',capacity:28,delay:.083,reload:1.4,damage:16,head:22,structure:20,visual:'rifle',recoil:.010,kick:.006,side:.008,reserve:84},
 carbine:{label:'Könnyű karabély',short:'Könnyű AR',capacity:20,delay:.19,reload:1.35,damage:33,head:51,structure:31,visual:'rifle',recoil:.021,kick:.008,side:.004,reserve:60},
 marksman:{label:'Precíziós karabély',short:'DMR',capacity:8,delay:.42,reload:1.9,damage:52,head:86,structure:43,visual:'sniper',recoil:.030,kick:.014,side:.006,reserve:24},
 lmg:{label:'Nehéz automata',short:'LMG',capacity:50,delay:.14,reload:2.7,damage:26,head:36,structure:33,visual:'rifle',recoil:.018,kick:.01,side:.01,reserve:100},
 heavyshot:{label:'Nehéz sörétes',short:'Nehéz SG',capacity:3,delay:1.04,reload:2.35,damage:17,head:24,structure:14,visual:'shotgun',pellets:8,recoil:.052,kick:.024,side:.011,reserve:12}
};
const GUNS=Object.keys(PROFILES);
const ITEM_LABEL={medkit:'Gyógycsomag',shield:'Pajzsital'};
const TIERS=[
 {name:'Kezdő',pace:4.15,delay:1.3,spread:1.35,range:18,damage:.49,build:.03},
 {name:'Átlagos',pace:5.0,delay:.91,spread:.88,range:23,damage:.63,build:.11},
 {name:'Erős',pace:5.9,delay:.65,spread:.56,range:29,damage:.76,build:.22},
 {name:'Elit',pace:6.7,delay:.48,spread:.36,range:35,damage:.88,build:.34}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const between=(a,b,t)=>a+(b-a)*t;
const pick=(arr,rng=Math.random)=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))];
function rngFor(seed){let x=seed>>>0||1;return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);}
function rarity(rng=Math.random){const x=rng();return x<.38?0:x<.70?1:x<.88?2:x<.97?3:4;}
/* V50 – Original cosmetic gestures. All coordinates are avatar-local IK
   targets, never physics or damage. No external animation/music assets. */
const EMOTES=Object.freeze({
 lsign:{label:'Take the L',symbol:'L',duration:5.6},
 wave:{label:'Integetés',symbol:'👋',duration:3.2},
 robot:{label:'Robot',symbol:'🤖',duration:5.4},
 clap:{label:'Taps',symbol:'👏',duration:3.8},
 victory:{label:'Győzelem',symbol:'★',duration:4.3},
 goofy:{label:'Goofy',symbol:'😜',duration:5.8},
 shuffle:{label:'Shuffle',symbol:'♫',duration:5.4},
 salute:{label:'Tisztelgés',symbol:'✦',duration:3.1}
});
const EMOTE_IDS=Object.keys(EMOTES);
const EMOTE_CANCEL=new Set(['forward','back','left','right','jump','sprint','crouch','shoot','scope','reload','door','edit','pickaxe','rifle','shotgun','sniper','wall','floor','ramp','roof','br-material']);
const cancelsEmote=id=>EMOTE_CANCEL.has(id)||id.startsWith('br-slot-');
function activeEmote(f,now){
 const a=f?.emote,p=a&&EMOTES[a.id];return p&&Number.isFinite(a.start)&&now>=a.start-.001&&now-a.start<p.duration?{id:a.id,time:Math.max(0,now-a.start)}:null;
}
function emoteWire(f,now){
 const a=activeEmote(f,now);return a?[a.id,+a.time.toFixed(2)]:null;
}
function validEmoteWire(value){
 return value==null||Array.isArray(value)&&value.length===2&&typeof value[0]==='string'&&Object.hasOwn(EMOTES,value[0])&&typeof value[1]==='number'&&Number.isFinite(value[1])&&value[1]>=0&&value[1]<=EMOTES[value[0]].duration;
}
function remoteEmote(value,now,age){
 if(!validEmoteWire(value)||!value||age>.8)return null;
 const time=value[1]+Math.max(0,age);
 return time<EMOTES[value[0]].duration?{id:value[0],start:now-time}:null;
}
function emotePose(id,t){
 if(!Object.hasOwn(EMOTES,id)||!Number.isFinite(t)||t<0||t>=EMOTES[id].duration)return null;
 const fade=Math.min(1,t/.19,(EMOTES[id].duration-t)/.22),phase=t*Math.PI*2;
 const sin=(rate,offset=0)=>Math.sin(phase*rate+offset),cos=(rate,offset=0)=>Math.cos(phase*rate+offset);
 const pose={weight:clamp(fade,0,1),hip:[0,.926,0],body:[0,0,0],head:[0,0,0],hands:[[-.40,1.05,-.13],[.40,1.05,-.13]],feet:[[-.164,.105,-.04],[.164,.105,.04]],handRot:[[0,0,0],[0,0,0]],footRot:[[0,0,0],[0,0,0]],letter:false};
 const bounce=(rate,amount=.05)=>pose.hip[1]-=amount*(1+cos(rate))/2;
 switch(id){
 case 'lsign':
  // Original L-shaped holographic sign + alternating sideways heel shuffle.
  bounce(2.15,.095);pose.hip[0]=.065*sin(1.075);pose.body=[.025,.17*sin(1.075),.14*sin(1.075)];pose.head=[-.06,-.13*sin(1.075),-.10*sin(1.075)];
  pose.hands=[[-.48,1.08,-.10],[.26,1.79,-.29]];pose.handRot[1]=[-.28,.15,-.22];pose.letter=true;
  for(let i=0;i<2;i++){const side=i?1:-1,k=(1+sin(1.075,i*Math.PI))/2;pose.feet[i]=[side*(.18+.23*k),.105+.14*k*k,-.20*k];pose.footRot[i]=[-.22*k,side*.26,0];}
  break;
 case 'wave':
  pose.hands[1]=[.43+.09*sin(2.3),1.69+.06*cos(2.3),-.22];pose.handRot[1]=[-.2,0,.60*sin(2.3)];pose.body[2]=.04*sin(1);pose.head[2]=-.08;break;
 case 'robot':
  {const step=Math.floor(t*5),a=sin(1.1),f=Math.sin(step*Math.PI/2),g=Math.cos(step*Math.PI/2);
  bounce(1.1,.035);pose.body=[.07*g,.28*f,.12*g];pose.head=[-.08*g,-.20*f,.12*f];
  pose.hands=[[-.40-.10*g,1.30+.24*f,-.30],[.40+.10*g,1.30-.24*f,-.30]];pose.handRot=[[0,.6,-.6],[0,-.6,.6]];
  pose.feet=[[-.21,.105+.06*Math.max(a,0),-.08*f],[.21,.105+.06*Math.max(-a,0),.08*f]];}break;
 case 'clap':
  {const sep=.075+.28*(1+cos(2.7))/2;bounce(2.7,.045);pose.hands=[[-sep,1.43,-.44],[sep,1.43,-.44]];pose.handRot=[[0,.6,1.1],[0,-.6,-1.1]];pose.head[0]=.06*sin(2.7);}break;
 case 'victory':
  bounce(1.5,.075);pose.body[2]=.09*sin(.75);pose.hands=[[-.42,1.80+.08*sin(1.5),-.13],[.42,1.80-.08*sin(1.5),-.13]];pose.handRot=[[0,0,-.25],[0,0,.25]];
  pose.feet=[[-.26,.105+.08*Math.max(sin(.75),0),-.08],[.26,.105+.08*Math.max(-sin(.75),0),.08]];break;
 case 'goofy':
  bounce(2.2,.10);pose.hip[0]=.10*sin(1.1);pose.body=[.08*cos(1.1),.29*sin(1.1),.23*sin(1.1)];pose.head=[.12*sin(2.2),-.20*sin(1.1),-.22*sin(1.1)];
  pose.hands=[[-.45-.05*cos(2.2),1.37+.34*sin(1.1),-.28],[.45+.05*cos(2.2),1.37-.34*sin(1.1),-.28]];
  pose.handRot=[[.15,0,-.7*sin(1.1)],[.15,0,.7*sin(1.1)]];
  for(let i=0;i<2;i++){const side=i?1:-1,a=sin(1.1,i*Math.PI);pose.feet[i]=[side*(.17+.20*Math.max(a,0)),.105+.20*Math.max(a,0),-.15*a];pose.footRot[i]=[-.28*a,side*.35,0];}break;
 case 'shuffle':
  bounce(2.6,.065);pose.hip[0]=.11*sin(1.3);pose.body=[.09,.20*sin(1.3),-.13*sin(1.3)];
  for(let i=0;i<2;i++){const side=i?1:-1,a=sin(1.3,i*Math.PI);pose.hands[i]=[side*(.37+.08*cos(1.3)),1.28+.18*a,-.25+.13*a];pose.feet[i]=[side*(.19+.10*side*sin(1.3)),.105+.12*Math.max(a,0),.25*a];pose.footRot[i]=[-.11*a,side*.12,0];}break;
 case 'salute':
  pose.hands[1]=[.22,1.70,-.31];pose.handRot[1]=[-.07,0,-1.15];pose.hands[0]=[-.33,1.02,.04];pose.head=[-.04,0,0];pose.body=[-.03,0,0];break;
 }
 return pose;
}

function recoil(player,engine,tool,aim,rng=Math.random){
 const p=PROFILES[tool];if(!p)return;
 const scale=aim?.84:1;
 // Lasting aim displacement plus a short camera impulse. Mouse input can
 // compensate the lasting displacement; automatic fire does not reset aim.
 player.pitch=clamp(player.pitch+p.recoil*scale,-1.34,1.32);
 player.yaw+=(rng()-.5)*2*p.side*scale;
 engine.kick=Math.min(.09,(Number(engine.kick)||0)*.35+p.kick*scale);
}
function zonePlan(seed){
 const rng=rngFor(seed^0x9e3779b9), phases=[];
 let x=0,z=0,r=157,t=0;
 for(const [hold,shrink,next] of [[70,50,116],[31,42,70],[21,32,36],[16,25,17],[12,21,7],[8,16,2]]){
  const angle=rng()*Math.PI*2,dist=(r-next)*(.33+rng()*.42);
  const nx=x+Math.sin(angle)*dist,nz=z+Math.cos(angle)*dist;
  phases.push({from:{x,z,r},to:{x:nx,z:nz,r:next},start:t,hold,shrink,end:t+hold+shrink});
  t+=hold+shrink;x=nx;z=nz;r=next;
 }
 return phases;
}
function zoneAt(plan,clock){
 let i=plan.findIndex(p=>clock<p.end);if(i<0){const last=plan[plan.length-1];return {...last.to,next:last.to,phase:plan.length,remaining:0,closing:true,dps:18};}
 const p=plan[i],local=clock-p.start,k=clamp((local-p.hold)/p.shrink,0,1);
 return {x:between(p.from.x,p.to.x,k),z:between(p.from.z,p.to.z,k),r:between(p.from.r,p.to.r,k),next:p.to,phase:i+1,remaining:Math.ceil(k>0?p.end-clock:p.start+p.hold-clock),closing:k>0,dps:[1,2,4,6,9,13][i]};
}
/* V47.1: distinct per-mode bindings sharing movement/build/interaction. */
const BR_BINDINGS={
 'br-slot-0':['1. felszereléshely','Digit2'],
 'br-slot-1':['2. felszereléshely','Digit3'],
 'br-slot-2':['3. felszereléshely','Digit4'],
 'br-slot-3':['4. felszereléshely','Digit5'],
 'br-slot-4':['5. felszereléshely','Digit6'],
 'br-material':['Építőanyag váltása','KeyQ'],
 'br-inventory':['Felszerelés (inventory)','Tab']
};
const BR_DEFAULTS=Object.fromEntries(Object.entries(BR_BINDINGS).map(([k,v])=>[k,v[1]]));
const CLASSIC_ONLY=new Set(['rifle','shotgun','sniper']);
const LOOT_CATEGORIES={
 assault:'Gépkarabélyok',smg:'SMG-k',shotgun:'Sörétesek',precision:'Mesterlövész / DMR',
 pistol:'Pisztolyok',lmg:'Nehéz automaták',healing:'Gyógyító tárgyak',shield:'Pajzsitalok'
};
const LOOT_DEFAULTS=Object.fromEntries(Object.keys(LOOT_CATEGORIES).map(k=>[k,0]));
const categoryFor=id=>({rifle:'assault',carbine:'assault',smg:'smg',shotgun:'shotgun',heavyshot:'shotgun',sniper:'precision',marksman:'precision',pistol:'pistol',lmg:'lmg',medkit:'healing',shield:'shield'})[id];
const validKey=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(v)&&!['Escape','Unidentified','Process'].includes(v);
function normalizeLoot(saved){
 const out={...LOOT_DEFAULTS};
 for(const k of Object.keys(out)){const v=saved?.[k];if(Number.isInteger(v)&&v>=0&&v<=5)out[k]=v;}
 return out;
}
function modeKeys(keys,brKeys,mode){
 return mode==='br'?{...Object.fromEntries(Object.entries(keys).filter(([a])=>!CLASSIC_ONLY.has(a))),...brKeys}:keys;
}
function normalizeBRKeys(keys,saved){
 const used=new Set(Object.entries(keys).filter(([a])=>!CLASSIC_ONLY.has(a)).map(([,v])=>v));
 const fallback=['Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','KeyQ','Tab','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','KeyB','KeyN','KeyM','BracketLeft','BracketRight','Comma','Period','Slash','Semicolon','Quote',...Array.from({length:10},(_,i)=>'Numpad'+i)];
 const result={};
 // Persist intentional overlaps. Only allocate an unused key for missing values.
 for(const a of Object.keys(BR_BINDINGS)){const v=saved?.[a];if(validKey(v)){result[a]=v;used.add(v);}}
 for(const a of Object.keys(BR_BINDINGS)){
  if(result[a])continue;
  const v=[BR_DEFAULTS[a],...fallback].find(v=>!used.has(v))||BR_DEFAULTS[a];
  result[a]=v;used.add(v);
 }
 return Object.fromEntries(Object.keys(BR_BINDINGS).map(a=>[a,result[a]]));
}
function domain(action){return Object.hasOwn(BR_BINDINGS,action)?2:CLASSIC_ONLY.has(action)?1:3;}
function bindConflicts(keys,brKeys,action,code){
 const all={...keys,...brKeys};return Object.keys(all).filter(a=>a!==action&&all[a]===code&&(domain(a)&domain(action)));
}
function rebindKey(keys,brKeys,action,code,confirmed=false){
 if(!validKey(code)||!Object.hasOwn(keys,action)&&!Object.hasOwn(brKeys,action))return false;
 const target=Object.hasOwn(brKeys,action)?brKeys:keys;
 if(target[action]===code)return true;
 if(!confirmed&&bindConflicts(keys,brKeys,action,code).length)return false;
 target[action]=code;return true;
}
const BUILD_TOOLS=['wall','floor','ramp','roof'],MOVE_ACTIONS=['forward','back','left','right','jump','sprint','crouch'];
function isBuildTool(tool){return BUILD_TOOLS.includes(tool);}
function resolveActions(keys,brKeys,mode,code,state={}){
 const map=modeKeys(keys,brKeys,mode),matched=Object.keys(map).filter(a=>map[a]===code);
 if(!matched.length)return [];
 const has=a=>matched.includes(a),tool=state.tool,building=isBuildTool(tool);
 // Menu/inventory actions intentionally consume a shared key.
 if(has('br-inventory')&&mode==='br')return ['br-inventory'];
 if(has('emote')&&!state.airborne&&!state.editing)return ['emote'];
 if(has('help'))return ['help'];
 const out=MOVE_ACTIONS.filter(has);
 if(state.airborne)return out;
 if(state.editing){
  if(has('edit'))return [...out,'edit'];
  if(has('scope'))return [...out,'scope'];
  if(has('reload')||has('shoot')){
   if(has('reload'))out.push('reload');
   if(has('shoot'))out.push('shoot');
   return out;
  }
  // Selecting a tool is still permitted to leave editing.
 }
 const material=mode==='br'&&has('br-material')&&!state.editing;
 const builds=BUILD_TOOLS.filter(has),weapons=matched.filter(a=>a==='pickaxe'||CLASSIC_ONLY.has(a)||a.startsWith('br-slot-'));
 const usable=weapons.filter(a=>!a.startsWith('br-slot-')||state.slots?.[Number(a.slice(-1))]!==null);
 const currentWeapon=usable.find(a=>a===tool||a.startsWith('br-slot-')&&state.slots?.[Number(a.slice(-1))]?.id===tool);
 const next=(items,current)=>items.length?items[(items.indexOf(current)+1)%items.length]:null;
 let selection=null;
 if(building){
  if(material&&(!builds.length||builds.includes(tool)))selection='br-material';
  else if(builds.some(a=>a!==tool))selection=next(builds,tool);
  else if(material)selection='br-material';
  else if(usable.length)selection=next(usable,currentWeapon);
  else if(builds.length)selection=builds[0];
 }else if(builds.length)selection=builds[0];
 else if(usable.length)selection=next(usable,currentWeapon);
 if(selection)out.push(selection);
 // Two mutually exclusive context interactions never run back-to-back.
 // Movement, aim, and fire can deliberately share a physical button.
 if(!selection){
  if(has('edit'))out.push('edit');
  else if(has('door'))out.push('door');
  if(has('reload'))out.push('reload');
 }
 if(has('scope'))out.push('scope');
 if(has('shoot'))out.push('shoot');
 return out;
}
function swapSlots(inv,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=5||to>=5||from===to||!inv.slots[from])return false;
 [inv.slots[from],inv.slots[to]]=[inv.slots[to],inv.slots[from]];
 if(inv.selected===from)inv.selected=to;else if(inv.selected===to)inv.selected=from;
 return true;
}
function lootSlot(inv,id,prefs){
 const cat=categoryFor(id),want=(prefs?.[cat]||0)-1;
 if(want>=0&&want<5&&!inv.slots[want])return want;
 const reserved=new Set(Object.entries(prefs||{}).filter(([k,v])=>k!==cat&&Number.isInteger(v)&&v>0&&v<=5).map(([,v])=>v-1));
 const free=inv.slots.map((v,i)=>v===null?i:-1).filter(i=>i>=0);
 const next=free.find(i=>!reserved.has(i))??free[0]??-1;
 if(next>=0){
  // If a different category occupies the preferred slot, relocate it to the
  // free slot instead of destroying or dropping it; keep the active item active.
  if(want>=0&&want<5&&categoryFor(inv.slots[want]?.id)!==cat){
   swapSlots(inv,want,next);return want;
  }
  return next;
 }
 return inv.selected;
}

function makeInventory(){return {slots:Array(5).fill(null),selected:-1,mats:{wood:0,brick:0,metal:0},material:'wood'};}
function collect(inv,item,ammo,prefs={}){
 if(PROFILES[item.id]){
  const p=PROFILES[item.id];
  const duplicate=inv.slots.findIndex(v=>v?.id===item.id);
  if(duplicate>=0){
   const slot=inv.slots[duplicate];slot.rarity=Math.max(slot.rarity,item.rarity);slot.reserve=Math.min(p.reserve*4,slot.reserve+(item.reserve??p.reserve)+(item.loaded??p.capacity));
   return {ok:true,index:duplicate,duplicate:true};
  }
  let index=lootSlot(inv,item.id,prefs);
  if(index<0||index>=5)return {ok:false};
  const replaced=inv.slots[index];
  const dropped=replaced?{...replaced,loaded:ammo[replaced.id]||0}:null;
  if(replaced)delete ammo[replaced.id];
  inv.slots[index]={id:item.id,rarity:clamp(item.rarity|0,0,4),reserve:clamp(item.reserve??p.reserve,0,p.reserve*4)};
  ammo[item.id]=clamp(item.loaded??p.capacity,0,p.capacity);
  return {ok:true,index,dropped};
 }
 if(ITEM_LABEL[item.id]){
  const duplicate=inv.slots.findIndex(v=>v?.id===item.id);
  if(duplicate>=0){
   const slot=inv.slots[duplicate],amount=Math.min(3-slot.count,item.count||1);
   if(amount<=0)return {ok:false};
   slot.count+=amount;return {ok:true,index:duplicate,left:(item.count||1)-amount,duplicate:true};
  }
  let index=lootSlot(inv,item.id,prefs);
  if(index<0||index>=5)return {ok:false};
  const replaced=inv.slots[index],dropped=replaced?{...replaced,loaded:ammo[replaced.id]||0}:null;
  if(replaced)delete ammo[replaced.id];
  inv.slots[index]={id:item.id,rarity:1,count:Math.min(3,item.count||1)};
  return {ok:true,index,dropped};
 }
 return {ok:false};
}
function reload(inv,id,ammo){
 const slot=inv.slots.find(v=>v?.id===id),p=PROFILES[id];if(!slot||!p)return 0;
 const n=Math.max(0,Math.min(p.capacity-(ammo[id]||0),slot.reserve));
 ammo[id]=(ammo[id]||0)+n;slot.reserve-=n;return n;
}
function grant(inv,kind,n){inv.mats[kind]=clamp((inv.mats[kind]||0)+n,0,999);}
function pay(inv,kind){if(inv.mats[kind]<COST)return false;inv.mats[kind]-=COST;return true;}
/* Hand-authored, seamless procedural game textures; created once per match. */
function makeSurface(kind,seed=48){
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),R=rngFor(seed+Array.from(kind).reduce((a,v)=>a+v.charCodeAt(0),0)),N=256;
 const fill=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
 const palettes={grass:['#6d985d','#568345','#719d5a','#85a769'],road:['#636b6a','#535c5b','#707a78','#7e8580'],dirt:['#a69062','#927c53','#bdab79','#9d8b63'],field:['#9b7952','#765c3d','#ab875e','#a98c65'],stone:['#959d99','#747c79','#aab0a6','#7f8987'],leaves:['#477a4c','#38683e','#548956','#65914c'],water:['#538e93','#437c84','#68a5a6','#4c8f99'],wood:['#b68b55','#976a40','#c39b63','#a97c4a'],brick:['#b46e51','#92513d','#c08061','#ac745b'],metal:['#8c9da1','#697d84','#a3b2b5','#7c8e93'],roof:['#8e5e49','#764937','#aa745b','#95634d']};
 const p=palettes[kind]||palettes.dirt;
 fill(p[0],0,0,N,N);
 if(kind==='wood'){
  for(let row=0;row<8;row++){
   const y=row*32;fill(pick(p,R),0,y,N,32);
   fill('#574331',0,y,N,2);fill('#dfb47b',0,y+2,N,1);
   const shift=row%2?128:0;
   for(let x=shift-256;x<N;x+=128){fill('#63492f',x,y+3,2,28);fill('#e2bd82',x+2,y+3,1,28);}
   for(let j=0;j<20;j++){g.globalAlpha=.22;fill(j%2?'#704927':'#f1cf91',R()*N,y+5+R()*23,8+R()*50,1);g.globalAlpha=1;}
   for(const x of [10,118,138,246]){g.fillStyle='#594c3d';g.beginPath();g.arc(x,y+7,1.8,0,Math.PI*2);g.fill();}
  }
 }else if(kind==='brick'||kind==='roof'){
  const mortar=kind==='brick'?'#d4c3a6':'#3e3834';fill(mortar,0,0,N,N);
  for(let row=0;row<8;row++)for(let x=(row%2?-32:0);x<N;x+=64){
   const y=row*32;fill(pick(p,R),x+2,y+2,60,28);fill(kind==='brick'?'#d39473':'#a18c75',x+3,y+3,58,2);
   fill(kind==='brick'?'#874d3b':'#4c4034',x+2,y+27,60,3);
  }
 }else if(kind==='metal'){
  for(let x=0;x<N;x+=32){fill(pick(p,R),x,0,32,N);fill('#4d626a',x+1,0,3,N);fill('#c1cdd0',x+4,0,3,N);fill('#a1b0b3',x+25,0,2,N);}
  for(let y=0;y<N;y+=64){fill('#64757b',0,y,256,2);for(let x=12;x<N;x+=32){g.fillStyle='#44565c';g.beginPath();g.arc(x,y+6,2.1,0,Math.PI*2);g.fill();}}
 }else if(kind==='field'){
  for(let i=0;i<8;i++){const x=i*32;fill(p[1],x,0,10,N);fill('#b49a65',x+11,0,5,N);fill('#6d8749',x+18,0,6,N);}
 }else if(kind==='road'){
  for(let j=0;j<650;j++){g.globalAlpha=.18;fill(pick(p,R),R()*N,R()*N,1+R()*4,1+R()*3);g.globalAlpha=1;}
 }else if(kind==='water'){
  for(let j=0;j<55;j++){g.globalAlpha=.31;fill(pick(p,R),R()*N,R()*N,12+R()*38,1+R()*2);g.globalAlpha=1;}
 }else{
  for(let j=0;j<1700;j++){g.globalAlpha=kind==='grass'?.34:.24;fill(pick(p,R),R()*N,R()*N,1+R()*4,1+R()*5);g.globalAlpha=1;}
  if(kind==='grass')for(let j=0;j<230;j++){g.strokeStyle=R()<.5?'#476f3e':'#8fae65';g.globalAlpha=.38;const x=R()*N,y=R()*N;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*5,y-2-R()*5);g.stroke();g.globalAlpha=1;}
 }
 // Micro-grain on every surface, including tiles and boards.
 for(let j=0;j<2400;j++){g.globalAlpha=.09;fill(j%2?'#ffffff':'#25291f',R()*N,R()*N,1+R()*2,1);g.globalAlpha=1;}
 return c;
}

function install(A){
 const {V,Group,Mesh,Box,Plane,Cylinder,Sphere,Geometry,Attribute,Lambert,Basic,Box3,Ray,DoubleSide,makeFighter,resetFighter,drawFighter,hitFighter,damageFighter,gridKey}=A;
 const icons=(id)=>A.icon(id);
 class BattleRoyale{
  constructor(engine,seed=(Math.random()*0xffffffff)>>>0){
   this.e=engine;this.seed=seed;this.rand=rngFor(seed);this.plan=zonePlan(seed);this.zone=zoneAt(this.plan,0);
   this.inventory=makeInventory();this.bots=[];this.props=[];this.chests=[];this.drops=[];this.houses=[];this.roads=[];this.landmarks=[];this.stripes=new Map;this.textures=new Map;this.surfaceCanvases=new Map;this.kills=0;this.botStep=0;this.uiAt=-1;this.zoneAt=-1;this.messageAt=-1;this.rank=null;this.spectating=false;this.dead=false;this.finished=false;
   this.group=new Group;this.e.scene.add(this.group);this.materialPool=new Map;this.geometryPool=new Map;
   this.ray=new Ray;this.tmp=new V;
  }
  material(color,basic=false,extra={}){
   const key=color+':'+basic+':'+JSON.stringify(extra);
   if(!this.materialPool.has(key))this.materialPool.set(key,new (basic?Basic:Lambert)({color,...extra}));
   return this.materialPool.get(key);
  }
  geometry(type,a,b,c){
   const key=[type,a,b,c].join('/');
   if(!this.geometryPool.has(key))this.geometryPool.set(key,type==='box'?new Box(a,b,c):type==='cyl'?new Cylinder(a,b,c,7):type==='sphere'?new Sphere(a,b,c):new Plane(a,b));
   return this.geometryPool.get(key);
  }
  mesh(type,dim,color,x,y,z,parent=this.group,basic=false,extra={}){
   const m=new Mesh(this.geometry(type,...dim),this.material(color,basic,extra));m.position.set(x,y,z);parent.add(m);return m;
  }
  flat(w,h,color,x,z,y=.015){const p=this.mesh('plane',[w,h],color,x,y,z);p.rotation.x=-Math.PI/2;return p;}
  texture(kind,rx=1,ry=rx){
   const key=kind+':'+rx+':'+ry;
   if(!this.textures.has(key)){
    if(!this.surfaceCanvases.has(kind))this.surfaceCanvases.set(kind,makeSurface(kind,48));
    const t=new A.CanvasTexture(this.surfaceCanvases.get(kind));t.colorSpace=A.srgb;
    t.wrapS=t.wrapT=A.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;
    this.textures.set(key,t);
   }
   return this.textures.get(key);
  }
  textured(kind,rx=1,ry=rx,tint=0xffffff){
   const key='tex:'+kind+':'+rx+':'+ry+':'+tint;
   if(!this.materialPool.has(key)){
    // Flat normals on the thin grid geometry keep edges crisp; all pieces
    // have real vertex normals as well. Fog & lighting remain native Three.
    this.materialPool.set(key,new Lambert({color:tint,map:this.texture(kind,rx,ry),side:DoubleSide,flatShading:true}));
   }
   return this.materialPool.get(key);
  }
  surface(w,h,kind,x,z,y=.015,repeat=8,tint=0xffffff){
   // Snap repeat count for reusing a bounded set of texture variants.
   const rx=Math.max(.5,Math.round(w/repeat*2)/2),ry=Math.max(.5,Math.round(h/repeat*2)/2);
   const p=new Mesh(this.geometry('plane',w,h),this.textured(kind,rx,ry,tint));
   p.position.set(x,y,z);p.rotation.x=-Math.PI/2;this.group.add(p);return p;
  }
  buildSurface(kind,type='wall'){
   return this.textured(kind,.25,.25);
  }
  stripe(w,h,color,x,z,y){
   if(!this.stripes.has(color))this.stripes.set(color,[]);
   const a=this.stripes.get(color),l=x-w/2,r=x+w/2,t=z-h/2,b=z+h/2;
   a.push(l,y,t,l,y,b,r,y,b,l,y,t,r,y,b,r,y,t);
  }
  batchStripes(){
   for(const [color,vertices] of this.stripes){
    const geometry=new Geometry;geometry.setAttribute('position',new Attribute(vertices,3));
    const mesh=new Mesh(geometry,this.material(color,true,{side:DoubleSide}));this.group.add(mesh);
    this.geometryPool.set('stripes:'+color,geometry);
   }
   this.stripes.clear();
  }
  addRoad(x,z,w,h,kind='road'){
   const horizontal=w>=h;
   const r={x,z,w,h,kind};this.roads.push(r);
   this.surface(w+2,h+2,'dirt',x,z,.018,6);
   this.surface(w,h,kind,x,z,.024,8);
   if(kind==='road'){
    
    // Offset broken highway markings make intersections readable from above.
    for(let d=-Math.max(w,h)/2+4;d<Math.max(w,h)/2-2;d+=8){
     this.stripe(horizontal?3:.13,horizontal?.13:3,0xe2d6a5,horizontal?x+d:x,horizontal?z+.23:z+d,.031);
    }
    for(const side of [-1,1]){
     this.stripe(horizontal?w:.1,horizontal?.1:h,0xd3cbb3,horizontal?x:x+side*(w/2-.25),horizontal?z+side*(h/2-.25):z,.030);
    }
   }
  }
  landmark(name,x,z,kind,variant){
   this.landmarks.push({name,x,z});
   const col={wood:0x9c774e,brick:0xb16e57,metal:0x81979e}[kind];
   this.surface(42,36,variant==='farm'?'field':variant==='yard'?'dirt':'grass',x,z,.006,8,variant==='farm'?0xffffff:0xe9f0e2);
   // Distinct floor plans and materials, with broad passages between houses.
   const spots=variant==='yard'?[[-13,-11],[13,-11],[-13,11],[13,11],[0,0]]:[[-14,-11],[14,-11],[-14,11],[14,11]];
   for(let i=0;i<spots.length;i++){
    const [dx,dz]=spots[i];
    const k=variant==='village'&&i===2?'wood':variant==='farm'&&i===2?'metal':kind;
    this.house(x+dx,z+dz,k,i===0&&variant!=='farm'?'tall':i===1&&variant==='yard'?'shed':'home');
   }
   // Driveways, central squares, and harvestable street furniture.
   this.surface(7,28,variant==='yard'?'road':'dirt',x,z,.014,7);
   this.chest(x,z-2);this.chest(x+5,z+3);
   for(const sx of [-1,1]){
    const px=x+sx*23,pz=z+5;
    this.prop(variant==='yard'?'metal':variant==='farm'?'wood':'brick',px,pz,variant==='yard'?'barrel':variant==='farm'?'crate':'planter');
   }
   // A compact sign marks the site in the world itself.
   const g=new Group;g.position.set(x,z===0?.1:0,z+21);this.group.add(g);
   this.mesh('box',[.13,2.65,.13],0x6a5942,-1.7,1.3,0,g);
   this.mesh('box',[.13,2.65,.13],0x6a5942,1.7,1.3,0,g);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
   const c=canvas.getContext('2d');c.fillStyle='#263a3a';c.fillRect(0,0,512,112);c.strokeStyle='#e7d8aa';c.lineWidth=7;c.strokeRect(4,4,504,104);c.fillStyle='#f9edc9';c.font='bold 54px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(name,256,57,466);
   const texture=new A.CanvasTexture(canvas);texture.colorSpace=A.srgb;this.textures.set('sign:'+name,texture);
   const mat=new Basic({map:texture,side:DoubleSide});this.materialPool.set('sign:'+name,mat);
   const sign=new Mesh(this.geometry('plane',3.65,.82),mat);sign.position.y=2.3;g.add(sign);
  }
  hiddenSign(x,z){
   const g=new Group;g.position.set(x,0,z);g.rotation.y=.72;this.group.add(g);
   for(const dx of [-1.25,1.25])this.mesh('box',[.15,1.9,.15],0x72583e,dx,.95,0,g);
   const board=this.mesh('box',[3.05,.68,.12],0xa87e49,0,1.78,0,g);board.material=this.textured('wood',.5,.5);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
   const c=canvas.getContext('2d');c.fillStyle='#be9a62';c.fillRect(0,0,512,112);
   c.strokeStyle='#59452d';c.lineWidth=7;c.strokeRect(4,4,504,104);
   c.fillStyle='#30271f';c.font='bold 43px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('bereg cigizo hely',256,56);
   const texture=new A.CanvasTexture(canvas);texture.colorSpace=A.srgb;this.textures.set('hidden-sign',texture);
   const mat=new Basic({map:texture,side:DoubleSide});this.materialPool.set('hidden-sign',mat);
   const sign=new Mesh(this.geometry('plane',2.92,.60),mat);sign.position.set(0,1.78,.066);g.add(sign);
   this.secretSign=g;
   for(const [dx,dz] of [[-5,-2],[5,-3],[-3,5],[6,4]])if(!this.blocked(x+dx,z+dz,1))this.prop('wood',x+dx,z+dz,'pine');
  }
  landscape(){
   this.surface(HALF*2+16,HALF*2+16,'grass',0,0,0,7);
   // Ground-only biomes retain the building grid's level terrain.
   for(const [x,z,w,h,k] of [[-98,-78,83,56,'grass'],[91,-91,75,54,'dirt'],[90,87,68,75,'field'],[-96,91,62,54,'grass'],[0,14,55,47,'grass'],[0,-110,51,30,'dirt']]){
    this.surface(w,h,k,x,z,.004,7,k==='grass'?0xc9dcb6:0xffffff);
   }
   for(const [x,z,w,h] of [[0,-82,268,8],[0,81,268,8],[-82,0,8,165],[82,0,8,165],[0,0,8,170],[0,0,170,7]])this.addRoad(x,z,w,h);
   for(const [x,z,w,h] of [[-105,-10,5,84],[107,6,5,82],[-39,111,85,5],[41,-115,88,5]])this.addRoad(x,z,w,h,'dirt');
   this.landmark('FENYŐLIGET',-105,-103,'wood','woods');
   this.landmark('TÉGLAVÁROS',105,-103,'brick','village');
   this.landmark('VASUDVAR',105,103,'metal','yard');
   this.landmark('NAPMEZŐ',-105,103,'wood','farm');
   this.landmark('KÖZPONT',0,30,'brick','village');
   // Small outskirts: trail, two abandoned shelters and a hidden wooden sign.
   this.addRoad(-144,26,4,50,'dirt');this.addRoad(146,-46,4,52,'dirt');
   this.house(-145,62,'wood','shed');this.house(145,-9,'metal','shed');
   this.chest(-142,56);this.chest(144,-15);
   this.hiddenSign(140,-147);
   // Numerous individual harvestable obstacles, with denser forests + open lanes.
   for(let i=0,tries=0;i<175&&tries<1200;tries++){
    const forest=i<58,side=i%2===0?-1:1;
    const x=Math.round(forest?side*(126+this.rand()*29):(this.rand()-.5)*(HALF*2-18));
    const z=Math.round(forest?(this.rand()-.5)*265:(this.rand()-.5)*(HALF*2-18));
    if(this.blocked(x,z,2.2)||this.roads.some(r=>Math.abs(x-r.x)<r.w/2+2&&Math.abs(z-r.z)<r.h/2+2))continue;
    const k=forest?'wood':i%6===0?'metal':i%3===0?'brick':'wood';
    this.prop(k,x,z,k==='metal'&&i%2===0?'barrel':k==='wood'&&i%7===0?'crate':null);i++;
   }
   // Small fields with rows of low shrubs; avoid adding invisible collision.
   for(let i=0;i<26;i++){
    const x=-55+(i%13)*1.8,z=105+Math.floor(i/13)*5.5;
    if(!this.blocked(x,z,1))this.prop('wood',x,z,'shrub');
   }
   // Exterior marked supply points and lit-up loot across the larger map.
   for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,r=35+(i%4)*19,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(!this.blocked(x,z,1.6)&&!this.roads.some(s=>Math.abs(x-s.x)<s.w/2&&Math.abs(z-s.z)<s.h/2)){
     this.surface(3.2,3.2,'dirt',x,z,.013,4);this.chest(x,z);
    }
   }
  }
  init(){
   const e=this.e;
   e.classicScenery.forEach(o=>o.visible=false);e.scene.fog.near=70;e.scene.fog.far=290;e.world.brActive=true;
   e.renderer.shadowMap.enabled=false;e.fx.clear(false);e.bot.avatar.root.visible=e.bot.shadow.visible=false;
   this.landscape();this.batchStripes();
   this.basePieces=e.world.count;
   const turn=this.rand()*Math.PI*2;
   const spawns=[];
   for(let i=0;i<PLAYERS;i++){
    const a=turn+i*Math.PI*2/PLAYERS,rad=131+this.rand()*8;
    let x=Math.sin(a)*rad,z=Math.cos(a)*rad;
    // Search open, separated ground; each participant gets a reachable
    // starter chest within several metres, even for an unlucky map seed.
    let spawn=null;
    for(const offset of [0,-5,5,-10,10,-15,15]){
     for(const shift of [0,.055,-.055,.11,-.11]){
      const sx=Math.sin(a+shift)*(rad+offset),sz=Math.cos(a+shift)*(rad+offset);
      if(!this.blocked(sx,sz,2)&&!spawns.some(p=>Math.hypot(p.x-sx,p.z-sz)<9)){spawn={x:sx,z:sz};break;}
     }
     if(spawn)break;
    }
    if(!spawn)spawn={x,z};
    let starter=null;
    const offsets=[0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,1.8,-1.8,2.4,-2.4,Math.PI];
    for(const dist of [5,4,6,7,8]){
     for(const angle of offsets){
      const cx=spawn.x-Math.sin(a+angle)*dist,cz=spawn.z-Math.cos(a+angle)*dist;
      if(this.blocked(cx,cz,1.0)||this.chests.some(c=>Math.hypot(c.x-cx,c.z-cz)<2)||!this.lootReachable(new V(spawn.x,0,spawn.z),{x:cx,z:cz}))continue;
      starter=this.chest(cx,cz);if(starter)break;
     }
     if(starter)break;
    }
    // Rare fallback: use the open spawn itself if all nearby candidates are obstructed.
    if(!starter)starter=this.chest(spawn.x,spawn.z);
    spawn.chest=starter;spawns.push(spawn);
   }
   for(let i=0;i<20;i++){
    const a=i/20*Math.PI*2,rad=37+(i%4)*14;
    const x=Math.sin(a)*rad,z=Math.cos(a)*rad;
    if(!this.blocked(x,z,2))this.chest(x,z);
   }
   const player=e.player,p=spawns[0];resetFighter(player,false);
   player.pos.set(p.x,0,p.z);player.yaw=p.chest?Math.atan2(p.x-p.chest.x,p.z-p.chest.z):Math.atan2(p.x,p.z);player.pitch=-.042;player.shield=0;
   e.ammo={};e.tool='pickaxe';e.countdown=2;e.clock=0;
   const skills=[...Array(7).fill(0),...Array(9).fill(1),...Array(9).fill(2),...Array(4).fill(3)];
   for(let i=skills.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[skills[i],skills[j]]=[skills[j],skills[i]];}
   for(let i=0;i<BOT_COUNT;i++){
    const f=makeFighter(e.scene,'red'),p=spawns[i+1];resetFighter(f,true);f.pos.set(p.x,0,p.z);f.shield=0;
    this.bots.push({f,id:i+1,tier:skills[i],gun:null,ammo:0,mat:0,think:this.rand()*.23,goal:p.chest,target:null,cd:.5+this.rand(),side:this.rand()<.5?-1:1,stuck:0,dead:false,builds:0,buildCd:0,fire:0,navAt:0,waypoint:null,lastLootAt:-100,strafeAt:0,intent:'loot'});
   }
   // Zone has an actual visible vertical perimeter, as well as the minimap.
   const vertices=[];
   for(let i=0;i<96;i++){
    const a=i/96*2*Math.PI,b=(i+1)/96*2*Math.PI;
    const x=Math.cos(a),z=Math.sin(a),xx=Math.cos(b),zz=Math.sin(b);
    vertices.push(x,0,z,xx,0,zz,x,1,z,xx,0,zz,xx,1,zz,x,1,z);
   }
   const g=new Geometry;g.setAttribute('position',new Attribute(vertices,3));
   this.zoneMesh=new Mesh(g,this.material(0x9e77f5,true,{side:DoubleSide,transparent:true,opacity:.18,depthWrite:false}));this.group.add(this.zoneMesh);this.zoneGeometry=g;
   this.zoneMesh.frustumCulled=false;
   this.setupFlight(spawns,turn);
   this.paintZone();
   this.setupHUD();
  }
  setupFlight(spawns,turn){
   const a=turn+.6,dx=Math.sin(a),dz=Math.cos(a),r=HALF-7;
   this.flight={x0:-dx*r,z0:-dz*r,x1:dx*r,z1:dz*r,dx,dz,y:78,duration:28};
   const g=new Group;this.group.add(g);this.carrier=g;
   // Own design: yellow/grey transport coach with side lift fans and wings.
   this.mesh('box',[3.6,2.6,8.2],0xcfad45,0,0,0,g);
   this.mesh('box',[3.45,.38,7.8],0x293d45,0,1.45,0,g);
   this.mesh('box',[3.44,1.0,1.6],0x4c6a79,0,.45,-3.45,g);
   this.mesh('box',[3.68,.22,8.28],0x31434b,0,-.8,0,g);
   for(const side of [-1,1]){
    for(let i=0;i<5;i++)this.mesh('box',[.045,.72,1.0],0x253d4a,side*1.81,.58,-2.6+i*1.12,g);
    this.mesh('box',[2.5,.20,3.8],0x5e8290,side*2.95,.25,0,g);
    this.mesh('cyl',[.86,.86,.54],0x36505b,side*3.5,.78,0,g);
    this.mesh('cyl',[.55,.55,.09],0xe2c067,side*3.5,1.10,0,g);
    this.mesh('box',[1.7,.06,.19],0x28363d,side*3.5,1.22,0,g);
    this.mesh('box',[.19,.06,1.7],0x28363d,side*3.5,1.22,0,g);
    for(const z of [-2.4,2.4]){const wheel=this.mesh('cyl',[.6,.6,.35],0x263038,side*1.75,-1.23,z,g);wheel.rotation.z=Math.PI/2;}
   }
   this.mesh('box',[2.6,.22,1.25],0xc2b565,0,1.7,2.9,g);
   // Small plate easter egg on the rear of the original transport.
   const plate=document.createElement('canvas');plate.width=384;plate.height=100;
   const pc=plate.getContext('2d');pc.fillStyle='#f0eee3';pc.fillRect(0,0,384,100);
   pc.strokeStyle='#263039';pc.lineWidth=7;pc.strokeRect(4,4,376,92);
   pc.fillStyle='#244e75';pc.fillRect(9,9,38,82);
   pc.fillStyle='#ffffff';pc.font='bold 25px sans-serif';pc.textAlign='center';pc.fillText('H',28,62);
   pc.fillStyle='#151d22';pc.font='bold 45px sans-serif';pc.textBaseline='middle';pc.fillText('mandoki.hu',213,52);
   this.plateTexture=new A.CanvasTexture(plate);this.plateTexture.colorSpace=A.srgb;
   this.plateMaterial=new Basic({map:this.plateTexture});
   const plateMesh=new Mesh(this.geometry('plane',1.72,.45),this.plateMaterial);plateMesh.position.set(0,-.55,4.14);g.add(plateMesh);

   // Original shared compact canopy meshes, drawn only for deployed gliders.
   this.canopyGeometry=new Sphere(1,14,7,0,Math.PI*2,0,Math.PI/2);
   this.gliders=new Map;
   const plan=this.flightPose(0);
   this.e.player.brAir={state:'bus',jumpedAt:0};
   this.e.player.pos.set(plan.x,this.flight.y+2.6,plan.z);this.e.player.vel.set(0,0,0);this.e.player.grounded=false;
   this.e.player.yaw=Math.atan2(-dx,-dz);this.e.player.pitch=-.22;
   for(let i=0;i<this.bots.length;i++){
    const b=this.bots[i],p=spawns[i+1],projection=((p.x-this.flight.x0)*dx+(p.z-this.flight.z0)*dz)/(r*2);
    b.f.brAir={state:'bus',jumpedAt:0};
    b.jumpAt=clamp(projection*this.flight.duration+(this.rand()-.5)*1.6,.65,this.flight.duration-.6);
    b.landAt={x:p.chest?.x??p.x,z:p.chest?.z??p.z};
    b.f.pos.set(plan.x,this.flight.y+2.6,plan.z);b.f.grounded=false;b.f.avatar.root.visible=false;b.f.shadow.visible=false;
   }
   this.updateFlight();
  }
  flightPose(clock){
   const f=this.flight,t=clamp(clock/f.duration,0,1);
   return {x:between(f.x0,f.x1,t),y:f.y+2.6,z:between(f.z0,f.z1,t)};
  }
  updateFlight(){
   const f=this.flight,p=this.flightPose(this.e.clock);
   this.carrier.position.set(p.x,f.y,p.z);this.carrier.rotation.y=Math.atan2(-f.dx,-f.dz);
   this.carrier.visible=this.e.clock<=f.duration+.4;
  }
  isAirborne(f){return !!f?.brAir&&f.brAir.state!=='ground';}
  jumpAir(f){
   const a=f.brAir;if(!a||this.e.countdown>0||a.state==='ground')return false;
   if(a.state==='bus'){
    const p=this.flightPose(this.e.clock);a.state='fall';a.jumpedAt=this.e.clock;
    f.pos.set(p.x,this.flight.y-.7,p.z);f.vel.set(this.flight.dx*3,-3,this.flight.dz*3);
    f.grounded=false;f.avatar.root.visible=true;
    if(f===this.e.player)f.pitch=-.25;
    return true;
   }
   if(a.state==='fall'&&this.e.clock-a.jumpedAt>=.65){this.deployGlider(f);return true;}
   return false;
  }
  deployGlider(f){
   if(!f.brAir||f.brAir.state!=='fall')return;
   f.brAir.state='glide';f.vel.y=-4.8;
   // A single flight HUD shows immunity instead of displaying overlapping notices.
  }
  gliderFor(f){
   if(this.gliders.has(f))return this.gliders.get(f);
   const g=new Group;this.group.add(g);
   const canopy=new Mesh(this.canopyGeometry,this.material(f===this.e.player?0xeac254:0x899eaa,false,{side:DoubleSide}));
   canopy.position.y=3.55;canopy.scale.set(1.05,.43,1.05);g.add(canopy);
   for(const side of [-1,1])for(const z of [-1,1]){
    const rope=this.mesh('box',[.018,1.52,.018],0x46525b,side*.42,2.8,z*.39,g);
    rope.rotation.z=-side*.36;rope.rotation.x=z*.24;
   }
   this.gliders.set(f,g);return g;
  }
  airMove(f,dt,vx,vz){
   const a=f.brAir;if(!a||a.state==='ground')return;
   if(a.state==='bus'){
    const p=this.flightPose(this.e.clock);f.pos.set(p.x,p.y,p.z);f.vel.set(0,0,0);
    if(this.e.clock>=this.flight.duration)this.jumpAir(f);
    return;
   }
   if(a.state==='fall'&&f.pos.y<=22)this.deployGlider(f);
   const speed=a.state==='glide'?12.6:11.2;
   const mag=Math.hypot(vx,vz);if(mag>1){vx/=mag;vz/=mag;}
   const mix=Math.min(1,dt*6.5);
   f.vel.x+=(vx*speed-f.vel.x)*mix;f.vel.z+=(vz*speed-f.vel.z)*mix;
   f.vel.y=a.state==='glide'?-4.8:Math.max(-27,f.vel.y-dt*23);
   f.pos.x=clamp(f.pos.x+f.vel.x*dt,-HALF+1,HALF-1);f.pos.z=clamp(f.pos.z+f.vel.z*dt,-HALF+1,HALF-1);
   const y=f.pos.y+f.vel.y*dt;let surface=0;
   if(y<=14){
    const from=new V(f.pos.x,Math.max(f.pos.y+.05,14),f.pos.z),hit=this.e.world.ray(from,new V(0,-1,0),from.y+.05);
    if(hit?.piece&&hit.point.y<=f.pos.y+.08&&hit.point.y>=0)surface=hit.point.y;
   }
   if(y<=surface){
    f.pos.y=surface;f.vel.set(0,0,0);f.grounded=true;a.state='ground';
    this.collideProps(f,f.pos.x,f.pos.z);
    const g=this.gliders.get(f);if(g)g.visible=false;
    if(f===this.e.player)this.notice('Földet értél · '+A.key('door')+': láda / felvétel',true);
   }else f.pos.y=y;
  }
  airCamera(){
   const e=this.e,f=e.player,c=e.camera,bus=f.brAir.state==='bus';
   const pitch=clamp(f.pitch,-.80,.65);
   e.zoom=false;e.focus=e.kick=e.squat=0;
   // Vertical framing keeps both the pilot and canopy in view, even in a steep look.
   c.rotation.set(pitch,f.yaw,0,'YXZ');c.getWorldDirection(e.dir);
   e.anchor.copy(f.pos);e.anchor.y+=bus?-.65:2.1;
   let distance=bus?13:7.6;
   c.position.copy(e.anchor).addScaledVector(e.dir,-distance);
   c.position.y=Math.max(.4,c.position.y);
   // Near landing, favour a clear higher side of a roof rather than placing
   // the camera inside a wall or the canopy.
   if(!bus&&f.pos.y<15){
    const dir=c.position.clone().sub(e.anchor),len=dir.length();
    const hit=this.e.world.ray(e.anchor,dir.normalize(),len);
    if(hit){c.position.copy(e.anchor).add(new V(Math.sin(f.yaw)*6.7,4.1,Math.cos(f.yaw)*6.7));}
   }
   c.lookAt(e.anchor);c.getWorldDirection(e.dir);
   e.right.set(Math.cos(f.yaw),0,-Math.sin(f.yaw));
   c.fov=Math.max(e.config.fov,Math.min(120,Math.max(92,e.config.fov+22)));
   c.updateProjectionMatrix();c.updateMatrixWorld();f.avatar.root.visible=!bus;
  }
  playerAir(dt){
   const e=this.e,f=e.player;
   let forward=Number(e.pressed.has('forward'))-Number(e.pressed.has('back'))+e.stickY;
   let right=Number(e.pressed.has('right'))-Number(e.pressed.has('left'))+e.stickX;
   const vx=right*Math.cos(f.yaw)-forward*Math.sin(f.yaw),vz=-right*Math.sin(f.yaw)-forward*Math.cos(f.yaw);
   this.airMove(f,dt,vx,vz);
  }
  botAir(b,dt){
   const f=b.f;
   if(f.brAir.state==='bus'&&this.e.clock>=b.jumpAt)this.jumpAir(f);
   const dx=b.landAt.x-f.pos.x,dz=b.landAt.z-f.pos.z,dist=Math.hypot(dx,dz),d=Math.max(1,dist);
   if(f.brAir.state==='fall'&&dist>44&&f.pos.y<37)this.deployGlider(f);
   if(f.brAir.state!=='bus')f.yaw=Math.atan2(-dx,-dz);
   this.airMove(f,dt,dist<1.6?0:dx/d,dist<1.6?0:dz/d);
   if(!this.isAirborne(f)){b.think=0;b.goal=null;b.waypoint=null;}
  }
  airVisual(f,visible=true){
   const air=f.brAir;
   if(air?.state==='glide'&&visible){
    const g=this.gliderFor(f);g.position.copy(f.pos);g.rotation.y=f.yaw;
    g.visible=true;
   }
   else if(this.gliders.has(f))this.gliders.get(f).visible=false;
  }

  blocked(x,z,r=1){return Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||this.houses.some(h=>Math.abs(h.x-x)<4+r&&Math.abs(h.z-z)<4+r)||this.props.some(p=>!p.dead&&Math.abs(p.x-x)<p.rx+r&&Math.abs(p.z-z)<p.rz+r);}
  house(x,z,kind='brick',variant='home'){
   x=Math.round(x/4)*4+2;z=Math.round(z/4)*4+2;
   this.houses.push({x,z,kind,variant});
   const world=this.e.world;
   const place=(type,x0,y,z0,rot,k=kind)=>{
    const p=world.add(type,x0,y,z0,rot,'neutral');
    if(p){p.brResource=k==='roof'?'brick':k;p.hp=p.maxHp={wood:100,brick:140,metal:170,roof:115}[k]||115;p.mesh.material=this.buildSurface(k,type);return p;}
   };
   const walls=(y)=>{for(const dx of [-2,2]){
    place('wall',x+dx,y,z-4,0);
    if(dx===2||y>0)place('wall',x+dx,y,z+4,0);
   }
   for(const dz of [-2,2]){place('wall',x-4,y,z+dz,1);place('wall',x+4,y,z+dz,1);}};
   walls(0);
   const tall=variant==='tall';
   // Wide ground-floor entry and an elevated roof deck on tall buildings.
   for(const dx of [-2,2])for(const dz of [-2,2])if(!tall||dx!==-2||dz!==-2)place('floor',x+dx,4,z+dz,0,tall?kind:'roof');
   if(tall){
    place('ramp',x-2,0,z-2,0,'wood');
    walls(4);
    for(const dx of [-2,2])for(const dz of [-2,2])place('floor',x+dx,8,z+dz,0,'roof');
   }
   // External steps, contrasting base and visible side trims.
   this.surface(9.4,9.4,'dirt',x,z,.012,6);
   this.surface(3.4,3.6,'stone',x-2,z+5.4,.016,3);
   this.chest(x,z+1);
   this.chest(x,z+7);
  }
  prop(kind,x,z,variant=null){
   const g=new Group;g.position.set(x,0,z);this.group.add(g);
   let rx,rz,h,hp;
   const mesh=(type,dim,texture,x0,y,z0,scale=1,tint=0xffffff)=>{
    const m=new Mesh(this.geometry(type,...dim),this.textured(texture,scale,scale,tint));m.position.set(x0,y,z0);g.add(m);return m;
   };
   if(variant==='crate'){
    rx=rz=.82;h=1.45;hp=45;
    mesh('box',[1.6,1.42,1.6],'wood',0,.72,0,1.2);
    for(const s of [-1,1]){this.mesh('box',[1.65,.09,.11],0x705038,0,1.18,s*.81,g);this.mesh('box',[1.65,.09,.11],0x705038,0,.26,s*.81,g);}
   }else if(variant==='barrel'){
    rx=rz=.68;h=1.54;hp=85;
    mesh('cyl',[.65,.65,1.5],'metal',0,.75,0,1.2,0xacc4b7);
    for(const y of [.23,1.24])this.mesh('cyl',[.68,.68,.095],0x414f55,0,y,0,g);
   }else if(variant==='shrub'){
    rx=rz=.42;h=.85;hp=24;mesh('sphere',[.65,7,5],'leaves',0,.44,0,1.5,0xa0bf87);
   }else if(variant==='planter'){
    rx=rz=.85;h=1.3;hp=70;mesh('box',[1.6,.65,1.6],'brick',0,.33,0,1);
    mesh('sphere',[.95,8,5],'leaves',0,.91,0,1);
   }else if(kind==='wood'){
    const tall=3.8+(this.rand()-.5)*1.3;
    rx=.72;rz=.72;h=tall+2.4;hp=65;
    mesh('cyl',[.27,.53,tall],'wood',0,tall/2,0,1.2,0x9a835f);
    if(this.rand()<.42){
     mesh('sphere',[1.8,9,6],'leaves',0,tall+.52,0,1.8);
     mesh('sphere',[1.25,8,5],'leaves',.9,tall+.15,.25,1.4,0xb4c595);
     mesh('sphere',[1.18,7,5],'leaves',-.95,tall+.24,-.3,1.5);
    }else{
     mesh('cyl',[0,1.8,3.4],'leaves',0,tall+.4,0,1.8,0xc9dbb5);
     mesh('cyl',[0,1.35,2.6],'leaves',0,tall+1.56,0,1.5,0xb0d39d);
    }
   }else if(kind==='brick'){
    rx=1.3;rz=1.16;h=1.7;hp=95;
    const m=mesh('sphere',[1.35,7,5],'stone',0,.82,0,1.6);m.scale.set(1,.79,.86);
    mesh('sphere',[.5,6,4],'stone',.72,.35,.55,1.1,0xbfc4b7);
   }else{
    rx=1.65;rz=.95;h=1.9;hp=120;
    mesh('box',[3.25,1.85,1.85],'metal',0,.93,0,2.4,0xa7becb);
    for(const i of [-1,1])this.mesh('box',[.10,1.85,1.89],0x52646a,i*1.52,.93,0,g);
    this.mesh('box',[.08,.44,.28],0x344953,1.65,.95,0,g);
   }
   const box=new Box3(new V(x-rx,0,z-rz),new V(x+rx,h,z+rz));
   this.props.push({x,z,rx,rz,h,hp,kind,g,box,dead:false,variant});
  }
  chest(x,z){
   if(this.chests.some(c=>Math.hypot(c.x-x,c.z-z)<2))return;
   const g=new Group;g.position.set(x,.04,z);this.group.add(g);
   this.mesh('box',[1.25,.56,.78],0x9b692a,0,.28,0,g);
   const lid=this.mesh('box',[1.31,.24,.85],0xf1ba4b,0,.67,0,g);
   for(const dx of [-.42,.42])this.mesh('box',[.1,.71,.83],0x59462d,dx,.36,0,g);
   this.mesh('box',[.2,.22,.11],0xffe6a1,0,.45,.44,g,true);
   const glow=this.mesh('box',[.31,.12,.31],0xffe190,0,.98,0,g,true);glow.rotation.y=Math.PI/4;
   const id=pick(GUNS,this.rand),p=PROFILES[id];
   const c={x,z,g,lid,glow,opened:false,item:{id,rarity:rarity(this.rand),reserve:p.reserve,loaded:p.capacity},supply:this.rand()<.53?(this.rand()<.5?'shield':'medkit'):null};this.chests.push(c);return c;
  }
  openChest(c,bot=null){
   if(!c||c.opened)return false;
   c.opened=true;c.lid.rotation.x=-1;c.lid.position.z=-.29;c.lid.position.y=.78;c.glow.visible=false;
   if(bot){
    const ammo=c.item.loaded+c.item.reserve;
    // Keep a useful existing weapon instead of blindly exchanging it.
    if(!bot.gun||bot.ammo<=0||c.item.rarity>bot.gun.rarity){bot.gun={...c.item};bot.ammo=ammo;}
    else if(bot.gun.id===c.item.id)bot.ammo=Math.min(160,bot.ammo+ammo);
    bot.mat+=25;bot.f.shield=Math.min(70,bot.f.shield+(c.supply==='shield'?55:35));if(c.supply==='medkit')bot.f.hp=Math.min(100,bot.f.hp+30);
   }
   else{
    this.drop(c.item,c.x+1.15,c.z);
    const kind=pick(MATERIALS,this.rand);grant(this.inventory,kind,20+Math.floor(this.rand()*16));
    if(c.supply)this.drop({id:c.supply,count:1,rarity:1},c.x-1.15,c.z);
    this.e.sound.play('select');this.notice('Láda kinyitva · '+A.key('door')+': felszerelés felvétele',true);
   }
   return true;
  }
  lootWeapon(id,parent){
   const cached=this.weaponModels?.get(id);
   if(cached){const clone=cached.clone(true);parent.add(clone);return clone;}
   const g=new Group;g.position.set(0,.40,0);g.rotation.set(.16,.18,-.08);parent.add(g);
   const p=PROFILES[id],pistol=id==='pistol',smg=id==='smg',shot=p.visual==='shotgun',scope=p.visual==='sniper',heavy=id==='lmg';
   const body=pistol?.58:smg?.88:id==='heavyshot'?.93:shot?1.06:id==='marksman'?1.04:scope?1.17:id==='carbine'?.86:1.04;
   const metal=this.textured('metal',.5,.5,0x697b87),dark=this.textured('metal',.5,.5,0x414b51),highlight=this.textured('metal',.5,.5,0xb7c4c6),wood=this.textured('wood',.5,.5,0xb99163);
   const part=(type,dim,mat,x,y,z)=>{const m=new Mesh(this.geometry(type,...dim),mat);m.position.set(x,y,z);g.add(m);return m;};
   const box=(dim,mat,x,y,z=0)=>part('box',dim,mat,x,y,z);
   const barrel=(len,r,x,y,mat=dark)=>{const m=part('cyl',[r,r,len],mat,x,y,0);m.rotation.z=Math.PI/2;return m;};
   const width=heavy?.34:id==='heavyshot'?.38:pistol?.20:.26;
   box([body,.24,width],metal,0,.06);
   box([body*.88,.06,width*.86],highlight,-.03,.20);
   const grip=box([.19,.31,.17],dark,pistol?-.13:-.27,-.11);grip.rotation.z=-.22;
   box([.16,.045,.11],highlight,pistol?-.07:-.15,-.27);
   const len=pistol?.16:smg?.24:id==='heavyshot'?.45:shot?.72:id==='marksman'?.56:scope?.84:heavy?.60:id==='carbine'?.34:.47;
   barrel(len,shot?.075:.055,body/2+len/2,.095,highlight);
   barrel(.13,shot?.105:.084,body/2+len-.04,.095,dark);
   if(!pistol){
    const stock=shot||scope?wood:dark;
    box([smg?.29:.43,.15,.19],stock,-body/2-.16,.015);
    box([.075,.23,.22],dark,-body/2-(smg?.27:.36),.015);
    box([.36,.18,.27],shot?wood:dark,body*.34,.02);
    for(let i=0;i<4;i++)box([.036,.19,.28],highlight,body*.34-.13+i*.08,.02);
    if(!shot){
     const mag=box([heavy?.37:.23,heavy?.26:smg?.42:.34,heavy?.34:.19],dark,.10,-.18);
     mag.rotation.z=heavy?0:-.16;
    }
    if(scope){barrel(id==='marksman'?.33:.47,.092,-.10,.33,dark);barrel(.13,.135,.13,.33,highlight);barrel(.10,.12,-.33,.33,highlight);box([.27,.09,.13],metal,-.1,.24);}
    else if(id==='heavyshot'){box([.19,.22,.33],wood,.22,.03);}
    else if(heavy){box([.27,.10,.26],dark,-.16,.27);box([.16,.09,.13],highlight,.32,.23);}
    else {box([.08,.12,.10],dark,-.32,.22);box([.08,.09,.10],dark,body*.42,.23);}
   }else{box([.39,.075,.22],dark,-.04,.21);box([.055,.065,.09],highlight,.19,.27);}
   // Bake parts sharing a material into one mesh; all drops of the same
   // weapon reuse the result, keeping the larger map's draw-call cost down.
   const byMaterial=new Map;
   for(const part of [...g.children]){
    part.updateMatrix();
    const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    if(!byMaterial.has(part.material))byMaterial.set(part.material,{position:[],normal:[],uv:[]});
    const group=byMaterial.get(part.material);
    for(const a of ['position','normal','uv'])for(const v of geometry.attributes[a].array)group[a].push(v);
    geometry.dispose();g.remove(part);
   }
   let i=0;
   for(const [mat,group] of byMaterial){
    const geometry=new Geometry;
    for(const a of ['position','normal','uv'])geometry.setAttribute(a,new Attribute(group[a],a==='uv'?2:3));
    this.geometryPool.set('weapon:'+id+':'+i++,geometry);g.add(new Mesh(geometry,mat));
   }
   g.scale.setScalar(pistol?1.38:1.0);
   (this.weaponModels??=new Map).set(id,g.clone(true));return g;
  }
  drop(item,x,z){
   if(!item||this.drops.length>=80)return;
   x=clamp(x,-HALF+1,HALF-1);z=clamp(z,-HALF+1,HALF-1);const g=new Group;g.position.set(x,.1,z);this.group.add(g);
   const col=parseInt(COLORS[item.rarity??1].slice(1),16);
   const gun=!!PROFILES[item.id];
   this.mesh('box',[gun?1.85:.82,.035,gun?.66:.74],col,0,.032,0,g,true,{transparent:true,opacity:.76});
   let model=null;
   if(gun){model=this.lootWeapon(item.id,g);}
   else{
    this.mesh('box',[.53,.46,.49],item.id==='shield'?0x49b8f5:0xf0f0d4,0,.34,0,g);
    this.mesh('box',[.32,.08,.51],item.id==='shield'?0xd0f5ff:0x9c4847,0,.34,0,g);
   }
   const d={item:{...item},x,z,g,model};this.drops.push(d);return d;
  }
  collectDrop(d){
   const res=collect(this.inventory,d.item,this.e.ammo,A.lootPrefs());
   if(!res.ok){this.notice('Tele az eszköztár · válassz egy lecserélendő helyet!',true);return false;}
   if(res.left>0)d.item.count=res.left;
   else{this.group.remove(d.g);this.drops.splice(this.drops.indexOf(d),1);}
   if(res.dropped)this.drop(res.dropped,d.x+.55,d.z+.55);
   if(this.inventory.selected===res.index||this.e.tool==='pickaxe')this.selectSlot(res.index);
   this.e.sound.play('select');this.notice((PROFILES[d.item.id]?.label||ITEM_LABEL[d.item.id])+' felvéve',true);return true;
  }
  lootReachable(p,a){
   const dir=new V(a.x-p.x,.6-(p.y+1),a.z-p.z),len=dir.length();
   return !this.e.world.ray(new V(p.x,p.y+1,p.z),dir.normalize(),Math.max(0,len-.22));
  }
  near(p=this.e.player.pos){
   let best=null,dist=3.15;
   for(const d of this.drops){const n=Math.hypot(p.x-d.x,p.z-d.z);if(n<dist&&p.y<2.8){best={d};dist=n;}}
   for(const c of this.chests){if(c.opened)continue;const n=Math.hypot(p.x-c.x,p.z-c.z);if(n<dist&&p.y<2.8){best={c};dist=n;}}
   // Opening and picking up is blocked by a solid building wall.
   if(best&&!this.lootReachable(p,best.c||best.d))return null;
   return best;
  }
  interact(){if(this.dead||this.e.countdown>0||this.isAirborne(this.e.player))return false;const n=this.near();if(!n)return false;return n.c?this.openChest(n.c):this.collectDrop(n.d);}
  reorder(from,to){
   if(!swapSlots(this.inventory,from,to))return false;
   this.uiAt=-1;this.paint(0,60);return true;
  }
  dropSlot(index){
   const inv=this.inventory,slot=inv.slots[index];
   if(!slot||this.dead||this.isAirborne(this.e.player))return false;
   const e=this.e,f=e.player;
   const item={...slot,loaded:e.ammo[slot.id]||0};
   const drop=this.drop(item,f.pos.x-Math.sin(f.yaw)*1.6,f.pos.z-Math.cos(f.yaw)*1.6);
   if(!drop){this.notice('Nincs hely a tárgy lerakásához.',true);return false;}
   inv.slots[index]=null;delete e.ammo[slot.id];
   if(inv.selected===index){if(e.tool===slot.id)this.selectPickaxe();else inv.selected=-1;}
   this.uiAt=-1;this.paint(0,60);return true;
  }
  selectSlot(index){
   const slot=this.inventory.slots[index];if(!slot)return false;
   this.inventory.selected=index;this.selectTool(slot.id);return true;
  }
  selectTool(id){
   const e=this.e;if(e.world.editing)e.world.endEdit('cancel');e.world.preview(null);
   if(e.tool!==id){e.pendingBuild=null;e.swing=e.reload=e.rotation=e.player.fire=0;e.tool=id;e.sound.play('select');}
   e.buildDelay=0;
  }
  selectPickaxe(){this.inventory.selected=-1;this.selectTool('pickaxe');}
  isBuilding(){return ['wall','floor','ramp','roof'].includes(this.e.tool)&&!this.e.world.editing&&!this.isAirborne(this.e.player)&&!this.dead;}
  setMaterial(k){if(!this.isBuilding()||!MATERIALS.includes(k))return false;this.inventory.material=k;this.e.sound.play('select');this.uiAt=-1;return true;}
  cycleMaterial(){const inv=this.inventory;return this.setMaterial(MATERIALS[(MATERIALS.indexOf(inv.material)+1)%MATERIALS.length]);}
  slotForGun(id){return this.inventory.slots.find(v=>v?.id===id);}
  finishReload(id){return reload(this.inventory,id,this.e.ammo);}
  damageMultiplier(id){const slot=this.slotForGun(id);return slot?MULT[slot.rarity]:1;}
  place(world){
   const inv=this.inventory,k=inv.material;
   if(inv.mats[k]<COST){this.notice('Kevés '+MATERIAL_LABEL[k].toLowerCase()+' · csákányozz nyersanyagot!');return false;}
   if(world.count>this.basePieces+330){this.notice('Elérted az építési korlátot.');return false;}
   const p=world.place();if(!p)return false;pay(inv,k);
   this.tintBuild(p,k);return p;
  }
  tintBuild(p,k){
   p.brResource=null;p.brBuilt=k;
   p.hp=p.maxHp=Math.round(p.maxHp*({wood:.86,brick:1.18,metal:1.5}[k]));
   p.mesh.material=this.buildSurface(k,p.type);
  }
  useItem(dt){
   const e=this.e,slot=this.inventory.slots[this.inventory.selected];
   e.cooldown=Math.max(0,e.cooldown-dt);if(!slot||!ITEM_LABEL[slot.id])return;
   if(e.trigger&&e.cooldown===0){
    const p=e.player,key=slot.id==='medkit'?'hp':'shield';
    if(p[key]>=100){this.notice(key==='hp'?'Az életerőd tele van.':'A pajzsod tele van.');}
    else if(slot.count>0){
     p[key]=Math.min(100,p[key]+(key==='hp'?50:35));slot.count--;e.cooldown=.7;e.sound.play('select');
     this.notice(key==='hp'?'Gyógyulás +50':'Pajzs +35',true);
     if(slot.count<=0){this.inventory.slots[this.inventory.selected]=null;this.selectPickaxe();}
    }
   }
   e.trigger=false;
  }
  notice(){/* Match state, health, ammo and interaction prompts already live in the HUD. */}
  trace(origin,dir,far,shooter=this.e.player,ignoreFighters=false){
   let hit=this.e.world.ray(origin,dir,far),best=hit?.distance??far;
   if(dir.y<-1e-5){const dist=-origin.y/dir.y;if(dist>=0&&dist<best){best=dist;hit={ground:true,distance:dist,point:origin.clone().addScaledVector(dir,dist)};}}
   this.ray.set(origin,dir);
   for(const p of this.props){
    if(p.dead||Math.abs(p.x-origin.x)>best+2||Math.abs(p.z-origin.z)>best+2)continue;
    const point=this.ray.intersectBox(p.box,new V);if(point){const dist=point.distanceTo(origin);if(dist<best){best=dist;hit={prop:p,distance:dist,point};}}
   }
   if(!ignoreFighters){
    for(const f of [this.e.player,...this.bots.filter(b=>!b.dead).map(b=>b.f)]){
     if(f===shooter||f.hp<=0||this.isAirborne(f)||Math.abs(f.pos.x-origin.x)>best+2||Math.abs(f.pos.z-origin.z)>best+2)continue;
     const h=hitFighter(f,origin,dir,best);if(h&&h.distance<best){best=h.distance;hit=h;}
    }
   }
   return hit||{point:origin.clone().addScaledVector(dir,far),distance:far};
  }
  collide(hit,amount,attacker=this.e.player,harvest=false){
   const e=this.e;
   if(hit.piece){
    const p=hit.piece;
    if(harvest&&p.brResource&&p.hp>0){const n=Math.min(12,Math.max(2,Math.ceil(Math.min(amount,p.hp)/7)));grant(this.inventory,p.brResource,n);}
    const broken=e.world.damage(p,amount);if(broken&&harvest&&p.brResource)grant(this.inventory,p.brResource,12);e.fx.impact(hit.point,broken?'break':'wall');
   }else if(hit.prop){
    const p=hit.prop;if(p.dead)return;
    const damage=Math.min(p.hp,amount);
    if(harvest)grant(this.inventory,p.kind,Math.max(2,Math.ceil(damage/5)));
    p.hp-=amount;e.fx.impact(hit.point,p.hp<=0?'break':'wall');
    if(p.hp<=0){p.dead=true;p.g.visible=false;if(harvest)grant(this.inventory,p.kind,8);}
   }else if(hit.fighter){
    const f=hit.fighter;if(f.hp<=0||this.isAirborne(f))return;
    damageFighter(f,amount,e.sound);e.fx.impact(hit.point,attacker===e.player?'red':'blue');
    if(f===e.player){e.hud.hurt();e.sound.play('hurt');}
    if(f.hp<=0)this.eliminate(f,attacker);else if(f!==e.player&&attacker&&attacker!==f)this.threatened(f,attacker);
   }else if(hit.ground)e.fx.impact(hit.point,'ground');
  }
  collideProps(f,oldX,oldZ){
   for(const p of this.props){
    if(p.dead||f.pos.y>p.h||Math.abs(f.pos.x-p.x)>=p.rx+.36||Math.abs(f.pos.z-p.z)>=p.rz+.36)continue;
    const ox=Math.abs(oldX-p.x)>=p.rx+.36,oz=Math.abs(oldZ-p.z)>=p.rz+.36;
    if(ox){f.pos.x=oldX;f.vel.x=0;}else if(oz){f.pos.z=oldZ;f.vel.z=0;}else{
     const dx=p.rx+.37-Math.abs(f.pos.x-p.x),dz=p.rz+.37-Math.abs(f.pos.z-p.z);
     if(dx<dz){f.pos.x=p.x+(f.pos.x>=p.x?1:-1)*(p.rx+.37);f.vel.x=0;}else{f.pos.z=p.z+(f.pos.z>=p.z?1:-1)*(p.rz+.37);f.vel.z=0;}
    }
   }
  }
  eliminate(f,attacker){
   if(this.isAirborne(f))return;
   if(f===this.e.player){if(this.dead)return;this.dead=true;this.rank=this.aliveBots()+1;this.e.over=true;return;}
   const b=this.bots.find(b=>b.f===f);if(!b||b.dead)return;
   b.dead=true;f.avatar.root.visible=f.shadow.visible=false;
   if(b.gun){const p=PROFILES[b.gun.id];this.drop({...b.gun,reserve:Math.max(0,Math.min(p.reserve*2,b.ammo-p.capacity)),loaded:Math.min(p.capacity,b.ammo)},f.pos.x,f.pos.z);}
   if(attacker===this.e.player){this.kills++;grant(this.inventory,'wood',Math.min(30,b.mat));this.notice('Kiesett egy ellenfél · +'+this.kills+' kiütés',true);}
  }
  aliveBots(){return this.bots.filter(b=>!b.dead).length;}
  alive(){return this.aliveBots()+(this.dead?0:1);}
  zoneDamage(f,dt){
   if(this.isAirborne(f))return;const z=this.zone;if(Math.hypot(f.pos.x-z.x,f.pos.z-z.z)>z.r){f.hp=Math.max(0,f.hp-z.dps*dt);if(f.hp<=0)this.eliminate(f,null);}
  }
  // Check paths against real build geometry and harvestable obstacles, not
  // against the decorative map. A bot probes alternate directions only when
  // its movement is obstructed; neither reaction nor accuracy is increased.
  pathClear(f,x,z,max=7){
   const dx=x-f.pos.x,dz=z-f.pos.z,len=Math.hypot(dx,dz);if(len<.1)return 0;
   const d=Math.min(max,len),dir=new V(dx/len,0,dz/len),origin=new V(f.pos.x,f.pos.y+.8,f.pos.z);
   const main=this.trace(origin,dir,d,f,true);
   return main.distance;
  }
  steer(b,gx,gz,vx,vz){
   const f=b.f,e=this.e;
   if(Math.hypot(vx,vz)<.1)return [vx,vz];
   const speed=Math.hypot(vx,vz);
   if(b.waypoint&&(e.clock>b.waypoint.until||Math.hypot(b.waypoint.x-f.pos.x,b.waypoint.z-f.pos.z)<1.25||Math.hypot(b.waypoint.forX-gx,b.waypoint.forZ-gz)>9))b.waypoint=null;
   if(b.navAt>e.clock&&b.waypoint){const dx=b.waypoint.x-f.pos.x,dz=b.waypoint.z-f.pos.z,d=Math.max(.1,Math.hypot(dx,dz));return [dx/d*speed,dz/d*speed];}
   if(b.navAt>e.clock&&!b.waypoint)return [vx,vz];
   b.navAt=e.clock+.47+this.rand()*.23;
   const theta=Math.atan2(vz,vx),look=Math.min(7,Math.max(3,Math.hypot(gx-f.pos.x,gz-f.pos.z)));
   if(!b.waypoint&&b.stuck<.32&&this.pathClear(f,f.pos.x+Math.cos(theta)*look,f.pos.z+Math.sin(theta)*look,look)>=look-.18)return [vx,vz];
   let best=null,score=-Infinity;
   // Prefer forward-progress and a clear side passage; persist the chosen
   // turn to avoid oscillating indefinitely at a corner.
   for(const angle of [0,.48,-.48,.95,-.95,1.48,-1.48,2.2,-2.2,Math.PI]){
    const a=theta+angle,dx=Math.cos(a),dz=Math.sin(a),x=clamp(f.pos.x+dx*6.5,-HALF+1,HALF-1),z=clamp(f.pos.z+dz*6.5,-HALF+1,HALF-1);
    const clear=this.pathClear(f,x,z,6.5);if(clear<2.1)continue;
    const gain=Math.hypot(gx-f.pos.x,gz-f.pos.z)-Math.hypot(gx-x,gz-z);
    const value=clear*1.6+gain*.6-Math.abs(angle)*.6+(b.waypoint&&Math.sign(angle)===b.waypoint.side?1.1:0);
    if(value>score){best={x:f.pos.x+dx*Math.min(clear-.4,6),z:f.pos.z+dz*Math.min(clear-.4,6),side:Math.sign(angle),until:e.clock+1.55,forX:gx,forZ:gz};score=value;}
   }
   if(best){b.waypoint=best;const dx=best.x-f.pos.x,dz=best.z-f.pos.z,d=Math.max(.1,Math.hypot(dx,dz));return [dx/d*speed,dz/d*speed];}
   return [vx*.35,vz*.35];
  }
  choose(b){
   const f=b.f,z=this.zone,e=this.e;
   b.target=null;
   const d=Math.hypot(f.pos.x-z.x,f.pos.z-z.z),nd=Math.hypot(f.pos.x-z.next.x,f.pos.z-z.next.z);
   // Rotate into the upcoming safe zone before the edge arrives, while
   // preserving normal loot opportunities early in the match.
   const rotate=d>z.r-5||(z.closing||z.remaining<12)&&nd>z.next.r-5;
   if(rotate){
    let targetDist=Math.max(2,z.next.r*.48);
    const a=Math.atan2(f.pos.z-z.next.z,f.pos.x-z.next.x);
    b.goal={x:z.next.x+Math.cos(a)*targetDist,z:z.next.z+Math.sin(a)*targetDist};
    b.intent='rotate';return;
   }
   if(b.coverUntil>e.clock&&b.coverPos){b.goal=b.coverPos;b.intent='cover';return;}
   const needLoot=!b.gun||b.ammo<=0;
   const needSupplies=b.gun&&(b.ammo<14||f.hp<45||f.shield<12)&&e.clock-b.lastLootAt>9;
   if(needLoot||needSupplies){
    let closest=null,score=Infinity;
    for(const c of this.chests){
     if(c.opened||Math.hypot(c.x-z.x,c.z-z.z)>z.r-2)continue;
     const dist=Math.hypot(f.pos.x-c.x,f.pos.z-c.z);if(!needLoot&&dist>20)continue;
     const reserved=this.bots.some(other=>other!==b&&!other.dead&&other.goal===c&&Math.hypot(other.f.pos.x-c.x,other.f.pos.z-c.z)<dist-2);
     let cost=dist+(reserved?18:0)+(c===b.failedGoal&&e.clock<(b.failedUntil||0)?50:0);
      if(cost<score){score=cost;closest=c;}
    }
    for(const drop of this.drops){
     if(!PROFILES[drop.item.id]||Math.hypot(drop.x-z.x,drop.z-z.z)>z.r-2)continue;
     const dist=Math.hypot(f.pos.x-drop.x,f.pos.z-drop.z);
     if(!needLoot&&dist>16)continue;
     if(dist<score){score=dist;closest=drop;}
    }
    if(closest){b.goal=closest;b.intent='loot';return;}
   }
   if(b.gun&&b.ammo>0&&e.clock>=30){
    let dist=TIERS[b.tier].range*1.65;
    for(const enemy of [e.player,...this.bots.filter(v=>!v.dead&&v!==b).map(v=>v.f)]){
     if(enemy.hp<=0||this.isAirborne(enemy))continue;
     const raw=f.pos.distanceTo(enemy.pos),distance=raw*(enemy===e.player&&raw<25?.82:1);
     if(distance>=dist)continue;
     const attackers=this.bots.filter(v=>v!==b&&!v.dead&&v.target===enemy).length;
     if(e.clock<110&&attackers>=(enemy===e.player?3:1))continue;
     const from=f.pos.clone().add(new V(0,1.4,0)),to=enemy.pos.clone().add(new V(0,1.1,0)),dir=to.sub(from),len=dir.length();
     const ray=this.trace(from,dir.normalize(),len,f,true);
     if(ray.distance<len-.4&&!ray.ground)continue;
     b.target=enemy;dist=distance;
    }
    if(b.target){
     b.lastSeen={x:b.target.pos.x,z:b.target.pos.z,at:e.clock};b.goal=b.target.pos;b.intent='fight';return;
    }
    // Search only the last visible spot, never a hidden opponent's live position.
    if(b.lastSeen&&e.clock-b.lastSeen.at<3.2&&Math.hypot(f.pos.x-b.lastSeen.x,f.pos.z-b.lastSeen.z)>3){
     b.goal=b.lastSeen;b.intent='search';return;
    }
   }
   if(b.intent==='loot'||b.intent==='fight'||b.intent==='search'||b.intent==='rotate'||b.intent==='cover'||!b.goal||Math.hypot(f.pos.x-b.goal.x,f.pos.z-b.goal.z)<5||b.goal.opened||this.rand()<.08){
    const a=this.rand()*Math.PI*2,r=(e.clock<30?z.r*.68:Math.min(z.r*.75,65))*(.35+.65*this.rand());
    b.goal={x:(e.clock<50?z.x:z.next.x)+Math.sin(a)*r,z:(e.clock<50?z.z:z.next.z)+Math.cos(a)*r};
    b.intent='roam';
   }
  }
  fireBot(b){
   const e=this.e,f=b.f,target=b.target,p=PROFILES[b.gun?.id],skill=TIERS[b.tier];
   if(!p||b.ammo<=0||!target||target.hp<=0||this.isAirborne(target))return;
   const origin=f.pos.clone().add(new V(0,1.43,0)),delta=target.pos.clone().add(new V(0,1.08,0)).sub(origin),range=delta.length();
   if(range>skill.range*1.5)return;
   if(this.trace(origin,delta.clone().normalize(),range,f,true).distance<range-.35)return;
   delta.x+=(this.rand()-.5)*skill.spread*2;delta.y+=(this.rand()-.5)*skill.spread;
   delta.z+=(this.rand()-.5)*skill.spread*2;
   const ray=this.trace(origin,delta.normalize(),Math.min(100,range+8),f);
   b.ammo--;b.cd=Math.max(p.delay,skill.delay*(.85+this.rand()*.5)*(target===e.player?1:e.clock<110?3.5:2.0));f.fire=1;
   e.fx.tracer(origin,ray.point,true);
   // NPC weapons are balanced for free-for-all: damage profiles are lower
   // than player shots and vary with the NPC's skill tier.
   const amount=Math.max(4,Math.round(p.damage*(p.pellets?2.5:1)*skill.damage*MULT[b.gun.rarity]*(ray.head?1.18:1)));
   this.collide(ray,ray.fighter===e.player?Math.min(43,amount):Math.max(2,Math.min(e.clock<110?5:e.clock<150?10:18,Math.round(amount*(e.clock<110?.24:.42)))),f);
   if(f.pos.distanceTo(e.player.pos)<22&&this.e.time-(this.lastBotSound||-10)>.17){this.lastBotSound=e.time;e.sound.play('bot');}
  }
  threatened(f,attacker){
   const b=this.bots.find(v=>v.f===f);if(!b||b.dead)return;
   const now=this.e.clock;
   b.threat={x:attacker.pos.x,z:attacker.pos.z,at:now};
   if(b.coverAt==null&&!(b.coverUntil>now)&&!(b.reactAfter>now))b.coverAt=now+[.78,.63,.48,.35][b.tier];
  }
  respondToThreat(b){
   const e=this.e,f=b.f,t=b.threat;
   if(b.coverAt==null||e.clock<b.coverAt||!t)return;
   b.coverAt=null;b.reactAfter=e.clock+3.1;
   if(e.clock-t.at>3||this.isAirborne(f))return;
   const dx=t.x-f.pos.x,dz=t.z-f.pos.z,d=Math.hypot(dx,dz);if(d<.6)return;
   // Retreat short distances from the incoming fire. Prefer a wall if
   // materials, terrain, and the same ordinary build limits allow it.
   const built=this.buildBot(b,t);
   const distance=built?1.6:3.2;
   b.coverPos={x:clamp(f.pos.x-dx/d*distance,-HALF+1,HALF-1),z:clamp(f.pos.z-dz/d*distance,-HALF+1,HALF-1)};
   b.coverUntil=e.clock+(built?1.8:1.2);b.goal=b.coverPos;b.target=null;b.intent='cover';
   b.waypoint=null;b.navAt=0;b.think=0;
  }
  buildBot(b,t=b.target?.pos){
   if(b.mat<COST||b.builds>=4||b.buildCd>0||this.e.world.count>this.basePieces+270||!t)return false;
   const f=b.f,dx=t.x-f.pos.x,dz=t.z-f.pos.z,side=Math.abs(dx)>Math.abs(dz);
   if(f.pos.y>.2||!f.grounded)return false;
   const sign=Math.sign(side?dx:dz)||1,coord=side?f.pos.x:f.pos.z;
   let boundary=Math.round(coord/4)*4+sign*2;
   if((boundary-coord)*sign<.80)boundary+=sign*4;
   if((boundary-coord)*sign>4.65)return false;
   const x=side?boundary:Math.round(f.pos.x/4)*4,z=side?Math.round(f.pos.z/4)*4:boundary;
   if(Math.abs(x)>HALF-2||Math.abs(z)>HALF-2)return false;
   // Never create a wall through a nearby fighter.
   const occupied=[this.e.player,...this.bots.filter(v=>!v.dead).map(v=>v.f)].some(v=>!this.isAirborne(v)&&v.pos.y<3.6&&Math.abs((side?v.pos.x:v.pos.z)-boundary)<.48&&Math.abs(side?v.pos.z-z:v.pos.x-x)<2.35);
   if(occupied)return false;
   const p=this.e.world.add('wall',x,0,z,side?1:0,'red');
   if(!p)return false;
   b.mat-=COST;b.builds++;this.tintBuild(p,'wood');b.buildCd=7;return true;
  }
  botTick(b,dt){
   if(b.dead)return;const f=b.f,skill=TIERS[b.tier],e=this.e;
   if(this.isAirborne(f)){this.botAir(b,dt);return;}
   this.zoneDamage(f,dt);if(b.dead)return;
   b.think-=dt;b.cd-=dt;b.buildCd-=dt;f.fire=Math.max(0,f.fire-dt*6);
   this.respondToThreat(b);
   if(b.think<=0){b.think=.32+this.rand()*.2;this.choose(b);if(b.target&&b.cd<=0)this.fireBot(b);if(b.target&&f.hp<60&&this.rand()<skill.build)this.buildBot(b);}
   if(!b.goal)return;
   if(b.goal.item&&!b.goal.opened&&Math.hypot(f.pos.x-b.goal.x,f.pos.z-b.goal.z)<2.7&&f.pos.y<2.6&&this.lootReachable(f.pos,b.goal)){
    if(this.chests.includes(b.goal))this.openChest(b.goal,b);
    else if(this.drops.includes(b.goal)&&PROFILES[b.goal.item.id]){b.gun={...b.goal.item};b.ammo=(b.gun.loaded??0)+(b.gun.reserve??0);this.group.remove(b.goal.g);this.drops.splice(this.drops.indexOf(b.goal),1);}
    b.lastLootAt=e.clock;b.goal=null;b.waypoint=null;b.think=0;return;
   }
   const dx=b.goal.x-f.pos.x,dz=b.goal.z-f.pos.z,dist=Math.max(.001,Math.hypot(dx,dz));
   let vx=dx/dist*skill.pace,vz=dz/dist*skill.pace;
   if(b.intent==='cover'&&dist<.65){vx=vz=0;}
   f.yaw=Math.atan2(-dx,-dz);
   if(b.target){
    f.pitch=Math.atan2(b.target.pos.y-f.pos.y,dist);
    const ideal=skill.range*.66;
    if(dist<ideal){vx=-dz/dist*skill.pace*.54*b.side;vz=dx/dist*skill.pace*.54*b.side;if(dist<6||f.hp<30){vx-=dx/dist*skill.pace*.48;vz-=dz/dist*skill.pace*.48;}}
    if(b.strafeAt<e.clock){b.side*=-1;b.strafeAt=e.clock+2+this.rand()*2;}
   }else f.pitch=0;
   [vx,vz]=this.steer(b,b.goal.x,b.goal.z,vx,vz);
   if(b.stuck>2.4){if(b.intent==='loot'){b.failedGoal=b.goal;b.failedUntil=e.clock+12;}b.side*=-1;b.stuck=0;b.waypoint=null;b.navAt=0;b.goal=null;b.think=0;}
   const ox=f.pos.x,oz=f.pos.z;
   f.vel.x+=(vx-f.vel.x)*Math.min(1,dt*11);f.vel.z+=(vz-f.vel.z)*Math.min(1,dt*11);
   if(f.grounded&&b.stuck>.3&&this.rand()<.06){f.vel.y=7;f.grounded=false;}
   f.vel.y=Math.max(-36,f.vel.y-dt*22);
   f.grounded=e.world.move(f.pos,f.vel,dt,false,f.grounded);
   this.collideProps(f,ox,oz);
   if(Math.hypot(f.pos.x-ox,f.pos.z-oz)<dt*.6&&dist>2)b.stuck+=dt;else b.stuck=Math.max(0,b.stuck-dt*.3);
  }
  step(dt){
   const e=this.e,p=e.player;
   this.updateFlight();
   if(this.botStep===0||this.botStep+dt>=1/30)this.zone=zoneAt(this.plan,e.clock);
   if(!this.dead)this.zoneDamage(p,dt);
   if(e.over&&!this.spectating)return;
   this.botStep+=dt;
   if(this.botStep>=1/30){
    const t=Math.min(.1,this.botStep);this.botStep=0;
    for(const b of this.bots)this.botTick(b,t);
   }
   if(this.dead&&!this.spectating){e.over=true;return;}
   if(this.alive()<=1){this.finished=true;if(!this.dead)this.rank=1;e.over=true;}
  }
  spectate(){
   if(!this.dead||this.finished||this.aliveBots()<2)return false;
   this.spectating=true;this.e.over=false;this.e.player.avatar.root.visible=false;this.e.player.shadow.visible=false;return true;
  }
  spectatorCamera(){
   const e=this.e,b=this.bots.find(b=>!b.dead);if(!b)return;
   const f=b.f,c=e.camera; c.position.copy(f.pos).add(new V(Math.sin(f.yaw)*4.5,4,Math.cos(f.yaw)*4.5));
   c.lookAt(f.pos.clone().add(new V(0,1.2,0)));c.updateMatrixWorld();
  }
  paintZone(){const z=this.zone;this.zoneMesh.position.set(z.x,.05,z.z);this.zoneMesh.scale.set(z.r,28,z.r);}
  setupHUD(){
   document.body.classList.add('br-active');
   this.hud=document.getElementById('br-ui');this.hud.hidden=false;
   this.minimap=document.getElementById('br-map');
   this.mapCtx=this.minimap.getContext('2d');
   this.mats=[...this.hud.querySelectorAll('[data-mat]')];
   this.slots=[...this.hud.querySelectorAll('[data-slot]')];
   this.builds=[...this.hud.querySelectorAll('[data-build]')];
   for(const n of this.builds){const key=n.dataset.build;n.querySelector('span').innerHTML=icons(key);n.querySelector('kbd').textContent=A.key(key);}
   this.hud.querySelector('#br-pickaxe span').innerHTML=icons('pickaxe');
   this.uiAt=-1;this.paint(.016,60);
  }
  drawMap(){
   const ctx=this.mapCtx;if(!ctx)return;
   const w=this.minimap.width,h=this.minimap.height,s=w/(HALF*2),px=x=>(x+HALF)*s,pz=z=>(z+HALF)*s;
   ctx.fillStyle='#56764d';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#989779';for(const r of this.roads)ctx.fillRect(px(r.x-r.w/2),pz(r.z-r.h/2),r.w*s,r.h*s);
   ctx.fillStyle='#2d6345';for(const p of this.props)if(!p.dead&&p.kind==='wood'){ctx.beginPath();ctx.arc(px(p.x),pz(p.z),2,0,Math.PI*2);ctx.fill();}
   for(const b of this.houses){ctx.fillStyle={wood:'#dab681',brick:'#e8bea5',metal:'#bacdd0'}[b.kind]||'#e2d0b1';ctx.fillRect(px(b.x-4),pz(b.z-4),8*s,8*s);}
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 8px sans-serif';
   for(const l of this.landmarks){ctx.strokeStyle='#23372f';ctx.lineWidth=2.2;ctx.strokeText(l.name,px(l.x),pz(l.z+19));ctx.fillStyle='#fff0c8';ctx.fillText(l.name,px(l.x),pz(l.z+19));}
   const z=this.zone;
   ctx.save();ctx.fillStyle='rgba(82,49,139,.56)';ctx.beginPath();ctx.rect(0,0,w,h);ctx.arc(px(z.x),pz(z.z),z.r*s,0,2*Math.PI,true);ctx.fill('evenodd');ctx.restore();
   if(this.e.clock<=this.flight.duration){
    const f=this.flight,p=this.flightPose(this.e.clock);ctx.strokeStyle='#f8d77e';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(px(f.x0),pz(f.z0));ctx.lineTo(px(f.x1),pz(f.z1));ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffcf65';ctx.fillRect(px(p.x)-4,pz(p.z)-3,8,6);
   }
   ctx.strokeStyle='#d2aaff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px(z.x),pz(z.z),z.r*s,0,2*Math.PI);ctx.stroke();
   ctx.strokeStyle='#f8f6df';ctx.setLineDash([3,3]);ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px(z.next.x),pz(z.next.z),z.next.r*s,0,2*Math.PI);ctx.stroke();ctx.setLineDash([]);
   let f=this.spectating?this.bots.find(b=>!b.dead)?.f:this.e.player;if(!f)f=this.e.player;
   ctx.save();ctx.translate(px(f.pos.x),pz(f.pos.z));ctx.rotate(-f.yaw);ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(0,2);ctx.lineTo(-4,5);ctx.closePath();ctx.fillStyle='#fff5ad';ctx.fill();ctx.strokeStyle='#141d22';ctx.stroke();ctx.restore();
  }
  paint(dt,fps){
   const e=this.e;
   const observer=this.spectating?this.bots.find(b=>!b.dead)?.f?.pos:e.player.pos;
   for(const b of this.bots)if(!b.dead){
    const visible=b.f.brAir?.state!=='bus'&&(!observer||Math.hypot(b.f.pos.x-observer.x,b.f.pos.z-observer.z)<105);
    b.f.avatar.root.visible=visible;
    if(visible)drawFighter(b.f,dt,e.time,b.gun?b.gun.id:'pickaxe',!!b.target,0);else b.f.shadow.visible=false;
    this.airVisual(b.f,visible);
   }
   this.airVisual(e.player,!this.dead);
   if(this.spectating){e.player.avatar.root.visible=e.player.shadow.visible=false;this.spectatorCamera();}
   if(e.time-this.zoneAt>.14||this.zoneAt<0){this.zoneAt=e.time;this.paintZone();}
   if(!this.hud||e.time-this.uiAt<.095&&this.uiAt>=0)return;
   this.uiAt=e.time;const inv=this.inventory;
   for(const n of this.mats){const k=n.dataset.mat;n.classList.toggle('chosen',this.isBuilding()&&inv.material===k);n.disabled=!this.isBuilding();n.querySelector('b').textContent=inv.mats[k];}
   for(const n of this.builds){n.classList.toggle('active',e.tool===n.dataset.build);n.querySelector('kbd').textContent=A.key(n.dataset.build);}
   for(const n of this.slots){
    const i=+n.dataset.slot,v=inv.slots[i],active=inv.selected===i&&e.tool===v?.id;
    const signature=v?v.id+':'+v.rarity:'empty';
    if(n.dataset.signature!==signature){n.dataset.signature=signature;n.querySelector('.br-slot-icon').innerHTML=v?icons(v.id):'';n.querySelector('.br-slot-name').textContent=v?PROFILES[v.id]?.short||ITEM_LABEL[v.id]:'—';n.style.setProperty('--rarity',v?COLORS[v.rarity]:'#46505c');n.title=v?(PROFILES[v.id]?.label||ITEM_LABEL[v.id])+' • '+RARITY[v.rarity]:'Üres hely';}
    n.classList.toggle('active',active);n.classList.toggle('empty',!v);
    n.querySelector('.br-slot-count').textContent=v?PROFILES[v.id]?(e.ammo[v.id]||0)+'/'+v.reserve:'×'+v.count:'';
   }
   this.hud.querySelector('#br-pickaxe').classList.toggle('active',e.tool==='pickaxe');
   this.hud.querySelector('#br-pickaxe kbd').textContent=A.key('pickaxe');
   this.hud.querySelector('#br-material-key').textContent=A.key('br-material');this.hud.querySelector('#br-material-key').hidden=!this.isBuilding();
   this.hud.querySelector('#br-inventory-key').textContent=A.key('br-inventory');
   for(const n of this.slots)n.querySelector('kbd').textContent=A.key('br-slot-'+n.dataset.slot);
   const sel=this.hud.querySelector('#br-current'),v=inv.slots[inv.selected];
   sel.textContent=this.spectating?'NÉZŐ MÓD':PROFILES[e.tool]?(PROFILES[e.tool].label+' · '+RARITY[v?.rarity??0]+(e.reload?' · Újratöltés…':'')):ITEM_LABEL[e.tool]?(ITEM_LABEL[e.tool]+' · Kattintás: használat'):e.tool==='pickaxe'?'Csákány · gyűjts nyersanyagot':'ÉPÍTÉS · 10 '+MATERIAL_LABEL[inv.material].toLowerCase()+'/elem';
   this.hud.querySelector('#br-alive').textContent=this.alive()+' / '+PLAYERS;
   this.hud.querySelector('#br-kills').textContent=String(this.kills);
   const z=this.zone;this.hud.querySelector('#br-zone').textContent=(z.closing?'Szűkül':'Szűkülés')+' '+Math.floor(z.remaining/60)+':'+String(z.remaining%60).padStart(2,'0');
   const outside=Math.hypot(e.player.pos.x-z.x,e.player.pos.z-z.z)>z.r;
   const storm=outside&&!this.spectating&&!this.dead&&!this.isAirborne(e.player);
   this.hud.querySelector('#br-zone').classList.toggle('outside',storm);
   const stormEl=this.hud.querySelector('#br-storm');stormEl.hidden=!storm;
   if(storm){
    const distance=Math.max(1,Math.ceil(Math.hypot(e.player.pos.x-z.x,e.player.pos.z-z.z)-z.r));
    const bearing=Math.atan2(-(z.x-e.player.pos.x),-(z.z-e.player.pos.z));
    this.hud.querySelector('#br-storm-arrow').style.transform='rotate('+((e.player.yaw-bearing)*180/Math.PI)+'deg)';
    this.hud.querySelector('#br-storm-distance').textContent=distance+' m a körig · −'+z.dps+' HP/mp';
   }
   const near=!this.dead&&!this.isAirborne(e.player)&&this.near();
   this.hud.querySelector('#br-interact').hidden=!near;
   this.hud.querySelector('#br-interact').textContent=near?A.key('door')+' · '+(near.c?'Láda kinyitása':(PROFILES[near.d.item.id]?.label||ITEM_LABEL[near.d.item.id])+' felvétele'):'';
   const air=this.hud.querySelector('#br-air'),state=e.player.brAir?.state;
   air.hidden=this.dead||!this.isAirborne(e.player);
   if(!air.hidden)air.textContent=state==='bus'?A.key('jump')+' · Kiugrás a szállítóból  ·  '+Math.max(0,Math.ceil(this.flight.duration-e.clock))+' mp':state==='fall'?'Szabadesés · '+A.key('jump')+': ernyő nyitása':'Siklóernyő · védett a földet érésig';
   this.drawMap();
  }
  dispose(){
   document.body.classList.remove('br-active');const ui=document.getElementById('br-ui');if(ui)ui.hidden=true;
   for(const b of this.bots){this.e.scene.remove(b.f.avatar.root,b.f.shadow);
    // Avatar and shadow are unique to this NPC, not shared with the 1v1 fighters.
    const geos=new Set,materials=new Set;
    b.f.avatar.root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
    if(b.f.shadow.geometry)geos.add(b.f.shadow.geometry);if(b.f.shadow.material){b.f.shadow.material.map?.dispose();materials.add(b.f.shadow.material);}
    // Avatar geometries are baked per instance; global shared material palette is retained.
    for(const g of geos)if(g!==undefined)g.dispose();
    if(b.f.shadow.material)b.f.shadow.material.dispose();
   }
   // The engine owns world meshes/collapse. Remove them before material disposal.
   this.e.world.clear();this.e.collapse.clear();this.e.scene.remove(this.group);
   for(const g of this.geometryPool.values())g.dispose();for(const m of this.materialPool.values())m.dispose();this.zoneGeometry?.dispose();this.canopyGeometry?.dispose();for(const t of this.textures.values())t.dispose();this.textures.clear();this.surfaceCanvases.clear();this.plateTexture?.dispose();this.plateMaterial?.dispose();
   this.e.classicScenery.forEach(o=>o.visible=true);this.e.scene.fog.near=24;this.e.scene.fog.far=344;this.e.world.brActive=false;
   delete this.e.player.brAir;this.e.player.avatar.root.visible=true;this.e.fx.clear(false);
  }
 }
 return BattleRoyale;
}
const api={EMOTES,EMOTE_IDS,cancelsEmote,activeEmote,emoteWire,validEmoteWire,remoteEmote,emotePose,HALF,PLAYERS,BOT_COUNT,COST,MATERIALS,MATERIAL_LABEL,COLORS,RARITY,MULT,PROFILES,GUNS,ITEM_LABEL,TIERS,rngFor,rarity,recoil,zonePlan,zoneAt,makeInventory,collect,reload,grant,pay,BR_BINDINGS,BR_DEFAULTS,LOOT_CATEGORIES,LOOT_DEFAULTS,categoryFor,normalizeLoot,modeKeys,normalizeBRKeys,rebindKey,bindConflicts,resolveActions,isBuildTool,swapSlots,lootSlot,install};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ArenaBR47=api;
})(typeof window==='undefined'?globalThis:window);
