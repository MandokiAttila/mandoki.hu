/* V47: original, local Battle Royale rules + landscape for Mandoki Arena.
   The 1v1 engine remains responsible for grid building, physics, the player
   camera, settings and rendering. This mode does not write ranked results. */
(function(root){
'use strict';
const HALF=110, PLAYERS=30, BOT_COUNT=PLAYERS-1, COST=10;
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
 let x=0,z=0,r=102,t=0;
 for(const [hold,shrink,next] of [[55,38,72],[25,32,47],[18,25,28],[13,22,14],[10,18,6],[6,14,2]]){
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
 // Honor valid stored choices first, before allocating defaults for missing keys.
 for(const a of Object.keys(BR_BINDINGS)){const v=saved?.[a];if(validKey(v)&&!used.has(v)){result[a]=v;used.add(v);}}
 for(const a of Object.keys(BR_BINDINGS)){
  if(result[a])continue;
  const v=[BR_DEFAULTS[a],...fallback].find(v=>!used.has(v));
  if(!v)throw Error('No available Battle Royale binding');
  result[a]=v;used.add(v);
 }
 return Object.fromEntries(Object.keys(BR_BINDINGS).map(a=>[a,result[a]]));
}
function domain(action){return Object.hasOwn(BR_BINDINGS,action)?2:CLASSIC_ONLY.has(action)?1:3;}
function rebindKey(keys,brKeys,action,code){
 if(!validKey(code)||!Object.hasOwn(keys,action)&&!Object.hasOwn(brKeys,action))return false;
 const all={...keys,...brKeys},old=all[action],d=domain(action);
 if(old===code)return true;
 const conflicts=Object.keys(all).filter(a=>a!==action&&all[a]===code&&(domain(a)&d));
 all[action]=code;
 for(const a of conflicts)all[a]=old;
 // A shared action moved to an old mode-specific code may conflict in the OTHER mode.
 for(const a of conflicts)if(domain(a)===3){
  for(const other of Object.keys(all))if(other!==a&&other!==action&&all[other]===old)all[other]=code;
 }
 const nextKeys=Object.fromEntries(Object.keys(keys).map(a=>[a,all[a]]));
 const nextBR=Object.fromEntries(Object.keys(brKeys).map(a=>[a,all[a]]));
 for(const mode of ['classic','br']){
  const values=Object.values(modeKeys(nextKeys,nextBR,mode));
  if(new Set(values).size!==values.length)return false;
 }
 Object.assign(keys,nextKeys);Object.assign(brKeys,nextBR);return true;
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
function install(A){
 const {V,Group,Mesh,Box,Plane,Cylinder,Sphere,Geometry,Attribute,Lambert,Basic,Box3,Ray,DoubleSide,makeFighter,resetFighter,drawFighter,hitFighter,damageFighter,gridKey}=A;
 const icons=(id)=>A.icon(id);
 class BattleRoyale{
  constructor(engine,seed=(Math.random()*0xffffffff)>>>0){
   this.e=engine;this.seed=seed;this.rand=rngFor(seed);this.plan=zonePlan(seed);this.zone=zoneAt(this.plan,0);
   this.inventory=makeInventory();this.bots=[];this.props=[];this.chests=[];this.drops=[];this.houses=[];this.roads=[];this.kills=0;this.botStep=0;this.uiAt=-1;this.zoneAt=-1;this.messageAt=-1;this.rank=null;this.spectating=false;this.dead=false;this.finished=false;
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
  init(){
   const e=this.e;
   e.classicScenery.forEach(o=>o.visible=false);e.scene.fog.near=52;e.scene.fog.far=235;e.world.brActive=true;
   e.renderer.shadowMap.enabled=false;e.fx.clear(false);e.bot.avatar.root.visible=e.bot.shadow.visible=false;
   this.flat(HALF*2+10,HALF*2+10,0x538957,0,0,0);
   // Original map: three distinct rural settlements connected by roads.
   const clusters=[[-60,-48,0xb5a089], [56,-44,0x8c9fa5], [0,56,0xc0ad85]];
   const roads=[{x:0,z:-45,w:142,h:7},{x:0,z:6,w:7,h:108},{x:0,z:55,w:72,h:7}];
   for(const r of roads){this.roads.push(r);this.flat(r.w+2,r.h+2,0xa0a080,r.x,r.z,.019);this.flat(r.w,r.h,0x777e70,r.x,r.z,.025);}
   for(let i=0;i<34;i++){
    const x=(this.rand()-.5)*198,z=(this.rand()-.5)*198;
    this.flat(5+this.rand()*16,5+this.rand()*15,pick([0x60945d,0x5b8c56,0x56834e],this.rand),x,z,.008+i*.00006);
   }
   for(const [cx,cz,col] of clusters){
    for(const [ox,oz] of [[-12,-12],[12,-12],[-12,12],[12,12]])this.house(cx+ox,cz+oz,col);
   }
   // Scattered trees, stone outcrops and metal supply containers.
   for(let i=0,tries=0;i<75&&tries<350;tries++){
    const x=Math.round((this.rand()-.5)*198),z=Math.round((this.rand()-.5)*198);
    if(Math.hypot(x,z)<13||this.houses.some(h=>Math.abs(h.x-x)<7&&Math.abs(h.z-z)<7)||roads.some(r=>Math.abs(r.x-x)<r.w/2+2&&Math.abs(r.z-z)<r.h/2+2)||this.props.some(p=>Math.hypot(p.x-x,p.z-z)<4))continue;
    this.prop(i%5===0?'metal':i%3===0?'brick':'wood',x,z);i++;
   }
   const turn=this.rand()*Math.PI*2;
   const spawns=[];
   for(let i=0;i<PLAYERS;i++){
    const a=turn+i*Math.PI*2/PLAYERS,rad=84+this.rand()*5;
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
   for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2,rad=30+(i%3)*12;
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
    this.bots.push({f,id:i+1,tier:skills[i],gun:null,ammo:0,mat:0,think:this.rand()*.23,goal:p.chest,target:null,cd:.5+this.rand(),side:this.rand()<.5?-1:1,stuck:0,dead:false,builds:0,buildCd:0,fire:0});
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
   const a=turn+.6,dx=Math.sin(a),dz=Math.cos(a),r=103;
   this.flight={x0:-dx*r,z0:-dz*r,x1:dx*r,z1:dz*r,dx,dz,y:57,duration:20};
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
   this.e.player.pos.set(plan.x,this.flight.y+1.6,plan.z);this.e.player.vel.set(0,0,0);this.e.player.grounded=false;
   this.e.player.yaw=Math.atan2(-dx,-dz);this.e.player.pitch=-.22;
   for(let i=0;i<this.bots.length;i++){
    const b=this.bots[i],p=spawns[i+1],projection=((p.x-this.flight.x0)*dx+(p.z-this.flight.z0)*dz)/(r*2);
    b.f.brAir={state:'bus',jumpedAt:0};
    b.jumpAt=clamp(projection*this.flight.duration+(this.rand()-.5)*1.6,.65,this.flight.duration-.6);
    b.landAt={x:p.chest?.x??p.x,z:p.chest?.z??p.z};
    b.f.pos.set(plan.x,this.flight.y+1.6,plan.z);b.f.grounded=false;b.f.avatar.root.visible=false;b.f.shadow.visible=false;
   }
   this.updateFlight();
  }
  flightPose(clock){
   const f=this.flight,t=clamp(clock/f.duration,0,1);
   return {x:between(f.x0,f.x1,t),y:f.y+1.6,z:between(f.z0,f.z1,t)};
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
    if(f===this.e.player){f.pitch=-.25;this.notice('Szabadesés · irányítsd magad a leszállóhelyre!',true);}
    return true;
   }
   if(a.state==='fall'&&this.e.clock-a.jumpedAt>=.65){this.deployGlider(f);return true;}
   return false;
  }
  deployGlider(f){
   if(!f.brAir||f.brAir.state!=='fall')return;
   f.brAir.state='glide';f.vel.y=-4.8;
   if(f===this.e.player)this.notice('Siklóernyő kinyílt · földet érésig védve vagy.',true);
  }
  gliderFor(f){
   if(this.gliders.has(f))return this.gliders.get(f);
   const g=new Group;this.group.add(g);
   const canopy=new Mesh(this.canopyGeometry,this.material(f===this.e.player?0xeac254:0x899eaa,false,{side:DoubleSide}));
   canopy.position.y=3.0;canopy.scale.set(2.45,.95,2.45);g.add(canopy);
   for(const side of [-1,1])for(const z of [-1,1]){
    const rope=this.mesh('box',[.025,1.7,.025],0x46525b,side*.73,2.2,z*.55,g);
    rope.rotation.z=-side*.85;rope.rotation.x=z*.55;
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
   if(y<=7.5){
    const from=new V(f.pos.x,Math.max(f.pos.y+.05,7.5),f.pos.z),hit=this.e.world.ray(from,new V(0,-1,0),from.y+.05);
    if(hit?.piece&&hit.point.y<=f.pos.y+.08&&hit.point.y>=0)surface=hit.point.y;
   }
   if(y<=surface){
    f.pos.y=surface;f.vel.set(0,0,0);f.grounded=true;a.state='ground';
    this.collideProps(f,f.pos.x,f.pos.z);
    const g=this.gliders.get(f);if(g)g.visible=false;
    if(f===this.e.player)this.notice('Földet értél · '+A.key('door')+': láda / felvétel',true);
   }else f.pos.y=y;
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
   if(!this.isAirborne(f)){b.think=0;b.goal=null;}
  }
  airVisual(f,visible=true){
   const air=f.brAir;
   if(air?.state==='glide'&&visible){const g=this.gliderFor(f);g.visible=true;g.position.copy(f.pos);g.rotation.y=f.yaw;}
   else if(this.gliders.has(f))this.gliders.get(f).visible=false;
  }

  blocked(x,z,r=1){return Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||this.houses.some(h=>Math.abs(h.x-x)<4+r&&Math.abs(h.z-z)<4+r)||this.props.some(p=>!p.dead&&Math.abs(p.x-x)<p.rx+r&&Math.abs(p.z-z)<p.rz+r);}
  house(x,z,col){
   x=Math.round(x/4)*4+2;z=Math.round(z/4)*4+2;
   this.houses.push({x,z});
   const world=this.e.world;
   const wallMat=this.material(col,false,{side:DoubleSide}),roofMat=this.material(0x6a5550,false,{side:DoubleSide});
   const place=(type,x,y,z,rot)=>{
    const p=world.add(type,x,y,z,rot,'neutral');
    if(p){p.brResource='brick';p.hp=p.maxHp=115;p.mesh.material=type==='floor'?roofMat:wallMat;}
   };
   // Two-by-two cells; leave a full entrance on the south face.
   for(const dx of [-2,2]){
    place('wall',x+dx,0,z-4,0);
    if(dx===2)place('wall',x+dx,0,z+4,0);
   }
   for(const dz of [-2,2]){
    place('wall',x-4,0,z+dz,1);place('wall',x+4,0,z+dz,1);
   }
   for(const dx of [-2,2])for(const dz of [-2,2])place('floor',x+dx,4,z+dz,0);
   this.chest(x,z+1);
   // A second exterior crate for bots to reach without a pathfinding maze.
   this.chest(x,z+7);
  }
  prop(kind,x,z){
   const g=new Group;g.position.set(x,0,z);this.group.add(g);
   let rx,rz,h,hp;
   if(kind==='wood'){
    rx=.65;rz=.65;h=5.1;hp=65;
    this.mesh('cyl',[.34,.57,3.8],0x79563b,0,1.9,0,g);
    this.mesh('cyl',[0,1.9,3.4],0x306742,0,4.1,0,g);
    this.mesh('cyl',[0,1.45,2.7],0x467c4b,0,5.25,0,g);
   }else if(kind==='brick'){
    rx=1.15;rz=1.15;h=1.8;hp=95;
    const m=this.mesh('sphere',[1.35,6,4],0x89958e,0,.8,0,g);m.scale.set(1,.75,.86);
   }else{
    rx=1.45;rz=.8;h=1.65;hp=120;
    this.mesh('box',[2.9,1.6,1.6],0x526d7d,0,.8,0,g);
    for(let i=-1;i<=1;i++)this.mesh('box',[.07,1.52,1.65],0xa7b0aa,i*.9,.8,0,g);
   }
   const box=new Box3(new V(x-rx,0,z-rz),new V(x+rx,h,z+rz));
   this.props.push({x,z,rx,rz,h,hp,kind,g,box,dead:false});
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
   if(bot){bot.gun={...c.item};bot.ammo=bot.gun.loaded+bot.gun.reserve;bot.mat+=25;bot.f.shield=Math.min(70,bot.f.shield+(c.supply==='shield'?55:35));if(c.supply==='medkit')bot.f.hp=Math.min(100,bot.f.hp+30);}
   else{
    this.drop(c.item,c.x+1.15,c.z);
    const kind=pick(MATERIALS,this.rand);grant(this.inventory,kind,20+Math.floor(this.rand()*16));
    if(c.supply)this.drop({id:c.supply,count:1,rarity:1},c.x-1.15,c.z);
    this.e.sound.play('select');this.notice('Láda kinyitva · '+A.key('door')+': felszerelés felvétele',true);
   }
   return true;
  }
  drop(item,x,z){
   if(!item||this.drops.length>=80)return;
   x=clamp(x,-HALF+1,HALF-1);z=clamp(z,-HALF+1,HALF-1);const g=new Group;g.position.set(x,.1,z);this.group.add(g);
   const col=parseInt(COLORS[item.rarity??1].slice(1),16);
   this.mesh('box',[.95,.10,.9],col,0,.055,0,g,true);
   if(PROFILES[item.id]){
    const p=PROFILES[item.id],long=p.visual==='sniper'?1.25:p.visual==='shotgun'?.94:item.id==='pistol'?.44:.82;
    this.mesh('box',[long,.19,.26],0x273238,0,.38,0,g);
    this.mesh('box',[long*.5,.07,.07],0x80969b,long*.58,.40,0,g);
    this.mesh('box',[.14,.3,.2],0x434d52,-long*.13,.26,0,g);
   }else{
    this.mesh('box',[.53,.46,.49],item.id==='shield'?0x49b8f5:0xf0f0d4,0,.34,0,g);
    this.mesh('box',[.32,.08,.51],item.id==='shield'?0xd0f5ff:0x9c4847,0,.34,0,g);
   }
   const d={item:{...item},x,z,g};this.drops.push(d);return d;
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
  cycleMaterial(){const inv=this.inventory;inv.material=MATERIALS[(MATERIALS.indexOf(inv.material)+1)%MATERIALS.length];this.e.sound.play('select');}
  slotForGun(id){return this.inventory.slots.find(v=>v?.id===id);}
  finishReload(id){return reload(this.inventory,id,this.e.ammo);}
  damageMultiplier(id){const slot=this.slotForGun(id);return slot?MULT[slot.rarity]:1;}
  place(world){
   const inv=this.inventory,k=inv.material;
   if(inv.mats[k]<COST){this.notice('Kevés '+MATERIAL_LABEL[k].toLowerCase()+' · csákányozz nyersanyagot!');return false;}
   if(world.count>490){this.notice('Elérted az építési korlátot.');return false;}
   const p=world.place();if(!p)return false;pay(inv,k);
   this.tintBuild(p,k);return p;
  }
  tintBuild(p,k){
   p.brResource=null;p.brBuilt=k;
   p.hp=p.maxHp=Math.round(p.maxHp*({wood:.86,brick:1.18,metal:1.5}[k]));
   p.mesh.material=this.material({wood:0x9d7953,brick:0xb48070,metal:0x879aab}[k],false,{side:DoubleSide});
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
  notice(text,force=false){if(force||this.e.time-this.messageAt>.85){this.messageAt=this.e.time;this.e.hud.notice(text);}}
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
    if(f.hp<=0)this.eliminate(f,attacker);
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
  choose(b){
   const f=b.f,z=this.zone;
   b.target=null;
   if(Math.hypot(f.pos.x-z.x,f.pos.z-z.z)>z.r-4){b.goal={x:z.next.x,z:z.next.z};return;}
   if((!b.gun||b.ammo<=0)){
    let closest=null,dist=1e9;
    for(const c of this.chests){if(c.opened)continue;const d=Math.hypot(f.pos.x-c.x,f.pos.z-c.z);if(d<dist){dist=d;closest=c;}}
    for(const d of this.drops){if(!PROFILES[d.item.id])continue;const n=Math.hypot(f.pos.x-d.x,f.pos.z-d.z);if(n<dist){dist=n;closest=d;}}
    if(closest){b.goal=closest;return;}
   }
   if(b.gun&&b.ammo>0&&this.e.clock>=30){
    let dist=TIERS[b.tier].range*1.65;
    for(const enemy of [this.e.player,...this.bots.filter(v=>!v.dead&&v!==b).map(v=>v.f)]){
     if(enemy.hp<=0||this.isAirborne(enemy))continue;
     const raw=f.pos.distanceTo(enemy.pos),d=raw*(enemy===this.e.player&&raw<25?.82:1);
     if(d>=dist)continue;
     const attackers=this.bots.filter(v=>v!==b&&!v.dead&&v.target===enemy).length;
     if(this.e.clock<110&&attackers>=(enemy===this.e.player?3:1))continue;
     // Choose visible nearby targets preferentially. Not an omniscient radar.
     const from=f.pos.clone().add(new V(0,1.4,0)),to=enemy.pos.clone().add(new V(0,1.1,0)),dir=to.sub(from),len=dir.length();
     const ray=this.trace(from,dir.normalize(),len,f,true);
     if(ray.distance<len-.4&&!ray.ground)continue;
     b.target=enemy;dist=d;
    }
    if(b.target){b.goal=b.target.pos;return;}
   }
   // Roam deeper toward the current/next ring, rather than camp at spawn.
   if(!b.goal||Math.hypot(f.pos.x-b.goal.x,f.pos.z-b.goal.z)<5||b.goal.opened||this.rand()<.11){
    const a=this.rand()*Math.PI*2,r=(this.e.clock<30?z.r*.68:Math.min(z.r*.75,55))*(.35+.65*this.rand());
    b.goal={x:(this.e.clock<45?z.x:z.next.x)+Math.sin(a)*r,z:(this.e.clock<45?z.z:z.next.z)+Math.cos(a)*r};
   }
  }
  fireBot(b){
   const e=this.e,f=b.f,target=b.target,p=PROFILES[b.gun?.id],skill=TIERS[b.tier];
   if(!p||b.ammo<=0||!target||target.hp<=0)return;
   const origin=f.pos.clone().add(new V(0,1.43,0)),delta=target.pos.clone().add(new V(0,1.08,0)).sub(origin),range=delta.length();
   if(range>skill.range*1.5)return;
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
  buildBot(b){
   if(b.mat<COST||b.builds>=4||b.buildCd>0||this.e.world.count>450||!b.target)return;
   const f=b.f,t=b.target.pos,dx=t.x-f.pos.x,dz=t.z-f.pos.z,side=Math.abs(dx)>Math.abs(dz);
   const x=side?Math.round(f.pos.x/4)*4+Math.sign(dx)*2:Math.round(f.pos.x/4)*4;
   const z=side?Math.round(f.pos.z/4)*4:Math.round(f.pos.z/4)*4+Math.sign(dz)*2;
   if(Math.abs(x)>HALF-2||Math.abs(z)>HALF-2||Math.hypot(x-f.pos.x,z-f.pos.z)<.7||f.pos.y>.2)return;
   const p=this.e.world.add('wall',x,0,z,side?1:0,'red');
   if(p){b.mat-=COST;b.builds++;this.tintBuild(p,'wood');b.buildCd=7;}
  }
  botTick(b,dt){
   if(b.dead)return;const f=b.f,skill=TIERS[b.tier],e=this.e;
   if(this.isAirborne(f)){this.botAir(b,dt);return;}
   this.zoneDamage(f,dt);if(b.dead)return;
   b.think-=dt;b.cd-=dt;b.buildCd-=dt;f.fire=Math.max(0,f.fire-dt*6);
   if(b.think<=0){b.think=.32+this.rand()*.2;this.choose(b);if(b.target&&b.cd<=0)this.fireBot(b);if(b.target&&f.hp<60&&this.rand()<skill.build)this.buildBot(b);}
   if(!b.goal)return;
   if(b.goal.item&&!b.goal.opened&&Math.hypot(f.pos.x-b.goal.x,f.pos.z-b.goal.z)<2.7&&f.pos.y<2.6&&this.lootReachable(f.pos,b.goal)){
    if(this.chests.includes(b.goal))this.openChest(b.goal,b);
    else if(this.drops.includes(b.goal)&&PROFILES[b.goal.item.id]){b.gun={...b.goal.item};b.ammo=(b.gun.loaded??0)+(b.gun.reserve??0);this.group.remove(b.goal.g);this.drops.splice(this.drops.indexOf(b.goal),1);}
    b.goal=null;b.think=0;return;
   }
   const dx=b.goal.x-f.pos.x,dz=b.goal.z-f.pos.z,dist=Math.max(.001,Math.hypot(dx,dz));
   let vx=dx/dist*skill.pace,vz=dz/dist*skill.pace;
   f.yaw=Math.atan2(-dx,-dz);
   if(b.target){
    f.pitch=Math.atan2(b.target.pos.y-f.pos.y,dist);
    if(dist<skill.range*.75){vx=-dz/dist*skill.pace*.54*b.side;vz=dx/dist*skill.pace*.54*b.side;if(dist<6){vx-=dx/dist*skill.pace*.5;vz-=dz/dist*skill.pace*.5;}}
   }else f.pitch=0;
   if(b.stuck>.46){[vx,vz]=[-vz*b.side,vx*b.side];if(b.stuck>1.3){b.side*=-1;b.stuck=0;b.think=0;}}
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
  paintZone(){const z=this.zone;this.zoneMesh.position.set(z.x,.05,z.z);this.zoneMesh.scale.set(z.r,18,z.r);}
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
   ctx.fillStyle='#477550';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#989779';for(const r of this.roads)ctx.fillRect(px(r.x-r.w/2),pz(r.z-r.h/2),r.w*s,r.h*s);
   ctx.fillStyle='#2d6345';for(const p of this.props)if(!p.dead&&p.kind==='wood'){ctx.beginPath();ctx.arc(px(p.x),pz(p.z),2,0,Math.PI*2);ctx.fill();}
   ctx.fillStyle='#e2d0b1';for(const b of this.houses)ctx.fillRect(px(b.x-4),pz(b.z-4),8*s,8*s);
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
   for(const n of this.mats){const k=n.dataset.mat;n.classList.toggle('chosen',inv.material===k);n.querySelector('b').textContent=inv.mats[k];}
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
   this.hud.querySelector('#br-material-key').textContent=A.key('br-material');
   this.hud.querySelector('#br-inventory-key').textContent=A.key('br-inventory');
   for(const n of this.slots)n.querySelector('kbd').textContent=A.key('br-slot-'+n.dataset.slot);
   const sel=this.hud.querySelector('#br-current'),v=inv.slots[inv.selected];
   sel.textContent=this.spectating?'NÉZŐ MÓD':PROFILES[e.tool]?(PROFILES[e.tool].label+' · '+RARITY[v?.rarity??0]+(e.reload?' · Újratöltés…':'')):ITEM_LABEL[e.tool]?(ITEM_LABEL[e.tool]+' · Kattintás: használat'):e.tool==='pickaxe'?'Csákány · gyűjts nyersanyagot':'ÉPÍTÉS · 10 '+MATERIAL_LABEL[inv.material].toLowerCase()+'/elem';
   this.hud.querySelector('#br-alive').textContent=this.alive()+' / '+PLAYERS;
   this.hud.querySelector('#br-kills').textContent=String(this.kills);
   const z=this.zone;this.hud.querySelector('#br-zone').textContent=(z.closing?'Szűkül':'Szűkülés')+' '+Math.floor(z.remaining/60)+':'+String(z.remaining%60).padStart(2,'0');
   const outside=Math.hypot(e.player.pos.x-z.x,e.player.pos.z-z.z)>z.r;
   this.hud.querySelector('#br-zone').classList.toggle('outside',outside&&!this.spectating&&!this.isAirborne(e.player));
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
   for(const g of this.geometryPool.values())g.dispose();for(const m of this.materialPool.values())m.dispose();this.zoneGeometry?.dispose();this.canopyGeometry?.dispose();this.plateTexture?.dispose();this.plateMaterial?.dispose();
   this.e.classicScenery.forEach(o=>o.visible=true);this.e.scene.fog.near=24;this.e.scene.fog.far=344;this.e.world.brActive=false;
   delete this.e.player.brAir;this.e.player.avatar.root.visible=true;this.e.fx.clear(false);
  }
 }
 return BattleRoyale;
}
const api={HALF,PLAYERS,BOT_COUNT,COST,MATERIALS,MATERIAL_LABEL,COLORS,RARITY,MULT,PROFILES,GUNS,ITEM_LABEL,TIERS,rngFor,rarity,recoil,zonePlan,zoneAt,makeInventory,collect,reload,grant,pay,BR_BINDINGS,BR_DEFAULTS,LOOT_CATEGORIES,LOOT_DEFAULTS,categoryFor,normalizeLoot,modeKeys,normalizeBRKeys,rebindKey,swapSlots,lootSlot,install};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ArenaBR47=api;
})(typeof window==='undefined'?globalThis:window);
