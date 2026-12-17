    // ---------------- 6. KLONDIKE PASZIÁNSZ ----------------
    const solSuits=["♠","♥","♦","♣"], solRanks=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
    let solStock=[],solWaste=[],solFoundations=[[],[],[],[]],solTableau=Array.from({length:7},()=>[]),solSelected=null,solMoves=0,solHistory=[];
    let solStartedAt=0,solElapsed=0,solClock=null,solFinished=false;
    let solAutoQueue=null,solAutoTimer=null,solBusy=false,solEpoch=0,solAnimation=null;
    function solLocked(){return solFinished||solBusy||solAutoQueue!==null;}
    function solRefreshControls(){
      document.getElementById("sol-undo").disabled=solLocked();
      document.getElementById("game-solitaire").classList.toggle("sol-auto-running",solAutoQueue!==null||solBusy||solFinished);
    }
    function solStopSession(){
      solEpoch++;clearTimeout(solAutoTimer);solAutoTimer=null;solAutoQueue=null;solBusy=false;
      if(solAnimation){solAnimation.cancel();solAnimation=null;}
      document.querySelectorAll(".sol-flight").forEach(n=>n.remove());
      document.querySelectorAll("#game-solitaire .sol-flight-target").forEach(n=>n.classList.remove("sol-flight-target"));
      if(solClock){clearInterval(solClock);solClock=null;}
      solRefreshControls();
    }
    // Prove the entire remaining sequence on copies before changing any cards.
    // Auto-finish only if every tableau card is exposed and no stock draw is needed.
    function solPlanFinish(){
      if(solStock.length||solTableau.some(p=>p.some(c=>!c.up)))return null;
      const columns=solTableau.map(p=>p.slice()),waste=solWaste.slice(),ranks=solFoundations.map(p=>p.length),plan=[];
      while(ranks.some(n=>n!==13)){
        let source=-2,card=null;
        for(let i=0;i<columns.length;i++){
          const c=columns[i].at(-1);
          if(c&&c.rank===ranks[c.suit]+1){source=i;card=c;break;}
        }
        if(!card){const c=waste.at(-1);if(c&&c.rank===ranks[c.suit]+1){source=-1;card=c;}}
        if(!card)return null;
        const pile=source<0?waste:columns[source];pile.pop();ranks[card.suit]++;
        plan.push({source,index:pile.length,suit:card.suit,rank:card.rank});
        if(plan.length>52)return null;
      }
      return plan;
    }
    function solAfterRender(){
      if(activeGame!=="solitaire"||solBusy)return;
      if(solFoundations.every(p=>p.length===13)){
        solAutoQueue=null;solStopClock();solRefreshControls();
        const time=solFormatTime(solElapsed);
        document.getElementById("sol-status").textContent="Gratulálok, megnyerted a játékot! A kivitel ideje: "+time;
        document.getElementById("sol-win-details").textContent=`Játékidő: ${time} · Lépések: ${solMoves}`;
        document.getElementById("sol-win-overlay").classList.add("active");
        return;
      }
      if(solFinished)return;
      if(solAutoQueue===null){const plan=solPlanFinish();if(!plan||!plan.length){solRefreshControls();return;}solAutoQueue=plan;solSelected=null;}
      solRefreshControls();
      document.getElementById("sol-status").textContent="Automatikus befejezés…";
      if(solAutoTimer!==null)return;
      const epoch=solEpoch;
      solAutoTimer=setTimeout(()=>{
        solAutoTimer=null;
        if(epoch!==solEpoch||activeGame!=="solitaire"||solBusy||!solAutoQueue)return;
        const step=solAutoQueue.shift();
        const pile=step&&(step.source<0?solWaste:solTableau[step.source]);
        const card=pile?.at(-1);
        if(!step||!card||card.suit!==step.suit||card.rank!==step.rank||card.rank!==solFoundations[card.suit].length+1){solAutoQueue=null;solSelected=null;solRefreshControls();document.getElementById("sol-status").textContent="Folytasd a játékot!";return;}
        solSelected=step.source<0?{source:"waste",index:pile.length-1}:{source:"tableau",index:step.source+":"+(pile.length-1)};
        solMoveToFoundation(step.suit,true);
      },90);
    }
    function solFormatTime(ms){
      const total=Math.floor(ms/1000),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),sec=total%60;
      return h>0?`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`:`${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
    }
    function solUpdateClock(){
      if(!solStartedAt||solFinished)return;
      solElapsed=Date.now()-solStartedAt;
      document.getElementById("sol-time").textContent=solFormatTime(solElapsed);
    }
    function solStopClock(){
      if(solFinished)return;
      solUpdateClock();solFinished=true;
      if(activeGame==="solitaire")gameAccountResult("solitaire",0,true);
      if(solClock){clearInterval(solClock);solClock=null;}
      document.getElementById("sol-finish-time").textContent=solFormatTime(solElapsed);
    }
    function solSnapshot(){return JSON.stringify({solStock,solWaste,solFoundations,solTableau,solMoves});}
    function solSave(meta={}){solHistory.push({snapshot:solSnapshot(),meta});if(solHistory.length>80)solHistory.shift();}
    function solRestore(snapshot){
      const x=JSON.parse(snapshot);solStock=x.solStock;solWaste=x.solWaste;solFoundations=x.solFoundations;solTableau=x.solTableau;solMoves=x.solMoves;solSelected=null;solRender();
    }
    function solCardId(card){return `${card.suit}-${card.rank}`;}
    function solCaptureMoveMeta(targetSelector){
      const source=solSelected;
      let undoTargetSelector="#sol-waste";
      if(source?.source==="tableau"){
        const [column]=source.index.split(":").map(Number);
        undoTargetSelector=`#sol-tableau [data-column="${column}"]`;
      } else if(source?.source==="foundation") {
        undoTargetSelector=`#sol-foundations [data-foundation="${source.index}"]`;
      }
      return {cardIds:(solPeekSelected()||[]).map(solCardId),undoTargetSelector,targetSelector};
    }
    function solAnimateUndo(entry){
      const meta=entry.meta||{}, ids=meta.cardIds||[];
      const launch=[];
      ids.forEach(id=>{
        const node=document.querySelector(`.sol-card[data-sol-card="${id}"]`);
        if(node){const rect=node.getBoundingClientRect();launch.push({id,node,rect});}
      });
      let specialStart=null;
      if(meta.undoUseRestoredTargetAsGhost){
        const node=document.querySelector(meta.undoGhostSelector||"");
        if(node)specialStart=node.getBoundingClientRect();
      }
      solRestore(entry.snapshot);
      if(meta.undoUseRestoredTargetAsGhost){
        const target=document.querySelector(meta.undoTargetSelector||"");
        if(!target||!specialStart)return;
        const ghost=target.cloneNode(true),b=target.getBoundingClientRect();
        Object.assign(ghost.style,{position:"fixed",left:specialStart.left+"px",top:specialStart.top+"px",width:specialStart.width+"px",height:specialStart.height+"px",zIndex:"99999",margin:"0"});
        ghost.classList.add("sol-flight");(document.querySelector("#game-solitaire.expanded-game") || document.body).appendChild(ghost);
        target.classList.add("sol-flight-target");
        const dx=b.left-specialStart.left,dy=b.top-specialStart.top;
        const animation=ghost.animate([{transform:"translate(0,0)"},{transform:`translate(${dx*.55}px,${dy*.55-24}px) rotate(7deg) scale(1.05)`,offset:.58},{transform:`translate(${dx}px,${dy}px) rotate(0) scale(1)`}],{duration:560,easing:"cubic-bezier(.22,.78,.2,1)"});
        animation.onfinish=()=>{ghost.remove();target.classList.remove("sol-flight-target");};
        animation.oncancel=()=>{ghost.remove();target.classList.remove("sol-flight-target");};
        return;
      }
      launch.forEach(({id,node,rect})=>{
        const ghost=node.cloneNode(true);ghost.classList.remove("selected");ghost.classList.add("sol-flight");
        Object.assign(ghost.style,{position:"fixed",left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",zIndex:"99999",margin:"0"});
        (document.querySelector("#game-solitaire.expanded-game") || document.body).appendChild(ghost);
        let target=document.querySelector(`.sol-card[data-sol-card="${id}"]`);
        if(!target)target=document.querySelector(meta.undoTargetSelector||"");
        if(!target){ghost.remove();return;}
        const b=target.getBoundingClientRect(),dx=b.left-rect.left,dy=b.top-rect.top;
        if(target.classList.contains("sol-card"))target.classList.add("sol-flight-target");
        const animation=ghost.animate([{transform:"translate(0,0) rotate(0deg) scale(1)"},{transform:`translate(${dx*.55}px,${dy*.55-24}px) rotate(-7deg) scale(1.05)`,offset:.58},{transform:`translate(${dx}px,${dy}px) rotate(0deg) scale(1)`}],{duration:560,easing:"cubic-bezier(.22,.78,.2,1)"});
        animation.onfinish=()=>{ghost.remove();target.classList.remove("sol-flight-target");};
        animation.oncancel=()=>{ghost.remove();target.classList.remove("sol-flight-target");};
      });
    }
    function solUndoStock(){if(solLocked()||!solHistory.length)return;solAnimateUndo(solHistory.pop());}
    function initSolitaire(){
 if(window.MandokiSaves?.begin('solitaire')===false)return;
      solStopSession();
      document.getElementById("sol-win-overlay").classList.remove("active");
      const deck=[];for(let suit=0;suit<4;suit++)for(let rank=1;rank<=13;rank++)deck.push({suit,rank,up:false});
      for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
      solStock=[];solWaste=[];solFoundations=[[],[],[],[]];solTableau=Array.from({length:7},()=>[]);solSelected=null;solMoves=0;solHistory=[];
      if(solClock)clearInterval(solClock);
      solStartedAt=Date.now();solElapsed=0;solFinished=false;
      document.getElementById("sol-time").textContent="00:00";
      document.getElementById("sol-finish-time").textContent="—";
      solClock=setInterval(solUpdateClock,250);
      let k=0;for(let c=0;c<7;c++)for(let r=0;r<=c;r++){const card=deck[k++];card.up=r===c;solTableau[c].push(card);}
      solStock=deck.slice(k);solRender();
      document.getElementById("sol-status").textContent="Jó játékot! A paklira kattintva húzhatsz új lapot.";
    }
    function solCardText(card){return solRanks[card.rank-1]+solSuits[card.suit];}
    function solIsRed(card){return card.suit===1||card.suit===2;}
    const solCourtFaces = {
      J: {style: "jack", name: "Bubi"},
      Q: {style: "queen", name: "Királynő"},
      K: {style: "king", name: "Király"}
    };
    const solSuitPaths = [
      "M50 4C40 18 7 40 7 62c0 20 24 30 39 13-1 8-5 15-12 21h32c-7-6-11-13-12-21 15 17 39 7 39-13C93 40 60 18 50 4Z",
      "M50 94C40 83 5 57 5 33 5 6 36 0 50 20 64 0 95 6 95 33c0 24-35 50-45 61Z",
      "M50 3 93 50 50 97 7 50Z",
      "M50 4c-18 0-27 21-16 35C14 31 0 47 5 64c5 17 27 21 41 7-1 11-6 19-13 25h34c-7-6-12-14-13-25 14 14 36 10 41-7 5-17-9-33-29-25C77 25 68 4 50 4Z"
    ];
    function solSuitIcon(suit) {
      return `<svg class="suit-icon" viewBox="0 0 100 100" aria-hidden="true">
        <path d="${solSuitPaths[suit]}" fill="currentColor"/>
        <svg width="50" height="100" overflow="hidden"><path d="${solSuitPaths[suit]}" fill="var(--pip-light)"/></svg>
      </svg>`;
    }
    function solMakeCard(card,source,index){
      const el=document.createElement("div");el.className="sol-card"+(solIsRed(card)?" red":"");
      el.dataset.solCard=solCardId(card);
      const rank=solRanks[card.rank-1];
      const suitIcon = solSuitIcon(card.suit);
      el.setAttribute("aria-label", solCardText(card));
      const indexText = `<span>${rank}</span>${suitIcon}`;
      const face = solCourtFaces[rank];
      const center = face
        ? `<span class="court-portrait court-${face.style}" role="img" aria-label="${face.name}"></span>`
        : `<span class="suit-large">${suitIcon}</span>`;
      el.innerHTML = `<span class="corner">${indexText}</span>
        ${center}`;
      el.draggable=true;
      if(solSelected&&solSelected.source===source&&solSelected.index===index)el.classList.add("selected");
      el.addEventListener("click",e=>{e.stopPropagation();solSelect(source,index);});
      el.addEventListener("dragstart",e=>{if(solLocked()){e.preventDefault();return;}solSelected={source,index};e.dataTransfer.setData("text/plain","solitaire-card");e.dataTransfer.effectAllowed="move";});
      return el;
    }
    function solMakeBack(){
      const el=document.createElement("div");el.className="sol-card back";return el;
    }
    function solRender(){
      document.getElementById("sol-moves").textContent=solMoves;
      const stock=document.getElementById("sol-stock");stock.innerHTML="";
      if(solStock.length){stock.appendChild(solMakeBack());}else{const p=document.createElement("div");p.className="solitaire-placeholder";p.textContent=solWaste.length?"↻":"—";stock.appendChild(p);}
      const waste=document.getElementById("sol-waste");waste.innerHTML="";
      if(solWaste.length)waste.appendChild(solMakeCard(solWaste[solWaste.length-1],"waste",solWaste.length-1));
      else {const p=document.createElement("div");p.className="solitaire-placeholder";p.textContent="—";waste.appendChild(p);}
      document.querySelectorAll(".solitaire-foundation").forEach((el,i)=>{
        el.innerHTML="";const pile=solFoundations[i];
        if(pile.length)el.appendChild(solMakeCard(pile[pile.length-1],"foundation",i));
        else {const p=document.createElement("div");p.className="solitaire-placeholder";p.textContent=solSuits[i];el.appendChild(p);}
        el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();solMoveToFoundation(i);};el.onclick=()=>solMoveToFoundation(i);
      });
      document.querySelectorAll(".solitaire-column").forEach((el,i)=>{
        el.innerHTML="";const pile=solTableau[i];
        if(!pile.length){const p=document.createElement("div");p.className="solitaire-placeholder";p.textContent="K";el.appendChild(p);}
        // A takart lapokból csak egy sáv látszik, az utolsó sor teljes lapmagasságú.
        const rows = pile.slice(0, -1).map(card => card.up ? "var(--face-step)" : "var(--back-step)");
        el.style.gridTemplateRows = [...rows, "auto"].join(" ");
        pile.forEach((card, j) => {
          el.appendChild(card.up ? solMakeCard(card, "tableau", i + ":" + j) : solMakeBack());
        });
        el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();solMoveToColumn(i);};el.onclick=()=>solMoveToColumn(i);
      });
      document.getElementById("sol-status").textContent=solAutoQueue!==null?"Automatikus befejezés…":"Váltakozó színű sorokat építs csökkenő sorrendben.";
      solAfterRender();
    }
    function solSelect(source,index){
      if(solLocked())return;
      if(source==="tableau"){
        const [c,j]=index.split(":").map(Number);if(!solTableau[c][j].up)return;
        if(solSelected&&solSelected.source===source&&solSelected.index===index){solSelected=null;solRender();return;}
      }
      solSelected={source,index};
      if(solAutoMoveSelected())return;
      solRender();
    }
    function solSelectedElement(){
      if(!solSelected)return null;
      if(solSelected.source==="waste")return document.querySelector("#sol-waste .sol-card");
      if(solSelected.source==="tableau"){const [c,j]=solSelected.index.split(":").map(Number);return document.querySelectorAll(`#sol-tableau [data-column="${c}"] .sol-card`)[j]||null;}
      if(solSelected.source==="foundation")return document.querySelector(`#sol-foundations [data-foundation="${solSelected.index}"] .sol-card`);
      return null;
    }
    function solFlySelectedTo(targetSelector, mutate){
      const epoch=solEpoch,source=solSelectedElement();
      solBusy=true;solRefreshControls();
      const finish=()=>{if(epoch!==solEpoch)return;solAnimation=null;solBusy=false;solRefreshControls();solAfterRender();};
      if(!source){mutate();solRender();finish();return;}
      const a=source.getBoundingClientRect();
      const ghost=source.cloneNode(true);ghost.classList.remove("selected");ghost.classList.add("sol-flight");
      Object.assign(ghost.style,{left:a.left+"px",top:a.top+"px",width:a.width+"px",height:a.height+"px",zIndex:"99999"});
      (document.querySelector("#game-solitaire.expanded-game") || document.body).appendChild(ghost);
      mutate();solRender();
      const target=document.querySelector(targetSelector);
      if(!target||typeof ghost.animate!=="function"){ghost.remove();finish();return;}
      const b=target.getBoundingClientRect();target.classList.add("sol-flight-target");
      const dx=b.left-a.left,dy=b.top-a.top;
      const animation=ghost.animate([
        {transform:"translate(0,0) rotate(0deg) scale(1)"},
        {transform:`translate(${dx*.55}px,${dy*.55-28}px) rotate(8deg) scale(1.06)`,offset:.58},
        {transform:`translate(${dx}px,${dy}px) rotate(0deg) scale(1)`}
      ],{duration:solAutoQueue!==null?300:560,easing:"cubic-bezier(.22,.78,.2,1)"});
      solAnimation=animation;
      animation.onfinish=animation.oncancel=()=>{ghost.remove();target.classList.remove("sol-flight-target");finish();};
    }

    function solAutoMoveSelected(){
      if(!solSelected)return false;
      const moving=solPeekSelected();if(!moving||!moving.length)return false;
      if(moving.length===1){
        const card=moving[0],pile=solFoundations[card.suit],top=pile[pile.length-1];
        if(card.rank===(top?top.rank+1:1)){
          const targetSelector=`#sol-foundations [data-foundation="${card.suit}"] .sol-card`;solSave(solCaptureMoveMeta(targetSelector));solFlySelectedTo(targetSelector,()=>{const cards=solTakeSelected();pile.push(cards[0]);solMoves++;});return true;
        }
      }
      const first=moving[0];
      for(let i=0;i<solTableau.length;i++){
        if(solSelected.source==="tableau"&&Number(solSelected.index.split(":")[0])===i)continue;
        const dest=solTableau[i],top=dest[dest.length-1];
        if((!top&&first.rank===13)||(top&&top.up&&solIsRed(top)!==solIsRed(first)&&top.rank===first.rank+1)){
          const targetSelector=`#sol-tableau [data-column="${i}"] .sol-card:last-child`;solSave(solCaptureMoveMeta(targetSelector));solFlySelectedTo(targetSelector,()=>{const cards=solTakeSelected();dest.push(...cards);solMoves++;});return true;
        }
      }
      return false;
    }
    function solTakeSelected(){
      if(!solSelected)return null;
      const {source,index}=solSelected;let cards=null;
      if(source==="waste"&&solWaste.length)cards=[solWaste.pop()];
      else if(source==="tableau"){
        const [c,j]=index.split(":").map(Number);cards=solTableau[c].splice(j);
        if(solTableau[c].length&&!solTableau[c][solTableau[c].length-1].up)solTableau[c][solTableau[c].length-1].up=true;
      } else if(source==="foundation"){const p=solFoundations[index];if(p.length)cards=[p.pop()];}
      solSelected=null;return cards;
    }
    function solPeekSelected(){
      if(!solSelected)return null;const {source,index}=solSelected;
      if(source==="waste")return solWaste.length?[solWaste[solWaste.length-1]]:null;
      if(source==="tableau"){const [c,j]=index.split(":").map(Number);return solTableau[c].slice(j);}
      if(source==="foundation")return solFoundations[index].length?[solFoundations[index][solFoundations[index].length-1]]:null;
      return null;
    }
    function solMoveToColumn(target){
      if(solLocked()||!solSelected)return;
      const moving=solPeekSelected();if(!moving||!moving.length)return;
      const dest=solTableau[target],first=moving[0],top=dest[dest.length-1];
      if((!top&&first.rank===13)||(top&&top.up&&solIsRed(top)!==solIsRed(first)&&top.rank===first.rank+1)){
        const targetSelector=`#sol-tableau [data-column="${target}"] .sol-card:last-child`;solSave(solCaptureMoveMeta(targetSelector));solFlySelectedTo(targetSelector,()=>{const cards=solTakeSelected();solTableau[target].push(...cards);solMoves++;});
      }else if(solSelected.source==="tableau"&&Number(solSelected.index.split(":")[0])===target){solSelected=null;solRender();}
    }
    function solMoveToFoundation(target,automatic=false){
      if((!automatic&&solLocked())||solBusy||solFinished||!solSelected)return;
      const moving=solPeekSelected();if(!moving||moving.length!==1)return;
      const card=moving[0],pile=solFoundations[target],top=pile[pile.length-1];
      if(card.rank===(top?top.rank+1:1)&&card.suit===target){
        const targetSelector=`#sol-foundations [data-foundation="${target}"] .sol-card`;solSave(solCaptureMoveMeta(targetSelector));solFlySelectedTo(targetSelector,()=>{const cards=solTakeSelected();pile.push(cards[0]);solMoves++;});
      }
    }
    function solDrawStock(){
      if(solLocked())return;
      if(solStock.length){
        const card=solStock[solStock.length-1];solSave({cardIds:[solCardId(card)],undoTargetSelector:"#sol-stock"});
        solStock.pop();card.up=true;solWaste.push(card);solMoves++;
      } else if(solWaste.length){
        solSave({cardIds:solWaste.map(solCardId),undoTargetSelector:"#sol-waste .sol-card",undoGhostSelector:"#sol-stock .sol-card",undoUseRestoredTargetAsGhost:true});
        solStock=solWaste.reverse().map(c=>({...c,up:false}));solWaste=[];solMoves++;
      }
      solSelected=null;solRender();
    }

window.MandokiSaves?.register('solitaire',{get:()=>!solFinished?{snapshot:solSnapshot(),elapsed:Date.now()-solStartedAt,history:solHistory.slice(-8),score:solMoves}:null,restore:x=>{solStopSession();solFinished=false;solHistory=x.history||[];solElapsed=x.elapsed;solStartedAt=Date.now()-solElapsed;solRestore(x.snapshot);solUpdateClock();solClock=setInterval(solUpdateClock,250);solRefreshControls();}});
