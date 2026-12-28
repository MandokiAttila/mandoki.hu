/* Mandoki V70.3 – az eredeti sorrend megtartva. */

/* ===== games/core/library/game-library.js ===== */
/* V34 – game filters and authenticated, cross-device favorites. */
(()=>{'use strict';
 const C=window.MandokiCategories,F=window.MandokiFavorites,grid=document.querySelector('#menu-view .menu-grid');if(!C||!grid)return;
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const cards=new Map(),stars=new Map();let categories=C.read(),selected='all',identity=null,generation=0,favorites=new Set(),pending=new Set(),loaded=false,loading=false,error='',toastTimer;
 const root=node('div','library-filters'),toolbar=node('div','library-toolbar'),nav=node('div','library-tabs'),count=node('p','library-count'),retry=node('button','btn library-retry','Újrapróbálás'),search=node('input','library-search'),searchPanel=node('div','library-search-panel'),toggle=node('button','btn library-search-toggle'),clear=node('button','btn library-search-clear');
 search.type='search';search.placeholder='Játék keresése…';search.setAttribute('aria-label','Játék keresése');search.autocomplete='off';searchPanel.id='library-search-panel';searchPanel.hidden=true;toggle.type=clear.type='button';toggle.setAttribute('aria-controls',searchPanel.id);toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Játék keresése');toggle.title='Játék keresése';clear.setAttribute('aria-label','Keresés bezárása');clear.title='Keresés bezárása';
 // Inline SVG keeps the control visible even when the external icon font is unavailable.
 const svg=(path)=>{const ns='http://www.w3.org/2000/svg',el=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');el.setAttribute('viewBox','0 0 24 24');el.setAttribute('fill','none');el.setAttribute('stroke','currentColor');el.setAttribute('stroke-width','2');el.setAttribute('stroke-linecap','round');el.setAttribute('aria-hidden','true');p.setAttribute('d',path);el.append(p);return el;};
 toggle.append(svg('M20 20l-4.5-4.5 M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0'));clear.append(svg('M6 6l12 12M18 6L6 18'));
 nav.setAttribute('role','group');nav.setAttribute('aria-label','Játékkategóriák');count.setAttribute('role','status');retry.type='button';retry.hidden=true;toolbar.append(nav,toggle);searchPanel.append(search,clear);root.append(toolbar,searchPanel,count,retry);grid.before(root);
 function setSearch(open){searchPanel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Keresés bezárása':'Játék keresése');toggle.title=open?'Keresés bezárása':'Játék keresése';if(open){search.focus();}else{search.value='';filter();toggle.focus();}}
 toggle.addEventListener('click',()=>setSearch(searchPanel.hidden));clear.addEventListener('click',()=>setSearch(false));searchPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setSearch(false);}});
 const empty=node('p','library-empty');empty.hidden=true;grid.after(empty);
 const toast=node('div','library-toast');toast.hidden=true;toast.setAttribute('role','status');document.body.append(toast);
 function notify(text){const host=document.fullscreenElement||document.body;if(toast.parentElement!==host)host.append(toast);toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,2800);}
 function icon(cls){const i=node('i',cls);i.setAttribute('aria-hidden','true');return i;}
 for(const c of grid.querySelectorAll('.game-card')){const id=c.getAttribute('onclick')?.match(/openGame\('([^']+)'\)/)?.[1];if(id&&C.gameIds.includes(id))cards.set(id,c);}
 for(const id of cards.keys()){const bar=document.querySelector('#game-'+id+' .game-actions');if(!bar)continue;const b=node('button','btn game-favorite-button');b.type='button';b.hidden=true;b.append(icon('fa-regular fa-star'));const info=bar.querySelector('.game-info-button');if(info)info.after(b);else bar.append(b);stars.set(id,b);b.onclick=async()=>{if(!identity||!loaded||loading||pending.has(id))return;const gen=generation,next=!favorites.has(id);pending.add(id);renderStars();try{await F.set(id,next);if(gen!==generation)return;if(next)favorites.add(id);else favorites.delete(id);notify(next?'Hozzáadva a kedvencekhez.':'Eltávolítva a kedvencek közül.');}catch(e){if(gen===generation)notify('A kedvenc nem menthető. Próbáld újra.');}finally{if(gen===generation){pending.delete(id);renderStars();filter();}}};}
 function renderStars(){for(const [id,b] of stars){const active=favorites.has(id);b.hidden=!identity;b.disabled=!loaded||loading||pending.has(id);b.classList.toggle('is-favorite',active);b.setAttribute('aria-pressed',String(active));b.firstElementChild.className=(active?'fa-solid':'fa-regular')+' fa-star';b.title=b.disabled?(pending.has(id)?'Mentés…':'Kedvencek betöltése nem kész'):(active?'Eltávolítás a kedvencek közül':'Kedvencekhez adás');b.setAttribute('aria-label',b.title);}}
 function renderTabs(){nav.replaceChildren();const list=[{id:'all',name:'Összes',icon:'fa-solid fa-border-all'},...(identity?[{id:'favorites',name:'Kedvenceim',icon:'fa-solid fa-star',color:'#f6c544'}]:[]),...categories];if(!list.some(c=>c.id===selected))selected='all';for(const c of list){const b=node('button','btn library-tab');b.type='button';b.dataset.category=c.id;b.setAttribute('aria-pressed',String(c.id===selected));const i=icon(c.icon);if(c.color)i.style.color=c.color;b.append(i,node('span','',c.name));b.onclick=()=>{selected=c.id;filter();};nav.append(b);}}
 function filter(){for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.category===selected));const q=search.value.trim().toLocaleLowerCase('hu');let n=0;for(const [id,c] of cards){const settings=window.MandokiGames?.settings(id)||{};const cat=C.getAll({...settings,id},categories),match=(!q||c.querySelector('.game-name')?.textContent.toLocaleLowerCase('hu').includes(q))&&(selected==='all'||(selected==='favorites'?loaded&&favorites.has(id):cat.includes(selected)));c.classList.toggle('library-filtered',!match);c.classList.toggle('library-favorite-card',!!identity&&favorites.has(id));if(match&&!c.hidden)n++;}count.textContent=n+' játék'+(identity&&loading?' · Kedvencek betöltése…':identity&&error?' · Kedvencek nem tölthetők be.':'');retry.hidden=!identity||!error||loading;empty.hidden=n!==0;empty.textContent=selected==='favorites'&&!loaded?(error?'A kedvencek betöltése sikertelen.':'Kedvencek betöltése…'):q?'Nincs a keresésnek megfelelő játék.':selected==='favorites'?'Még nincs kedvenced. A játék fejlécében a csillaggal jelölheted meg.':'Ebben a kategóriában még nincs elérhető játék.';}
 async function reload(){if(!identity||loading||pending.size)return;const gen=generation;loading=true;error='';renderStars();filter();try{const rows=await F.list();if(gen!==generation)return;favorites=new Set(rows.filter(id=>cards.has(id)));loaded=true;}catch(e){if(gen===generation){error='Betöltési hiba';if(!loaded)favorites.clear();}}finally{if(gen===generation){loading=false;renderStars();filter();}}}
 function auth(){const next=F?.identity()||null;if(next===identity)return;identity=next;generation++;favorites=new Set();pending=new Set();loaded=false;loading=false;error='';toast.hidden=true;clearTimeout(toastTimer);if(!identity&&selected==='favorites')selected='all';renderTabs();renderStars();filter();if(identity){const first=reload();window.MandokiBoot?.wait(first);}}
 search.addEventListener('input',filter);retry.onclick=()=>void reload();window.addEventListener('mandoki-auth',auth);window.addEventListener('online',()=>void reload());window.addEventListener('focus',()=>void reload());document.addEventListener('visibilitychange',()=>{if(!document.hidden)void reload();});renderTabs();renderStars();filter();auth();const libraryReady=Promise.resolve(window.MandokiGames?.ready).then(()=>{categories=C.read(window.MandokiGames?.categories);renderTabs();filter();});window.MandokiBoot?.wait(libraryReady);
})();

