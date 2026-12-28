/* V42 – standalone Arena host. The original game owns movement, rendering and menus. */
let arena1v1Frame=null,arena1v1Owner=null,arena1v1Initial=null,arena1v1Run=null;
let arena1v1SettingsQueue=Promise.resolve(), arena1v1Pending=null,arena1v1SaveTimer=null;
const arena1v1StoragePrefix='mandoki.1v1-arena.settings.v1.';
const arena1v1Identity=()=>window.MandokiSaveAPI?.identity()||null;
function arena1v1CanLoad(source){return !mobileGameBlocked('arena1v1')&&activeGame==='arena1v1'&&source===arena1v1Frame?.contentWindow&&arena1v1Owner===arena1v1Identity()&&window.MandokiGameSession?.canPlay();}
function arena1v1StorageKey(source){return arena1v1StoragePrefix+(arena1v1CanLoad(source)?arena1v1Owner||'guest':'inactive');}
function arena1v1InitialSettings(source){return arena1v1CanLoad(source)?arena1v1Initial:null;}
function arena1v1DisplayName(source){return arena1v1CanLoad(source)?window.MandokiGameNames.name('arena1v1','1v1 Aréna'):'1v1 Aréna';}
function arena1v1PauseState(source,paused){if(arena1v1CanLoad(source))window.MandokiSetGamePause?.('arena1v1',paused===true);}
function arena1v1Exit(source){if(arena1v1CanLoad(source))openMenu();}
function arena1v1Abandon(source){if(arena1v1CanLoad(source))arena1v1Run=null;}
function arena1v1RoundStart(source,mode,score){
 if(!arena1v1CanLoad(source))return;
 if(mode!=='bot'){arena1v1Run=null;return;}
 if(Array.isArray(score)&&score.length===2&&score[0]===0&&score[1]===0)arena1v1Run={owner:arena1v1Owner,done:false};
}
function arena1v1Result(source,blue,red){
 if(!arena1v1CanLoad(source)||!arena1v1Run||arena1v1Run.done||arena1v1Run.owner!==arena1v1Owner||![blue,red].every(n=>Number.isInteger(n)&&n>=0&&n<=3)||(blue===3)===(red===3))return;
 arena1v1Run.done=true;window.gameAccountResult?.('arena1v1',blue,blue===3,true);
}
function arena1v1FlushSettings(){
 clearTimeout(arena1v1SaveTimer);arena1v1SaveTimer=null;
 const p=arena1v1Pending;arena1v1Pending=null;if(!p)return arena1v1SettingsQueue;
 arena1v1SettingsQueue=arena1v1SettingsQueue.catch(()=>{}).then(async()=>{
  if(p.owner!==arena1v1Identity())return;
  try{await window.MandokiSaveAPI.rpc('arena1v1_settings_put_v42',{p_settings:p.settings});
   try{const key=arena1v1StoragePrefix+p.owner;if(localStorage.getItem(key)===JSON.stringify(p.settings))localStorage.removeItem(key+'.pending')}catch{}
  }catch(e){console.warn('1v1 Aréna: beállítások helyben mentve, szinkronizálás később.',e);}
 });return arena1v1SettingsQueue;
}
function arena1v1SettingsChanged(source,settings){
 if(!arena1v1CanLoad(source))return;
 let copy;try{copy=JSON.parse(JSON.stringify(settings));if(JSON.stringify(copy).length>4096)return}catch{return;}
 arena1v1Initial=copy;if(!arena1v1Owner)return;
 try{const key=arena1v1StoragePrefix+arena1v1Owner;localStorage.setItem(key,JSON.stringify(copy));localStorage.setItem(key+'.pending','1')}catch{}
 arena1v1Pending={owner:arena1v1Owner,settings:copy};clearTimeout(arena1v1SaveTimer);
 arena1v1SaveTimer=setTimeout(arena1v1FlushSettings,450);
}
async function prepareArena1v1(stillValid){
 if(mobileGameBlocked('arena1v1'))return false;
 const owner=arena1v1Identity(), key=arena1v1StoragePrefix+(owner||'guest');let local=null, pending=false;
 try{local=JSON.parse(localStorage.getItem(key));pending=localStorage.getItem(key+'.pending')==='1'}catch{}
 let data=local;
 if(owner){
  if(pending&&local){arena1v1Pending={owner,settings:local};void arena1v1FlushSettings();}
  else try{const cloud=await Promise.race([window.MandokiSaveAPI.rpc('arena1v1_settings_get_v42'),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),4000))]);if(cloud&&typeof cloud==='object')data=cloud;}catch(e){console.warn('1v1 Aréna: helyi beállítások használata.',e);}
 }
 if(mobileGameBlocked('arena1v1')||!stillValid()||owner!==arena1v1Identity())return false;
 if(data)try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 arena1v1Owner=owner;arena1v1Initial=data;return true;
}
function stopArena1v1(){
 void arena1v1FlushSettings();arena1v1Run=null;arena1v1CloseOnlineRoom();arena1v1Frame?.remove();arena1v1Frame=null;
}
function initArena1v1(){
 if(mobileGameBlocked('arena1v1'))return;
 stopArena1v1();const frame=document.createElement('iframe');frame.title=window.MandokiGameNames.name('arena1v1','1v1 Aréna');
 frame.allow="fullscreen 'none'";frame.src='/games/titles/arena1v1/index.html?v=70.2r2';
 arena1v1Frame=frame;document.getElementById('arena1v1-host').replaceChildren(frame);
}
function arena1v1New(){if(arena1v1Frame?.contentWindow?.arena1v1Home){arena1v1Frame.contentWindow.arena1v1Home();arena1v1Frame.contentWindow.focus();}else initArena1v1();}
window.addEventListener('mandoki-game-names',()=>{if(arena1v1Frame){const name=window.MandokiGameNames.name('arena1v1','1v1 Aréna');arena1v1Frame.title=name;try{arena1v1Frame.contentWindow.arena1v1ApplyName?.(name)}catch{}}});
window.addEventListener('mandoki-auth',()=>{if(activeGame==='arena1v1'&&arena1v1Owner!==arena1v1Identity())openMenu()});
window.addEventListener('pagehide',()=>{void arena1v1FlushSettings()});
window.addEventListener('online',()=>{const owner=arena1v1Identity();if(!owner)return;try{const k=arena1v1StoragePrefix+owner;if(localStorage.getItem(k+'.pending')==='1'){const settings=JSON.parse(localStorage.getItem(k));if(settings){arena1v1Pending={owner,settings};void arena1v1FlushSettings()}}}catch{}});

