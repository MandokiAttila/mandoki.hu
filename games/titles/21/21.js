
  // Open-card arithmetic duel. No bets, hidden draws, or wagering mechanics.
  const twentyonePuzzles=[
    [[4,5],[3,6],[3,7,9,5,4,8]], [[6,3],[2,7],[2,4,8,7,6,9]],
    [[8,2],[6,4],[4,6,5,9,3,7]], [[7,6],[8,5],[1,3,5,10,4,6]],
    [[3,4],[2,5],[4,10,9,6,8,3]], [[5,5],[7,3],[1,6,5,8,4,9]],
    [[9,6],[7,8],[2,3,4,8,5,7]], [[2,6],[3,5],[5,8,7,9,4,6]],
    [[4,8],[5,7],[1,4,5,7,9,6]], [[6,7],[8,5],[2,6,9,5,3,4]],
    [[3,8],[4,7],[1,4,6,7,8,9]], [[9,3],[7,5],[2,7,8,10,3,6]]
  ];
  const twentyoneSuits=['♠','♥','♦','♣'];
  let twentyoneIndex=0,twentyoneHand=[],twentyoneMachine=[],twentyonePool=[],twentyoneSelected=-1;
  let twentyonePlayerDone=false,twentyoneMachineDone=false,twentyoneFinished=false,twentyoneTurn='player',twentyoneTimer=null;
  const twentyoneEl=id=>document.getElementById('twentyone-'+id);
  function twentyoneCard(value,id){return {value,id,suit:twentyoneSuits[(id+twentyoneIndex)%4]};}
  function twentyoneSum(hand){return hand.reduce((sum,c)=>sum+c.value,0);}
  function twentyoneDistance(hand){const total=twentyoneSum(hand);return total>21?Infinity:21-total;}
  function twentyoneCanChoose(){return !twentyoneFinished&&!twentyonePlayerDone&&twentyoneTurn==='player';}
  function twentyoneNode(c,selectable=false,animate=false){
    const el=document.createElement(selectable?'button':'div');
    el.className='twentyone-card'+(['♥','♦'].includes(c.suit)?' red':'')+(animate?' twentyone-deal':'');
    const rank=document.createElement('span');rank.className='twentyone-rank';rank.textContent=c.value===1?'A':c.value;
    const suit=document.createElement('span');suit.className='twentyone-suit';suit.textContent=c.suit;
    el.append(rank,suit);el.setAttribute('aria-label',(c.value===1?'Ász, 1':c.value)+' '+c.suit);
    if(selectable){el.type='button';el.disabled=!twentyoneCanChoose();el.setAttribute('aria-pressed',String(twentyoneSelected===c.id));el.onclick=()=>{if(!twentyoneCanChoose())return;twentyoneSelected=c.id;for(const b of twentyoneEl('pool').children)b.setAttribute('aria-pressed',String(Number(b.dataset.card)===c.id));twentyoneEl('draw').disabled=false;};el.dataset.card=c.id;}
    return el;
  }
  function twentyoneMessage(message,result=''){const el=twentyoneEl('status');el.textContent=message;el.dataset.result=result;}
  function renderTwentyone(animateIds=[]){
    twentyoneEl('hand').replaceChildren(...twentyoneHand.map(c=>twentyoneNode(c,false,animateIds.includes(c.id))));
    twentyoneEl('machine').replaceChildren(...twentyoneMachine.map(c=>twentyoneNode(c,false,animateIds.includes(c.id))));
    twentyoneEl('pool').replaceChildren(...twentyonePool.map(c=>{const el=twentyoneNode(c,false,animateIds.includes(c.id));el.title=c===twentyoneOffer?'Neked':'A gépnek';el.setAttribute('aria-label',el.title+': '+c.value);const wrap=document.createElement('div'),label=document.createElement('span');label.className='twentyone-offer-caption';label.textContent=el.title;wrap.append(label,el);return wrap;}));
    twentyoneEl('total').textContent=twentyoneSum(twentyoneHand);twentyoneEl('machine-total').textContent=twentyoneSum(twentyoneMachine);
    twentyoneEl('draw').disabled=!twentyoneCanChoose();
    twentyoneEl('check').disabled=!twentyoneCanChoose();
  }
  function stopTwentyoneTimer(){if(twentyoneTimer!==null){clearTimeout(twentyoneTimer);twentyoneTimer=null;}}
  const twentyoneBotName=()=> (window.MandokiGames?.botNames('21',['Gép'])||['Gép'])[0];
  let twentyoneOffer=null, twentyoneBotOffer=null, twentyoneSerial=0;
  function twentyoneOfferCard(){return twentyoneCard(1+Math.floor(Math.random()*10),twentyoneSerial++);}
  function twentyoneRound(){
    if(twentyonePlayerDone&&twentyoneMachineDone){twentyoneEnd();return;}
    twentyoneOffer=twentyonePlayerDone?null:twentyoneOfferCard();
    twentyoneBotOffer=twentyoneMachineDone?null:twentyoneOfferCard();
    twentyonePool=[twentyoneOffer,twentyoneBotOffer].filter(Boolean);
    twentyoneSelected=twentyoneOffer?.id??-1;
    twentyoneTurn=twentyonePlayerDone?'machine':'player';
    twentyoneMessage(twentyonePlayerDone?'Megálltál. A gép még folytatja…':twentyoneMachineDone?'A gép megállt. Neked: '+twentyoneOffer.value+' — folytathatod vagy megállhatsz.':'Neked: '+twentyoneOffer.value+' · A gépnek: '+twentyoneBotOffer.value+' — elfogadod a lapodat?');
    renderTwentyone(twentyonePool.map(c=>c.id));
    if(twentyonePlayerDone)twentyoneTimer=setTimeout(twentyoneMachineMove,500);
  }
  function twentyoneStartBot(){
    stopTwentyoneOnline();twentyoneMode="bot";twentyoneShowBoard();twentyoneEl("room-strip").hidden=true;twentyoneEl("ready-status").hidden=true;twentyoneEl("end-new").hidden=false;twentyoneEl("end-new").disabled=false;twentyoneEl("end-new").textContent="Játék újra";
    for(const node of document.querySelectorAll('[data-21-bot-name]'))node.textContent=twentyoneBotName();stopTwentyoneTimer();twentyoneEl('end').hidden=true;delete twentyoneEl('end').dataset.result;
    twentyoneSerial=0;twentyoneHand=[];twentyoneMachine=[];twentyonePool=[];twentyonePlayerDone=false;twentyoneMachineDone=false;twentyoneFinished=false;twentyoneRound();
  }
  function nextTwentyone(){if(twentyoneMode==="online"){void twentyoneRequest("ready");return;}if(twentyoneMode==="bot"){twentyoneIndex++;twentyoneStartBot();}else twentyoneOpenModes();}
  function twentyoneEnd(){
    if(twentyoneFinished)return;
    stopTwentyoneTimer();twentyoneFinished=true;twentyoneSelected=-1;twentyoneTurn='end';
    const a=twentyoneDistance(twentyoneHand),b=twentyoneDistance(twentyoneMachine);
    const result=a<b?'win':a>b?'loss':'draw';
    gameAccountResult('cards21',0,result==='win',true,{total:twentyoneSum(twentyoneHand)});
    const title=result==='win'?'Te nyertél!':result==='loss'?'A gép nyert!':'Döntetlen!';
    renderTwentyone();twentyoneMessage(`${title} Te: ${twentyoneSum(twentyoneHand)} · ${twentyoneBotName()}: ${twentyoneSum(twentyoneMachine)}.`,result);
    twentyoneEl('end-title').textContent=title;
    twentyoneEl('end-symbol').textContent=result==='win'?'✓':result==='loss'?'×':'=';
    twentyoneEl('end-player').textContent=twentyoneSum(twentyoneHand);
    twentyoneEl('end-machine').textContent=twentyoneSum(twentyoneMachine);
    twentyoneEl('end').dataset.result=result;
    twentyoneEl('end').hidden=false;
    if(activeGame==='21') twentyoneEl('end-new').focus({preventScroll:true});
  }
  function twentyoneMachineMove(){
    twentyoneTimer=null;if(activeGame!=='21'||twentyoneMode!=='bot'||twentyoneFinished||twentyoneTurn!=='machine')return;
    const total=twentyoneSum(twentyoneMachine),c=twentyoneBotOffer;
    const accepts=total+c.value<=21 && (total<17 || total+c.value>=20);
    if(accepts){twentyoneMachine.push(c);twentyoneMachineDone=twentyoneSum(twentyoneMachine)>=21;}else twentyoneMachineDone=true;
    twentyonePool=[];renderTwentyone(accepts?[c.id]:[]);
    twentyoneMessage(accepts?'A gép elfogadta a lapot.':'A gép elutasította a lapot.');
    twentyoneTimer=setTimeout(()=>{if(activeGame==='21'&&twentyoneMode==='bot'&&!twentyoneFinished)twentyoneRound();},480);
  }
  function twentyoneDecide(accept){
    if(!twentyoneCanChoose())return;
    const c=twentyoneOffer;if(accept)twentyoneHand.push(c);
    twentyonePlayerDone=!accept||twentyoneSum(twentyoneHand)>=21;
    twentyoneSelected=-1;twentyoneTurn='machine';twentyonePool=twentyoneBotOffer?[twentyoneBotOffer]:[];
    renderTwentyone(accept?[c.id]:[]);
    if(twentyoneMachineDone){twentyoneRound();return;}
    twentyoneMessage(twentyonePlayerDone?'Megálltál. A gép még dönt…':'Elfogadtad. A gép dönt…');
    twentyoneTimer=setTimeout(twentyoneMachineMove,500);
  }
  function drawTwentyone(){if(twentyoneMode==="online")void twentyoneRequest("choose",true);else if(twentyoneMode==="bot")twentyoneDecide(true);}
  function checkTwentyone(){if(twentyoneMode==="online")void twentyoneRequest("choose",false);else if(twentyoneMode==="bot")twentyoneDecide(false);}

  // V34.1 – online open-card arithmetic duel. All room state lives in Supabase.
  let twentyoneMode='menu', twentyoneRoom=null, twentyoneOnlineEpoch=0, twentyonePoll=null, twentyoneBusy=false, twentyoneNetError='', twentyoneLastRender=-1, twentyoneRoomIdentity=null;
  const twentyoneNet=()=>window.MandokiTwentyone;
  function twentyoneButton(text,fn,primary=false){const b=document.createElement('button');b.type='button';b.className='btn'+(primary?' btn-primary':'');b.textContent=text;b.onclick=fn;return b;}
  function twentyoneLobby(title,desc){
    const el=twentyoneEl('lobby');el.hidden=false;el.replaceChildren();twentyoneEl('end').hidden=true;twentyoneEl('room-strip').hidden=true;
    const h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=desc;el.append(h,p);return el;
  }
  function twentyoneActions(el,...buttons){const row=document.createElement('div');row.className='chess-lobby-actions';row.append(...buttons);el.append(row);return row;}
  function twentyoneLobbyStatus(el){const p=document.createElement('p');p.className='twentyone-net-error';p.id='twentyone-lobby-error';p.setAttribute('role','status');p.setAttribute('aria-live','polite');p.textContent=twentyoneNetError;el.append(p);return p;}
  function twentyoneSetError(msg){twentyoneNetError=msg||'';const p=twentyoneEl('lobby-error');if(p)p.textContent=twentyoneNetError;if(twentyoneMode==='online'&&twentyoneRoom&&twentyoneEl('lobby').hidden)twentyoneRenderStatus();}
  function twentyoneShowBoard(){twentyoneEl('lobby').hidden=true;twentyoneEl('mode-back').hidden=false;}
  function stopTwentyoneOnline(){
    const room=twentyoneRoom, net=twentyoneNet(), owner=twentyoneRoomIdentity;++twentyoneOnlineEpoch;clearTimeout(twentyonePoll);twentyonePoll=null;twentyoneRoom=null;twentyoneRoomIdentity=null;twentyoneBusy=false;twentyoneLastRender=-1;twentyoneNetError='';
    if(room?.code&&room.phase!=='closed'&&owner&&net?.identity()===owner)void net.action('leave',room.code).catch(()=>{});
  }
  function initTwentyone(){twentyoneOpenModes();}
  function twentyoneOpenModes(){
    stopTwentyoneTimer();stopTwentyoneOnline();twentyoneMode='menu';twentyoneEl('mode-back').hidden=true;twentyoneEl('total').textContent='0';twentyoneEl('machine-total').textContent='0';for(const node of document.querySelectorAll('[data-21-bot-name]'))node.textContent=twentyoneBotName();
    const el=twentyoneLobby('Ki ellen játszol?','Válassz játékmódot. A lapok értékei mindkét fél számára láthatók.');
    const grid=document.createElement('div');grid.className='chess-mode-grid';
    for(const [name,desc,icon,fn] of [['Gép ellen','Egyjátékos párbaj','robot',twentyoneStartBot],['Játékos ellen','Online, szobakóddal','user-group',twentyoneOnlineChoice]]){
      const b=twentyoneButton('',fn);b.className='chess-mode-card';const i=document.createElement('i'),strong=document.createElement('strong'),small=document.createElement('small');i.className='fa-solid fa-'+icon;i.setAttribute('aria-hidden','true');strong.textContent=name;small.textContent=desc;b.append(i,strong,small);grid.append(b);
    }el.append(grid);twentyoneLobbyStatus(el);
  }
  function twentyoneOnlineChoice(){
    stopTwentyoneTimer();stopTwentyoneOnline();twentyoneMode='lobby';twentyoneEl('mode-back').hidden=false;
    if(!twentyoneNet()?.identity()){
      const el=twentyoneLobby('Online párbaj','Az online játékhoz bejelentkezett fiók szükséges.');twentyoneActions(el,twentyoneButton('Bejelentkezés',()=>document.getElementById('ac-profile-btn')?.click(),true),twentyoneButton('Vissza',twentyoneOpenModes));return;
    }
    const el=twentyoneLobby('Online párbaj','Hozz létre egy szobát, vagy csatlakozz a barátod szobakódjával. Két külön bejelentkezett fiók szükséges.');
    twentyoneActions(el,twentyoneButton('Szoba létrehozása',()=>void twentyoneConnect('create'),true),twentyoneButton('Csatlakozás',twentyoneJoinForm));twentyoneActions(el,twentyoneButton('Vissza',twentyoneOpenModes));twentyoneLobbyStatus(el);
  }
  function twentyoneJoinForm(){
    twentyoneNetError='';const el=twentyoneLobby('Csatlakozás','Add meg a hatkarakteres szobakódot.');
    const input=document.createElement('input');input.id='twentyone-code-input';input.maxLength=6;input.placeholder='A1B2C3';input.autocomplete='off';input.autocapitalize='characters';input.spellcheck=false;input.setAttribute('aria-label','Szobakód');el.append(input);
    const join=()=>{const code=input.value.trim().toUpperCase();if(!/^[A-F0-9]{6}$/.test(code)){twentyoneSetError('Adj meg egy érvényes, hatkarakteres szobakódot.');return;}void twentyoneConnect('join',code);};
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();join();}};
    twentyoneActions(el,twentyoneButton('Belépés',join,true),twentyoneButton('Vissza',twentyoneOnlineChoice));twentyoneLobbyStatus(el);
  }
  function twentyoneBack(){
    if(twentyoneMode==='online'&&twentyoneRoom?.phase==='playing'&&!confirm('Kilépsz a folyamatban lévő párbajból? A félbehagyott játék nem ér eredményt.'))return;
    twentyoneOpenModes();
  }
  async function twentyoneConnect(action,code=null){
    if(twentyoneBusy)return;const net=twentyoneNet(),identity=net?.identity(),gen=twentyoneOnlineEpoch;
    if(!identity){twentyoneOnlineChoice();return;}
    twentyoneBusy=true;twentyoneSetError('Kapcsolódás…');
    const lobby=twentyoneEl('lobby');for(const b of lobby.querySelectorAll('button'))b.disabled=true;
    try{
      const state=await net.action(action,code);
      if(gen!==twentyoneOnlineEpoch||activeGame!=='21'||identity!==net.identity()){
        if(state?.code&&identity===net.identity()&&(action==='create'||state.phase==='playing'))void net.action('leave',state.code).catch(()=>{});return;
      }
      if(!state||typeof state.revision!=='number'||!state.code)throw Error('Érvénytelen szobaállapot. Frissítsd az oldalt.');
      if(action==='join'&&state.phase==='waiting')throw Error('Saját szobába nem csatlakozhatsz. A másik játékos külön fiókkal lépjen be.');
      if(action==='join'&&state.phase==='closed')throw Error('A szoba már bezárult. Kérj új kódot.');
      twentyoneMode='online';twentyoneRoomIdentity=identity;twentyoneRoom=state;twentyoneLastRender=-1;twentyoneNetError='';twentyoneApply(state,true);twentyoneSchedulePoll();
    }catch(e){if(gen===twentyoneOnlineEpoch)twentyoneSetError(e.message||'Nem sikerült kapcsolódni.');}
    finally{if(gen===twentyoneOnlineEpoch){twentyoneBusy=false;for(const b of lobby.querySelectorAll('button'))b.disabled=false;twentyoneRenderButtons();}}
  }
  function twentyoneSchedulePoll(delay=1000){
    clearTimeout(twentyonePoll);if(activeGame!=='21'||twentyoneMode!=='online'||!twentyoneRoom||twentyoneRoom.phase==='closed')return;
    const gen=twentyoneOnlineEpoch;twentyonePoll=setTimeout(()=>void twentyonePollOnce(gen),delay);
  }
  async function twentyonePollOnce(gen){
    if(gen!==twentyoneOnlineEpoch||!twentyoneRoom||activeGame!=='21')return;
    if(twentyoneNet()?.identity()!==twentyoneRoomIdentity){twentyoneOpenModes();return;}
    if(twentyoneBusy){twentyoneSchedulePoll(250);return;}
    try{const state=await twentyoneNet().action('read',twentyoneRoom.code);if(gen!==twentyoneOnlineEpoch||activeGame!=='21')return;twentyoneSetError('');twentyoneApply(state);}
    catch(e){if(gen===twentyoneOnlineEpoch)twentyoneSetError('Kapcsolati hiba. Újracsatlakozás…');}
    finally{if(gen===twentyoneOnlineEpoch)twentyoneSchedulePoll();}
  }
  async function twentyoneRequest(action,accept=null){
    if(twentyoneMode!=='online'||!twentyoneRoom||twentyoneBusy)return;
    const r=twentyoneRoom,gen=twentyoneOnlineEpoch;
    if(action==='choose'&&(r.phase!=='playing'||!r.your_turn))return;
    if(action==='ready'&&(r.phase!=='finished'||r.ready))return;
    twentyoneBusy=true;clearTimeout(twentyonePoll);twentyoneRenderButtons();twentyoneSetError('');
    try{const state=await twentyoneNet().action(action,r.code,r.revision,accept,r.match);if(gen===twentyoneOnlineEpoch&&activeGame==='21')twentyoneApply(state);}
    catch(e){if(gen===twentyoneOnlineEpoch){twentyoneSetError(e.message||'A művelet nem sikerült.');twentyoneSchedulePoll(100);}}
    finally{if(gen===twentyoneOnlineEpoch){twentyoneBusy=false;twentyoneRenderButtons();twentyoneSchedulePoll(250);}}
  }
  function twentyoneWaiting(r){
    const el=twentyoneLobby('Szobád elkészült','Küldd el a kódot a másik játékosnak, aki külön fiókkal csatlakozik. A párbaj automatikusan indul.');
    const code=document.createElement('div');code.id='twentyone-code';code.textContent=r.code;el.append(code);
    twentyoneActions(el,twentyoneButton('Kód másolása',async()=>{try{await navigator.clipboard.writeText(r.code);twentyoneSetError('Kód másolva!');}catch{twentyoneSetError('A szobakód: '+r.code);}},true),twentyoneButton('Vissza',twentyoneOpenModes));
    const waiting=document.createElement('p');waiting.textContent='Várakozás a másik játékosra…';el.append(waiting);twentyoneLobbyStatus(el);
  }
  function twentyoneRenderButtons(){
    if(twentyoneMode!=='online'||!twentyoneRoom)return;const r=twentyoneRoom, can=r.phase==='playing'&&r.your_turn&&!twentyoneBusy;
    twentyoneEl('draw').disabled=!can;twentyoneEl('check').disabled=!can;
    const b=twentyoneEl('end-new');b.hidden=r.phase==='closed';b.disabled=twentyoneBusy||r.phase!=='finished'||r.ready;b.textContent=r.ready?'Várakozás…':'Játék újra';
  }
  function twentyoneRenderStatus(){
    if(!twentyoneRoom)return;const r=twentyoneRoom;
    if(r.phase==='playing')twentyoneMessage(twentyoneNetError||(r.your_turn?(r.other_done?'Az ellenfél megállt. Folytathatod vagy megállhatsz.':'Te következel – elfogadod a felajánlott lapodat?'):(r.done?'Megálltál. Az ellenfél még folytatja…':'Az ellenfél döntésére várunk…')));
    if(r.phase==='finished'||r.phase==='closed'){
      const p=twentyoneEl('ready-status');p.hidden=false;p.textContent=twentyoneNetError||(r.phase==='closed'?'A szoba bezárult. A Vissza gombbal választhatsz új módot.':r.ready?'Készen állsz (1/2). Várakozás az ellenfélre…':r.other_ready?'Az ellenfeled készen áll. Nyomj a Játék újra gombra!':'Visszavágó: mindkét játékos nyomjon a Játék újra gombra.');
    }
  }
  function twentyoneApply(r,force=false){
    if(!r||!r.code||typeof r.revision!=='number'||(twentyoneRoom&&r.code!==twentyoneRoom.code))return;
    if(!force&&twentyoneRoom&&r.revision<twentyoneRoom.revision)return;
    twentyoneRoom=r;if(!force&&twentyoneLastRender===r.revision){twentyoneRenderButtons();twentyoneRenderStatus();return;}twentyoneLastRender=r.revision;
    if(r.phase==='waiting'){twentyoneWaiting(r);return;}
    twentyoneShowBoard();
    const strip=twentyoneEl('room-strip');strip.hidden=false;strip.textContent='Szoba: '+r.code+' · Párbaj: '+r.match+' · Kör: '+r.round;
    for(const node of document.querySelectorAll('[data-21-bot-name]'))node.textContent=r.opponent||'Ellenfél';
    const mk=(v,i)=>twentyoneCard(v,i),own=(r.hand||[]).map((v,i)=>mk(v,i)),other=(r.other_hand||[]).map((v,i)=>mk(v,i+50));
    twentyoneEl('hand').replaceChildren(...own.map(c=>twentyoneNode(c)));twentyoneEl('machine').replaceChildren(...other.map(c=>twentyoneNode(c)));
    twentyoneEl('total').textContent=twentyoneSum(own);twentyoneEl('machine-total').textContent=twentyoneSum(other);
    const pool=twentyoneEl('pool');pool.replaceChildren();
    if(r.phase==='playing')for(const [value,name,choice,id] of [[r.offer,'Neked',r.choice,100],[r.other_offer,r.opponent||'Ellenfél',r.other_choice,101]]){
      if(!value)continue;const wrap=document.createElement('div'),label=document.createElement('span');label.className='twentyone-offer-caption';label.textContent=name+(choice===true?' · elfogadva':choice===false?' · elutasítva':'');wrap.append(label,twentyoneNode(mk(value,id)));pool.append(wrap);
    }
    const ended=r.phase==='finished'||r.phase==='closed';twentyoneEl('end').hidden=!ended;twentyoneEl('ready-status').hidden=!ended;
    if(ended){
      const result=r.completed?r.result:'draw';const title=r.completed?(result==='win'?'Te nyertél!':result==='loss'?'Az ellenfeled nyert!':'Döntetlen!'):'A párbaj megszakadt';
      twentyoneEl('end-title').textContent=title;twentyoneEl('end-symbol').textContent=result==='win'?'✓':result==='loss'?'×':'=';twentyoneEl('end-player').textContent=twentyoneSum(own);twentyoneEl('end-machine').textContent=twentyoneSum(other);twentyoneEl('end').dataset.result=result;twentyoneMessage(title,result);
    }
    twentyoneRenderButtons();twentyoneRenderStatus();
  }
