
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
    twentyoneTurn='player';twentyoneOffer=twentyoneOfferCard();twentyoneBotOffer=twentyoneOfferCard();twentyonePool=[twentyoneOffer,twentyoneBotOffer];twentyoneSelected=twentyoneOffer.id;
    twentyoneMessage('Neked: '+twentyoneOffer.value+' · A gépnek: '+twentyoneBotOffer.value+' — elfogadod a lapodat?');renderTwentyone([twentyoneOffer.id,twentyoneBotOffer.id]);
  }
  function initTwentyone(){
    for(const node of document.querySelectorAll('[data-21-bot-name]'))node.textContent=twentyoneBotName();stopTwentyoneTimer();twentyoneEl('end').hidden=true;delete twentyoneEl('end').dataset.result;
    twentyoneSerial=0;twentyoneHand=[];twentyoneMachine=[];twentyonePool=[];twentyonePlayerDone=false;twentyoneMachineDone=false;twentyoneFinished=false;twentyoneRound();
  }
  function nextTwentyone(){twentyoneIndex++;initTwentyone();}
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
    twentyoneTimer=null;if(activeGame!=='21'||twentyoneFinished||twentyoneTurn!=='machine')return;
    const total=twentyoneSum(twentyoneMachine),c=twentyoneBotOffer;
    const accepts=total+c.value<=21 && (total<17 || total+c.value>=20);
    if(accepts){twentyoneMachine.push(c);twentyoneMachineDone=twentyoneSum(twentyoneMachine)>=21;}else twentyoneMachineDone=true;
    twentyonePool=[];renderTwentyone(accepts?[c.id]:[]);
    twentyoneMessage(accepts?'A gép elfogadta a lapot.':'A gép elutasította a lapot.');
    if(twentyonePlayerDone||twentyoneMachineDone){twentyoneTimer=setTimeout(()=>{if(activeGame==='21'&&!twentyoneFinished)twentyoneEnd();},480);}else{twentyoneTimer=setTimeout(()=>{if(activeGame==='21'&&!twentyoneFinished)twentyoneRound();},480);}
  }
  function twentyoneDecide(accept){if(!twentyoneCanChoose())return;const c=twentyoneOffer;if(accept)twentyoneHand.push(c);twentyonePlayerDone=!accept||twentyoneSum(twentyoneHand)>=21;twentyoneTurn='machine';twentyoneSelected=-1;twentyonePool=[twentyoneBotOffer];renderTwentyone(accept?[c.id]:[]);twentyoneMessage(accept?'Elfogadtad. A gép dönt…':'Megálltál. A gép még dönt…');twentyoneTimer=setTimeout(twentyoneMachineMove,500);}
  function drawTwentyone(){twentyoneDecide(true);}
  function checkTwentyone(){twentyoneDecide(false);}
