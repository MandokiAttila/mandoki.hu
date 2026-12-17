    // ---------------- 5. REFLEX TESZT ----------------
    let reactionState = "idle", reactionTimeout = null, reactionStartedAt = 0, reactionBest = null;
    function stopReaction() {
      if (reactionTimeout) clearTimeout(reactionTimeout);
      reactionTimeout = null;
      reactionState = "idle";
    }
    function resetReaction() {
      reactionBest=gameRecordGet("reaction")||null;
      stopReaction();
      const stage=document.getElementById("reaction-stage");
      stage.className="reaction-stage result";
      document.getElementById("reaction-title").textContent="Készen állsz?";
      document.getElementById("reaction-time").textContent="—";
      document.getElementById("reaction-desc").textContent="Kattints a mezőre vagy az Új próba gombra az indításhoz.";
      document.getElementById("reaction-best").textContent=reactionBest===null?"—":reactionBest+" ms";
    }
    function startReaction() {
      if (activeGame!=="reaction") return;
      if (reactionTimeout) clearTimeout(reactionTimeout);
      reactionState="waiting";
      const stage=document.getElementById("reaction-stage");
      stage.className="reaction-stage waiting";
      document.getElementById("reaction-title").textContent="Várj a zöldre…";
      document.getElementById("reaction-time").textContent="—";
      document.getElementById("reaction-desc").textContent="Ne nyomj meg semmit, amíg piros a mező!";
      reactionTimeout=setTimeout(()=>{
        if(activeGame!=="reaction"||reactionState!=="waiting")return;
        reactionState="ready"; reactionStartedAt=performance.now();
        stage.className="reaction-stage ready";
        document.getElementById("reaction-title").textContent="MOST!";
        document.getElementById("reaction-desc").textContent="Nyomd meg a SPACE-t vagy kattints!";
      },1500+Math.random()*3500);
    }
    function reactionStop() {
      if(reactionState==="waiting") {
        if(reactionTimeout)clearTimeout(reactionTimeout);
        reactionTimeout=null;reactionState="idle";
        const stage=document.getElementById("reaction-stage");stage.className="reaction-stage result";
        document.getElementById("reaction-title").textContent="Túl korai!";
        document.getElementById("reaction-time").textContent="✕";
        document.getElementById("reaction-desc").textContent="Meg kellett volna várnod a zöld jelzést. Próbáld újra!";
      } else if(reactionState==="ready") {
        const ms=Math.round(performance.now()-reactionStartedAt);
        reactionState="result";
        gameAccountResult("reaction",ms);
        const stage=document.getElementById("reaction-stage");stage.className="reaction-stage result";
        document.getElementById("reaction-title").textContent="A reakcióidőd";
        document.getElementById("reaction-time").textContent=ms+" ms";
        document.getElementById("reaction-desc").textContent=ms<200?"Villámgyors reflex!":ms<300?"Nagyon szép reakció!":"Próbáld meg még egyszer, hátha gyorsabb leszel!";
        if(reactionBest===null||ms<reactionBest)reactionBest=ms;
        document.getElementById("reaction-best").textContent=reactionBest+" ms";
      } else if(reactionState==="idle"||reactionState==="result") startReaction();
    }
    function reactionClick() {
      if(reactionState==="idle"||reactionState==="result")startReaction();
      else reactionStop();
    }

