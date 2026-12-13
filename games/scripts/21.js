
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
    twentyoneEl('pool').replaceChildren(...twentyonePool.map(c=>twentyoneNode(c,true,animateIds.includes(c.id))));
    twentyoneEl('total').textContent=twentyoneSum(twentyoneHand);twentyoneEl('machine-total').textContent=twentyoneSum(twentyoneMachine);
    twentyoneEl('draw').disabled=!twentyoneCanChoose()||twentyoneSelected<0;
    twentyoneEl('check').disabled=!twentyoneCanChoose();
  }
  function stopTwentyoneTimer(){if(twentyoneTimer!==null){clearTimeout(twentyoneTimer);twentyoneTimer=null;}}
  const twentyoneBotName=()=> (window.MandokiGames?.botNames('21',['Gép'])||['Gép'])[0];
  function initTwentyone(){
    for(const node of document.querySelectorAll('[data-21-bot-name]'))node.textContent=twentyoneBotName();
    stopTwentyoneTimer();
    twentyoneEl('end').hidden=true;
    delete twentyoneEl('end').dataset.result;
    // Independent randomized starting hands; all subsequent choices remain visible.
    const pool=twentyonePuzzles[twentyoneIndex][2].slice();
    const sums=new Set([0]);
    for(const v of pool) for(const n of [...sums]) sums.add(n+v);
    const pairs=[];
    for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
      const target=21-a-b;
      // Each opening must have at least one exact-21 solution from the visible pool.
      if(target>0 && sums.has(target))pairs.push([a,b]);
    }
    const player=pairs[Math.floor(Math.random()*pairs.length)];
    const machine=pairs[Math.floor(Math.random()*pairs.length)];
    twentyoneHand=player.map((v,i)=>twentyoneCard(v,i));twentyoneMachine=machine.map((v,i)=>twentyoneCard(v,i+2));twentyonePool=pool.map((v,i)=>twentyoneCard(v,i+4));
    twentyoneSelected=-1;twentyonePlayerDone=false;twentyoneMachineDone=false;twentyoneFinished=false;twentyoneTurn='player';
    twentyoneMessage('Te következel. Válassz egy lapot a közös sorból!');
    renderTwentyone([...twentyoneHand,...twentyoneMachine,...twentyonePool].map(c=>c.id));
  }
  function nextTwentyone(){twentyoneIndex=(twentyoneIndex+1)%twentyonePuzzles.length;initTwentyone();}
  function twentyoneEnd(){
    stopTwentyoneTimer();twentyoneFinished=true;twentyoneSelected=-1;twentyoneTurn='end';
    const a=twentyoneDistance(twentyoneHand),b=twentyoneDistance(twentyoneMachine);
    const result=a<b?'win':a>b?'loss':'draw';
    gameAccountResult('cards21',0,result==='win');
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
  function twentyoneAdvance(animateIds=[]){
    if(!twentyonePool.length||(twentyonePlayerDone&&twentyoneMachineDone)){twentyoneEnd();return;}
    if(twentyoneTurn==='machine'&&!twentyoneMachineDone){
      twentyoneMessage('A gép választ a közös lapokból…');renderTwentyone(animateIds);
      stopTwentyoneTimer();twentyoneTimer=setTimeout(twentyoneMachineMove,420);return;
    }
    if(!twentyonePlayerDone){twentyoneTurn='player';twentyoneMessage(twentyoneMachineDone?'A gép megállt. Te még választhatsz.':'Te következel. Válassz egy lapot vagy állj meg!');renderTwentyone(animateIds);return;}
    twentyoneTurn='machine';twentyoneAdvance(animateIds);
  }
  function twentyoneMachineMove(){
    twentyoneTimer=null;if(activeGame!=='21'||twentyoneFinished||twentyoneTurn!=='machine')return;
    const total=twentyoneSum(twentyoneMachine),distance=twentyoneDistance(twentyoneMachine);
    let best=-1,bestDist=distance;
    twentyonePool.forEach((c,i)=>{const d=total+c.value>21?Infinity:21-total-c.value;if(d<bestDist){bestDist=d;best=i;}});
    let ids=[];
    if(best<0){twentyoneMachineDone=true;}else{const c=twentyonePool.splice(best,1)[0];twentyoneMachine.push(c);ids=[c.id];if(twentyoneSum(twentyoneMachine)>=21)twentyoneMachineDone=true;}
    twentyoneTurn=twentyonePlayerDone?'machine':'player';twentyoneAdvance(ids);
  }
  function drawTwentyone(){
    if(!twentyoneCanChoose())return;const i=twentyonePool.findIndex(c=>c.id===twentyoneSelected);if(i<0)return;
    const c=twentyonePool.splice(i,1)[0];twentyoneHand.push(c);twentyoneSelected=-1;
    if(twentyoneSum(twentyoneHand)>=21)twentyonePlayerDone=true;
    twentyoneTurn='machine';twentyoneAdvance([c.id]);
  }
  function checkTwentyone(){if(!twentyoneCanChoose())return;twentyonePlayerDone=true;twentyoneSelected=-1;twentyoneTurn='machine';twentyoneAdvance();}
