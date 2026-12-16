    // ---------------- 2. KÍGYÓ (EGYSÉGES GAME OVER OVERLAY + SPACE ÚJRAINDÍTÁS) ----------------
    const snakeCanvas = document.getElementById("snake-canvas");
    const snakeCtx = snakeCanvas.getContext("2d");
    const GRID_SIZE = 20;
    const CELL = snakeCanvas.width / GRID_SIZE;

    // Mobilos húzás a Snake pályáján.
    let snakePointerStart = null;
    snakeCanvas.addEventListener("pointerdown", (e) => {
      if (e.isPrimary === false || e.button !== 0 || snakeOver) return;
      snakePointerStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (snakeCanvas.setPointerCapture) snakeCanvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    snakeCanvas.addEventListener("pointerup", (e) => {
      if (!snakePointerStart || e.pointerId !== snakePointerStart.id) return;
      const dx = e.clientX - snakePointerStart.x;
      const dy = e.clientY - snakePointerStart.y;
      snakePointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
        if (Math.abs(dx) > Math.abs(dy)) setSnakeDir(dx > 0 ? 1 : -1, 0);
        else setSnakeDir(0, dy > 0 ? 1 : -1);
      }
      e.preventDefault();
    });
    const cancelSnakePointer = () => { snakePointerStart = null; };
    snakeCanvas.addEventListener("pointercancel", cancelSnakePointer);
    snakeCanvas.addEventListener("lostpointercapture", cancelSnakePointer);

    let snakeTimer = null;
    let snake = [];
    let snakeDir = { x: 1, y: 0 };
    let dirQueue = [];
    let food = { x: 10, y: 10 };
    let snakeScore = 0;
    let snakeBest = Number(gameRecordGet("games_snake_best") || "0");
    let snakeOver = false;
    let snakeDelay = 130;
    document.getElementById("snake-best").textContent = snakeBest;

    function showSnakeOverlay(reasonText) {
      document.getElementById("snake-overlay-desc").textContent =
        `${reasonText} Végső pontszám: ${snakeScore}.`;
      document.getElementById("snake-overlay").classList.add("active");
    }

    function hideSnakeOverlay() {
      document.getElementById("snake-overlay").classList.remove("active");
    }

    function spawnFood() {
      const emptyCells = [];
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          if (!snake.some(segment => segment.x === x && segment.y === y)) {
            emptyCells.push({ x, y });
          }
        }
      }
      if (emptyCells.length === 0) return false;
      food = emptyCells[Math.floor(Math.random() * emptyCells.length)];
      return true;
    }

    function setSnakeDir(x, y) {
      const lastDir = dirQueue.length > 0 ? dirQueue[dirQueue.length - 1] : snakeDir;
      if (x === -lastDir.x && y === -lastDir.y) return;
      if (x === lastDir.x && y === lastDir.y) return;
      if (dirQueue.length < 2) {
        dirQueue.push({ x, y });
      }
    }

    function updateSnakeSpeedLabel() {
      const mult = (130 / snakeDelay).toFixed(1);
      document.getElementById("snake-speed").textContent = `${mult}x`;
    }

    function initSnake() {
 if(window.MandokiSaves?.begin('snake')===false)return;
      snakeBest=gameRecordGet("games_snake_best");document.getElementById("snake-best").textContent=snakeBest;
      if (snakeTimer) clearTimeout(snakeTimer);
      hideSnakeOverlay();
      snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
      snakeDir = { x: 1, y: 0 };
      dirQueue = [];
      snakeScore = 0;
      snakeOver = false;
      snakeDelay = 130;
      document.getElementById("snake-score").textContent = "0";
      updateSnakeSpeedLabel();
      spawnFood();
      drawSnake();
      snakeTimer = setTimeout(stepSnake, snakeDelay);
    }

    function stepSnake() {
      if (activeGame !== "snake" || snakeOver) return;
      if (dirQueue.length > 0) {
        snakeDir = dirQueue.shift();
      }
      const head = { x: snake[0].x + snakeDir.x, y: snake[0].y + snakeDir.y };

      const hitWall = head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE;
      const willEat = head.x === food.x && head.y === food.y;
      const bodyToCheck = willEat ? snake : snake.slice(0, -1);
      const hitSelf = bodyToCheck.some(s => s.x === head.x && s.y === head.y);

      if (hitWall || hitSelf) {
        snakeOver = true;
        if (snakeScore > snakeBest) {
          snakeBest = snakeScore;
          gameRecordSet("games_snake_best", String(snakeBest));
          document.getElementById("snake-best").textContent = snakeBest;
        }
        drawSnake();
        gameAccountResult("games_snake_best",snakeScore);
        showSnakeOverlay(hitWall ? "Nekimentél a falnak." : "Nekimentél a saját farkadnak.");
        return;
      }

      snake.unshift(head);
      if (willEat) {
        snakeScore += 10;
        document.getElementById("snake-score").textContent = snakeScore;
        const pill = document.getElementById("snake-score-pill");
        pill.classList.remove("bump");
        void pill.offsetWidth;
        pill.classList.add("bump");

        snakeDelay = Math.max(68, 130 - Math.floor(snakeScore / 20) * 4);
        updateSnakeSpeedLabel();
        if (!spawnFood()) {
          snakeOver = true;
          if (snakeScore > snakeBest) {
            snakeBest = snakeScore;
            gameRecordSet("games_snake_best", String(snakeBest));
            document.getElementById("snake-best").textContent = snakeBest;
          }
          drawSnake();
          gameAccountResult("games_snake_best",snakeScore,true);
          showSnakeOverlay("Gratulálok, kitöltötted a teljes pályát!");
          return;
        }
      } else {
        snake.pop();
      }
      drawSnake();
      snakeTimer = setTimeout(stepSnake, snakeDelay);
    }

    function drawSnake() {
      snakeCtx.clearRect(0, 0, snakeCanvas.width, snakeCanvas.height);

      // Finom háttérrács
      snakeCtx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      snakeCtx.lineWidth = 1;
      for (let i = 1; i < GRID_SIZE; i++) {
        snakeCtx.beginPath();
        snakeCtx.moveTo(i * CELL, 0);
        snakeCtx.lineTo(i * CELL, snakeCanvas.height);
        snakeCtx.stroke();

        snakeCtx.beginPath();
        snakeCtx.moveTo(0, i * CELL);
        snakeCtx.lineTo(snakeCanvas.width, i * CELL);
        snakeCtx.stroke();
      }

      // Kaja
      snakeCtx.fillStyle = "#ef4444";
      snakeCtx.beginPath();
      snakeCtx.arc((food.x + 0.5) * CELL, (food.y + 0.5) * CELL, CELL * 0.36, 0, Math.PI * 2);
      snakeCtx.fill();

      // Kígyó
      snake.forEach((seg, idx) => {
        snakeCtx.fillStyle = idx === 0 ? "#3b82f6" : "#60a5fa";
        snakeCtx.beginPath();
        snakeCtx.roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, 5);
        snakeCtx.fill();
      });
    }



window.MandokiSaves?.register('snake',{get:()=>!snakeOver&&snake.length?{snake,dir:snakeDir,food,score:snakeScore,delay:snakeDelay,queue:dirQueue}:null,restore:x=>{if(!x.snake.length||x.snake.length>400)throw Error('Érvénytelen kígyó');clearTimeout(snakeTimer);snake=x.snake;snakeDir=x.dir;food=x.food;snakeScore=x.score;snakeDelay=x.delay;dirQueue=x.queue||[];snakeOver=false;hideSnakeOverlay();document.getElementById('snake-score').textContent=snakeScore;updateSnakeSpeedLabel();drawSnake();snakeTimer=setTimeout(stepSnake,snakeDelay);}});