;

/* ===== games/core/sessions/game-session.js ===== */
/* V45: atomic per-account lease, same-tab reload recovery, distinct per-game token. */
(()=>{'use strict';
 const api=window.MandokiSaveAPI, storageKey='mandoki.game-session.v45';
 const LEASE=20000, HEARTBEAT=5000;
 let held=null, chain=Promise.resolve(), renewing=false, tabPromise=null, unlockTab=null, leaving=false;
 const queued=fn=>{const p=chain.catch(()=>{}).then(fn);chain=p.catch(()=>{});return p;};
 const identity=()=>api?.identity()||null;
 const valid=s=>!!s&&(s.guest?!identity():s===held&&s.who===identity()&&Date.now()<s.deadline&&!s.lost);
 const bounded=(promise,ms=8000)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('A kapcsolat nem válaszol.')),ms);Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});});
 const rpc=(name,args)=>bounded(api.rpc(name,args));
 const fresh=()=>({id:crypto.randomUUID(),generation:0});
 function loadTab(){try{const t=JSON.parse(sessionStorage.getItem(storageKey));if(t&&/^[0-9a-f-]{36}$/i.test(t.id)&&Number.isSafeInteger(t.generation)&&t.generation>=0)return t;}catch{}return fresh();}
 function persist(t){try{sessionStorage.setItem(storageKey,JSON.stringify(t));}catch{}}
 // Session storage is copied when a tab is duplicated. A per-tab Web Lock prevents that copy from taking over.
 async function lockTab(t){
  if(!navigator.locks?.request)return null;
  return new Promise(resolve=>{
   navigator.locks.request('mandoki-game-tab-'+t.id,{ifAvailable:true},lock=>{
    if(!lock){resolve(false);return;}
    return new Promise(done=>{unlockTab=done;resolve(true);});
   }).catch(()=>resolve(null));
  });
 }
 function tab(){if(!tabPromise)tabPromise=(async()=>{
   let t=loadTab(),locked=await lockTab(t);
   if(locked===false&&performance.getEntriesByType?.('navigation')?.[0]?.type==='reload'){await new Promise(r=>setTimeout(r,250));locked=await lockTab(t);}
   if(locked===false){t=fresh();locked=await lockTab(t);if(locked===false)throw Error('A böngészőlap nem azonosítható.');}
   // Without Web Locks only a genuine reload may reuse a previous tab identity.
   if(locked===null&&performance.getEntriesByType?.('navigation')?.[0]?.type!=='reload')t=fresh();
   persist(t);return t;
  })();return tabPromise;}
 async function acquire(game,stillValid=()=>true,takeover=false){return queued(async()=>{
   if(!stillValid()||leaving)return null;const who=identity();if(!who)return {guest:true};
   if(held){
    // A rapid second click cancels an earlier, not-yet-started load; never reuse an old game token.
    if(!held.stillValid()||held.lost){held=null;}
    else throw Error('Már van aktív játékmenet. Lépj vissza a főmenübe.');
   }
   const t=await tab();if(!stillValid()||who!==identity()||leaving)return null;
   t.generation++;persist(t);
   const s={who,token:crypto.randomUUID(),game,deadline:0,lost:false,releasing:false,stillValid,lastAttempt:0};
   const args={p_token:s.token,p_game:game,p_resume:t.id,p_generation:t.generation,p_takeover:takeover};
   let sent=Date.now(),ok;
   try{ok=await rpc('game_session_claim_v451',args);}catch(e){
    if(!stillValid()||who!==identity()||leaving)return null;
    sent=Date.now();ok=await rpc('game_session_claim_v451',args);
   }
   if(ok!==true){
    const err=Error(ok===false?'A fiókhoz még aktív munkamenet tartozik. Ha már nem játszol máshol, folytasd ezen az eszközön.':'A játékmenet nem ellenőrizhető. Próbáld újra.');
    if(ok===false)err.code='GAME_SESSION_BUSY';throw err;
   }
   s.deadline=sent+LEASE;s.lastAttempt=sent;held=s;
   if(!stillValid()||who!==identity()||!valid(s)||leaving){held=null;if(who===identity()&&!leaving)try{await rpc('game_session_release_v38',{p_token:s.token});}catch{}return null;}
   return s;
 });}
 function releaseAfter(pending,session=held){
   if(!session||session.guest||session!==held||session.releasing)return;session.releasing=true;
   return queued(async()=>{try{await bounded(pending,5000);}catch{}try{if(session.who===identity())await rpc('game_session_release_v38',{p_token:session.token});}catch{}finally{if(held===session)held=null;}});
 }
 function lose(s,reason='A játékhoz tartozó kapcsolat lejárt. Nyisd meg újra a játékot.'){
   if(held!==s||s.lost||s.releasing)return;s.lost=true;
   if(typeof activeGame!=='undefined'&&activeGame){openMenu();const n=document.getElementById('game-load-status');if(n){n.hidden=false;n.textContent=reason;}}else releaseAfter(null,s);
 }
 async function renew(){
   const s=held;if(!s||s.releasing||renewing||leaving)return;
   if(!s.stillValid()){releaseAfter(null,s);return;}
   if(!valid(s)){lose(s);return;}renewing=true;const sent=Date.now();s.lastAttempt=sent;
   try{const ok=await rpc('game_session_renew_v451',{p_token:s.token});
    if(held!==s||s.releasing||leaving)return;
    if(ok===false){lose(s,'A munkamenet már nem aktív. Nyisd meg újra a játékot.');return;}
    if(ok===true)s.deadline=sent+LEASE;
    if(!valid(s))lose(s);
   }catch{if(!valid(s))lose(s);}finally{renewing=false;}
 }
 setInterval(renew,HEARTBEAT);
 setInterval(()=>{if(held&&!held.releasing&&!valid(held))lose(held);},1000);
 // Retry a failed heartbeat before the local safety deadline, without declaring another-device conflict.
 setInterval(()=>{if(held&&!held.releasing&&Date.now()-held.lastAttempt>=HEARTBEAT&&held.deadline-Date.now()<15000)void renew();},3000);
 const wake=()=>{if(held&&!valid(held))lose(held);else void renew();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake();});
 window.addEventListener('focus',wake);
 window.addEventListener('online',wake);
 window.addEventListener('pagehide',event=>{
   leaving=true;
   // Do not race a pagehide release against the final save; the lease expires automatically.
   // Reload can rotate to a fresh token immediately via the resume identity.
   if(event.persisted&&typeof activeGame!=='undefined'&&activeGame)openMenu();
   unlockTab?.();unlockTab=null;tabPromise=null;
 });
 window.addEventListener('pageshow',event=>{leaving=false;if(event.persisted&&held&&!held.releasing)lose(held);});
 window.addEventListener('mandoki-auth',()=>{if(held&&held.who!==identity()){const s=held;s.lost=true;held=null;if(typeof activeGame!=='undefined'&&activeGame)openMenu();}});
 window.MandokiGameSession={acquire,releaseAfter,valid,token:()=>held?.token||null,canPlay:()=>!identity()||valid(held)};
})();

