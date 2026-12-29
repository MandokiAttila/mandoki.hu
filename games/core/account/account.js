/* Mandoki account module: no server secrets, no email addresses in leaderboard. */
(() => {
  let initialAccountDone; const initialAccount=new Promise(resolve=>{initialAccountDone=resolve;});window.MandokiBoot?.wait(initialAccount);
  const $ = id => document.getElementById('ac-'+id);
  const handlePattern=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
  const handleReserved=new Set(['admin','mandoki','mandoki-hu','mandokiattila','mandoki-attila','support','help','login','register','sajat','index','api','system','moderator','root','games','profil','profile','u']);
  const cleanHandle=v=>String(v||'').trim().toLowerCase();
  const validHandle=v=>handlePattern.test(v)&&!handleReserved.has(v);
  function nameError(e){const msg=String(e?.message||'');if(msg.includes('username_taken'))return 'Ez a felhasználónév már foglalt.';if(msg.includes('username_invalid'))return 'A felhasználónév 3–30 kisbetűből, számból vagy kötőjelből állhat.';if(msg.includes('display_name_invalid'))return 'A megjelenített név nem megengedett (2–24 karakter).';if(/database error saving new user/i.test(msg))return 'Nem sikerült a regisztráció. Lehet, hogy közben lefoglalták a felhasználónevet.';return msg||'Ismeretlen hiba.';}

  let db, user=null, profile=null, records={}, mode='login', pendingEmail='', busy=false, loading=false, flushing=false, epoch=0;
  let streak71=null,streakBusy71=false,streakAttempt71=0,streakDue71=0;
  let recovery=false, deleteState=null, rankEpoch=0, validating=null, invalidating=null;
  let achievementState=null, achievementDraft=[], achievementKnown=null, achievementEpoch=0, achievementToastQueue=[], achievementToastActive=false, achievementSave=null;
  const store = window.localStorage;
  const guestGet = k => {try{return Number(store.getItem(k))||0;}catch{return 0;}};
  const guestSet = (k,v) => {try{store.setItem(k,String(v));}catch{}};
  const queueKey = id => 'mandoki-pending-v1:'+id;
  function readQueue(id){try{return JSON.parse(store.getItem(queueKey(id))||'[]').map(e=>({...e,p_key:typeof e.p_key==='string'?e.p_key.replace(/^projekt_/, 'games_'):e.p_key}));}catch{return [];}}
  function writeQueue(id,q){try{store.setItem(queueKey(id),JSON.stringify(q));return true;}catch{return false;}}
  function showStatus(s){$('status').textContent=s;}
  function updateHeader(){
    window.dispatchEvent(new CustomEvent('mandoki-auth',{detail:{signedIn:!!user&&!recovery}}));
    const xp=Number(profile?.xp)||0;
    // Each level costs 100 + 50*(level-1). Closed form + exact adjustment.
    let n=Math.max(0,Math.floor((-75+Math.sqrt(5625+100*xp))/50));
    const threshold=k=>25*k*k+75*k;
    while(threshold(n+1)<=xp)n++; while(threshold(n)>xp)n--;
    const current=xp-threshold(n), need=100+50*n;
    $('level').textContent=user?`${n+1}. szint`:'Vendég mód';
    $('xp').textContent=user?`${current} / ${need} XP · ${xp} összesen`:'Jelentkezz be az XP-hez';
    $('bar').style.width=(user?100*current/need:0)+'%';
    $('xp-panel').hidden=!user||!profile||recovery;renderStreak71();
    $('profile-btn').textContent=user?`Bejelentkezve mint: ${profile?.nickname||user.user_metadata?.nickname||'Profil'}`:'Bejelentkezés';
    $('profile-hint').hidden=!user;
    $('sync').textContent=user?(loading?'Betöltés…':!profile?'Szinkronhiba':readQueue(user.id).length?'Mentésre vár…':''):'';
    if(profile){$('nickname').textContent=profile.nickname;$('username-display').textContent=profile.username?'@'+profile.username:'';$('stats').textContent=`${Number(xp).toLocaleString('hu-HU')} XP · ${Number(profile.games_played||0).toLocaleString('hu-HU')} játék`;$('rank-opt').checked=profile.public_rank;}
  }
  function renderStreak71(){const node=$('streak71');if(!node)return;node.hidden=!user||!profile||recovery||!streak71;if(node.hidden)return;node.querySelector('strong').textContent='🔥 '+streak71.current+' napos sorozat';node.querySelector('small').textContent='Rekord: '+streak71.best+' nap · Mai +25 XP jóváírva';}
  async function checkStreak71(force=false){const id=user?.id,generation=epoch;if(!id||recovery||!db||!navigator.onLine||streakBusy71)return;const now=Date.now();if(!force&&(performance.now()<streakDue71||now-streakAttempt71<30000))return;streakBusy71=true;streakAttempt71=now;try{const data=check(await db.rpc('mandoki_game_streak_v71'));if(user?.id!==id||epoch!==generation||!data)return;streak71=data;const nextDelay=Date.parse(data.next)-Date.parse(data.now);streakDue71=performance.now()+(Number.isFinite(nextDelay)?Math.max(0,nextDelay):60000);if(profile&&data.reward>0)profile.xp=Math.max(Number(profile.xp)||0,Number(data.xp)||0);if(profile)updateHeader();}catch{ /* Existing account functionality remains usable if migration is missing/offline. */ }finally{streakBusy71=false;}}
  const achCatalog=window.MandokiAchievements||[], achById=Object.fromEntries(achCatalog.map(a=>[a.id,a]));
  const achGroups=new Map(), basicBadges=new Set(['first_game','first_win','explorer','record_breaker']);
  const tierNames=['','Bronz','Ezüst','Arany','Gyémánt'];
  const groupKey=a=>a.family||a.id;
  for(const a of achCatalog){const k=groupKey(a);if(!achGroups.has(k))achGroups.set(k,[]);achGroups.get(k).push(a);}
  for(const g of achGroups.values())g.sort((a,b)=>(a.tier||0)-(b.tier||0));
  const adminBadge={id:'__admin',name:'Adminisztrátor',icon:'shield-halved',rarity:'admin',description:'Az oldal tényleges adminisztrátori jogosultságával rendelkező fiók.'};
  function achNode(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
  function achIcon(icon){const el=achNode('i','fa-solid fa-'+icon);el.setAttribute('aria-hidden','true');return el;}
  function achView(a){if(a===adminBadge)return a;return {...a,name:a.family?(achGroups.get(a.family)[0].name.replace(/ – (Bronz|Ezüst|Arany|Gyémánt)$/,'')):a.name,rarity:a.manualOnly?'helper':a.family?a.rarity:basicBadges.has(a.id)?'common':'epic'};}
  function highest(k,owned){const g=achGroups.get(k)||[];return [...g].reverse().find(a=>owned.has(a.id));}
  function groupRows(owned,includeLocked=false){return [...achGroups].map(([k,g])=>({a:highest(k,owned)||g[0],owned:!!highest(k,owned)})).filter(r=>r.owned||(includeLocked&&!r.a.manualOnly)).sort((a,b)=>Number(b.owned)-Number(a.owned)||(b.a.priority||0)-(a.a.priority||0)||achView(a.a).name.localeCompare(achView(b.a).name,'hu'));}
  function normalizeFeatured(ids,owned){const result=[],seen=new Set();for(const id of ids||[]){const a=achById[id];if(!a)continue;const k=groupKey(a),top=highest(k,owned);if(!top||seen.has(k))continue;seen.add(k);result.push(top.id);if(result.length===5)break;}return result;}
  function achMini(a,onClick){const v=achView(a),el=achNode(onClick?'button':'span','ach-mini ach-'+v.rarity);if(onClick){el.type='button';el.onclick=onClick;}el.title=v.name;el.setAttribute('aria-label',v.name+(a.family?' – '+tierNames[a.tier]:''));el.append(achIcon(v.icon));if(a.level){el.classList.add('ach-level-mini');el.append(achNode('span','ach-level-number',String(a.level)));}return el;}
  function achievementToastNext(){if(achievementToastActive||!achievementToastQueue.length)return;const a=achievementToastQueue.shift();achievementToastActive=true;const el=achNode('div','ach-toast');el.setAttribute('role','status');const txt=achNode('div');txt.append(achNode('small','','ACHIEVEMENT FELOLDVA!'),achNode('strong','',achView(a).name+(a.family?' · '+tierNames[a.tier]:'')));el.append(achMini(a),txt);document.body.append(el);setTimeout(()=>{el.remove();achievementToastActive=false;achievementToastNext()},2700);}
  function achievementTile(a,owned,selected,onClick){const v=achView(a),tile=achNode('button','ach-tile ach-'+v.rarity+(owned?' owned':' locked')+(selected?' selected':''));tile.type='button';tile.setAttribute('aria-label',v.name+' – részletek');tile.onclick=onClick;tile.title=v.name;const i=achIcon(owned?v.icon:'lock');i.classList.add('ach-icon');tile.append(i,achNode('span','ach-name',v.name));if(selected)tile.append(achNode('span','ach-slot',String(selected)));return tile;}
  function achValues(a){
    const key=window.MandokiAchievementKeys?.[a.family];
    if(!key)return [];
    const pattern=key.startsWith('^')?new RegExp(key):null;
    return Object.entries(records).filter(([k,v])=>(pattern?pattern.test(k):k===key)&&Number(v)>0)
      .map(([k,v])=>({key:k,value:a.family==='wordle_tries'?7-Number(v):a.family==='paper_area'?Number(v)/100:Number(v)}))
      .filter(x=>x.value>0).sort((x,y)=>a.lower?x.value-y.value:y.value-x.value);
  }
  function achRecord(a){return achValues(a)[0]?.value||0;}
  function achProgress(a,record,target){
    if(!record)return {fraction:0,remaining:null};
    const delta=a.lower?record-target:target-record;
    const fraction=a.lower?(a.family==='wordle_tries'?(7-record)/(7-target):target/record):record/target;
    return {fraction:Math.min(1,Math.max(0,fraction)),remaining:Math.max(0,Number(delta.toFixed(2)))};
  }
  const fmtAch=n=>Number(n).toLocaleString('hu-HU');
  function showAchievementDetail(a,owned,{own=false,onToggle=null,selected=false}={}){
    const v=achView(a);let dialog=document.getElementById('ac-ach-detail-dialog');if(!dialog){dialog=achNode('dialog','ach-detail-dialog');dialog.id='ac-ach-detail-dialog';document.body.append(dialog);}dialog.replaceChildren();
    const head=achNode('div','ach-detail-head'),close=achNode('button','btn','✕');close.type='button';close.setAttribute('aria-label','Bezárás');close.onclick=()=>dialog.close();head.append(achMini(a),achNode('strong','',v.name),close);dialog.append(head);
    if(a.family){const g=achGroups.get(a.family);dialog.append(achNode('p','ach-status',owned?'Elért fokozat: '+tierNames[a.tier]:'Még nem szerezted meg'));
      if(owned)dialog.append(achNode('p','',a.description));
      const stages=achNode('div','ach-stages');for(const t of g){const st=achNode('div','ach-stage ach-'+t.rarity);if(owned&&t.tier<=a.tier)st.classList.add('reached');if(owned&&t.tier===a.tier)st.classList.add('current');st.append(achIcon('medal'),achNode('span','',tierNames[t.tier]),achNode('strong','',fmtAch(t.threshold)));stages.append(st);}dialog.append(stages);
      if(own){
        const next=owned?g.find(t=>t.tier>a.tier):g[0],record=achRecord(a);
        const unit=a.unit==='%'?'%':' '+a.unit,display=n=>fmtAch(n)+unit;
        dialog.append(achNode('p','ach-status',record?'Saját rekord • '+display(record):'Még nincs érvényes rekordod.'));
        if(window.MandokiAchievementKeys[a.family].startsWith('^')){
          const labels=Object.values(window.MandokiRanks||{}).flatMap(game=>game.categories||[]);
          for(const row of achValues(a)){
            const label=labels.find(c=>c.key===row.key)?.label||row.key;
            dialog.append(achNode('div','ach-status',label+' · '+display(row.value)));
          }
        }
        if(next){
          const {fraction,remaining}=achProgress(a,record,next.threshold);
          dialog.append(achNode('strong','','Következő szint • '+tierNames[next.tier]),achNode('p','',next.description));
          const progress=achNode('progress','ach-progress');progress.max=1;progress.value=fraction;
          progress.setAttribute('aria-label','Haladás a következő fokozatig');dialog.append(progress);
          const note=!record?'Cél • '+display(next.threshold):!remaining?'A rekord eléri a küszöböt.':
            a.lower?'Ennyivel kell javítanod • '+display(remaining):
            'Még '+fmtAch(remaining)+(a.unit==='%'?' százalékpont':unit)+' szükséges.';
          dialog.append(achNode('p','ach-status',note));
        }else dialog.append(achNode('p','ach-max','A legmagasabb fokozatot elérted!'));
      }
    }else{dialog.append(achNode('p','ach-status',a===adminBadge?'Adminisztrátor':owned?'Megszerezve':'Még nincs megszerezve'),achNode('p','',a.description));}
    if(own&&a.level){const xp=Math.max(0,Number(profile?.xp)||0),target=a.xpThreshold;dialog.append(achNode('p','ach-status','Összes XP: '+fmtAch(xp)+' / '+fmtAch(target)));if(!owned){const progress=achNode('progress','ach-progress ach-xp-progress');progress.max=target;progress.value=Math.min(xp,target);progress.setAttribute('aria-label','Haladás az XP-szintig');dialog.append(progress,achNode('p','ach-status','Még '+fmtAch(Math.max(0,target-xp))+' XP szükséges.'));}}
    if(own&&owned&&onToggle){const b=achNode('button','btn btn-primary',selected?'Eltávolítás a kiemeltekből':'Kiemelés a profilomon');b.type='button';const msg=achNode('p','ach-status');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');b.onclick=async()=>{if(achievementSave)return;b.disabled=true;msg.textContent='Mentés…';try{if(await onToggle()){if(b.isConnected&&dialog.open)dialog.close();}else if(b.isConnected)msg.textContent='Legfeljebb 5 jelvényt jelölhetsz ki. Előbb távolíts el egyet.';}catch(e){if(b.isConnected)msg.textContent='Nem sikerült menteni. '+(e.message||'Próbáld újra.');}finally{if(b.isConnected)b.disabled=false;}};dialog.append(b,msg);}
    if(!dialog.open)dialog.showModal();
  }
  function renderAchievements(){const root=$('achievements');if(!root)return;root.replaceChildren();if(!user)return;root.append(achNode('h4','','Teljesítmények'));if(!achievementState){root.append(achNode('p','ach-status','A jelvények betöltésre várnak.'));return;}
    const owned=new Set(achievementState.earned||[]), selected=achievementDraft=normalizeFeatured(achievementDraft,owned), rows=groupRows(owned,true);root.append(achNode('p','ach-status',rows.filter(r=>r.owned).length+'/'+rows.length+' teljesítménycsalád · '+selected.length+'/5 kiemelve'));
    function open(a,ok){const slot=achievementDraft.indexOf(a.id);showAchievementDetail(a,ok,{own:true,selected:slot>=0,onToggle:async()=>{
      if(!user||!achievementState||achievementSave)throw Error('A mentés jelenleg nem elérhető.');
      const id=user.id,generation=epoch,ownedNow=new Set(achievementState.earned||[]),top=highest(groupKey(a),ownedNow);
      if(!top)throw Error('Ez a jelvény már nem elérhető.');
      const desired=normalizeFeatured(achievementState.featured,ownedNow),i=desired.indexOf(top.id);
      if(i>=0)desired.splice(i,1);else if(desired.length<5)desired.push(top.id);else return false;
      const token={id,generation};achievementSave=token;++achievementEpoch;
      try{const next=check(await db.rpc('game_achievements_feature_v33',{p_ids:desired}));
        if(user?.id!==id||epoch!==generation||achievementSave!==token)return true;
        ++achievementEpoch;achievementState=next;achievementDraft=normalizeFeatured(next.featured,new Set(next.earned||[]));renderAchievements();showStatus('A kiemelt jelvények mentve.');return true;
      }finally{if(achievementSave===token)achievementSave=null;}
    }});}
    const strip=achNode('div','ach-featured');if(achievementState.is_admin)strip.append(achMini(adminBadge,()=>showAchievementDetail(adminBadge,true)));for(const id of selected)if(achById[id])strip.append(achMini(achById[id],()=>open(achById[id],true)));if(!strip.childElementCount)strip.append(achNode('span','ach-status','Még nincs kiemelt jelvény.'));root.append(strip);
    const grid=achNode('div','ach-grid');for(const {a,owned:ok} of rows)grid.append(achievementTile(a,ok,selected.indexOf(a.id)+1,()=>open(a,ok)));root.append(grid);
    root.append(achNode('p','ach-status','Koppints bármelyik jelvényre a részletekhez és a következő célhoz. A kiemelés és az eltávolítás azonnal mentődik. A külön Admin ikon nem foglal helyet.'));}
  async function loadAchievements(notify=false){if(!user||!db||recovery||achievementSave)return;const id=user.id,gen=++achievementEpoch;try{const data=check(await db.rpc('game_achievements_me_v33'));if(user?.id!==id||gen!==achievementEpoch)return;const now=new Set(data.earned||[]);if(notify&&achievementKnown){for(const {a} of groupRows(now))if(!achievementKnown.has(a.id))achievementToastQueue.push(a);}achievementKnown=now;achievementState=data;achievementDraft=normalizeFeatured(data.featured,now);renderAchievements();achievementToastNext();}catch(e){if(gen===achievementEpoch&&user?.id===id&&!achievementState){const el=$('achievements');if(el)el.textContent='A jelvények nem tölthetők be: '+e.message;}}}
  function appendPublicAchievements(li,middle,r){const data=r.achievements||{},owned=new Set(data.earned||[]),rows=groupRows(owned),bar=achNode('div','ach-featured');const open=a=>showAchievementDetail(a,true);if(data.is_admin)bar.append(achMini(adminBadge,()=>open(adminBadge)));for(const id of normalizeFeatured(data.featured,owned))bar.append(achMini(achById[id],()=>open(achById[id])));const detail=achNode('div','ach-public-detail');detail.hidden=true;const more=achNode('button','btn ach-more');more.type='button';more.title='Összes teljesítmény';more.setAttribute('aria-label',r.nickname+' összes teljesítménye');more.setAttribute('aria-expanded','false');more.append(achIcon('award'));more.onclick=()=>{detail.hidden=!detail.hidden;more.setAttribute('aria-expanded',String(!detail.hidden));};bar.append(more);middle.append(bar);li.classList.add('ach-xp-row');detail.append(achNode('strong','',r.nickname+' · '+rows.length+'/'+groupRows(owned,true).length+' teljesítménycsalád'));if(data.is_admin){const admin=achNode('div','ach-featured');admin.append(achMini(adminBadge,()=>open(adminBadge)),achNode('span','','Adminisztrátor'));detail.append(admin);}const grid=achNode('div','ach-grid');for(const {a} of rows)grid.append(achievementTile(a,true,0,()=>open(a)));if(!grid.childElementCount)grid.append(achNode('p','ach-status','Még nincs megszerzett jelvény.'));detail.append(grid);return detail;}
  function renderRecords(){
    const root=$('records'); root.replaceChildren();
    const names={games_melymerules_best_random:'Mélymerülés – Véletlen merülés',games_melymerules_best_daily:'Mélymerülés – Napi kihívás',arena1v1_wins:'1v1 Aréna – megnyert mérkőzések',arena1v1:'1v1 Aréna – legtöbb megnyert kör',games_neonmerge_best:'Neon Merge',games_neonstack_best:'Neon Stack',pixelhoops_wins:'Pixel Hoops – győzelmek',pixelhoops:'Pixel Hoops – legtöbb kosár',chess_wins:'Sakk – győzelmek (V32 óta)',cards21_wins:'21 – győzelmek (V32 óta)',solitaire_wins:'Pasziánsz – győzelmek (V32 óta)',games_neontunnel_best_basic:'Neon Tunnel – Alap',games_neontunnel_best_cursor:'Neon Tunnel – Kurzoros',games_survivalrace_best:'Survival Race – túlélési idő (mp)',games_football_best:'Dr Football – legtöbb gól',games_2048_best:'2048',games_snake_best:'Klasszikus Snake',games_snakeio_best:'Snake.io',games_paperio_best:'Paper.io',games_blast_best:'Block Blast',games_runner_best:'City Runner',games_slope_best:'Neon Slope',games_neonjump_best:'Neon Jump',games_wordle_best_hu:'Word.le (magyar, pont)',games_wordle_best_en:'Word.le (angol, pont)',games_neondash_best_0:'Neon Dash – Electric Dawn',games_neondash_best_1:'Neon Dash – Pulse Circuit',games_neondash_best_2:'Neon Dash – Aftershock',games_neondash_best_3:'Neon Dash – Neon Horizon',games_neondash_best_4:'Neon Dash – Skyline Rush',games_neondash_best_5:'Neon Dash – Voltage Rift',games_neondash_best_6:'Neon Dash – Gravity Breaker',games_neondash_best_7:'Neon Dash – Overdrive',tetris:'Tetris',dino:'Dínó',reaction:'Reflex (ms, kisebb a jobb)',solitaire:'Pasziánsz',chess:'Sakk',cards21:'21'};
    const label=k=>window.MandokiGameNames.record(k,names[k]||k);
    for(const [k,v] of Object.entries(records).sort((a,b)=>label(a[0]).localeCompare(label(b[0]),'hu'))){
      const p=achNode('div','profile-record-row'), name=achNode('span','profile-record-name',label(k));
      const value=k.startsWith('games_melymerules_best_')?Number(v).toLocaleString('hu-HU')+' m':k.startsWith('games_wordle_best_')&&v>0?(7-v)+' próbálkozás':k==='games_paperio_best'?(v/100).toFixed(2).replace('.',',')+'%':k.startsWith('games_neondash_best_')?v+'%':Number(v).toLocaleString('hu-HU');
      p.append(name,achNode('strong','profile-record-value',value));root.append(p);
    }
    if(!root.childElementCount)root.append(achNode('p','profile-empty','Még nincs elmentett rekord.'));
  }
  window.addEventListener('mandoki-game-names',()=>{if(user){renderRecords();renderAchievements();}});
  function setMode(next){
    mode=next; showStatus('');
    const profileMode=next==='profile', code=['confirm','recover-code'].includes(next), pass=['login','register','new-password'].includes(next);
    $('auth-form').hidden=profileMode;$('profile-panel').hidden=!profileMode;
    $('title').textContent=({login:'Bejelentkezés',register:'Regisztráció',confirm:'E-mail megerősítése',forgot:'Elfelejtett jelszó', 'recover-code':'Visszaállítási kód','new-password':'Új jelszó',profile:'Saját profil'})[next];
    $('email-wrap').hidden=next==='new-password';$('name-wrap').hidden=next!=='register';$('username-wrap').hidden=next!=='register';$('password-wrap').hidden=!pass;$('code-wrap').hidden=!code;
    $('email').required=next!=='new-password';$('name').required=next==='register';$('username').required=next==='register';$('password').required=pass;$('code').required=code;
    $('email').readOnly=code; if(code)$('email').value=pendingEmail;
    $('password').type='password';$('password').value='';$('code').value='';$('password').autocomplete=next==='login'?'current-password':'new-password';
    $('submit').textContent=({login:'Bejelentkezés',register:'Megerősítőkód küldése',confirm:'Fiók megerősítése',forgot:'Kód küldése','recover-code':'Kód ellenőrzése','new-password':'Jelszó mentése'})[next]||'';
    $('switch').hidden=!['login','register'].includes(next);$('switch').textContent=next==='login'?'Új fiók létrehozása':'Már van fiókom';
    $('forgot').hidden=next!=='login';$('resume').hidden=next!=='login';$('back').hidden=!['confirm','forgot','recover-code'].includes(next);$('resend').hidden=!code;
    $('hint').textContent=code?'Írd be az e-mailben kapott egyszer használható kódot.':next==='register'?'A felhasználónév egyedi. A megjelenített neved később külön módosíthatod.':next==='forgot'?'A megadott e-mail címre küldünk kódot.':'';
    closeRename();
    if(profileMode){updateHeader();renderRecords();renderAchievements();void loadAchievements();void loadDeleteState();}
  }
  // A deleted Auth user can retain a cached JWT until expiration. Never treat a network failure as deletion.
  function invalidAuth(e){
    return e?.name==='AuthSessionMissingError'||['user_not_found','session_not_found','refresh_token_not_found','refresh_token_already_used','bad_jwt','user_banned','user_not_confirmed'].includes(e?.code)||e?.status===401;
  }
  function invalidProfile(e){return ['Verified email required','Authentication required','Megerősített fiók szükséges.'].includes(e?.message);}
  async function invalidateAccount(id,generation){
    if(user?.id!==id||epoch!==generation||invalidating)return;
    invalidating=id;recovery=false;
    const wasOpen=$('dialog').open;
    await setUser(null);setMode('login');
    const message='A munkameneted már nem érvényes. Jelentkezz be újra, ha a fiókod még létezik.';
    if(wasOpen)showStatus(message);
    try{
      const result=await db.auth.signOut({scope:'local'});
      if(result.error)throw result.error;
    }catch(e){
      // Only remove this game's known-invalid cached session, never other site data or the admin session.
      try{
        const key='sb-'+new URL(config.url).hostname.split('.')[0]+'-auth-token';
        const saved=JSON.parse(store.getItem(key)||'null');
        if(saved?.user?.id===id){store.removeItem(key);store.removeItem(key+'-code-verifier');store.removeItem(key+'-user');window.location.reload();}
      }catch{}
    }finally{invalidating=null;}
  }
  async function validateAccount(){
    if(!db||!user||recovery||invalidating||!navigator.onLine)return false;
    const id=user.id,generation=epoch;
    if(validating?.id===id&&validating.generation===generation)return validating.promise;
    const task=(async()=>{
      try{
        const {data,error}=await db.auth.getUser();
        if(user?.id!==id||epoch!==generation)return false;
        if(error){if(invalidAuth(error))await invalidateAccount(id,generation);return false;}
        if(!data?.user||data.user.id!==id){await invalidateAccount(id,generation);return false;}
        return true;
      }catch(e){if(invalidAuth(e))await invalidateAccount(id,generation);return false;}
    })();
    const entry={id,generation,promise:task};validating=entry;
    try{return await task;}finally{if(validating===entry)validating=null;}
  }
  async function refresh(id, generation=epoch, notifyAchievements=false){
    if(!db||!user||user.id!==id)return;
    const [a,b,identity]=await Promise.all([db.from('game_profiles').select('nickname,xp,games_played,public_rank').eq('user_id',id).single(),db.from('game_records').select('game_key,best').eq('user_id',id),db.rpc('mandoki_account_me_v631')]);
    if(generation!==epoch||user?.id!==id)return;
    if(a.error)throw a.error;if(b.error)throw b.error;if(identity.error)throw identity.error;
    profile={...a.data,username:identity.data?.username};records=Object.fromEntries(b.data.map(r=>[r.game_key,r.best]));
    updateHeader();renderRecords();await loadAchievements(notifyAchievements);
  }
let usageUser64=null,usageAt64=0,usagePending64=false;
async function touchUsage64(){
 const uid=user?.id;if(!uid||recovery||!db||!navigator.onLine)return;
 if(usageUser64===uid&&(usagePending64||Date.now()-usageAt64<900000))return;
 usageUser64=uid;usagePending64=true;usageAt64=Date.now();
 try{const result=await db.rpc('mandoki_account_touch_v64',{p_service:'games',p_user:uid});if(result.error&&usageUser64===uid)usageAt64=Date.now()-840000;}
 catch{if(usageUser64===uid)usageAt64=Date.now()-840000;}
 finally{if(usageUser64===uid)usagePending64=false;}
}
  async function setUser(next){
    if(next&&invalidating===next.id)return;
    if(user?.id===next?.id && (profile||loading))return;
    const generation=++epoch;
    if(typeof activeGame!=='undefined'&&activeGame&&user?.id!==next?.id)openMenu();
    document.getElementById('ac-ach-detail-dialog')?.close();achievementSave=null;user=next||null;profile=null;records={};streak71=null;streakAttempt71=0;streakDue71=0;deleteState=null;achievementState=null;achievementDraft=[];achievementKnown=null;achievementToastQueue=[];++achievementEpoch;$('achievements')?.replaceChildren();++rankEpoch;if($('rank-dialog').open)$('rank-dialog').close();renderDeleteState();$('rank-list').replaceChildren();$('nickname').textContent='';$('username-display').textContent='';$('stats').textContent='';$('records').replaceChildren();loading=!!user;updateHeader();
    if(!user){$('rank-list').replaceChildren();if(mode==='profile')setMode('login');initialAccountDone();return;}
    try{const id=user.id; if(!recovery&&navigator.onLine){await validateAccount();if(epoch!==generation||user?.id!==id)return;} const {error}=await db.rpc('ensure_game_profile');if(error)throw error;await checkStreak71(true);await refresh(id,generation);if(epoch===generation&&user?.id===id&&profile&&!recovery)void touchUsage64();}
    catch(e){if(epoch===generation){if(invalidProfile(e)||invalidAuth(e)){await invalidateAccount(user.id,generation);return;}showStatus('A profil nem tölthető be: '+e.message);$('sync').textContent='Szinkronhiba';}}
    finally{if(epoch===generation){loading=false;updateHeader();initialAccountDone();if(user&&profile)void flush();}}
  }
  function pendingBest(key){
    let best=records[key]||0;
    if(user)for(const e of readQueue(user.id))if(e.p_key===key&&e.p_score>0)best=key==='reaction'?(best?Math.min(best,e.p_score):e.p_score):Math.max(best,e.p_score);
    return best;
  }
  window.MandokiRefreshResults=()=>user?refresh(user.id,epoch,true):Promise.resolve();
  window.gameRecordGet=k=>user?pendingBest(k):guestGet(k);
  window.gameRecordSet=(k,v)=>{if(!user)guestSet(k,v);};
  // Only game completion hooks call this. Client-side results are not authoritative.
  window.gameAccountResult=(key,score,win=false,complete=true,details={})=>{
    if(user&&typeof activeGame!=='undefined'&&activeGame&&window.MandokiGameSession&&!window.MandokiGameSession.canPlay())return;
    const val=Math.max(0,Math.min(10000000,Math.floor(Number(score)||0)));
    if(!user){if(val){const old=guestGet(key);guestSet(key,key==='reaction'?(old?Math.min(old,val):val):Math.max(old,val));}return;}
    const id=user.id;
    const item={p_event:window.MandokiSaves?.resultEvent(key,win,complete)||crypto.randomUUID(),p_key:key,p_score:val,p_win:!!win,p_complete:!!complete,p_details:details&&typeof details==='object'?details:{}};
    const q=readQueue(id);q.push(item);
    if(!writeQueue(id,q)){showStatus('A böngésző nem tudja menteni a várólistát.');$('sync').textContent='Mentési hiba';return;}
    window.MandokiSaves?.resultCommitted(key,win);updateHeader();void flush();
  };
  async function flush(){
    if(flushing||!db||!user||loading||!profile||!navigator.onLine)return;
    flushing=true;const id=user.id,generation=epoch;
    try{
      while(user?.id===id&&epoch===generation){
        const item=readQueue(id)[0];if(!item)break;
        const {error}=await db.rpc('submit_game_result_v33',{...item,p_details:item.p_details||{}});if(error)throw error;
        if(!writeQueue(id,readQueue(id).filter(e=>e.p_event!==item.p_event)))throw Error('A helyi mentési várólista nem frissíthető.');
      }
      if(user?.id===id)await refresh(id,generation,true);
    }catch(e){if(user?.id===id&&epoch===generation){if(invalidProfile(e)||invalidAuth(e)){await invalidateAccount(id,generation);return;}showStatus('A mentés még várakozik: '+e.message);$('sync').textContent='Mentésre vár';}}
    finally{flushing=false;if(user?.id===id)updateHeader();}
  }
  function check(result){if(result.error)throw result.error;return result.data;}
  async function run(fn){if(busy)return;busy=true;$('dialog').querySelectorAll('button').forEach(b=>b.disabled=true);showStatus('');try{await fn();}catch(e){if(user&&(invalidAuth(e)||invalidProfile(e)))await invalidateAccount(user.id,epoch);else showStatus(nameError(e));}finally{busy=false;$('dialog').querySelectorAll('button').forEach(b=>b.disabled=false);renderDeleteState();}}
  $('profile-btn').onclick=()=>{
    setMode(recovery?'new-password':user?'profile':'login');$('dialog').showModal();
    if(!db)showStatus('A Supabase még nincs beállítva. A játékok vendégként működnek.');else if(user&&!recovery){void checkAndSync();}
  };
  $('profile-hint').onclick=()=>$('profile-btn').click();
  $('close').onclick=()=>$('dialog').close();
  $('switch').onclick=()=>setMode(mode==='login'?'register':'login');
  $('forgot').onclick=()=>setMode('forgot');$('back').onclick=()=>setMode(user&&!recovery?'profile':'login');
  $('resume').onclick=()=>{const email=$('email').value.trim();if(!$('email').checkValidity()||!email){$('email').reportValidity();return;}pendingEmail=email;setMode('confirm');};
  $('resend').onclick=()=>run(async()=>{if(!db)throw Error('A Supabase nincs beállítva.');if(mode==='recover-code')check(await db.auth.resetPasswordForEmail(pendingEmail));else check(await db.auth.resend({type:'signup',email:pendingEmail}));showStatus('Ha küldhető, új kód érkezik az e-mail címedre.');});
  $('auth-form').onsubmit=e=>{e.preventDefault();void run(async()=>{
    if(!db)throw Error('A Supabase még nincs beállítva.');
    const email=$('email').value.trim(),password=$('password').value,token=$('code').value.trim(),nickname=$('name').value.trim(),username=cleanHandle($('username').value);
    if(mode==='register'){
      if(!validHandle(username))throw Error('username_invalid');
      if(nickname.length<2||nickname.length>24||password.length<8)throw Error('A megjelenített név 2–24 karakter, a jelszó legalább 8 karakter legyen.');
      if(!window.MandokiNicknameOK?.(nickname))throw Error('A megjelenített név nem megengedett.');if(!check(await db.rpc('mandoki_username_available_v631',{p_username:username})))throw Error('username_taken');const data=check(await db.auth.signUp({email,password,options:{data:{nickname,mandoki_username:username,mandoki_service:'games'}}}));
      if(data.session){await db.auth.signOut({scope:'local'});throw Error('A Supabase-ben kapcsold be a Confirm email beállítást!');}
      pendingEmail=email;setMode('confirm');showStatus('Ellenőrizd a postaládádat és a spam mappát.');
    }else if(mode==='confirm'){
      const data=check(await db.auth.verifyOtp({email:pendingEmail,token,type:'email'}));await setUser(data.user);if(user)setMode('profile');
    }else if(mode==='login'){
      const data=check(await db.auth.signInWithPassword({email,password}));await setUser(data.user);if(user)setMode('profile');
    }else if(mode==='forgot'){
      check(await db.auth.resetPasswordForEmail(email));pendingEmail=email;setMode('recover-code');showStatus('Ha a fiók létezik, megérkezik a visszaállítási kód.');
    }else if(mode==='recover-code'){
      recovery=true;try{check(await db.auth.verifyOtp({email:pendingEmail,token,type:'recovery'}));}catch(e){recovery=false;throw e;}setMode('new-password');
    }else if(mode==='new-password'){
      if(password.length<8)throw Error('Legalább 8 karakter szükséges.');
      const data=check(await db.auth.updateUser({password}));recovery=false;await setUser(data.user);if(user)setMode('profile');showStatus('Jelszó sikeresen módosítva.');
    }
  });};
  $('logout').onclick=()=>run(async()=>{if(!db)return;check(await db.auth.signOut({scope:'local'}));recovery=false;await setUser(null);setMode('login');});
  $('rank-opt').onchange=()=>run(async()=>{if(!user||!profile)return;check(await db.rpc('set_game_rank',{p_visible:$('rank-opt').checked}));await refresh(user.id);});
  function closeRename(){$('rename-form').hidden=true;$('new-name').value='';$('new-username').value='';$('rename').setAttribute('aria-expanded','false');}
  $('rename').onclick=()=>{if(!user||!profile||recovery)return;if(!$('rename-form').hidden){closeRename();return;}$('rename-form').hidden=false;$('rename').setAttribute('aria-expanded','true');$('new-name').value=profile.nickname;$('new-username').value=profile.username||'';$('new-name').focus();};
  $('rename-cancel').onclick=closeRename;
  for(const key of ['username','new-username'])$(key).addEventListener('input',()=>{$(key).value=$(key).value.toLowerCase().replace(/[^a-z0-9-]/g,'');});
  $('rename-form').onsubmit=e=>{e.preventDefault();void run(async()=>{if(!user||recovery)throw Error('Jelentkezz be.');const name=$('new-name').value.trim(),username=cleanHandle($('new-username').value),id=user.id;if(!validHandle(username))throw Error('username_invalid');if(name.length<2||name.length>24||!window.MandokiNicknameOK?.(name))throw Error('display_name_invalid');check(await db.rpc('mandoki_account_update_v631',{p_username:username===profile.username?null:username,p_display_name:name===profile.nickname?null:name}));if(user?.id!==id)return;await refresh(id);closeRename();showStatus('A névbeállítások mentve.');});};
  $('change-password').onclick=()=>run(async()=>{if(!user?.email||recovery)throw Error('A jelszóváltáshoz bejelentkezés szükséges.');if(!confirm('Megerősítőkódot küldünk a fiókod e-mail címére. Folytatod?'))return;pendingEmail=user.email;check(await db.auth.resetPasswordForEmail(pendingEmail));setMode('recover-code');showStatus('Írd be az e-mailben kapott kódot a jelszó módosításához.');});
  function renderDeleteState(){const pending=deleteState==='pending';$('request-delete').disabled=busy||!user||recovery||deleteState===null||pending;$('cancel-delete').hidden=!pending;$('delete-state').textContent=pending?'A fióktörlési kérelmed jóváhagyásra vár.':deleteState==='rejected'?'A korábbi kérelmedet elutasították. Új kérelmet küldhetsz.':deleteState==='protected'?'Adminisztrátori fiók innen nem törölhető.':deleteState==='error'?'A kérelem állapota nem tölthető be. Nyisd meg újra a profilt.':'';if(deleteState==='error'||deleteState==='protected')$('request-delete').disabled=true;}
  async function loadDeleteState(){const id=user?.id;if(!db||!id||recovery)return;deleteState=null;renderDeleteState();try{const result=check(await db.rpc('game_deletion_status_v22'));if(user?.id!==id)return;deleteState=result||'none';}catch(e){if(user?.id!==id)return;if(invalidAuth(e)||invalidProfile(e)){await invalidateAccount(id,epoch);return;}deleteState='error';}renderDeleteState();}
  $('delete-games68').onclick=()=>run(async()=>{if(!user||recovery||!profile)return;if(!confirm('Végleg törlöd a felhőben tárolt játékadataidat? A közös fiók és a profiloldal megmarad. Zárd be a többi játékablakot is.'))return;if(flushing)throw Error('Mentés folyamatban, próbáld újra.');const id=user.id;check(await db.rpc('mandoki_games_delete_v68'));if(user?.id!==id)return;writeQueue(id,[]);streak71=null;streakAttempt71=Date.now();streakDue71=0;await refresh(id);showStatus('A játékadatok törölve. Újrakezdheted a játékot.');});
  $('request-delete').onclick=()=>run(async()=>{if(!user||recovery||!['none','rejected'].includes(deleteState))return;if(!confirm('Fióktörlési kérelmet küldesz az adminisztrátornak. Jóváhagyás után a teljes mandoki.hu-fiókod, a saját profiloldalad (ha van), XP-d, mentéseid és felhőrekordjaid végleg törlődnek. Biztosan kéred?'))return;const id=user.id;check(await db.rpc('game_request_deletion_v22'));if(user?.id!==id)return;deleteState='pending';showStatus('A fióktörlési kérelmed elküldve.');});
  $('cancel-delete').onclick=()=>run(async()=>{if(!user||recovery||deleteState!=='pending')return;if(!confirm('Visszavonod a fióktörlési kérelmet?'))return;const id=user.id;check(await db.rpc('game_cancel_deletion_v22'));if(user?.id!==id)return;deleteState='none';showStatus('A kérelmet visszavontad.');});
  $('rank-close').onclick=()=>$('rank-dialog').close();
  $('rank-dialog').addEventListener('close',()=>{++rankEpoch;});
  function styleRankName(name,index){name.className='ach-rank-name'+([' rank-gold',' rank-silver',' rank-bronze'][index]||'');}
  $('leaderboard').onclick=async()=>{if(!db||!user||recovery)return;$('rank-category').hidden=true;$('rank-category').onchange=null;$('rank-title').textContent='XP-ranglista';const id=user.id,generation=++rankEpoch,root=$('rank-list');root.replaceChildren();$('rank-status').textContent='Betöltés…';if(!$('rank-dialog').open)$('rank-dialog').showModal();try{const rows=check(await db.rpc('game_leaderboard_v33'));if(generation!==rankEpoch||user?.id!==id||!$('rank-dialog').open)return;for(const [i,r] of rows.entries()){const li=document.createElement('li'),pos=document.createElement('span'),name=document.createElement('span'),xp=document.createElement('strong');pos.textContent=['🥇','🥈','🥉'][i]||`${i+1}.`;styleRankName(name,i);name.textContent=r.nickname;xp.textContent=`${r.xp} XP`;const middle=achNode('div','ach-rank-middle');middle.append(name);const detail=appendPublicAchievements(li,middle,r);li.append(pos,middle,xp,detail);root.append(li);}$('rank-status').textContent=rows.length?'':'Még nincs nyilvános résztvevő.';}catch(e){if(generation===rankEpoch)$('rank-status').textContent='Nem sikerült betölteni a ranglistát: '+e.message;}};
  window.showGameRank=async(gameId,requested)=>{
    const game=window.MandokiRanks?.[gameId];if(!game)return;
    if(!db||!user||recovery){$('profile-btn').click();return;}
    const id=user.id,select=$('rank-category');select.replaceChildren();
    for(const c of game.categories){const o=document.createElement('option');o.value=c.key;o.textContent=c.label;select.append(o);}
    if(game.categories.some(c=>c.key===requested))select.value=requested;
    select.hidden=game.categories.length===1;
    $('rank-title').textContent=game.name+' – ranglista';if(!$('rank-dialog').open)$('rank-dialog').showModal();
    const load=async()=>{const c=game.categories.find(c=>c.key===select.value)||game.categories[0],generation=++rankEpoch,root=$('rank-list');root.replaceChildren();$('rank-status').textContent='Betöltés…';try{const rows=check(await (gameId==='melymerules'&&c.key==='games_melymerules_best_daily'?db.rpc('melymerules_daily_rank_v58'):db.rpc('game_record_leaderboard_v32',{p_key:c.key})));if(generation!==rankEpoch||user?.id!==id||!$('rank-dialog').open)return;for(const [i,r] of rows.entries()){const li=document.createElement('li'),pos=document.createElement('span'),name=document.createElement('span'),value=document.createElement('strong');pos.textContent=['🥇','🥈','🥉'][i]||`${i+1}.`;styleRankName(name,i);name.textContent=r.nickname;value.textContent=window.MandokiRankFormat(c,r.best);li.append(pos,name,value);root.append(li);}$('rank-status').textContent=rows.length?(game.categories.length===1?c.label:''):'Még nincs nyilvános rekord.';}catch(e){if(generation===rankEpoch)$('rank-status').textContent='Nem sikerült betölteni: '+e.message;}};
    select.onchange=load;await load();
    if(gameId==='melymerules'){const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest'}).format(new Date());let previous=day();const refresh=()=>{if(!$('rank-dialog').open||select.onchange!==load){clearInterval(timer);return;}const now=day();if(now!==previous){previous=now;if(select.value==='games_melymerules_best_daily')void load();}};const timer=setInterval(refresh,1000);$('rank-dialog').addEventListener('close',()=>clearInterval(timer),{once:true});}
  };
  window.showSurvivalRaceRank=()=>window.showGameRank('survivalrace');
  async function checkAndSync(){
    if(!user||recovery||loading||invalidating||!navigator.onLine)return;
    if(!await validateAccount())return;
    if(!user)return;
    if(!profile)await setUser(user);else{void touchUsage64();await checkStreak71();await flush();}
  }
  window.addEventListener('online',()=>void checkAndSync());window.addEventListener('focus',()=>void checkAndSync());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkAndSync();});
  setInterval(()=>{if(user&&!document.hidden)void checkAndSync();},30000);
  window.MandokiSaveAPI={identity:()=>db&&user&&!recovery?user.id:null, async rpc(name,args={}){const who=this.identity();if(!who)throw Error('Bejelentkezés szükséges.');const data=check(await db.rpc(name,args));if(this.identity()!==who)throw Error('Fiókváltás történt.');return data;}};
  window.MandokiFavorites={
    identity:()=>db&&user&&!recovery?user.id:null,
    async list(){const id=this.identity();if(!id)throw Error('Jelentkezz be a kedvencekhez.');const rows=check(await db.from('game_favorites').select('game_id').eq('user_id',id));if(this.identity()!==id)throw Error('A fiók megváltozott.');return (rows||[]).map(r=>r.game_id);},
    async set(gameId,enabled){const id=this.identity();if(!id)throw Error('Jelentkezz be a kedvencekhez.');if(!window.MandokiCategories.gameIds.includes(gameId)||typeof enabled!=='boolean')throw Error('Érvénytelen játék.');const table=db.from('game_favorites');check(await (enabled?table.upsert({user_id:id,game_id:gameId},{onConflict:'user_id,game_id',ignoreDuplicates:true}):table.delete().eq('user_id',id).eq('game_id',gameId)));if(this.identity()!==id)throw Error('A fiók megváltozott.');}
  };
  // V34.1: authenticated, server-authoritative room operations for the open-card duel.
  window.MandokiTwentyone={
    identity:()=>db&&user&&!recovery?user.id:null,
    async action(action,code=null,revision=null,accept=null,match=null){
      const id=this.identity();if(!id)throw Error('Jelentkezz be az online párbajhoz.');
      const state=check(await db.rpc('game_21_room_v341',{p_action:action,p_code:code,p_revision:revision,p_accept:accept,p_match:match}));
      if(this.identity()!==id)throw Error('A fiók megváltozott.');
      if(state?.result_saved)void checkAndSync();
      return state;
    }
  };
  window.MandokiHoops={
    identity:()=>db&&user&&!recovery?user.id:null,
    async action(action,code=null,match=null,input=null,snapshot=null){const id=this.identity();if(!id)throw Error('Jelentkezz be az online játékhoz.');const state=check(await db.rpc('game_hoops_room_v351',{p_action:action,p_code:code,p_match:match,p_input:input,p_snapshot:snapshot}));if(this.identity()!==id)throw Error('A fiók megváltozott.');return state;},
    live(code,match,onMessage,onStatus){
      const id=this.identity(),client=db;if(!id||!client)return null;
      let channel=null,closed=false,joined=false;
      const dispose=()=>{closed=true;joined=false;if(channel)void client.removeChannel(channel);};
      (async()=>{try{await client.realtime.setAuth();if(closed||this.identity()!==id)return;
        channel=client.channel('hoops-v352:'+code+':'+match,{config:{private:true,broadcast:{self:false,ack:false}}});
        channel.on('broadcast',{event:'state'},({payload})=>{if(!closed&&this.identity()===id)onMessage('state',payload);});
        channel.on('broadcast',{event:'input'},({payload})=>{if(!closed&&this.identity()===id)onMessage('input',payload);});
        channel.subscribe(status=>{if(closed)return;joined=status==='SUBSCRIBED';onStatus(joined);});
      }catch(e){if(!closed)onStatus(false);}})();
      return {send(event,payload){if(!joined||closed||client!==db||!user||user.id!==id)return false;void channel.send({type:'broadcast',event,payload}).catch(()=>{});return true;},close:dispose};
    },
    refresh:()=>void checkAndSync()
  };
  // Arena: private room broadcast, movement only. RPC remains authoritative for events.
  window.MandokiArenaLive={
    open(room,onPose,onStatus){
      const id=window.MandokiSaveAPI.identity(),client=db;if(!id||!client)return null;
      let channel=null,closed=false,joined=false;
      const valid=()=>!closed&&db===client&&window.MandokiSaveAPI.identity()===id;
      (async()=>{try{await client.realtime.setAuth();if(!valid())return;
        channel=client.channel('arena-v462:'+room,{config:{private:true,broadcast:{self:false,ack:false}}});
        channel.on('broadcast',{event:'pose'},({payload})=>{if(valid())onPose(payload);});
        channel.subscribe(status=>{if(!valid())return;joined=status==='SUBSCRIBED';onStatus(joined);});
      }catch(e){if(valid())onStatus(false);}})();
      return {send(payload){if(!joined||!valid())return false;void channel.send({type:'broadcast',event:'pose',payload}).catch(()=>{});return true;},close(){closed=true;joined=false;if(channel)void client.removeChannel(channel);}};
    }
  };
  window.MandokiFeedback={signedIn:()=>!!user&&!recovery,send:async(kind,game,message)=>{if(!db||!user||recovery)throw Error('Login required');check(await db.rpc('site_feedback_submit',{p_kind:kind,p_game:game,p_message:message}));}};
  updateHeader();
  const config=window.GAME_ACCOUNT_CONFIG||{};
  if(!window.supabase||!config.url||!config.key||config.url.includes('PROJECT-REF')||config.key.includes('REPLACE_ME')){initialAccountDone();return;}
  try{db=window.supabase.createClient(config.url,config.key);db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY')recovery=true;setTimeout(()=>{if(event==='SIGNED_OUT')recovery=false;void setUser(session?.user||null);},0);});db.auth.getSession().then(({data,error})=>{if(error){showStatus(error.message);if(!loading)initialAccountDone();}else void setUser(data.session?.user||null);}).catch(e=>{showStatus(e.message);if(!loading)initialAccountDone();});}catch(e){showStatus(e.message);initialAccountDone();}
})();
