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
