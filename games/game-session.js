/* V38: one active game per account, atomic server lease. */
(()=>{'use strict';
 const api=window.MandokiSaveAPI; let held=null, chain=Promise.resolve(), renewing=false;
 const queued=fn=>{const p=chain.catch(()=>{}).then(fn);chain=p.catch(()=>{});return p;};
 const identity=()=>api?.identity()||null;
 const valid=s=>!!s&&(s.guest?!identity():s===held&&s.who===identity()&&Date.now()<s.deadline&&!s.lost);
 async function acquire(game,stillValid=()=>true){return queued(async()=>{
   if(!stillValid())return null;const who=identity();if(!who)return {guest:true};
   if(held)throw Error('Már van aktív játékmenet. Lépj vissza a főmenübe.');
   const s={who,token:crypto.randomUUID(),game,deadline:0,lost:false,releasing:false};
   const sent=Date.now();const ok=await api.rpc('game_session_claim_v38',{p_token:s.token,p_game:game});
   if(ok!==true){
    const err=Error('Ezzel a fiókkal már fut egy játék másik eszközön vagy böngészőlapon. Lépj ott a főmenübe, majd próbáld újra.');
    if(ok===false)err.code='GAME_SESSION_BUSY';
    else err.message='A játékmenet nem ellenőrizhető. Próbáld újra.';
    throw err;
   }
   s.deadline=sent+70000;held=s;
   if(!stillValid()||who!==identity()||!valid(s)){held=null;if(who===identity())try{await api.rpc('game_session_release_v38',{p_token:s.token});}catch{}return null;}
   return s;
 });}
 function releaseAfter(pending,session=held){if(!session||session.guest||session!==held||session.releasing)return;session.releasing=true;
   return queued(async()=>{try{await pending;}catch{}try{if(session.who===identity())await api.rpc('game_session_release_v38',{p_token:session.token});}catch{}finally{if(held===session)held=null;}});
 }
 function lose(s){if(held!==s||s.lost||s.releasing)return;s.lost=true;if(typeof activeGame!=='undefined'&&activeGame){openMenu();const n=document.getElementById('game-load-status');n.hidden=false;n.textContent='A játékhoz tartozó kapcsolat lejárt vagy megszakadt. Nyisd meg újra a játékot.';}else releaseAfter(null,s);}
 async function renew(){const s=held;if(!s||s.releasing||renewing)return;if(!valid(s)){lose(s);return;}renewing=true;const sent=Date.now();try{const ok=await api.rpc('game_session_renew_v38',{p_token:s.token});if(held!==s||s.releasing)return;if(!ok){lose(s);return;}s.deadline=sent+70000;if(!valid(s))lose(s);}catch{if(!valid(s))lose(s);}finally{renewing=false;}}
 setInterval(renew,15000);setInterval(()=>{if(held&&!held.releasing&&!valid(held))lose(held);},1000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(held&&!valid(held))lose(held);else void renew();}});
 window.addEventListener('focus',()=>{if(held&&!valid(held))lose(held);else void renew();});
 window.addEventListener('online',()=>void renew());
 window.addEventListener('mandoki-auth',()=>{if(held&&held.who!==identity()){held.lost=true;held=null;}});
 window.MandokiGameSession={acquire,releaseAfter,valid,token:()=>held?.token||null,canPlay:()=>!identity()||valid(held)};
})();
