
const blastBoard = document.getElementById('blast-board');
const blastTray = document.getElementById('blast-tray');
const blastStatus = document.getElementById('blast-status');
const blastColors = ['#3689ed','#f5b82e','#ad60e8','#f18335','#e54b52','#38b95e','#22b8be'];
const blastShapes = [
  ['1'],['11'],['1','1'],['111'],['1','1','1'],['1111'],['1','1','1','1'],['11111'],['1','1','1','1','1'],
  ['11','11'],['111','111'],['11','11','11'],['111','111','111'],
  ['10','11'],['01','11'],['11','10'],['11','01'],['100','100','111'],['001','001','111'],['111','100','100'],['111','001','001'],
  ['111','010'],['010','111'],['10','11','10'],['01','11','01'],['011','110'],['110','011'],['10','11','01'],['01','11','10']
];
let blastGrid=[],blastPieces=[],blastScore=0,blastBest=0,blastSelected=-1,blastFinished=false,blastDrag=null;
try {blastBest=Math.max(0,Number(gameRecordGet('games_blast_best'))||0);} catch {}
const blastCells=Array.from({length:64},(_,i)=>{
  const b=document.createElement('button');b.type='button';b.className='blast-cell';b.dataset.cell=i;b.setAttribute('aria-label',`${Math.floor(i/8)+1}. sor, ${i%8+1}. oszlop`);blastBoard.append(b);return b;
});
function blastNewPiece(){
  const shape=blastShapes[Math.floor(Math.random()*blastShapes.length)];
  return {w:shape[0].length,h:shape.length,cells:shape.flatMap((row,y)=>[...row].flatMap((v,x)=>v==='1'?[[x,y]]:[])),color:blastColors[Math.floor(Math.random()*blastColors.length)]};
}
function blastRefill(){blastPieces=Array.from({length:3},blastNewPiece);}
function blastCanPlace(p,x,y){return !!p && p.cells.every(([dx,dy])=>x+dx>=0&&x+dx<8&&y+dy>=0&&y+dy<8&&!blastGrid[(y+dy)*8+x+dx]);}
function blastHasMove(){return blastPieces.some(p=>p&&Array.from({length:64},(_,i)=>i).some(i=>blastCanPlace(p,i%8,Math.floor(i/8))));}
function blastClearPreview(){for(const cell of blastCells){cell.classList.remove('blast-preview','blast-invalid');cell.style.removeProperty('--preview-color');}}
function blastPreview(p,x,y){
  blastClearPreview();if(!p)return;
  const valid=blastCanPlace(p,x,y);
  for(const [dx,dy] of p.cells){let a=x+dx,b=y+dy;if(a<0||a>=8||b<0||b>=8)continue;const cell=blastCells[b*8+a];cell.classList.add(valid?'blast-preview':'blast-invalid');cell.style.setProperty('--preview-color',p.color);}
}
function blastPaint(){
  blastCells.forEach((cell,i)=>{
    cell.className='blast-cell';
    cell.style.removeProperty('--block-color');
    cell.style.removeProperty('--preview-color');
    if(blastGrid[i]){
      cell.classList.add('blast-color');
      cell.style.setProperty('--block-color',blastGrid[i]);
    }
  });
  document.getElementById('blast-score').textContent=blastScore;
  if(blastScore>blastBest){blastBest=blastScore;try{gameRecordSet('games_blast_best',String(blastBest));}catch{}}
  document.getElementById('blast-best').textContent=blastBest;
}
let blastEffectsCanvas=null, blastEffectsFrame=0, blastParticles=[];
function blastResetEffects(){
  if(blastEffectsFrame) cancelAnimationFrame(blastEffectsFrame);
  blastEffectsFrame=0; blastParticles=[];
  if(blastEffectsCanvas) blastEffectsCanvas.remove();
  blastEffectsCanvas=null;
}
function blastDrawEffects(now){
  blastEffectsFrame=0;
  const canvas=blastEffectsCanvas;
  if(!canvas || activeGame!=='blast') {blastResetEffects();return;}
  const ctx=canvas.getContext('2d');
  if(!ctx){blastResetEffects();return;}
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h){blastResetEffects();return;}
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  ctx.setTransform(pw/w,0,0,ph/h,0,0);
  ctx.clearRect(0,0,w,h);
  blastParticles=blastParticles.filter(p=>now-p.start<p.duration);
  for(const p of blastParticles){
    const t=Math.max(0,(now-p.start)/p.duration);
    const elapsed=t*p.duration/1000;
    const x=p.x+(p.reduced?0:p.vx*elapsed);
    const y=p.y+(p.reduced?0:p.vy*elapsed+p.gravity*elapsed*elapsed/2);
    const size=p.size*(p.reduced?1:1-.38*t);
    ctx.save();ctx.translate(x,y);ctx.rotate(p.reduced?0:p.spin*elapsed);
    ctx.globalAlpha=Math.max(0,1-Math.pow(t,1.8));
    ctx.fillStyle=p.color;ctx.fillRect(-size/2,-size/2,size,size);
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(-size/2,-size/2,size,Math.max(1,size*.18));
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-size/2,size*.32,size,size*.18);
    ctx.restore();
  }
  if(blastParticles.length) blastEffectsFrame=requestAnimationFrame(blastDrawEffects);
  else blastResetEffects();
}
function blastBurst(cleared){
  if(!cleared.size)return;
  const stage=blastBoard.closest('.blast-stage'), origin=stage.getBoundingClientRect();
  if(!origin.width||!origin.height)return;
  const reduced=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!blastEffectsCanvas){
    blastEffectsCanvas=document.createElement('canvas');
    blastEffectsCanvas.className='blast-burst-layer';blastEffectsCanvas.setAttribute('aria-hidden','true');
    stage.append(blastEffectsCanvas);
  }
  const rand=(a,b)=>a+Math.random()*(b-a),start=performance.now();
  for(const i of cleared){
    const r=blastCells[i].getBoundingClientRect(),unit=Math.min(r.width,r.height);
    if(!unit)continue;
    for(let n=0;n<4;n++){
      const dx=n%2?1:-1,dy=n<2?-1:1;
      blastParticles.push({x:r.left-origin.left+r.width/2+dx*unit*.25,
        y:r.top-origin.top+r.height/2+dy*unit*.25,size:unit*.46,
        color:blastGrid[i],vx:dx*unit*rand(1.7,3.8),vy:-unit*rand(2,4.7)+(dy>0?unit:0),
        gravity:unit*rand(18,24),spin:dx*rand(3,8),duration:reduced?260:rand(570,740),start,reduced});
    }
  }
  if(!blastEffectsFrame) blastEffectsFrame=requestAnimationFrame(blastDrawEffects);
}
function blastPieceGrid(p){
  const node=document.createElement('span');node.className='blast-piece-grid';node.style.setProperty('--pw',p.w);node.style.setProperty('--ph',p.h);
  for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){const c=document.createElement('span');if(p.cells.some(([a,b])=>a===x&&b===y)){c.className='blast-color';c.style.setProperty('--block-color',p.color);}node.append(c);}return node;
}
function blastRenderTray(){
  blastTray.replaceChildren();blastPieces.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='blast-piece';b.dataset.piece=i;b.disabled=!p||blastFinished;b.setAttribute('aria-label',p?`${i+1}. alakzat, ${p.cells.length} kocka`:'Felhasznált alakzat');b.setAttribute('aria-pressed',String(i===blastSelected));if(p)b.append(blastPieceGrid(p));blastTray.append(b);});
}
function blastSelect(i){if(blastFinished)return;blastSelected=blastSelected===i?-1:i;for(const b of blastTray.children)b.setAttribute('aria-pressed',String(Number(b.dataset.piece)===blastSelected));blastClearPreview();}
function blastPlace(i,x,y){
  const p=blastPieces[i];if(blastFinished||!blastCanPlace(p,x,y))return false;
  for(const [dx,dy] of p.cells)blastGrid[(y+dy)*8+x+dx]=p.color;
  blastScore+=p.cells.length;
  const clear=new Set();
  let lines=0;
  for(let a=0;a<8;a++){
    const row=Array.from({length:8},(_,b)=>a*8+b);
    const col=Array.from({length:8},(_,b)=>b*8+a);
    for(const line of [row,col]) if(line.every(k=>blastGrid[k])){ lines++; line.forEach(k=>clear.add(k)); }
  }
  blastPieces[i]=null;blastSelected=-1;
  blastStatus.textContent=lines?`${lines} sor vagy oszlop törölve! +${lines*10} bónuszpont`:'Helyezd el a következő alakzatot!';
  if(lines){
    blastBurst(clear);
    clear.forEach(k=>blastGrid[k]=null);
    blastScore+=lines*10;
  }
  if(blastPieces.every(p=>!p))blastRefill();
  blastFinished=!blastHasMove();
  blastPaint();blastRenderTray();
  if(blastFinished){gameAccountResult("games_blast_best",blastScore);document.getElementById('blast-result').textContent=`Nincs több lehetséges lépés. Pontszámod: ${blastScore}.`;document.getElementById('blast-over').classList.add('active');blastStatus.textContent='Nincs több lehetséges lépés.';}
  return true;
}
function blastCancelDrag(){if(blastDrag){blastDrag.ghost?.remove();blastDrag=null;}blastClearPreview();}
function initBlast(){
 if(window.MandokiSaves?.begin('blast')===false)return;blastBest=gameRecordGet("games_blast_best");blastCancelDrag();blastResetEffects();blastGrid=Array(64).fill(null);blastScore=0;blastSelected=-1;blastFinished=false;blastRefill();document.getElementById('blast-over').classList.remove('active');blastStatus.textContent='Helyezd el a három alakzatot!';blastPaint();blastRenderTray();}
