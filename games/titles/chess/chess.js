function chooseChessMove(fen, level) {
  const pos = new Chess(fen);
  const values = {p:100,n:320,b:330,r:500,q:900,k:0};
  const moves = pos.rawMoves();
  const depthLimit = [1,1,2,3,5][level-1];
  const deadline = performance.now() + [100,150,350,650,1400][level-1];
  const timeout = {};
  function evaluate() {
    let score = 0;
    for (let rank=0; rank<8; rank++) for (let file=0; file<8; file++) {
      const piece = pos.rawBoard[rank*16+file];
      if (!piece) continue;
      const center = 7-Math.abs(3.5-rank)-Math.abs(3.5-file);
      const advance = piece.color==='w' ? 6-rank : rank-1;
      let bonus = 0;
      if (piece.type==='p') bonus = advance*5 + center*3;
      if ('nb'.includes(piece.type)) bonus = center*8;
      if (piece.type==='k' && (file===6 || file===2)) bonus = 18;
      score += (piece.color==='w'?1:-1)*(values[piece.type]+bonus);
    }
    return pos.turn()==='w' ? score : -score;
  }
  function priority(m) { return (m.promotion?800:0)+(m.captured?10*values[m.captured]-values[m.piece]:0); }
  function search(depth, alpha, beta, ply) {
    if (performance.now()>deadline) throw timeout;
    const legal = pos.rawMoves();
    if (!legal.length) return pos.in_check() ? -100000+ply : 0;
    if (!depth) return evaluate();
    legal.sort((a,b)=>priority(b)-priority(a));
    for (const move of legal) {
      pos.pushRaw(move);
      const score = -search(depth-1,-beta,-alpha,ply+1);
      pos.popRaw();
      if (score>=beta) return score;
      alpha=Math.max(alpha,score);
    }
    return alpha;
  }
  let best=moves[Math.floor(Math.random()*moves.length)];
  for(let depth=1;depth<=depthLimit;depth++){
    const scored=[];
    let alpha=-Infinity;
    try {
      for(const move of moves){
        pos.pushRaw(move);
        const score=-search(depth-1,-Infinity,level<=2?Infinity:-alpha,1);
        pos.popRaw();
        scored.push({move,score:score+(level<=2?Math.random()*(level===1?260:55):0)});
        alpha=Math.max(alpha,score);
      }
    } catch(error) { if(error===timeout) break; throw error; }
    scored.sort((a,b)=>b.score-a.score);
    best=scored[0].move;
    moves.splice(0,moves.length,...scored.map(entry=>entry.move));
  }
  return {from:pos.squareName(best.from),to:pos.squareName(best.to),promotion:best.promotion};
}
const chessGame = new Chess();
const chessBoard = document.getElementById('chess-board');
const chessLevel = document.getElementById('chess-level');
const promotionBox = document.getElementById('chess-promotion');
const pieceNames = {p:'gyalog',n:'huszár',b:'futó',r:'bástya',q:'vezér',k:'király'};
const chessArt = {"wP": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMCkiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTE3IDM3aDMwbC0zLTUtNS00LTMtOGE4IDggMCAxIDAtOCAwbC0zIDgtNSA0eiIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMzY0MTM4IiBzdHJva2Utd2lkdGg9IjIuMyIvPjwvZz48L3N2Zz4=", "wR": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgOWg4djZoNlY5aDh2Nmg2VjloOHYxNGwtNyA2IDIgMTcgNSA1djRIMTR2LTRsNS01IDItMTctNy02eiIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMzY0MTM4IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yMSAyN2gyMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNTI2MDU0IiBzdHJva2Utd2lkdGg9IjIuNCIvPjwvZz48L3N2Zz4=", "wN": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgNTR2LTVjMC05IDExLTE1IDE4LTIxbC0xMCAzLTctNCAxMS0xNCAzLTcgNCA1IDctNSAxIDhjOSA2IDEyIDE2IDExIDMwbC0xIDUgMyA1eiIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMzY0MTM4IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yNiAyMWwzLTEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzUyNjA1NCIgc3Ryb2tlLXdpZHRoPSIyLjQiLz48L2c+PC9zdmc+", "wB": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgNTR2LTRsOS01IDQtOWMtOS01LTEwLTEyLTUtMThMMzIgNmwxMCAxMmM1IDcgMyAxNC01IDE4bDQgOSA5IDV2NHoiIGZpbGw9IiNmZmZhZjAiIHN0cm9rZT0iIzM2NDEzOCIgc3Ryb2tlLXdpZHRoPSIyLjMiLz48cGF0aCBkPSJNMzMgMTVsLTYgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzUyNjA1NCIgc3Ryb2tlLXdpZHRoPSIyLjQiLz48L2c+PC9zdmc+", "wQ": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTMgMThsMTIgOCA3LTE3IDggMTcgMTItOC03IDIyLTQgNSA3IDZ2M0gxNnYtM2w3LTYtNC01eiIgZmlsbD0iI2ZmZmFmMCIgc3Ryb2tlPSIjMzY0MTM4IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yMSAzOWgyMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNTI2MDU0IiBzdHJva2Utd2lkdGg9IjIuNCIvPjwvZz48L3N2Zz4=", "wK": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMjkgNWg2djZoNnY1aC02djVjOC00IDE3LTEgMTYgNmwtNyAxMy00IDUgOCA2djNIMTZ2LTNsOC02LTQtNS03LTEzYy0xLTcgOC0xMCAxNi02di01aC02di01aDZ6IiBmaWxsPSIjZmZmYWYwIiBzdHJva2U9IiMzNjQxMzgiIHN0cm9rZS13aWR0aD0iMi4zIi8+PHBhdGggZD0iTTIyIDM5aDIwIiBmaWxsPSJub25lIiBzdHJva2U9IiM1MjYwNTQiIHN0cm9rZS13aWR0aD0iMi40Ii8+PC9nPjwvc3ZnPg==", "bP": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMCkiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTE3IDM3aDMwbC0zLTUtNS00LTMtOGE4IDggMCAxIDAtOCAwbC0zIDgtNSA0eiIgZmlsbD0iIzMwM2IzNyIgc3Ryb2tlPSIjMWUyODI0IiBzdHJva2Utd2lkdGg9IjIuMyIvPjwvZz48L3N2Zz4=", "bR": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgOWg4djZoNlY5aDh2Nmg2VjloOHYxNGwtNyA2IDIgMTcgNSA1djRIMTR2LTRsNS01IDItMTctNy02eiIgZmlsbD0iIzMwM2IzNyIgc3Ryb2tlPSIjMWUyODI0IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yMSAyN2gyMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYzRjZWM0IiBzdHJva2Utd2lkdGg9IjIuNCIvPjwvZz48L3N2Zz4=", "bN": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgNTR2LTVjMC05IDExLTE1IDE4LTIxbC0xMCAzLTctNCAxMS0xNCAzLTcgNCA1IDctNSAxIDhjOSA2IDEyIDE2IDExIDMwbC0xIDUgMyA1eiIgZmlsbD0iIzMwM2IzNyIgc3Ryb2tlPSIjMWUyODI0IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yNiAyMWwzLTEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2M0Y2VjNCIgc3Ryb2tlLXdpZHRoPSIyLjQiLz48L2c+PC9zdmc+", "bB": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTQgNTR2LTRsOS01IDQtOWMtOS01LTEwLTEyLTUtMThMMzIgNmwxMCAxMmM1IDcgMyAxNC01IDE4bDQgOSA5IDV2NHoiIGZpbGw9IiMzMDNiMzciIHN0cm9rZT0iIzFlMjgyNCIgc3Ryb2tlLXdpZHRoPSIyLjMiLz48cGF0aCBkPSJNMzMgMTVsLTYgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2M0Y2VjNCIgc3Ryb2tlLXdpZHRoPSIyLjQiLz48L2c+PC9zdmc+", "bQ": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMTMgMThsMTIgOCA3LTE3IDggMTcgMTItOC03IDIyLTQgNSA3IDZ2M0gxNnYtM2w3LTYtNC01eiIgZmlsbD0iIzMwM2IzNyIgc3Ryb2tlPSIjMWUyODI0IiBzdHJva2Utd2lkdGg9IjIuMyIvPjxwYXRoIGQ9Ik0yMSAzOWgyMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYzRjZWM0IiBzdHJva2Utd2lkdGg9IjIuNCIvPjwvZz48L3N2Zz4=", "bK": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PGcgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIj48cGF0aCBkPSJNMjkgNWg2djZoNnY1aC02djVjOC00IDE3LTEgMTYgNmwtNyAxMy00IDUgOCA2djNIMTZ2LTNsOC02LTQtNS03LTEzYy0xLTcgOC0xMCAxNi02di01aC02di01aDZ6IiBmaWxsPSIjMzAzYjM3IiBzdHJva2U9IiMxZTI4MjQiIHN0cm9rZS13aWR0aD0iMi4zIi8+PHBhdGggZD0iTTIyIDM5aDIwIiBmaWxsPSJub25lIiBzdHJva2U9IiNjNGNlYzQiIHN0cm9rZS13aWR0aD0iMi40Ii8+PC9nPjwvc3ZnPg=="};
let selectedSquare=null, destinations=[], lastMove=null, chessWorker=null;
function stopChessRobot(){
  if(chessWorker) chessWorker.terminate();
  chessWorker=null;
}
let chessMoving=false, playerColor=null, accountChessFinished=false, achievementBotLevel=0;
const sidePicker=document.getElementById('chess-choose');
const matchArea=document.getElementById('chess-match');
sidePicker.onclick=e=>{
  const side=e.target.dataset.side;
  if(!side || playerColor) return;
  beginChess(side==='random'?(Math.random()<0.5?'w':'b'):side);
  if(playerColor==='b') startChessRobot();
};
function beginChess(color){
  if(!chessOnline.state&&window.MandokiSaves?.begin("chess")===false)return false;
  achievementBotLevel=Number(chessLevel.value);
  playerColor=color;
  const black=playerColor==='b';
  for(const [selector,labels] of [['.chess-files',black?'hgfedcba':'abcdefgh'],['.chess-ranks',black?'12345678':'87654321']]){
    chessBoard.parentElement.querySelectorAll(selector+' span').forEach((el,i)=>el.textContent=labels[i]);
  }
  document.getElementById('chess-taken-player').classList.toggle('dark-captures',!black);
  document.getElementById('chess-taken-robot').classList.toggle('dark-captures',black);
  sidePicker.hidden=true; matchArea.hidden=false;
  document.getElementById('chess-restart').hidden=false;
  document.getElementById('chess-lobby').hidden=true;
  renderChess();
}
function resetChess(){
  chessReviewClose();
  accountChessFinished=false;
  chessOnlineStop();
  chessLobbyShow('mode');
  document.getElementById('chess-opponent-name').textContent=(window.MandokiGames?.botNames('chess',['Gép'])||['Gép'])[0];
  document.getElementById('chess-restart').textContent='Új parti';
  document.getElementById('chess-clock-opponent').hidden=true;
  document.getElementById('chess-clock-player').hidden=true;
  chessMoving=false;
  playerColor=null; sidePicker.hidden=true; matchArea.hidden=true;
  document.getElementById("chess-restart").hidden=true;
  for(const side of ["robot","player"]) document.getElementById("chess-taken-"+side).replaceChildren();
  stopChessRobot();
  chessGame.reset();
  selectedSquare=null; destinations=[]; lastMove=null;
  promotionBox.hidden=true;
  renderChess();
}
function renderChess(){
  chessReviewRefresh();
  const check=chessGame.in_check();
  const myTurn=chessGame.turn()===playerColor;
  const status=document.getElementById('chess-status');
  const outcome=chessOnline.state ? chessOnlineOutcome() : (chessGame.in_checkmate()?(myTurn?'Sakk-matt. A gép nyert.':'Sakk-matt. Nyertél!'):
    chessGame.in_stalemate()?'Patt. Döntetlen.':chessGame.in_draw()?'Döntetlen.':'');
  if(activeGame==='chess' && playerColor && outcome && !accountChessFinished){accountChessFinished=true;const win=outcome.includes('Nyertél!');gameAccountResult('chess',0,win,true,{bot_level:chessOnline.state?0:achievementBotLevel});}
  const panel=document.getElementById('chess-end');
  panel.hidden=!outcome;
  document.getElementById('chess-result').textContent=outcome;
  document.getElementById('chess-restart').hidden=!playerColor || !!outcome;
  status.hidden=!!outcome;
  status.textContent=outcome || (!promotionBox.hidden?'Válassz figurát a gyalog helyére.':myTurn?(check?'Sakk! Te következel.':playerColor==='w'?'Te következel világossal.':'Te következel sötéttel.'):(chessOnline.state?'Az ellenfél következik…':'A gép gondolkodik…'));
  chessBoard.replaceChildren();
  const squares=playerColor==='b'?[...chessGame.SQUARES].reverse():chessGame.SQUARES;
  for(const [i,square] of squares.entries()){
    const piece=chessGame.get(square);
    const btn=document.createElement('button');
    btn.type='button'; btn.dataset.square=square;
    btn.className='chess-cell '+((Math.floor(i/8)+i)%2?'olive':'cream');
    btn.classList.toggle('last',!!lastMove && [lastMove.from,lastMove.to].includes(square));
    btn.classList.toggle('picked',square===selectedSquare);
    btn.classList.toggle('target',destinations.some(m=>m.to===square));
    if(piece){
      const shape=document.createElement('img');
      shape.className='chess-piece '+piece.color;
      shape.src=chessArt[piece.color+piece.type.toUpperCase()];
      shape.alt=''; shape.draggable=false;
      btn.append(shape);
      if(check && piece.type==='k' && piece.color===chessGame.turn()) btn.classList.add('checked');
    }
    btn.setAttribute('aria-label',square+(piece?' '+(piece.color==='w'?'világos ':'sötét ')+pieceNames[piece.type]:' üres'));
    chessBoard.append(btn);
  }
}
async function playChessMove(move){
  if(chessOnline.state){await chessOnlineMove(move);return;}
  const cell=square=>chessBoard.querySelector('[data-square="'+square+'"]');
  const moved=chessGame.move(move);
  if(!moved) return;
  lastMove=moved;
  chessMoving=true;
  const motions=[[moved.from,moved.to]];
  const rank=moved.from[1];
  if(moved.flags.includes('k')) motions.push(['h'+rank,'f'+rank]);
  if(moved.flags.includes('q')) motions.push(['a'+rank,'d'+rank]);
  selectedSquare=null; destinations=[]; promotionBox.hidden=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame=chessBoard.getBoundingClientRect();
  const flights=motions.map(([from,to])=>{
    const piece=cell(from).querySelector('img');
    const start=piece.getBoundingClientRect();
    const end=cell(to).getBoundingClientRect();
    const left=(start.left-frame.left)/frame.width*100;
    const top=(start.top-frame.top)/frame.height*100;
    const destLeft=(end.left-frame.left+(end.width-start.width)/2)/frame.width*100;
    const destTop=(end.top-frame.top+(end.height-start.height)/2)/frame.height*100;
    // Keep the loaded piece on top of the board while crossing square boundaries.
    Object.assign(piece.style,{position:'absolute',zIndex:'3',width:start.width/frame.width*100+'%',
      height:start.height/frame.height*100+'%',left:left+'%',top:top+'%'});
    chessBoard.append(piece);
    const keyframes=[{left:left+'%',top:top+'%'},{left:destLeft+'%',top:destTop+'%'}];
    return piece.animate(keyframes,{duration:reduced?180:490,easing:'ease-in-out',fill:'forwards'}).finished.catch(()=>{});
  });
  await Promise.all(flights);
  if(lastMove!==moved || activeGame!=='chess') return;
  renderChess();
  if(moved.captured){
    const icon=document.createElement('img');
    const victim=moved.color==='w'?'b':'w';
    icon.src=chessArt[victim+moved.captured.toUpperCase()];
    icon.alt=(victim==='w'?'Világos ':'Sötét ')+pieceNames[moved.captured];
    document.getElementById('chess-taken-'+(moved.color===playerColor?'player':'robot')).append(icon);
  }
  chessMoving=false;
  if(chessGame.turn()!==playerColor && !chessGame.game_over()) startChessRobot();
}
function startChessRobot(){
  const code='importScripts('+JSON.stringify(new URL('/games/titles/chess/chess-rules.js?v=41',location.href).href)+');\n'+chooseChessMove.toString()+'\nonmessage=e=>postMessage(chooseChessMove(...e.data));';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  const fen=chessGame.fen(), level=Number(chessLevel.value);
  achievementBotLevel=Math.min(achievementBotLevel,level);
  const fallback=()=>{achievementBotLevel=Math.min(achievementBotLevel,2);playChessMove(chooseChessMove(fen,Math.min(level,2)));};
  try {
    const worker=new Worker(url);
    chessWorker=worker;
    worker.onmessage=e=>{if(worker===chessWorker){stopChessRobot();playChessMove(e.data);}};
    worker.onerror=()=>{if(worker===chessWorker){stopChessRobot();fallback();}};
    worker.postMessage([fen,level]);
  } catch {fallback();} finally {URL.revokeObjectURL(url);}
}
chessBoard.onclick=e=>{
  const square=e.target.closest('button')?.dataset.square;
  if(chessMoving || !square || chessGame.turn()!==playerColor || chessGame.game_over() || !promotionBox.hidden || (chessOnline.state&&chessOnline.state.phase!=='playing')) return;
  const move=destinations.find(m=>m.to===square);
  if(move?.promotion){
    promotionBox.dataset.to=square; promotionBox.hidden=false; renderChess(); return;
  }
  if(move){playChessMove(move);return;}
  selectedSquare=selectedSquare!==square && chessGame.get(square)?.color===playerColor?square:null;
  destinations=selectedSquare?chessGame.moves({square:selectedSquare,verbose:true}):[];
  renderChess();
};
promotionBox.onclick=e=>{
  if(e.target.dataset.piece) playChessMove({from:selectedSquare,to:promotionBox.dataset.to,promotion:e.target.dataset.piece});
};
chessLevel.oninput=()=>{
  const names=['Kezdő','Könnyű','Közepes','Nehéz','Haladó'];
  document.getElementById('chess-difficulty').textContent=chessLevel.value+' / 5 · '+names[chessLevel.value-1];
};
chessLevel.oninput();
// Online lobby: direct PeerJS connection, host-validated moves and host clock.
const chessOnline={epoch:0,token:null,state:null,preview:null,poll:0,clockTimer:0,busy:false,received:0,ply:-1,page:'mode'};
const chessEl=id=>document.getElementById(id);
const chessDuration=m=>m===0?'Végtelen idő':m+' perc játékosonként';
function chessLobbyShow(page){
  if(chessOnline.page==='preview'&&page==='join'&&!chessOnline.state){chessNetClose();chessOnline.preview=null;}
  chessOnline.page=page;
  chessEl('chess-lobby').hidden=false;
  for(const name of ['mode','choice','create','wait','join','preview'])chessEl(name==='mode'?'chess-mode':'chess-online-'+name).hidden=name!==page;
  chessEl('chess-ai-setting').hidden=true; sidePicker.hidden=true;
  chessEl('chess-online-error').textContent='';
}
let chessSelectedMode='ai';
function chessSelectMode(mode){
  if(mode!=='ai'&&mode!=='online')return;
  chessSelectedMode=mode;
  chessEl('chess-mode').querySelectorAll('[data-chess-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chessMode===mode)));
  chessEl('chess-mode-description').textContent=mode==='ai'?'Játssz a gép ellen, válassz az öt nehézségi fokozat és a két szín közül. Nem szükséges internetkapcsolat a partihoz.':'Játssz egy ismerősöddel privát szobakóddal. Válassz időkeretet, majd oszd meg a kódot. Internetkapcsolat szükséges; a szoba létrehozója maradjon az oldalon.';
}
chessEl('chess-mode').querySelectorAll('[data-chess-mode]').forEach(b=>b.addEventListener('click',()=>chessSelectMode(b.dataset.chessMode)));
function chessModeNext(){if(chessSelectedMode==='ai')chessModeAI();else chessLobbyShow('choice');}
function chessModeAI(){chessEl('chess-lobby').hidden=true;chessEl('chess-ai-setting').hidden=false;sidePicker.hidden=false;}
function chessConnectionProgress(message){const el=chessEl('chess-online-error');el.dataset.state='progress';el.textContent=message;}
function chessOnlineError(message){
  if(chessOnline.state?.phase==='finished')return;
  if(chessEl('chess-lobby').hidden) chessEl('chess-status').textContent=message;
  else {const el=chessEl('chess-online-error');el.dataset.state='error';el.textContent=message;}
}
// PeerJS transport. The room creator's browser owns the game and clocks.
const chessNet={peer:null,conn:null,room:null,pending:new Map(),serial:0,connections:new Set()};
let chessPeerLoad=null;
function chessNetFail(status,message){throw Object.assign(new Error(message),{status});}
const chessOther=c=>c==='w'?'b':'w';
const chessNetNow=()=>performance.now();
function chessRandom(n,alphabet){return Array.from(crypto.getRandomValues(new Uint32Array(n)),v=>alphabet[v%alphabet.length]).join('');}
const chessKey=()=>chessRandom(32,'0123456789abcdef');
const chessPeerId=code=>'mandoki-hu-chess-v1-'+code;
function chessLoadPeer(){
  if(window.Peer)return Promise.resolve(window.Peer);
  if(!chessPeerLoad)chessPeerLoad=(async()=>{
    const sources=['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
    for(const src of sources){
      try{return await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=src;script.async=true;
        let settled=false;const finish=(error)=>{if(settled)return;settled=true;clearTimeout(timer);script.onload=null;script.onerror=null;if(error){script.remove();reject(error);}else resolve(window.Peer);};
        const timer=setTimeout(()=>finish(new Error('Betöltési időtúllépés.')),8000);
        script.onload=()=>finish(window.Peer?null:new Error('A PeerJS nem töltődött be.'));
        script.onerror=()=>finish(new Error('A PeerJS nem érhető el.'));document.head.append(script);
      });}catch(e){if(window.Peer)return window.Peer;}
    }
    throw new Error('A PeerJS könyvtár nem tölthető be. Nyisd meg az éles weboldalt, és ellenőrizd az internetkapcsolatot.');
  })().catch(e=>{chessPeerLoad=null;throw e;});
  return chessPeerLoad;
}
function chessWaitOpen(obj,ms=20000){return new Promise((resolve,reject)=>{
  let done=false;const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(obj);};
  const timer=setTimeout(()=>finish(Object.assign(new Error('A kapcsolódás időtúllépés miatt sikertelen.'),{type:'connection-timeout'})),ms);
  obj.on('open',()=>finish());obj.on('error',e=>finish(e));obj.on('close',()=>finish(new Error('A kapcsolat bezárult.')));if(obj.open)finish();
});}
function chessSignalError(e){
  if(e?.type==='unavailable-id')return e;
  const framed=window.self!==window.top;
  const msg=framed?'A kapcsolati szerver nem válaszolt. Ez az előnézet korlátozása is lehet. Próbáld ki a feltöltött oldalt közvetlenül a mandoki.hu-n.':'A PeerJS kapcsolati szerver nem válaszolt. Ellenőrizd az internetkapcsolatot, majd próbáld újra. Ha nem sikerül, próbálj másik hálózatot vagy böngészőt.';
  return Object.assign(new Error(msg),{type:e?.type});
}
function chessRoomFinish(r,winner,reason){r.phase='finished';r.winner=winner;r.reason=reason;}
function chessRoomClock(r){if(r.phase!=='playing'||!r.minutes)return;const t=chessNetNow(),c=r.game.turn();r.remaining[c]=Math.max(0,r.remaining[c]-Math.max(0,t-r.tick));r.tick=t;if(!r.remaining[c])chessRoomFinish(r,chessOther(c),'timeout');}
function chessRoomState(r,role){chessRoomClock(r);return {code:r.code,minutes:r.minutes,phase:r.phase,color:role==='host'?r.hostColor:chessOther(r.hostColor),moves:r.moves.map(m=>({...m})),turn:r.game.turn(),remaining:{...r.remaining},winner:r.winner,reason:r.reason};}
function chessRoomAction(r,b,conn=null){
  if(!b||typeof b!=='object'||b.code!==r.code)chessNetFail(404,'A szoba nem található.');
  if(b.action==='preview'){if(!conn||r.phase!=='waiting')chessNetFail(409,'Ez a szoba már nem fogad játékost.');return {code:r.code,minutes:r.minutes};}
  if(b.action==='join'){
    if(!conn||r.phase!=='waiting'||b.minutes!==r.minutes)chessNetFail(409,'A szoba már nem elérhető.');
    r.guest=chessKey();r.guestConn=conn;r.phase='playing';r.tick=chessNetNow();return {token:r.guest,state:chessRoomState(r,'guest')};
  }
  const role=!conn&&b.token===r.host?'host':conn&&conn===r.guestConn&&b.token===r.guest?'guest':null;
  if(!role)chessNetFail(403,'Nem vagy tagja a szobának.');
  const color=role==='host'?r.hostColor:chessOther(r.hostColor);chessRoomClock(r);
  if(b.action==='status')return {state:chessRoomState(r,role)};
  if(b.action==='leave'){if(r.phase==='playing')chessRoomFinish(r,chessOther(color),b.reason==='disconnect'?'disconnect':'resign');return {ok:true};}
  if(b.action==='move'){
    if(r.phase!=='playing')return {state:chessRoomState(r,role)};
    if(r.game.turn()!==color||b.ply!==r.moves.length)chessNetFail(409,'Már nem ez a lépés következik.');
    if(typeof b.from!=='string'||typeof b.to!=='string'||!(/^[a-h][1-8]$/).test(b.from)||!(/^[a-h][1-8]$/).test(b.to)||(b.promotion!==undefined&&!['q','r','b','n'].includes(b.promotion)))chessNetFail(400,'Érvénytelen lépés.');
    const m=r.game.move({from:b.from,to:b.to,promotion:b.promotion});if(!m)chessNetFail(400,'Szabálytalan lépés.');
    r.moves.push({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});r.tick=chessNetNow();
    if(r.game.in_checkmate())chessRoomFinish(r,color,'mate');else if(r.game.in_draw())chessRoomFinish(r,null,r.game.in_stalemate()?'stalemate':'draw');
    return {state:chessRoomState(r,role)};
  }
  chessNetFail(400,'Ismeretlen művelet.');
}
function chessNetLost(){
  const st=chessOnline.state;if(st?.phase==='finished')return;
  if(st?.phase==='playing'){
    chessMoving=false;chessOnlineApply({...st,phase:'finished',winner:playerColor||st.color,reason:'disconnect'});
  }else if(!st&&chessOnline.page==='preview'){chessLobbyShow('join');chessOnlineError('A szoba kapcsolata megszakadt.');}
}
function chessNetClose(grace=0){
  const peer=chessNet.peer;chessNet.peer=null;chessNet.conn=null;chessNet.room=null;
  for(const p of chessNet.pending.values()){clearTimeout(p.timer);p.reject(new Error('A kapcsolat bezárult.'));}chessNet.pending.clear();chessNet.connections.clear();
  if(peer){const destroy=()=>{try{peer.destroy();}catch{}};if(grace)setTimeout(destroy,grace);else destroy();}
}
function chessHostConnection(conn,r){
  if(chessNet.room!==r||chessNet.connections.size>=8||r.phase!=='waiting'){conn.close();return;}
  chessNet.connections.add(conn);
  conn.on('data',msg=>{
    if(chessNet.room!==r||!msg||msg.v!==1||!Number.isSafeInteger(msg.id)||!msg.body)return;
    let answer;try{answer={v:1,id:msg.id,result:chessRoomAction(r,msg.body,conn)};}catch(e){answer={v:1,id:msg.id,error:e.message,status:e.status||500};}
    if(conn.open)try{conn.send(answer);}catch{}
    if(conn===r.guestConn&&chessOnline.token&&['join','move','leave'].includes(msg.body.action))chessOnlineApply(chessRoomState(r,'host'));
  });
  const closed=()=>{chessNet.connections.delete(conn);if(chessNet.room===r&&r.guestConn===conn&&r.phase==='playing'){chessRoomFinish(r,r.hostColor,'disconnect');chessOnlineApply(chessRoomState(r,'host'));}};
  conn.on('close',closed);conn.on('error',closed);
}
async function chessCreatePeer(code,epoch){
  if(typeof window.RTCPeerConnection==='undefined' && !window.Peer)throw new Error('Ebben a környezetben a WebRTC nem érhető el. Nyisd meg az oldalt közvetlenül egy modern böngészőben.');
  const Peer=await chessLoadPeer();if(epoch!==chessOnline.epoch)throw new Error('Megszakítva.');
  const options={host:'0.peerjs.com',port:443,path:'/',key:'peerjs',secure:true,debug:1};
  const retryable=new Set(['connection-timeout','network','server-error','socket-error','socket-closed','disconnected']);
  for(let attempt=0;attempt<2;attempt++){
    if(epoch!==chessOnline.epoch)throw new Error('Megszakítva.');
    if(attempt && typeof document!=='undefined')chessConnectionProgress('A kapcsolati szerver lassan válaszol – újrapróbálkozás…');
    const peer=code?new Peer(chessPeerId(code),options):new Peer(options);chessNet.peer=peer;
    try{await chessWaitOpen(peer,20000);}catch(e){
      if(chessNet.peer===peer)chessNetClose();
      if(epoch!==chessOnline.epoch)throw new Error('Megszakítva.');
      if(attempt===0&&retryable.has(e?.type))continue;
      if(e?.type==='unavailable-id')throw e;
      throw chessSignalError(e);
    }
    if(chessNet.peer!==peer||epoch!==chessOnline.epoch){peer.destroy();throw new Error('Megszakítva.');}
    peer.on('error',e=>{if(chessNet.peer!==peer)return;if(!chessNet.conn?.open&&!chessNet.room?.guestConn?.open)chessOnlineError('Kapcsolati hiba: '+(e.type||'ismeretlen'));});
    return peer;
  }
}
async function chessRequest(action,data={}){
  const epoch=chessOnline.epoch;
  if(action==='create'){
    chessNetClose();if(![0,1,3,5,10].includes(data.minutes))chessNetFail(400,'Érvénytelen időkeret.');
    let peer,code;
    for(let i=0;i<4;i++){code=chessRandom(6,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');try{peer=await chessCreatePeer(code,epoch);break;}catch(e){if(e.type!=='unavailable-id'||i===3)throw e;}}
    const r={code,minutes:data.minutes,host:chessKey(),hostColor:crypto.getRandomValues(new Uint8Array(1))[0]%2?'w':'b',guest:null,guestConn:null,phase:'waiting',game:new Chess(),moves:[],remaining:{w:data.minutes*60000,b:data.minutes*60000},tick:0,winner:null,reason:null};
    chessNet.room=r;peer.on('connection',conn=>chessHostConnection(conn,r));return {token:r.host,state:chessRoomState(r,'host')};
  }
  if(chessNet.room){const r=chessNet.room;return chessRoomAction(r,{action,...data});}
  if(action==='preview'){
    chessNetClose();const peer=await chessCreatePeer(null,epoch);const conn=peer.connect(chessPeerId(data.code),{reliable:true,serialization:'json'});chessNet.conn=conn;
    conn.on('data',msg=>{if(chessNet.conn!==conn||!msg||msg.v!==1)return;if(msg.event==='end'&&chessOnline.state?.phase==='playing'){chessOnlineApply(msg.state);return;}const p=chessNet.pending.get(msg.id);if(!p)return;chessNet.pending.delete(msg.id);clearTimeout(p.timer);msg.error?p.reject(Object.assign(new Error(msg.error),{status:msg.status})):p.resolve(msg.result);});
    conn.on('close',()=>{if(chessNet.conn===conn){chessNet.conn=null;for(const p of chessNet.pending.values()){clearTimeout(p.timer);p.reject(new Error('A kapcsolat megszakadt.'));}chessNet.pending.clear();chessNetLost();}});
    conn.on('error',()=>{if(chessNet.conn===conn){if(chessOnline.state?.phase==='playing')chessNetLost();else chessOnlineError('A közvetlen kapcsolat megszakadt.');}});
    let onPeerError;
    try{await Promise.race([chessWaitOpen(conn,20000),new Promise((_,reject)=>{onPeerError=e=>reject(e);peer.on('error',onPeerError);})]);}catch(e){if(chessNet.conn===conn)chessNetClose();throw new Error(e?.type==='peer-unavailable'?'A szobakód nem található. Ellenőrizd a kódot, és hogy a szoba létrehozója még az oldalon van-e.':'Nem jött létre a közvetlen kapcsolat. Ellenőrizd a szobakódot; ha helyes, próbáljatok másik hálózatot.');}finally{if(onPeerError&&typeof peer.off==='function')peer.off('error',onPeerError);}
    if(epoch!==chessOnline.epoch||chessNet.conn!==conn)throw new Error('Megszakítva.');
  }
  const conn=chessNet.conn;if(!conn?.open)chessNetFail(404,'A kapcsolat megszakadt.');
  return new Promise((resolve,reject)=>{const id=++chessNet.serial;const timer=setTimeout(()=>{chessNet.pending.delete(id);reject(new Error('A másik játékos nem válaszol.'));},8000);chessNet.pending.set(id,{resolve,reject,timer});try{conn.send({v:1,id,body:{action,...data}});}catch(e){clearTimeout(timer);chessNet.pending.delete(id);reject(e);}});
}
function chessNotifyDeparture(reason='resign'){
  const st=chessOnline.state,token=chessOnline.token;
  if(st?.phase!=='playing'||!token)return;
  if(chessNet.room){const r=chessNet.room;try{chessRoomAction(r,{action:'leave',code:st.code,token,reason});if(r.guestConn?.open)r.guestConn.send({v:1,event:'end',state:chessRoomState(r,'guest')});}catch{}}
  else if(chessNet.conn?.open)try{chessNet.conn.send({v:1,id:++chessNet.serial,body:{action:'leave',code:st.code,token,reason}});}catch{}
}
function chessRestartOrResign(){
  const st=chessOnline.state;
  if(st?.phase!=='playing'){if(window.MandokiSaves?.abandon('chess')===false)return;resetChess();return;}
  chessNotifyDeparture('resign');
  const end=chessNet.room?chessRoomState(chessNet.room,'host'):{...st,phase:'finished',winner:chessOther(playerColor),reason:'resign'};
  chessOnlineApply(end);
  chessNetClose(200);
}
// Do not treat switching tabs as leaving. Closing/reloading the page ends the match.
window.addEventListener('pagehide',()=>{
  if(chessOnline.state?.phase!=='playing')return;
  chessNotifyDeparture('disconnect');
  const st=chessOnline.state;
  chessOnlineApply(chessNet.room?chessRoomState(chessNet.room,'host'):{...st,phase:'finished',winner:chessOther(st.color),reason:'disconnect'});
  chessNetClose(200);
});
function chessOnlineStop(){
  const st=chessOnline.state;
  chessNotifyDeparture('resign');
  chessOnline.epoch++;clearTimeout(chessOnline.poll);clearInterval(chessOnline.clockTimer);
  chessNetClose(st?.phase==='playing'?200:0);chessEl('chess-lobby').querySelectorAll('button').forEach(b=>b.disabled=false);
  Object.assign(chessOnline,{token:null,state:null,preview:null,poll:0,clockTimer:0,busy:false,received:0,ply:-1});
}
function chessCancelConnect(){chessOnlineStop();chessLobbyShow('choice');}
async function chessLobbyAction(action,data,done){
  if(chessOnline.busy)return;const epoch=chessOnline.epoch;chessOnline.busy=true;
  chessEl('chess-lobby').querySelectorAll('button').forEach(b=>b.disabled=!b.matches('[data-chess-cancel]'));
  chessConnectionProgress(action==='create'?'Kapcsolódás a PeerJS szerverhez…':action==='preview'?'Szoba keresése és közvetlen kapcsolat létrehozása…':'Belépés a partiba…');
  try{const response=await chessRequest(action,data);if(epoch!==chessOnline.epoch)return;chessEl('chess-online-error').textContent='';done(response);}
  catch(e){if(epoch===chessOnline.epoch)chessOnlineError(e.message);}
  finally{if(epoch===chessOnline.epoch){chessOnline.busy=false;chessEl('chess-lobby').querySelectorAll('button').forEach(b=>b.disabled=false);}}
}
chessEl('chess-time-options').addEventListener('click',e=>{const b=e.target.closest('[data-minutes]');if(!b)return;chessLobbyAction('create',{minutes:Number(b.dataset.minutes)},r=>{chessOnline.token=r.token;chessOnline.state=r.state;chessLobbyShow('wait');chessEl('chess-room-code').textContent=r.state.code;chessEl('chess-room-settings').textContent=chessDuration(r.state.minutes);chessOnlineStartPolling();});});
function chessPreviewRoom(){const code=chessEl('chess-room-input').value.trim().toUpperCase();if(!/^[A-Z2-9]{6}$/.test(code)){chessOnlineError('Adj meg egy hatkarakteres szobakódot.');return;}chessLobbyAction('preview',{code},r=>{chessOnline.preview=r;chessLobbyShow('preview');chessEl('chess-preview-details').textContent='Szoba: '+r.code+' · '+chessDuration(r.minutes)+' · Véletlen színválasztás';});}
chessEl('chess-room-input').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();chessPreviewRoom();}});
function chessJoinRoom(){const p=chessOnline.preview;if(!p)return;chessLobbyAction('join',{code:p.code,minutes:p.minutes},r=>{chessOnline.token=r.token;chessOnlineApply(r.state);chessOnlineStartPolling();});}
async function chessCopyCode(){const code=chessOnline.state?.code;if(!code)return;try{await navigator.clipboard.writeText(code);chessOnlineError('Kód másolva!');}catch{chessOnlineError('A kód: '+code+' — jelöld ki és másold ki kézzel.');}}
function chessOnlineStartPolling(){clearTimeout(chessOnline.poll);clearInterval(chessOnline.clockTimer);if(chessOnline.state?.phase==='finished')return;chessOnline.clockTimer=setInterval(chessUpdateClocks,100);chessOnline.poll=setTimeout(chessPoll,250);}
async function chessPoll(){
  const epoch=chessOnline.epoch;if(!chessOnline.token||!chessOnline.state||chessOnline.state.phase==='finished')return;
  if(!chessOnline.busy){chessOnline.busy=true;try{const r=await chessRequest('status',{code:chessOnline.state.code,token:chessOnline.token});if(epoch===chessOnline.epoch)chessOnlineApply(r.state);}catch(e){if(epoch===chessOnline.epoch&&chessOnline.state?.phase!=='finished'){chessOnlineError(e.message);if(e.status===404||e.status===403){chessNetLost();if(chessOnline.state?.phase==='waiting'){resetChess();chessOnlineError(e.message);}return;}}}finally{if(epoch===chessOnline.epoch)chessOnline.busy=false;}}
  if(epoch===chessOnline.epoch&&chessOnline.token&&chessOnline.state?.phase!=='finished')chessOnline.poll=setTimeout(chessPoll,750);
}
function chessOnlineOutcome(){const st=chessOnline.state;if(st?.phase!=='finished')return '';if(st.reason==='disconnect')return st.winner===playerColor?'Az ellenfél kilépett vagy megszakadt a kapcsolata. Nyertél!':st.winner===null?'A kapcsolat megszakadt. A parti lezárult.':'A kapcsolat megszakadt. A parti véget ért.';if(st.reason==='resign')return st.winner===playerColor?'Az ellenfél feladta a partit. Nyertél!':'Feladtad a partit. Az ellenfél nyert.';const reason={mate:'Sakk-matt.',timeout:'Lejárt az idő.',resign:'A parti feladással ért véget.',stalemate:'Patt.',draw:'Döntetlen.'}[st.reason]||'';return reason+' '+(st.winner===null?'Döntetlen.':st.winner===playerColor?'Nyertél!':'Az ellenfél nyert.');}
function chessUpdateClocks(){const st=chessOnline.state;if(!st||st.phase==='waiting'||!playerColor)return;for(const [id,color] of [['chess-clock-player',playerColor],['chess-clock-opponent',playerColor==='w'?'b':'w']]){const el=chessEl(id);el.hidden=false;const running=st.phase==='playing'&&st.turn===color;let ms=st.remaining[color]-(running&&st.minutes?performance.now()-chessOnline.received:0);let sec=Math.max(0,Math.ceil(ms/1000));el.textContent=st.minutes?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'∞';el.classList.toggle('running',running);el.classList.toggle('low',!!st.minutes&&sec<=10);}}
function chessOnlineApply(st){
  const prev=chessOnline.state;
  // Late responses must never revive a finished match or reopen a lobby.
  if(prev?.phase==='finished')return;
  if(prev?.phase==='playing'&&st.phase==='waiting')return;
  chessOnline.state=st;chessOnline.received=performance.now();
  if(st.phase==='waiting')return;
  chessOnline.page='match';chessEl('chess-lobby').hidden=true;chessEl('chess-online-error').textContent='';
  chessEl('chess-ai-setting').hidden=true;sidePicker.hidden=true;matchArea.hidden=false;
  if(st.phase==='finished'){selectedSquare=null;destinations=[];promotionBox.hidden=true;}
  const starting=!playerColor;
  if(starting){chessEl('chess-restart').textContent='Feladás';chessEl('chess-opponent-name').textContent='Ellenfél';chessEl('chess-ai-setting').hidden=true;beginChess(st.color);}
  const changed=chessOnline.ply!==st.moves.length;
  if(changed){
    const before=chessOnline.ply;const latest=st.moves.at(-1);const old=latest&&chessBoard.querySelector('[data-square="'+latest.from+'"] img')?.getBoundingClientRect();
    chessGame.reset();lastMove=null;selectedSquare=null;destinations=[];promotionBox.hidden=true;
    for(const name of ['robot','player'])chessEl('chess-taken-'+name).replaceChildren();
    for(const move of st.moves){const m=chessGame.move(move);if(!m){chessOnlineError('A tábla szinkronizálása sikertelen.');return;}lastMove=m;if(m.captured){const img=document.createElement('img'),victim=m.color==='w'?'b':'w';img.src=chessArt[victim+m.captured.toUpperCase()];img.alt=pieceNames[m.captured];chessEl('chess-taken-'+(m.color===playerColor?'player':'robot')).append(img);}}
    chessOnline.ply=st.moves.length;renderChess();
    if(!starting&&old&&latest&&before+1===st.moves.length){const img=chessBoard.querySelector('[data-square="'+latest.to+'"] img');if(img?.animate){const r=img.getBoundingClientRect();img.animate([{transform:`translate(${old.left-r.left}px,${old.top-r.top}px)`},{transform:'translate(0,0)'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?80:220,easing:'ease-out'});}}
  }else if(starting||prev?.phase!==st.phase){renderChess();}
  else if(chessEl('chess-status').textContent.includes('kapcsolat')||chessEl('chess-status').textContent.includes('szerver'))renderChess();
  chessUpdateClocks();if(st.phase==='finished'){clearTimeout(chessOnline.poll);clearInterval(chessOnline.clockTimer);chessMoving=false;}
}
async function chessOnlineMove(move){
  const st=chessOnline.state;if(!st||st.phase!=='playing'||chessMoving||st.turn!==playerColor)return;
  // Wait for a current poll to finish, instead of dropping a fast click.
  const epoch=chessOnline.epoch;chessMoving=true;
  while(chessOnline.busy&&epoch===chessOnline.epoch)await new Promise(r=>setTimeout(r,25));
  if(epoch!==chessOnline.epoch||chessOnline.state?.phase!=='playing'){chessMoving=false;return;}
  chessOnline.busy=true;
  try{const r=await chessRequest('move',{code:st.code,token:chessOnline.token,ply:st.moves.length,from:move.from,to:move.to,...(move.promotion?{promotion:move.promotion}:{})});if(epoch===chessOnline.epoch)chessOnlineApply(r.state);}
  catch(e){if(epoch===chessOnline.epoch)chessOnlineError(e.message);}
  finally{if(epoch===chessOnline.epoch){chessMoving=false;chessOnline.busy=false;}}
}



// V26: independent read-only replay. Never sends moves, rewinds clocks, or writes records.
const chessReviewDialog=chessEl('chess-review');
let chessReviewMoves=[], chessReviewFrames=[], chessReviewPly=0;
function chessReviewClose(){if(chessReviewDialog.open)chessReviewDialog.close();}
function chessReviewRefresh(force=false){
  if(!force&&!chessReviewDialog.open)return;
  const moves=chessGame.history({verbose:true});
  if(!force&&moves.length===chessReviewMoves.length)return;
  const follow=force||chessReviewPly===chessReviewMoves.length;
  const position=new Chess();const frames=[position.fen()];
  for(const move of moves){if(!position.move({from:move.from,to:move.to,promotion:move.promotion}))return;frames.push(position.fen());}
  chessReviewMoves=moves;chessReviewFrames=frames;
  chessReviewPly=follow?moves.length:Math.min(chessReviewPly,moves.length);
  chessReviewRender();
}
function chessReviewRender(){
  const pos=new Chess(chessReviewFrames[chessReviewPly]);const move=chessReviewMoves[chessReviewPly-1];
  const board=chessEl('chess-review-board');board.replaceChildren();
  const black=playerColor==='b';
  const squares=black?[...pos.SQUARES].reverse():pos.SQUARES;
  for(const [i,square] of squares.entries()){
    const piece=pos.get(square);const cell=document.createElement('div');cell.dataset.square=square;
    cell.className='chess-cell '+((Math.floor(i/8)+i)%2?'olive':'cream');
    if(move?.from===square)cell.classList.add('review-from');if(move?.to===square)cell.classList.add('review-to');
    if(piece){const img=document.createElement('img');img.className='chess-piece';img.src=chessArt[piece.color+piece.type.toUpperCase()];img.alt=(piece.color==='w'?'Világos ':'Sötét ')+pieceNames[piece.type];img.draggable=false;cell.append(img);}
    board.append(cell);
  }
  for(const [id,labels] of [['chess-review-files',black?'hgfedcba':'abcdefgh'],['chess-review-ranks',black?'12345678':'87654321']]){
    chessEl(id).replaceChildren(...Array.from(labels,letter=>{const s=document.createElement('span');s.textContent=letter;return s;}));
  }
  const total=chessReviewMoves.length;
  chessEl('chess-review-info').textContent=chessReviewPly+' / '+total+' fél-lépés · '+(move?(move.color==='w'?'Világos':'Sötét')+': '+pieceNames[move.piece]+' '+move.from+' → '+move.to+(move.san?' ('+move.san+')':''):'Kezdőállás');
  const range=chessEl('chess-review-range');range.max=String(total);range.value=String(chessReviewPly);range.disabled=!total;
  for(const btn of chessReviewDialog.querySelectorAll('[data-review]'))btn.disabled=['first','prev'].includes(btn.dataset.review)?chessReviewPly===0:chessReviewPly===total;
}
function chessReviewOpen(){if(!playerColor||matchArea.hidden)return;chessReviewRefresh(true);if(!chessReviewDialog.open)chessReviewDialog.showModal();}
chessEl('chess-history-open').onclick=chessReviewOpen;
chessEl('chess-history-end').onclick=chessReviewOpen;
chessEl('chess-review-close').onclick=chessReviewClose;
chessEl('chess-review-range').oninput=e=>{chessReviewPly=Number(e.target.value);chessReviewRender();};
chessReviewDialog.addEventListener('click',e=>{const b=e.target.closest('[data-review]');if(!b)return;const n=chessReviewMoves.length;chessReviewPly=({first:0,prev:Math.max(0,chessReviewPly-1),next:Math.min(n,chessReviewPly+1),last:n})[b.dataset.review];chessReviewRender();});
chessReviewDialog.addEventListener('keydown',e=>{if(e.target.type==='range')return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();chessReviewPly=Math.min(chessReviewMoves.length,Math.max(0,chessReviewPly+(e.key==='ArrowLeft'?-1:1)));chessReviewRender();}});
new MutationObserver(()=>{if(!chessEl('game-chess').classList.contains('active'))chessReviewClose();}).observe(chessEl('game-chess'),{attributes:true,attributeFilter:['class']});

window.MandokiSaves?.register('chess',{get:()=>playerColor&&!chessOnline.state&&!accountChessFinished&&!chessGame.game_over()?{color:playerColor,level:achievementBotLevel,moves:chessGame.history({verbose:true}).map(m=>({from:m.from,to:m.to,promotion:m.promotion})),score:chessGame.history().length}:null,restore:x=>{if(!['w','b'].includes(x.color)||!Array.isArray(x.moves))throw Error('Érvénytelen sakkmentés');resetChess();chessLevel.value=String(x.level);chessGame.reset();for(const m of x.moves){lastMove=chessGame.move(m);if(!lastMove)throw Error('Érvénytelen lépés');}beginChess(x.color);achievementBotLevel=x.level;for(const m of chessGame.history({verbose:true})){if(m.captured){const img=document.createElement('img'),victim=m.color==='w'?'b':'w';img.src=chessArt[victim+m.captured.toUpperCase()];img.alt=pieceNames[m.captured];document.getElementById('chess-taken-'+(m.color===playerColor?'player':'robot')).append(img);}}renderChess();if(chessGame.turn()!==playerColor&&!chessGame.game_over())startChessRobot();}});

window.MandokiChessOnlineActive=()=>!!chessOnline.state;
