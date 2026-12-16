    // ---------------- 1. 2048 ----------------
    let g2048State = {
      grid: Array.from({ length: 4 }, () => Array(4).fill(0)),
      score: 0,
      best: Number(gameRecordGet("games_2048_best") || "0"),
      newSet: new Set(),
      mergedSet: new Set(),
      wonNotified: false,
      gameOver: false,
      overlayOpen: false
    };
    document.getElementById("g2048-best").textContent = g2048State.best;
    let g2048OverlayTimer = null;
    let g2048MotionTimer = null, g2048QueuedDir = null;

    function cancel2048Motion() {
      cancelAnimationFrame(g2048MotionTimer);
      g2048MotionTimer = null;
      g2048QueuedDir = null;
      const board = document.getElementById("board-2048");
      board.classList.remove("is-sliding");
      board.querySelector(".g2048-motion-layer")?.remove();
    }

    function hide2048Overlay() {
      if (g2048OverlayTimer) {
        clearTimeout(g2048OverlayTimer);
        g2048OverlayTimer = null;
      }
      g2048State.overlayOpen = false;
      document.getElementById("g2048-overlay").classList.remove("active");
    }

    function show2048Overlay(type) {
      const overlay = document.getElementById("g2048-overlay");
      const badge = document.getElementById("g2048-overlay-badge");
      const title = document.getElementById("g2048-overlay-title");
      const desc = document.getElementById("g2048-overlay-desc");
      const actions = document.getElementById("g2048-overlay-actions");

      g2048State.overlayOpen = true;
      actions.innerHTML = "";

      if (type === "win") {
        badge.className = "overlay-badge win";
        badge.innerHTML = '<i class="fa-solid fa-trophy"></i>';
        title.textContent = "Gratulálok, elérted a 2048-at!";
        desc.textContent = `Szép munka! Jelenlegi pontszámod: ${g2048State.score}. Folytathatod a játékot a még nagyobb számokért, vagy indíthatsz újat.`;

        const contBtn = document.createElement("button");
        contBtn.className = "btn btn-success";
        contBtn.innerHTML = '<i class="fa-solid fa-play"></i> Továbbjátszom';
        contBtn.onclick = hide2048Overlay;

        const restartBtn = document.createElement("button");
        restartBtn.className = "btn";
        restartBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Új játék';
        restartBtn.onclick = init2048;

        actions.appendChild(contBtn);
        actions.appendChild(restartBtn);
      } else {
        badge.className = "overlay-badge over";
        badge.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
        title.textContent = "Játék vége!";
        desc.textContent = `Betelt a tábla, már nincs több lehetséges lépés. Végső pontszám: ${g2048State.score}.`;

        const restartBtn = document.createElement("button");
        restartBtn.className = "btn btn-primary";
        restartBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Új játék indítása';
        restartBtn.onclick = init2048;

        actions.appendChild(restartBtn);
      }

      overlay.classList.add("active");
    }

    function has2048Moves() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = g2048State.grid[r][c];
          if (val === 0) return true;
          if (c < 3 && val === g2048State.grid[r][c + 1]) return true;
          if (r < 3 && val === g2048State.grid[r + 1][c]) return true;
        }
      }
      return false;
    }

    function get2048MaxTile() {
      let maxVal = 0;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (g2048State.grid[r][c] > maxVal) maxVal = g2048State.grid[r][c];
        }
      }
      return maxVal;
    }

    function init2048() {
 if(window.MandokiSaves?.begin('g2048')===false)return;
      g2048State.best=gameRecordGet("games_2048_best");
      cancel2048Motion();
      g2048State.grid = Array.from({ length: 4 }, () => Array(4).fill(0));
      g2048State.score = 0;
      g2048State.newSet.clear();
      g2048State.mergedSet.clear();
      g2048State.wonNotified = false;
      g2048State.gameOver = false;
      hide2048Overlay();
      addTile2048();
      addTile2048();
      render2048(false);
    }

    function addTile2048() {
      const empty = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (g2048State.grid[r][c] === 0) empty.push([r, c]);
        }
      }
      if (empty.length === 0) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      g2048State.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
      g2048State.newSet.add(`${r},${c}`);
    }

    // Egy mozdulat megtervezése: minden eredeti lap útja és az összevonások.
    function plan2048(dir, grid) {
      const next = Array.from({length:4},()=>Array(4).fill(0));
      const moves = [], merged = new Set();
      let gain = 0;
      for(let lane=0;lane<4;lane++) {
        const coords = Array.from({length:4},(_,i)=>
          dir==="left"?[lane,i]:dir==="right"?[lane,3-i]:dir==="up"?[i,lane]:[3-i,lane]);
        const occupied = coords.filter(([r,c])=>grid[r][c]);
        let dest = 0;
        for(let i=0;i<occupied.length;i++) {
          const from = occupied[i], value = grid[from[0]][from[1]], to = coords[dest++];
          const [r,c] = to;
          moves.push({from,to});
          if(i+1<occupied.length && grid[occupied[i+1][0]][occupied[i+1][1]]===value) {
            moves.push({from:occupied[++i],to});
            next[r][c]=value*2; gain+=value*2; merged.add(`${r},${c}`);
          } else next[r][c]=value;
        }
      }
      return {next,moves,merged,gain,changed:moves.some(m=>m.from[0]!==m.to[0]||m.from[1]!==m.to[1])};
    }

    function animate2048(moves, done) {
      const board=document.getElementById("board-2048");
      const cells=Array.from(board.children).filter(el=>el.classList.contains("cell-2048"));
      if(cells.length!==16 || !board.clientWidth){done();return;}
      const layer=document.createElement("div");
      layer.className="g2048-motion-layer";layer.setAttribute("aria-hidden","true");
      board.append(layer);
      const rect=layer.getBoundingClientRect(), sprites=[];
      for(const {from,to} of moves) {
        const src=cells[from[0]*4+from[1]], dest=cells[to[0]*4+to[1]];
        const original=src.firstElementChild;
        if(!original)continue;
        const r=src.getBoundingClientRect(), t=dest.getBoundingClientRect();
        const tile=original.cloneNode(true);
        tile.className="tile-2048";
        Object.assign(tile.style,{left:(r.left-rect.left)+"px",top:(r.top-rect.top)+"px",width:r.width+"px",height:r.height+"px",transform:"translate3d(0,0,0)"});
        layer.append(tile);
        sprites.push({tile,dx:t.left-r.left,dy:t.top-r.top});
      }
      if(!sprites.length){layer.remove();done();return;}
      board.classList.add("is-sliding");
      // Frame-based movement is independent of CSS animation preferences.
      const duration=matchMedia("(prefers-reduced-motion: reduce)").matches?150:230;
      let start=null;
      function frame(now){
        if(start===null)start=now;
        const t=Math.min(1,(now-start)/duration), q=1-Math.pow(1-t,2);
        for(const {tile,dx,dy} of sprites)tile.style.transform=`translate3d(${dx*q}px,${dy*q}px,0)`;
        if(t<1){g2048MotionTimer=requestAnimationFrame(frame);return;}
        g2048MotionTimer=null;layer.remove();board.classList.remove("is-sliding");done();
      }
      g2048MotionTimer=requestAnimationFrame(frame);
    }

    function move2048(dir) {
      if(activeGame!=="g2048" || g2048State.gameOver || g2048State.overlayOpen || g2048OverlayTimer!==null) return;
      if(!["left","right","up","down"].includes(dir))return;
      if(g2048MotionTimer!==null){g2048QueuedDir=dir;return;}
      const plan=plan2048(dir,g2048State.grid);
      if(!plan.changed)return;
      g2048State.grid=plan.next;g2048State.score+=plan.gain;
      g2048State.newSet.clear();g2048State.mergedSet=plan.merged;
      addTile2048();
      if(g2048State.score>g2048State.best){g2048State.best=g2048State.score;try{gameRecordSet("games_2048_best",String(g2048State.best));}catch{}}
      animate2048(plan.moves,()=>{
        if(activeGame!=="g2048")return;
        render2048(plan.gain>0);
        const won=get2048MaxTile()>=2048&&!g2048State.wonNotified;
        const over=!has2048Moves();
        if(won||over){
          if(won) gameAccountResult('games_2048_best',g2048State.score,true);
          else if(over) gameAccountResult('games_2048_best',g2048State.score,false,!g2048State.wonNotified);
          if(won)g2048State.wonNotified=true;
          g2048State.gameOver=over; if(over)window.MandokiSaves?.finish("g2048");
          g2048QueuedDir=null;
          g2048OverlayTimer=setTimeout(()=>{
            g2048OverlayTimer=null;
            if(activeGame==="g2048")show2048Overlay(over?"over":"win");
          },200);
          return;
        }
        const queued=g2048QueuedDir;g2048QueuedDir=null;
        if(queued)move2048(queued);
      });
    }

    const TILE_COLORS = {
      2: "#25314d",
      4: "#2d3f69",
      8: "#3b5998",
      16: "#4f46e5",
      32: "#7c3aed",
      64: "#9333ea",
      128: "#059669",
      256: "#0d9488",
      512: "#d97706",
      1024: "#ea580c",
      2048: "#dc2626"
    };

    function render2048(bumpScore) {
      document.getElementById("g2048-score").textContent = g2048State.score;
      document.getElementById("g2048-best").textContent = g2048State.best;
      document.getElementById("g2048-max").textContent = get2048MaxTile();

      if (bumpScore) {
        const pill = document.getElementById("g2048-score-pill");
        pill.classList.remove("bump");
        void pill.offsetWidth;
        pill.classList.add("bump");
      }

      const board = document.getElementById("board-2048");
      board.innerHTML = "";
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = g2048State.grid[r][c];
          const cell = document.createElement("div");
          cell.className = "cell-2048";

          if (val !== 0) {
            const tile = document.createElement("div");
            const classes = ["tile-2048"];
            const key = `${r},${c}`;
            if (g2048State.newSet.has(key)) classes.push("tile-new");
            if (g2048State.mergedSet.has(key)) classes.push("tile-merged");
            tile.className = classes.join(" ");
            tile.style.background = TILE_COLORS[val] || "#be123c";
            tile.style.fontSize = val >= 1000 ? "1.05rem" : val >= 100 ? "1.22rem" : "1.4rem";
            tile.textContent = val;
            cell.appendChild(tile);
          }

          board.appendChild(cell);
        }
      }
    }

    // Húzásos irányítás a 2048-hoz (mobilon és egérrel is).
    const board2048El = document.getElementById("board-2048");
    let board2048Pointer = null;
    board2048El.addEventListener("pointerdown", (e) => {
      if (e.isPrimary === false || e.button !== 0) return;
      board2048Pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (board2048El.setPointerCapture) board2048El.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    board2048El.addEventListener("pointerup", (e) => {
      if (!board2048Pointer || e.pointerId !== board2048Pointer.id) return;
      const dx = e.clientX - board2048Pointer.x;
      const dy = e.clientY - board2048Pointer.y;
      board2048Pointer = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
        if (Math.abs(dx) > Math.abs(dy)) move2048(dx > 0 ? "right" : "left");
        else move2048(dy > 0 ? "down" : "up");
      }
      e.preventDefault();
    });
    const cancel2048Pointer = () => { board2048Pointer = null; };
    board2048El.addEventListener("pointercancel", cancel2048Pointer);
    board2048El.addEventListener("lostpointercapture", cancel2048Pointer);


window.MandokiSaves?.register('g2048',{get:()=>!g2048State.gameOver?{grid:g2048State.grid,score:g2048State.score,wonNotified:g2048State.wonNotified}:null,restore:x=>{if(!Array.isArray(x.grid)||x.grid.length!==4||x.grid.some(r=>!Array.isArray(r)||r.length!==4))throw Error('Érvénytelen tábla');cancel2048Motion();Object.assign(g2048State,x,{gameOver:false,newSet:new Set(),mergedSet:new Set()});hide2048Overlay();render2048(false);}});