// V46: only the current authenticated Arena iframe may open/exchange a room.
// Leave remains possible after the game session expires, with the original room token.
let arena1v1LiveHandle=null;
function arena1v1CloseLive(){arena1v1LiveHandle?.close();arena1v1LiveHandle=null;}
let arena1v1OnlineRoom=null,arena1v1OnlineEpoch=0,arena1v1OnlineOpenQueue=Promise.resolve();
function arena1v1CloseOnlineRoom(){
 arena1v1CloseLive();
 ++arena1v1OnlineEpoch;const r=arena1v1OnlineRoom;arena1v1OnlineRoom=null;
 if(r&&r.owner===arena1v1Identity())void window.MandokiSaveAPI.rpc('arena_room_leave_v46',{p_token:r.token,p_room:r.id}).catch(()=>{});
}
async function arena1v1OnlineRPC(source,op,args={}){
 if(source!==arena1v1Frame?.contentWindow)throw Error('ARENA_ACCESS');
 if(op==='leave'){
  const r=arena1v1OnlineRoom;
  if(!r||r.id!==args.p_room)return false;
  arena1v1CloseLive();arena1v1OnlineRoom=null;
  return window.MandokiSaveAPI.rpc('arena_room_leave_v46',{p_token:r.token,p_room:r.id});
 }
 if(!arena1v1CanLoad(source)||!arena1v1Identity())throw Error('ARENA_SESSION');
 const token=window.MandokiGameSession.token(),owner=arena1v1Identity();
 if(!token)throw Error('ARENA_SESSION');
 if(op==='open'){
  const epoch=++arena1v1OnlineEpoch;
  const task=arena1v1OnlineOpenQueue.catch(()=>{}).then(async()=>{
   if(epoch!==arena1v1OnlineEpoch||!arena1v1CanLoad(source)||token!==window.MandokiGameSession.token())throw Error('ARENA_SESSION');
   const result=await window.MandokiSaveAPI.rpc('arena_room_open_v46',{p_token:token,p_id:args.p_id,p_code:args.p_code});
   if(epoch!==arena1v1OnlineEpoch||!arena1v1CanLoad(source)||token!==window.MandokiGameSession.token()){
    if(result?.id&&owner===arena1v1Identity())try{await window.MandokiSaveAPI.rpc('arena_room_leave_v46',{p_token:token,p_room:result.id});}catch{}
    throw Error('ARENA_SESSION');
   }
   arena1v1OnlineRoom={id:result.id,token,owner};return result;
  });
  arena1v1OnlineOpenQueue=task.catch(()=>{});return task;
 }
 if(op==='exchange'&&arena1v1OnlineRoom?.id===args.p_room&&arena1v1OnlineRoom.token===token){
  const {p_room,p_round,p_batch,p_ack,p_pose,p_events,p_ready}=args;
  return window.MandokiSaveAPI.rpc('arena_room_exchange_v46',{p_token:token,p_room,p_round,p_batch,p_ack,p_pose,p_events,p_ready});
 }
 throw Error('ARENA_ACCESS');
}
window.addEventListener('pagehide',arena1v1CloseOnlineRoom);

function arena1v1Live(source,room,onPose,onStatus){
 if(!arena1v1CanLoad(source)||arena1v1OnlineRoom?.id!==room||arena1v1OnlineRoom.token!==window.MandokiGameSession.token())return null;
 arena1v1CloseLive();
 const valid=()=>arena1v1CanLoad(source)&&arena1v1OnlineRoom?.id===room;
 const handle=window.MandokiArenaLive?.open(room,p=>{if(valid())onPose(p)},state=>{if(valid())onStatus(state)});
 if(!handle)return null;
 arena1v1LiveHandle=handle;
 return {send(p){return valid()&&arena1v1LiveHandle===handle&&handle.send(p)},close(){if(arena1v1LiveHandle===handle)arena1v1CloseLive();else handle.close();}};
}
