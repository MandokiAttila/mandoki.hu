    // ---------------- 4. DÍNÓ FUTÓJÁTÉK ----------------
    const dinoCanvas=document.getElementById("dino-canvas"), dinoCtx=dinoCanvas.getContext("2d");
    const DINO_GROUND=158, DINO_X=58;
    let dinoY=DINO_GROUND-42,dinoV=0,dinoObstacles=[],dinoScore=0,dinoSpeed=7,dinoOver=false,dinoTimer=null,dinoFrame=0,dinoNextObstacle=95,dinoLeg=0;
    function dinoRand(min,max){return min+Math.random()*(max-min);}
    function dinoSpawn(){
      const roll=Math.random();
      let parts=[];
      if(roll<.22){parts=[{dx:0,w:dinoRand(20,33),h:dinoRand(15,24),kind:"rock"}];}
      else if(roll<.64){parts=[{dx:0,w:dinoRand(15,24),h:dinoRand(26,46),kind:"cactus"}];}
      else {
        const w=dinoRand(12,18), w2=dinoRand(13,20);
        parts=[{dx:0,w,h:dinoRand(23,39),kind:"cactus"},{dx:w+dinoRand(3,8),w:w2,h:dinoRand(20,42),kind:"cactus"}];
      }
      const width=Math.max(...parts.map(p=>p.dx+p.w));
      for(const p of parts)dinoObstacles.push({x:620+p.dx,w:p.w,h:p.h,kind:p.kind});
      // A csoportok közötti távolság biztosítja a következő ugrás idejét.
      // Véletlen rövid, közepes és hosszú szünetek, sebességfüggő alsó korláttal.
      const min=Math.ceil(39+width/dinoSpeed);
      const extra=Math.random()<.30?dinoRand(0,11):Math.random()<.65?dinoRand(12,36):dinoRand(37,76);
      dinoNextObstacle=Math.floor(min+extra);
    }
    function dinoJump(){if(activeGame!=="dino"||dinoOver)return;if(dinoY>=DINO_GROUND-43){dinoV=-15.5;}}
    function dinoDraw(){
      dinoCtx.clearRect(0,0,600,200);dinoCtx.fillStyle="#131824";dinoCtx.fillRect(0,0,600,200);
      // Google Chrome dínójátékához hasonló, letisztult futópálya és pixel-art figura.
      dinoCtx.fillStyle="rgba(203,213,225,.08)";for(let i=0;i<5;i++){const x=(i*137-(dinoFrame*1.1)%700+700)%700;dinoCtx.fillRect(x,25+(i%2)*18,2,2);}
      dinoCtx.strokeStyle="#87909d";dinoCtx.lineWidth=2;dinoCtx.beginPath();dinoCtx.moveTo(0,DINO_GROUND+1);dinoCtx.lineTo(600,DINO_GROUND+1);dinoCtx.stroke();
      dinoCtx.fillStyle="#9ca3af";for(let i=0;i<18;i++){const x=(i*47-(dinoFrame*dinoSpeed*.55)%650+650)%650;dinoCtx.fillRect(x,DINO_GROUND+8+(i%3)*5,12,2);}
      // T-rex sziluett, futó láb animációval
      dinoCtx.fillStyle="#e5e7eb";dinoCtx.fillRect(DINO_X+8,dinoY+13,27,25);dinoCtx.fillRect(DINO_X+25,dinoY+2,22,20);dinoCtx.fillRect(DINO_X+39,dinoY+8,15,8);dinoCtx.fillRect(DINO_X+3,dinoY+17,10,7);dinoCtx.fillRect(DINO_X+13,dinoY+34,8,7);
      dinoCtx.fillStyle="#131824";dinoCtx.fillRect(DINO_X+40,dinoY+7,3,3);
      dinoCtx.fillStyle="#e5e7eb";if(dinoY<DINO_GROUND-42){dinoCtx.fillRect(DINO_X+13,dinoY+38,7,5);dinoCtx.fillRect(DINO_X+29,dinoY+37,7,6);}else if(Math.floor(dinoLeg/5)%2===0){dinoCtx.fillRect(DINO_X+13,dinoY+37,7,10);dinoCtx.fillRect(DINO_X+29,dinoY+37,7,5);}else{dinoCtx.fillRect(DINO_X+13,dinoY+37,7,5);dinoCtx.fillRect(DINO_X+29,dinoY+37,7,10);}
      dinoObstacles.forEach(o=>{
        if(o.kind==="rock"){
          dinoCtx.fillStyle="#94a3b8";dinoCtx.beginPath();dinoCtx.moveTo(o.x,DINO_GROUND);dinoCtx.lineTo(o.x+o.w*.16,DINO_GROUND-o.h*.65);dinoCtx.lineTo(o.x+o.w*.44,DINO_GROUND-o.h);dinoCtx.lineTo(o.x+o.w*.76,DINO_GROUND-o.h*.8);dinoCtx.lineTo(o.x+o.w,DINO_GROUND);dinoCtx.closePath();dinoCtx.fill();
        }else{
          dinoCtx.fillStyle="#10b981";dinoCtx.fillRect(o.x+o.w*.35,DINO_GROUND-o.h,o.w*.3,o.h);dinoCtx.fillRect(o.x,DINO_GROUND-o.h*.62,o.w*.42,o.h*.22);dinoCtx.fillRect(o.x+o.w*.58,DINO_GROUND-o.h*.8,o.w*.42,o.h*.2);
        }
      });
      dinoCtx.fillStyle="#cbd5e1";dinoCtx.font="bold 15px Inter, sans-serif";dinoCtx.fillText("HI  "+String(Math.floor(dinoScore)).padStart(5,"0"),485,25);
    }
    function dinoTick(){
      if(activeGame!=="dino"||dinoOver)return;
      dinoFrame++;dinoLeg++;dinoV+=.92;dinoY+=dinoV;if(dinoY>DINO_GROUND-42){dinoY=DINO_GROUND-42;dinoV=0;}
      if(--dinoNextObstacle<=0)dinoSpawn();
      dinoObstacles.forEach(o=>o.x-=dinoSpeed);dinoObstacles=dinoObstacles.filter(o=>o.x>-35);
      const hit=dinoObstacles.some(o=>DINO_X+51>o.x+3&&DINO_X+10<o.x+o.w-2&&dinoY+39>DINO_GROUND-o.h+3);
      if(hit){dinoOver=true;gameAccountResult("dino",Math.floor(dinoScore));document.getElementById("dino-overlay").classList.add("active");dinoDraw();return;}
      dinoScore+=.18;dinoSpeed=Math.min(14,dinoSpeed+.0035);
      document.getElementById("dino-score").textContent=Math.floor(dinoScore);
      dinoDraw();dinoTimer=setTimeout(dinoTick,16);
    }
    function initDino(){
      clearTimeout(dinoTimer);dinoY=DINO_GROUND-42;dinoV=0;dinoObstacles=[];dinoScore=0;dinoSpeed=7;dinoOver=false;dinoFrame=0;dinoLeg=0;dinoNextObstacle=Math.floor(dinoRand(42,95));
      document.getElementById("dino-score").textContent="0";document.getElementById("dino-overlay").classList.remove("active");
      dinoDraw();dinoTimer=setTimeout(dinoTick,16);
    }
    dinoCanvas.addEventListener("pointerdown",e=>{e.preventDefault();dinoJump();});

