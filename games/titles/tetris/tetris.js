    // ---------------- 3. TETRIS ----------------
    const tetrisCanvas = document.getElementById("tetris-canvas");
    const tetrisCtx = tetrisCanvas.getContext("2d");
    const TC = 30, TW = 10, TH = 20;
    const TCOLORS = ["#38bdf8", "#facc15", "#a78bfa", "#34d399", "#f472b6", "#fb923c", "#60a5fa"];
    const TSHAPES = [
      [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
      [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]],
      [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]
    ];
    let tetrisBoard, tetrisPiece, tetrisScore=0, tetrisLines=0, tetrisOver=false, tetrisTimer=null;
    let tetrisFourLines=false;
    let tetrisClearFrame=null, tetrisClearEffect=null;
    function cancelTetrisClear(){
      if(tetrisClearFrame!==null)cancelAnimationFrame(tetrisClearFrame);
      tetrisClearFrame=null;tetrisClearEffect=null;
    }
    function tetrisNewPiece() {
      const type=Math.floor(Math.random()*TSHAPES.length), shape=TSHAPES[type].map(r=>r.slice());
      tetrisPiece={shape,x:Math.floor((TW-shape[0].length)/2),y:0,color:TCOLORS[type]};
      if(tetrisCollides(tetrisPiece.x,tetrisPiece.y,shape)) {
        tetrisOver=true; clearInterval(tetrisTimer);
        gameAccountResult("tetris",tetrisScore,false,true,{four_lines:tetrisFourLines});
        document.getElementById("tetris-overlay").classList.add("active");
      }
    }
    function tetrisCollides(px,py,shape) {
      return shape.some((row,y)=>row.some((v,x)=>v && (px+x<0 || px+x>=TW || py+y>=TH || (py+y>=0 && tetrisBoard[py+y][px+x]))));
    }
    function tetrisDraw() {
      tetrisCtx.fillStyle="#101722"; tetrisCtx.fillRect(0,0,300,600);
      for(let y=0;y<TH;y++) for(let x=0;x<TW;x++) {
        const color=tetrisBoard[y][x]; if(color && !tetrisClearEffect?.rows.includes(y)) { tetrisCtx.fillStyle=color; tetrisCtx.fillRect(x*TC+1,y*TC+1,TC-2,TC-2); }
        tetrisCtx.strokeStyle="rgba(255,255,255,.06)"; tetrisCtx.strokeRect(x*TC,y*TC,TC,TC);
      }
      if(tetrisPiece) tetrisPiece.shape.forEach((row,y)=>row.forEach((v,x)=>{if(v){tetrisCtx.fillStyle=tetrisPiece.color;tetrisCtx.fillRect((tetrisPiece.x+x)*TC+1,(tetrisPiece.y+y)*TC+1,TC-2,TC-2);}}));
      if(tetrisClearEffect) drawTetrisClear(tetrisClearEffect);
      document.getElementById("tetris-score").textContent=tetrisScore;
      document.getElementById("tetris-lines").textContent=tetrisLines;
    }
    function drawTetrisClear(fx){
      const ctx=tetrisCtx,t=fx.progress;
      ctx.save();
      for(const y of fx.rows){
        // A brief colored sweep, then fragments drift down and fade.
        for(let x=0;x<TW;x++){
          const local=Math.max(0,Math.min(1,(t-x*.025)/.77));
          const size=(TC-2)*(1-local*.86);
          ctx.globalAlpha=1-local;
          ctx.fillStyle=tetrisBoard[y][x];
          ctx.fillRect(x*TC+TC/2-size/2,y*TC+TC/2-size/2,size,size);
          ctx.globalAlpha=(1-local)*.25;
          ctx.fillStyle="#fff";ctx.fillRect(x*TC+TC/2-size/2,y*TC+TC/2-size/2,size,size);
        }
      }
      for(const p of fx.parts){
        const q=Math.max(0,(t-p.delay)/(1-p.delay));if(q<=0||q>=1)continue;
        ctx.save();ctx.globalAlpha=(1-q)*(1-q*.35);
        ctx.translate(p.x+p.vx*q,p.y+p.vy*q+45*q*q);ctx.rotate(p.spin*q);
        ctx.fillStyle=p.color;const size=p.size*(1-q*.45);ctx.fillRect(-size/2,-size/2,size,size);ctx.restore();
      }
      ctx.restore();
    }
    function tetrisLock() {
      if(!tetrisPiece||tetrisClearEffect)return;
      tetrisPiece.shape.forEach((row,y)=>row.forEach((v,x)=>{if(v && tetrisPiece.y+y>=0)tetrisBoard[tetrisPiece.y+y][tetrisPiece.x+x]=tetrisPiece.color;}));
      tetrisPiece=null;
      const rows=[];for(let y=0;y<TH;y++)if(tetrisBoard[y].every(Boolean))rows.push(y);
      if(!rows.length){tetrisNewPiece();tetrisDraw();return;}
      if(rows.length===4)tetrisFourLines=true; tetrisLines+=rows.length;tetrisScore+=[0,100,300,500,800][rows.length]||800;
      const parts=[];
      for(const y of rows)for(let x=0;x<TW;x++)for(let k=0;k<4;k++)parts.push({
        x:x*TC+TC*(k%2?.72:.28),y:y*TC+TC*(k>1?.72:.28),
        vx:(Math.random()-.5)*95,vy:-15-Math.random()*35,spin:(Math.random()-.5)*5,
        color:tetrisBoard[y][x],size:8+Math.random()*5,delay:x*.018
      });
      const fx={rows,parts,progress:0};tetrisClearEffect=fx;
      const duration=matchMedia("(prefers-reduced-motion: reduce)").matches?240:440;
      let start=null;tetrisDraw();
      function frame(now){
        if(tetrisClearEffect!==fx||activeGame!=="tetris")return;
        if(start===null)start=now;
        fx.progress=Math.min(1,(now-start)/duration);
        if(fx.progress<1){tetrisDraw();tetrisClearFrame=requestAnimationFrame(frame);return;}
        tetrisBoard=tetrisBoard.filter((_,y)=>!rows.includes(y));
        while(tetrisBoard.length<TH)tetrisBoard.unshift(Array(TW).fill(0));
        cancelTetrisClear();tetrisNewPiece();tetrisDraw();
      }
      tetrisClearFrame=requestAnimationFrame(frame);
    }
    function tetrisTick() {
      if(tetrisOver || activeGame!=="tetris" || tetrisClearEffect || !tetrisPiece) return;
      if(!tetrisCollides(tetrisPiece.x,tetrisPiece.y+1,tetrisPiece.shape)) tetrisPiece.y++;
      else tetrisLock();
      tetrisDraw();
    }
    function tetrisMove(dx) { if(activeGame!=="tetris"||tetrisOver||tetrisClearEffect||!tetrisPiece)return; if(!tetrisCollides(tetrisPiece.x+dx,tetrisPiece.y,tetrisPiece.shape))tetrisPiece.x+=dx;tetrisDraw(); }
    function tetrisRotate() {
      if(activeGame!=="tetris"||tetrisOver||tetrisClearEffect||!tetrisPiece)return;
      const rotated=tetrisPiece.shape[0].map((_,i)=>tetrisPiece.shape.map(row=>row[i]).reverse());
      if(!tetrisCollides(tetrisPiece.x,tetrisPiece.y,rotated))tetrisPiece.shape=rotated;
      tetrisDraw();
    }
    function tetrisDrop() {
      if(activeGame!=="tetris"||tetrisOver||tetrisClearEffect||!tetrisPiece)return;
      while(!tetrisCollides(tetrisPiece.x,tetrisPiece.y+1,tetrisPiece.shape))tetrisPiece.y++;
      tetrisLock();
    }
    // Folyamatos mobilos csúsztatás: egy látható rácscella = egy lépés.
    let tetrisTouch = null;
    function clearTetrisTouch(e) {
      if (!tetrisTouch || (e && e.pointerId !== tetrisTouch.id)) return;
      const id = tetrisTouch.id;
      tetrisTouch = null;
      if (tetrisCanvas.hasPointerCapture?.(id)) tetrisCanvas.releasePointerCapture(id);
    }
    tetrisCanvas.addEventListener("pointerdown", e => {
      if (e.pointerType !== "touch" || e.isPrimary === false || activeGame !== "tetris" || tetrisOver) return;
      const cellWidth = tetrisCanvas.getBoundingClientRect().width / TW;
      tetrisTouch = { id: e.pointerId, x: e.clientX, remainder: 0, step: Math.max(12, cellWidth) };
      tetrisCanvas.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    tetrisCanvas.addEventListener("pointermove", e => {
      if (!tetrisTouch || e.pointerId !== tetrisTouch.id) return;
      if (activeGame !== "tetris" || tetrisOver) { clearTetrisTouch(e); return; }
      const delta = e.clientX - tetrisTouch.x;
      tetrisTouch.x = e.clientX;
      tetrisTouch.remainder += delta;
      const steps = Math.trunc(tetrisTouch.remainder / tetrisTouch.step);
      tetrisTouch.remainder -= steps * tetrisTouch.step;
      for (let i = 0; i < Math.min(TW, Math.abs(steps)); i++) tetrisMove(Math.sign(steps));
      e.preventDefault();
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      tetrisCanvas.addEventListener(event, clearTetrisTouch);
    }
    window.addEventListener("blur", () => clearTetrisTouch());
    function initTetris() {
 if(window.MandokiSaves?.begin('tetris')===false)return;
      cancelTetrisClear();
      clearTetrisTouch();
      clearInterval(tetrisTimer); tetrisBoard=Array.from({length:TH},()=>Array(TW).fill(0));
      tetrisScore=0;tetrisLines=0;tetrisFourLines=false;tetrisOver=false;tetrisPiece=null;
      document.getElementById("tetris-overlay").classList.remove("active");
      tetrisNewPiece();tetrisDraw();tetrisTimer=setInterval(tetrisTick,520);
    }


window.MandokiSaves?.register('tetris',{get:()=>!tetrisOver&&tetrisPiece&&!tetrisClearEffect?{board:tetrisBoard,piece:tetrisPiece,score:tetrisScore,lines:tetrisLines,four:tetrisFourLines}:null,restore:x=>{if(x.board.length!==20||x.board.some(r=>r.length!==10))throw Error('Érvénytelen tábla');clearInterval(tetrisTimer);cancelTetrisClear();tetrisBoard=x.board;tetrisPiece=x.piece;tetrisScore=x.score;tetrisLines=x.lines;tetrisFourLines=x.four;tetrisOver=false;tetrisDraw();tetrisTimer=setInterval(tetrisTick,520);}});