;

/* ===== games/core/saves/game-saves.js ===== */
/* V38 — resumable solo runs. No SQL or browser storage of menu scroll beyond sessionStorage. */
(()=>{'use strict';
 const names={g2048:'2048',blast:'Block Blast',solitaire:'Pasziánsz',wordle:'Word.le',chess:'Sakk (gép ellen)',tetris:'Tetris',neonjump:'Neon Jump',neonstack:'Neon Stack',snake:'Snake',neonmerge:'Neon Merge'};
 const resultKeys={g2048:'games_2048_best',blast:'games_blast_best',solitaire:'solitaire',wordle:'games_wordle_best_',chess:'chess',tetris:'tetris',neonjump:'games_neonjump_best',neonstack:'games_neonstack_best',snake:'games_snake_best',neonmerge:'games_neonmerge_best'};
 const matches=(id,key)=>id==='wordle'?String(key).startsWith(resultKeys.wordle):key===resultKeys[id];
 const api=window.MandokiSaveAPI, adapters=new Map(), headers=new Map(), cards=new Map(), rows=new Map();
 let identity=null, config=null,prefs={enabled:true,excluded:[]},ctx=null,prepared=null,chain=Promise.resolve(),loadEpoch=0,loaded=false,loading=null,prefBusy=false;
 const $=id=>document.getElementById(id), node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const button=(label,fn)=>{const b=node('button','btn',label);b.type='button';b.onclick=fn;return b;};
 const currentIdentity=()=>api?.identity()||null;
 const supported=id=>Object.hasOwn(names,id);
 const enabled=id=>!!(loaded&&identity&&config?.enabled&&config.games.includes(id)&&prefs.enabled&&!prefs.excluded.includes(id));
 const available=id=>!!(loaded&&identity&&config?.enabled&&config.games.includes(id));
 const key=(who,id)=>`mandoki-save-v38:${who}:${id}`;
 function cache(who,id,row){try{if(row)sessionStorage.setItem(key(who,id),JSON.stringify(row));else sessionStorage.removeItem(key(who,id));}catch{}}
 function cached(who,id){try{const r=JSON.parse(sessionStorage.getItem(key(who,id)));if(r&&Date.parse(r.expires_at)>Date.now())return r;cache(who,id,null);}catch{}return null;}
 function expired(r){return !r||Date.parse(r.expires_at)<=Date.now();}
 function queued(task){const next=chain.catch(()=>{}).then(task);chain=next.catch(()=>{});return next;}
 function setState(c,state,message=''){if(c){c.status=state;c.error=message;}paint();}
 async function reload(){const who=currentIdentity();if(!who)return false;if(loading?.who===who)return loading.promise;const gen=++loadEpoch;const p=(async()=>{try{await chain;const d=await api.rpc('game_save_list_v38');if(gen!==loadEpoch||currentIdentity()!==who)return false;config=d.config;prefs=d.prefs;rows.clear();for(const r of d.rows||[])if(!expired(r))rows.set(r.game_id,r);loaded=true;paint();drawProfile();return true;}catch(e){if(gen===loadEpoch){loaded=false;paint();drawProfile();}return false;}finally{if(loading?.gen===gen)loading=null;}})();loading={who,gen,promise:p};return p;}
 function auth(){const who=currentIdentity();if(who===identity)return;identity=who;++loadEpoch;loaded=false;loading=null;config=null;rows.clear();prefs={enabled:true,excluded:[]};ctx=null;prepared=null;paint();drawProfile();if(who){const first=reload();window.MandokiBoot?.wait(first);}}
 function adapter(id){if(adapters.has(id))return adapters.get(id);const f=document.querySelector('#game-'+id+' iframe');try{return f?.contentWindow?.MandokiSaveAdapter||null;}catch{return null;}}
 function snapshot(c){if(!c||c.noSave||!c.run||c.done||!enabled(c.id)||c.who!==identity)return null;try{const raw=adapter(c.id)?.get();if(!raw)return null;const state=JSON.parse(JSON.stringify(raw));if(new TextEncoder().encode(JSON.stringify(state)).length>(config.max_kb||64)*1024){setState(c,'error','A mentés túl nagy.');return null;}return state;}catch(e){setState(c,'error','Nem olvasható a játékállás.');return null;}}
 function local(c){const state=snapshot(c);if(!state)return null;const json=JSON.stringify(state);if(json!==c.localJson){c.localJson=json;c.draft=state;c.draftAt=Date.now();cache(c.who,c.id,{game_id:c.id,run_id:c.run,revision:c.revision,state,updated_at:new Date().toISOString(),expires_at:new Date(Date.now()+(config.days||3)*86400000).toISOString()});}return state;}
 function upload(c,force=false){if(!c||c.noSave||c.done||c.conflict||!enabled(c.id)||c.who!==identity)return Promise.resolve(false);const state=local(c);if(!state)return Promise.resolve(false);const json=JSON.stringify(state);if(json===c.cloudJson)return Promise.resolve(true);if(!force&&c.uploading)return c.uploading;
  const run=c.run;const job=queued(async()=>{if(c.done||c.conflict||c.run!==run||c.who!==currentIdentity()||!enabled(c.id))return false;if(json===c.cloudJson)return true;setState(c,'saving');try{const row=await api.rpc('game_save_write_v38',{p_game:c.id,p_run:run,p_revision:c.revision,p_state:state,p_session:window.MandokiGameSession?.token()});c.revision=Number(row.revision);c.cloudJson=json;if(c.who===identity){rows.set(c.id,row);if(!c.done){const newer=c.draft&&JSON.stringify(c.draft)!==json;cache(c.who,c.id,{...row,state:c.draft||state,updated_at:newer?new Date(Math.max(c.draftAt||0,Date.parse(row.updated_at)+1)).toISOString():row.updated_at});}setState(c,'saved');drawProfile();}return true;}catch(e){c.conflict=/SAVE_CONFLICT|completed/i.test(e.message);setState(c,'error',c.conflict?'Másik eszköz vagy lejárt mentés miatt nem írható felül. Lépj vissza, és töltsd be a friss mentést.':e.message||'Sikertelen mentés.');return false;}});c.uploading=job;job.finally(()=>{if(c.uploading===job)c.uploading=null;});return job;
 }
 function discard(c){if(!c?.run)return Promise.resolve(true);c.done=true;cache(c.who,c.id,null);return queued(async()=>{if(c.who!==currentIdentity())return false;try{if(c.revision>0){const ok=await api.rpc('game_save_delete_v38',{p_game:c.id,p_run:c.run,p_revision:c.revision,p_session:window.MandokiGameSession?.token()});if(!ok)throw Error('A mentést másik eszköz módosította.');}if(rows.get(c.id)?.run_id===c.run)rows.delete(c.id);paint();drawProfile();return true;}catch(e){setState(c,'error',e.message);return false;}});}
 function make(id,row=null){return {id,who:identity,run:row?.run_id||null,revision:Number(row?.revision)||0,cloudJson:row&&Number(row.revision)>0?JSON.stringify(row.cloudState||row.state):null,localJson:null,draft:null,status:row?'saved':'idle',error:'',done:false,initial:true,restoring:!!row,row,conflict:false};}
 function choose(row,id){return new Promise(resolve=>{const d=node('dialog','save-dialog'),h=node('h3','','Mentett játék – '+window.MandokiGameNames.name(id,names[id])),p=node('p','',`Utoljára mentve: ${new Date(row.updated_at).toLocaleString('hu-HU')} · Lejár: ${new Date(row.expires_at).toLocaleString('hu-HU')}`);let choice='cancel';const end=x=>{choice=x;d.close();};d.append(h,p,button('Játék folytatása',()=>end('resume')),button('Új játék (régi mentés törlése)',()=>end('new')),button('Mégse',()=>end('cancel')));d.addEventListener('close',()=>{d.remove();resolve(choice);},{once:true});document.body.append(d);d.showModal();});}
 async function prepare(id,valid=()=>true){prepared=null;if(!supported(id)||!currentIdentity())return true;const who=currentIdentity();await chain;const ok=await reload();if(who!==currentIdentity()||!valid())return false;if(!ok){if(!confirm('A mentések nem tölthetők be. Mentés nélkül indítod a játékot?'))return false;prepared=make(id);prepared.noSave=true;ctx=prepared;return true;}let row=rows.get(id);if(expired(row))row=null;const draftBefore=cached(who,id);if(!row&&draftBefore&&Number(draftBefore.revision)===0&&enabled(id))row=draftBefore;if(row&&enabled(id)){const choice=await choose(row,id);if(who!==currentIdentity()||!valid()||choice==='cancel')return false;if(choice==='new'){if(!await discard(make(id,row)))return false;row=null;}else{const draft=cached(who,id);if(draft&&draft.run_id===row.run_id&&Number(draft.revision)===Number(row.revision)&&Date.parse(draft.updated_at)>Date.parse(row.updated_at))row={...row,cloudState:row.state,state:draft.state};}}else if(row&&!enabled(id)){// Existing saves remain until expiry, but disabling must not overwrite them.
    prepared=make(id);prepared.noSave=true;ctx=prepared;return true;}
  if(!valid())return false;prepared=make(id,row);ctx=prepared;return true;}
 async function activated(id){if(!supported(id)||!identity)return;if(!prepared||prepared.id!==id)return;const c=prepared;ctx=c;prepared=null;if(c.row){let a=adapter(id);if(!a){const f=document.querySelector('#game-'+id+' iframe');if(f)await new Promise(r=>{let done=false;const finish=()=>{if(!done){done=true;r();}};f.addEventListener('load',finish,{once:true});setTimeout(finish,3000);});a=adapter(id);}if(ctx!==c||activeGame!==id)return;try{if(!a)throw Error('A játékadapter nem töltődött be.');c.restoring=true;a.restore(structuredClone(c.row.state));c.status=c.revision?'saved':'idle';if(c.row.cloudState||!c.revision)c.localJson=null;}catch(e){c.noSave=true;c.status='error';c.error='A mentés nem tölthető vissza: '+e.message;alert(c.error+' A mentést nem írjuk felül.');}finally{c.restoring=false;}}
  c.initial=false;paint();}
 function begin(id){if(!supported(id)||!currentIdentity())return true;let c=ctx;if(!c||c.id!==id||c.who!==currentIdentity()){c=make(id);c.initial=false;ctx=c;}if(c.restoring)return true;if(c.initial){c.run=c.run||crypto.randomUUID();return true;}
  if(c.run&&!c.done&&!c.noSave&&(c.revision||c.draft||snapshot(c))&&!confirm('Új játékot indítasz? Az előző félbehagyott állás törlődik.'))return false;
  if(c.run&&!c.done&&!c.noSave)void discard(c);const next=make(id);next.initial=false;next.run=crypto.randomUUID();next.noSave=c.noSave;ctx=next;paint();return true;}
 function leave(){const c=ctx;let pending=Promise.resolve();if(c&&!c.noSave&&!c.restoring&&!c.done){pending=upload(c,true);}ctx=null;prepared=null;return Promise.allSettled([pending,chain]);}
 function finish(id){if(ctx?.id!==id||ctx.done)return;void discard(ctx);}
 function resultEvent(key,win,complete){const c=ctx;if(!c||!c.run||c.who!==currentIdentity()||c.done||c.id!==activeGame||!matches(c.id,key))return null;
  if(c.id==='chess'&&window.MandokiChessOnlineActive?.())return null;
  if(c.id==='g2048'&&win){const last=c.run.slice(-1),v=(parseInt(last,16)^1).toString(16);return c.run.slice(0,-1)+v;}
  return c.run;
 }
 function resultCommitted(key,win){if(!ctx||ctx.id!==activeGame||!matches(ctx.id,key))return;if(ctx.id==='chess'&&window.MandokiChessOnlineActive?.())return;if(ctx.id==='g2048'&&win)return;finish(ctx.id);}
 function flushActive(){if(ctx&&!ctx.noSave)void upload(ctx,true);}
 function abandon(id){const c=ctx;if(c?.id!==id||c.initial||c.restoring||c.done||!c.run)return true;if(!c.noSave&&(c.revision||snapshot(c))&&!confirm('Új játékot indítasz? A régi mentés törlődik.'))return false;if(!c.noSave)void discard(c);ctx=make(id);ctx.initial=false;return true;}
 function rememberScroll(){try{sessionStorage.setItem('mandoki-menu-scroll-v38',String(window.scrollY));}catch{}}
 function restoreScroll(){let y=0;try{y=Number(sessionStorage.getItem('mandoki-menu-scroll-v38'))||0;}catch{}requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!activeGame)window.scrollTo({top:y,behavior:'instant'});}));}
 window.MandokiSaves={register:(id,a)=>adapters.set(id,a),prepare,activated,begin,leave,finish,resultEvent,resultCommitted,flushActive,abandon,rememberScroll,restoreScroll};
 window.mandokiFrameSaveBegin=(source,id)=>activeGame===id&&source===document.querySelector('#game-'+id+' iframe')?.contentWindow?begin(id):false;
 const labels={saved:['fa-circle-check','#4ade80','Mentve'],saving:['fa-cloud-arrow-up','#60a5fa','Mentés folyamatban'],off:['fa-ban','#94a3b8','Mentés kikapcsolva'],error:['fa-triangle-exclamation','#f87171','Sikertelen mentés'],idle:['fa-floppy-disk','#94a3b8','Automatikus mentés elérhető']};
 function paint(){for(const [id,b] of headers){b.hidden=!available(id);const c=ctx?.id===id?ctx:null,st=!enabled(id)?'off':c?.noSave?'error':c?.status||'idle';const [ic,color,label]=labels[st]||labels.idle;b.firstElementChild.className='fa-solid '+ic;b.firstElementChild.style.color=color;b.title=label;b.setAttribute('aria-label',label);}for(const [id,e] of cards){e.hidden=!available(id);const has=!expired(rows.get(id));e.classList.toggle('has-save',has);e.title=has?'Mentett játék elérhető':'Automatikus mentés támogatott';e.setAttribute('aria-label',e.title);}}
 async function changePrefs(next){if(prefBusy||!identity)return;prefBusy=true;try{await api.rpc('game_save_prefs_v38',{p_enabled:next.enabled,p_excluded:next.excluded});prefs=next;paint();drawProfile();}catch(e){alert('A beállítás nem menthető: '+e.message);drawProfile();}finally{prefBusy=false;}}
 function toggleGame(id){const excluded=new Set(prefs.excluded);excluded.has(id)?excluded.delete(id):excluded.add(id);return changePrefs({...prefs,excluded:[...excluded]});}
 function details(id){const d=node('dialog','save-dialog'),c=ctx?.id===id?ctx:null,r=rows.get(id),status=(!enabled(id)?'off':c?.status||'idle');d.append(node('h3','','Automatikus mentés'),node('p','',labels[status]?.[2]||'Elérhető'));if(c?.error)d.append(node('p','',c.error));if(!expired(r))d.append(node('p','',`Utolsó mentés: ${new Date(r.updated_at).toLocaleString('hu-HU')} · Lejár: ${new Date(r.expires_at).toLocaleString('hu-HU')}`));const save=button('Mentés most',async()=>{save.disabled=true;const ok=await upload(c,true);if(ok)d.close();else{save.disabled=false;msg.textContent=c?.error||'Nincs menthető játékállás.';}}),msg=node('p','');save.disabled=!enabled(id)||!c||c.noSave||c.done||!c.run;d.append(save,button(prefs.excluded.includes(id)?'Engedélyezés ennél a játéknál':'Kikapcsolás ennél a játéknál',async()=>{await toggleGame(id);d.close();}),msg,button('Bezárás',()=>d.close()));d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();}
 for(const id of Object.keys(names)){const bar=document.querySelector('#game-'+id+' .game-actions');if(bar){const b=button('',()=>details(id));b.classList.add('game-save-button');b.hidden=true;b.append(node('i','fa-solid fa-floppy-disk'));bar.append(b);headers.set(id,b);}const card=[...document.querySelectorAll('.game-card')].find(x=>x.getAttribute('onclick')===`openGame('${id}')`);if(card){const e=node('span','game-save-indicator');e.hidden=true;e.append(node('i','fa-solid fa-floppy-disk'));card.append(e);cards.set(id,e);}}
 // V38.1 profile — move existing controls, preserving all IDs/listeners.
 const panel=$('ac-profile-panel'), overview=node('section','profile-v38-page'), recordsPage=node('section','profile-v38-page'), achievements=node('section','profile-v38-page'), saves=node('section','profile-v38-page'), settings=node('section','profile-v38-page'), savedList=node('div','save-profile-list'), prefList=node('div','save-profile-list'), quickSave=node('div','profile-quick-save');
 const header=node('div','profile-v38-summary'),nav=node('nav','profile-v38-tabs');nav.setAttribute('aria-label','Profil menü');
 const nick=$('ac-nickname'),stats=$('ac-stats'),avatar=node('div','profile-avatar'),initial=node('span','','J'),identityBlock=node('div','profile-identity'),top=node('div','profile-summary-top');avatar.setAttribute('aria-hidden','true');avatar.append(initial);identityBlock.append(nick,stats);top.append(avatar,identityBlock);
 const progressText=node('p','profile-v38-level'),progress=node('progress','profile-v38-progress');progress.max=100;progress.value=0;progress.setAttribute('aria-label','Szint előrehaladása');header.append(top,progressText,progress);
 const syncSummary=()=>{const l=$('ac-level'),x=$('ac-xp'),bar=$('ac-bar');progressText.textContent=[l?.textContent,x?.textContent].filter(Boolean).join(' · ');progress.value=Math.max(0,Math.min(100,parseFloat(bar?.style.width)||0));initial.textContent=Array.from(nick.textContent.trim())[0]?.toLocaleUpperCase('hu-HU')||'J';};
 const ob=new MutationObserver(syncSummary);for(const e of [nick,$('ac-level'),$('ac-xp'),$('ac-bar')])if(e)ob.observe(e,{attributes:true,childList:true,subtree:true,characterData:true});syncSummary();
 const records=$('ac-records'),recordTitle=records.previousElementSibling;recordTitle.textContent='Saját rekordok';const search=node('input','profile-record-search');search.type='search';search.placeholder='Rekord keresése…';search.setAttribute('aria-label','Rekord keresése');const noMatch=node('p','profile-empty','Nincs találat.');noMatch.hidden=true;
 function filterRecords(){const q=search.value.trim().toLocaleLowerCase('hu-HU');const items=[...records.querySelectorAll('.profile-record-row')];for(const row of items)row.hidden=!row.textContent.toLocaleLowerCase('hu-HU').includes(q);noMatch.hidden=!items.length||items.some(row=>!row.hidden);}
 search.addEventListener('input',filterRecords);new MutationObserver(filterRecords).observe(records,{childList:true});recordsPage.append(recordTitle,search,records,noMatch);
 const quick=node('div','profile-card'),rankLabel=$('ac-rank-opt').closest('label');rankLabel.classList.add('profile-setting-row');quick.append(node('h4','','Gyors beállítások'),quickSave,rankLabel);overview.append(quick);
 achievements.append($('ac-achievements'));saves.append(savedList,prefList);settings.append(node('h4','','Fiókbeállítások'));for(const n of [...panel.children])settings.append(n);panel.replaceChildren(header,nav,overview,recordsPage,achievements,saves,settings);
 const pages=[['Áttekintés','house',overview],['Rekordok','trophy',recordsPage],['Achievementek','award',achievements],['Mentések','floppy-disk',saves],['Beállítások','gear',settings]];
 let selected=0;function tab(i){selected=i;pages.forEach(([_,__,p],j)=>{p.hidden=i!==j;nav.children[j].setAttribute('aria-selected',String(i===j));});}
 pages.forEach(([label,icon,p],i)=>{const b=button('',()=>{tab(i);if(i===0||i===3)void reload();});b.append(node('i','fa-solid fa-'+icon),node('span','',label));b.firstElementChild.setAttribute('aria-hidden','true');nav.append(b);});tab(0);
 window.addEventListener('mandoki-game-names',()=>drawProfile());
 function drawProfile(){savedList.replaceChildren();prefList.replaceChildren();quickSave.replaceChildren();if(!identity)return;if(!loaded){quickSave.append(node('p','profile-empty','A mentési beállítások betöltésre várnak.'));savedList.append(node('p','','A mentések még nem érhetők el.'),button('Újrapróbálás',()=>reload()));prefList.append(node('p','','Mentési beállítások betöltése…'));return;}const active=[...rows.values()].filter(r=>!expired(r));savedList.append(node('h4','',`Aktív mentések (${active.length})`));if(!active.length)savedList.append(node('p','','Nincs folytatható játék.'));for(const r of active){const line=node('div','save-profile-row'),info=node('div');info.append(node('strong','',window.MandokiGameNames.name(r.game_id,names[r.game_id])||r.game_id),node('small','',`${typeof r.state?.score==='number'?'Állás: '+r.state.score.toLocaleString('hu-HU')+' · ':''}Lejár: ${new Date(r.expires_at).toLocaleString('hu-HU')}`));const go=button('Folytatás',()=>{$('ac-dialog').close();void openGame(r.game_id);});go.disabled=!enabled(r.game_id);line.append(info,go,button('Törlés',async()=>{if(!confirm('Törlöd ezt a mentést?'))return;if(ctx?.id===r.game_id&&ctx.run===r.run_id){await discard(ctx);if(ctx)ctx.noSave=true;}else await discard(make(r.game_id,r));await reload();}));savedList.append(line);}const l=node('label','profile-setting-row save-pref-row'),i=node('input');i.type='checkbox';i.checked=prefs.enabled;i.disabled=!config.enabled;i.onchange=()=>changePrefs({...prefs,enabled:i.checked});const t=node('span','profile-setting-copy');t.append(node('strong','','Automatikus játékmentés'),node('small','',config.enabled?`Megőrzés: ${config.days} nap · ${active.length} aktív mentés`:'Az admin globálisan kikapcsolta a mentést.'));l.append(i,t);quickSave.append(l);const openSaves=button('Mentések kezelése',()=>{tab(3);void reload();});openSaves.classList.add('profile-manage-button');quickSave.append(openSaves);prefList.append(node('h4','','Játékonkénti beállítások'),node('p','profile-empty',`Megőrzés: ${config.days} nap az utolsó mentéstől. A kikapcsolás nem törli azonnal a régi mentéseket.`));for(const id of config.games||[]){const l=node('label','save-pref-row'),i=node('input');i.type='checkbox';i.checked=!prefs.excluded.includes(id);i.disabled=!prefs.enabled||!config.enabled;i.onchange=()=>toggleGame(id);l.append(i,node('span','',window.MandokiGameNames.name(id,names[id])||id));prefList.append(l);}}
 let lastLocal=0,lastCloud=0;setInterval(()=>{const c=ctx;if(!c||c.noSave||c.restoring||c.done||document.hidden||!enabled(c.id))return;const now=Date.now();if(now-lastLocal>=(config.local_seconds||10)*1000){lastLocal=now;local(c);}if(now-lastCloud>=(config.cloud_seconds||30)*1000){lastCloud=now;void upload(c);}},1000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&ctx&&!ctx.noSave)void upload(ctx,true);});window.addEventListener('pagehide',()=>{if(ctx&&!ctx.noSave){local(ctx);void upload(ctx,true);}});document.addEventListener('click',e=>{if(ctx&&!ctx.noSave&&e.target.closest('.game-pause-button'))queueMicrotask(()=>void upload(ctx,true));});window.addEventListener('mandoki-auth',auth);window.addEventListener('online',()=>{if(ctx)void upload(ctx,true);else void reload();});setInterval(()=>{if(identity&&!ctx&&!document.hidden)void reload();},60000);auth();paint();
})();

;