function blastDragPosition(e,d){
  const first=blastCells[0].getBoundingClientRect(), second=blastCells[1].getBoundingClientRect();
  const below=blastCells[8].getBoundingClientRect(),step=second.left-first.left,stepY=below.top-first.top;
  const width=(d.p.w-1)*step+first.width,height=(d.p.h-1)*stepY+first.height;
  // Lift the whole piece above the fingertip, with room to see its lowest row.
  // On short screens keep the bottom row reachable without dragging off-screen.
  const desiredGap=Math.max(42,Math.min(60,first.height*1.25));
  const viewportBottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:window.innerHeight;
  const bottomRoom=viewportBottom-blastCells[56].getBoundingClientRect().bottom;
  const reachableGap=Math.max(8,bottomRoom+stepY*.4-8);
  const gap=d.touch?Math.min(desiredGap,reachableGap):0;
  const left=e.clientX-width/2,top=d.touch?e.clientY-height-gap:e.clientY-height/2;
  const x=Math.round((left-first.left)/step),y=Math.round((top-first.top)/stepY);
  if(!d.ghost){d.ghost=blastPieceGrid(d.p);d.ghost.classList.add('blast-ghost');(document.fullscreenElement||document.webkitFullscreenElement||document.body).append(d.ghost);}
  d.ghost.style.left=left+'px';d.ghost.style.top=top+'px';d.ghost.style.setProperty('--mini',first.width+'px');d.ghost.style.gap=Math.max(0,step-first.width)+'px';
  blastPreview(d.p,x,y);return {x,y};
}
const blastView=document.getElementById('game-blast');
blastView.addEventListener('selectstart',e=>e.preventDefault());
blastView.addEventListener('dragstart',e=>e.preventDefault());
blastView.addEventListener('contextmenu',e=>{if(matchMedia('(pointer:coarse)').matches||e.pointerType==='touch')e.preventDefault();});
blastView.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){
    const selection=window.getSelection();
    if(selection&&!selection.isCollapsed)selection.removeAllRanges();
  }
},true);
blastTray.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.blast-piece');if(!b||b.disabled||!e.isPrimary||e.button!==0)return;
  e.preventDefault();const i=Number(b.dataset.piece);blastCancelDrag();blastDrag={i,p:blastPieces[i],id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',moved:false,ghost:null};b.setPointerCapture(e.pointerId);
});
blastTray.addEventListener('pointermove',e=>{const d=blastDrag;if(!d||e.pointerId!==d.id)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;d.moved=true;blastDragPosition(e,d);});
blastTray.addEventListener('pointerup',e=>{
  const d=blastDrag;if(!d||e.pointerId!==d.id)return;
  const pos=d.moved?blastDragPosition(e,d):null;blastCancelDrag();if(pos){if(!blastPlace(d.i,pos.x,pos.y)){blastSelected=-1;blastSelect(d.i);}}else blastSelect(d.i);
});
blastTray.addEventListener('pointercancel',blastCancelDrag);
blastTray.addEventListener('lostpointercapture',e=>{if(blastDrag&&e.pointerId===blastDrag.id)blastCancelDrag();});
blastTray.addEventListener('click',e=>{if(e.detail!==0)return;const b=e.target.closest('.blast-piece');if(b&&!b.disabled)blastSelect(Number(b.dataset.piece));});
blastBoard.addEventListener('pointermove',e=>{if(blastDrag||blastSelected<0)return;const c=e.target.closest('.blast-cell');if(c){const i=Number(c.dataset.cell);blastPreview(blastPieces[blastSelected],i%8,Math.floor(i/8));}});
blastBoard.addEventListener('pointerleave',blastClearPreview);
blastBoard.addEventListener('click',e=>{const c=e.target.closest('.blast-cell');if(!c||blastSelected<0)return;const i=Number(c.dataset.cell);blastPlace(blastSelected,i%8,Math.floor(i/8));});

window.MandokiSaves?.register('blast',{get:()=>!blastFinished?{grid:blastGrid,pieces:blastPieces,score:blastScore}:null,restore:x=>{if(x.grid.length!==64||!Array.isArray(x.pieces))throw Error('Érvénytelen mentés');blastCancelDrag();blastResetEffects();blastGrid=x.grid;blastPieces=x.pieces;blastScore=x.score;blastSelected=-1;blastFinished=false;blastPaint();blastRenderTray();}});
