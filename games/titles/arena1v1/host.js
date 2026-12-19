/* V42 – standalone Arena host. The original game owns movement, rendering and menus. */
let arena1v1Frame=null,arena1v1Owner=null,arena1v1Initial=null,arena1v1Run=null;
let arena1v1SettingsQueue=Promise.resolve(), arena1v1Pending=null,arena1v1SaveTimer=null;
const arena1v1StoragePrefix='mandoki.1v1-arena.settings.v1.';
const arena1v1Identity=()=>window.MandokiSaveAPI?.identity()||null;
function arena1v1CanLoad(source){return activeGame==='arena1v1'&&source===arena1v1Frame?.contentWindow&&arena1v1Owner===arena1v1Identity()&&window.MandokiGameSession?.canPlay();}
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
 const owner=arena1v1Identity(), key=arena1v1StoragePrefix+(owner||'guest');let local=null, pending=false;
 try{local=JSON.parse(localStorage.getItem(key));pending=localStorage.getItem(key+'.pending')==='1'}catch{}
 let data=local;
 if(owner){
  if(pending&&local){arena1v1Pending={owner,settings:local};void arena1v1FlushSettings();}
  else try{const cloud=await Promise.race([window.MandokiSaveAPI.rpc('arena1v1_settings_get_v42'),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),4000))]);if(cloud&&typeof cloud==='object')data=cloud;}catch(e){console.warn('1v1 Aréna: helyi beállítások használata.',e);}
 }
 if(!stillValid()||owner!==arena1v1Identity())return false;
 if(data)try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 arena1v1Owner=owner;arena1v1Initial=data;return true;
}
function stopArena1v1(){
 void arena1v1FlushSettings();arena1v1Run=null;arena1v1Frame?.remove();arena1v1Frame=null;
}
function initArena1v1(){
 stopArena1v1();const frame=document.createElement('iframe');frame.title=window.MandokiGameNames.name('arena1v1','1v1 Aréna');
 frame.allow='fullscreen';frame.allowFullscreen=true;frame.src='/games/titles/arena1v1/index.html?v=44';
 arena1v1Frame=frame;document.getElementById('arena1v1-host').replaceChildren(frame);
}
function arena1v1New(){if(arena1v1Frame?.contentWindow?.arena1v1Home){arena1v1Frame.contentWindow.arena1v1Home();arena1v1Frame.contentWindow.focus();}else initArena1v1();}
window.addEventListener('mandoki-game-names',()=>{if(arena1v1Frame){const name=window.MandokiGameNames.name('arena1v1','1v1 Aréna');arena1v1Frame.title=name;try{arena1v1Frame.contentWindow.arena1v1ApplyName?.(name)}catch{}}});
window.addEventListener('mandoki-auth',()=>{if(activeGame==='arena1v1'&&arena1v1Owner!==arena1v1Identity())openMenu()});
window.addEventListener('pagehide',()=>{void arena1v1FlushSettings()});
window.addEventListener('online',()=>{const owner=arena1v1Identity();if(!owner)return;try{const k=arena1v1StoragePrefix+owner;if(localStorage.getItem(k+'.pending')==='1'){const settings=JSON.parse(localStorage.getItem(k));if(settings){arena1v1Pending={owner,settings};void arena1v1FlushSettings()}}}catch{}});
