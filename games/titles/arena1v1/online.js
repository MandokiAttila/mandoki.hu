/* V46.2 – private Arena motion broadcast and ordered SQL events. One active RPC batch.
 * SQL assigns global event order and round/score. The client never grants XP for online matches. */
(function(global){
'use strict';
const errors={ARENA_SESSION:'A játékmenet lejárt. Nyisd meg újra az Arénát.',ARENA_CODE:'A szobakód 10 karakterből áll.',ARENA_NOT_FOUND:'A szoba nem található vagy lejárt.',ARENA_SELF:'Saját szobádba nem csatlakozhatsz második játékosként.',ARENA_FULL:'A szoba már megtelt vagy a mérkőzés elindult.',ARENA_ACCESS:'Ehhez a szobához nincs hozzáférésed.',ARENA_PAYLOAD:'Érvénytelen játékszinkron.'};
const message=e=>Object.entries(errors).find(([key])=>String(e?.message||e).includes(key))?.[1]||'A szerver nem válaszolt. Ellenőrizd az internetkapcsolatot.';
const fatal=e=>/ARENA_(SESSION|ACCESS|NOT_FOUND|PAYLOAD)/.test(String(e?.message||e));
class ArenaOnlineClient {
 constructor({rpc,snapshot,status,disconnect,pose,live,remotePose}){Object.assign(this,{rpc,snapshot,status,disconnect,pose,live,remotePose});this.version=0;this.room=null;this.timer=null;this.opening=false;this.queue=[];this.pending=null;this.ack=0;this.wantReady=false;this.lastReply=0;this.liveTimer=null;this.liveHandle=null;this.liveConnected=false;this.poseSeq=0;this.lastLive=0;this.rtt=0;this.inFlight=false;this.lastSend=0;this.retrying=false;}
 deadline(p,ms=6500){return new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(Error('timeout')),ms);Promise.resolve(p).then(v=>{clearTimeout(t);resolve(v)},e=>{clearTimeout(t);reject(e)});});}
 async open(code=null){
  if(this.room||this.opening)return false;
  if(code!==null&&!/^[0-9A-F]{10}$/.test(code)){this.status(errors.ARENA_CODE);return false;}
  const generation=++this.version;this.opening=true;this.status('Kapcsolódás…');
  const id=crypto.randomUUID();
  try{
   const request=this.rpc('open',{p_id:id,p_code:code});
   request.then(r=>{if(generation!==this.version&&r?.id)void this.rpc('leave',{p_room:r.id}).catch(()=>{});},()=>{});
   const r=await this.deadline(request,10000);
   if(generation!==this.version){if(r?.id)void this.rpc('leave',{p_room:r.id}).catch(()=>{});return false;}
   if(!r?.id||![0,1].includes(r.side))throw Error('ARENA_ACCESS');
   this.room=r;this.ack=0;this.queue=[];this.pending=null;this.wantReady=false;this.lastReply=Date.now();
   this.status('');this.snapshot(r,null);this.startLive(generation);this.schedule(0,generation);return true;
  }catch(e){if(generation===this.version){this.room=null;this.opening=false;++this.version;this.status(message(e));}return false;}
  finally{if(generation===this.version)this.opening=false;}
 }
 schedule(ms,generation=this.version){clearTimeout(this.timer);this.timer=setTimeout(()=>this.poll(generation),ms);}
 startLive(generation){
  if(!this.live||!this.room)return;
  const roomId=this.room.id;
  try{this.liveHandle=this.live(roomId,packet=>{
   const r=this.room;
   if(generation!==this.version||!r||r.status!=='playing'||packet?.round!==r.round||packet.side!==1-r.side||!Number.isSafeInteger(packet.pose?.seq)||packet.pose.seq<1)return;
   if(this.remotePose?.(packet.pose))this.lastLive=Date.now();
  },connected=>{if(generation===this.version)this.liveConnected=connected===true;});}catch{}
  const tick=()=>{
   if(generation!==this.version||!this.room)return;
   if(this.liveConnected&&this.room.status==='playing'){
    const pose=this.samplePose();
    if(pose)this.liveHandle?.send({round:this.room.round,side:this.room.side,pose});
   }
   this.liveTimer=setTimeout(tick,67);
  };
  tick();
 }
 samplePose(){const pose=this.pose();return pose?{...pose,seq:++this.poseSeq}:null;}
 liveFresh(){return this.liveConnected&&this.lastLive>0&&Date.now()-this.lastLive<400;}
 wake(){if(!this.inFlight&&!this.retrying&&this.room)this.schedule(Math.max(0,70-(Date.now()-this.lastSend)));}
 enqueue(event){
  if(this.room?.status!=='playing'||this.room.wait_ms>0&&Date.now()<this.goAt||this.queue.length>=96)return false;
  this.queue.push(event);this.wake();return true;
 }
 ready(){if(!this.room||!['waiting','round_over','finished'].includes(this.room.status))return;this.wantReady=true;this.wake();}
 async poll(generation){
  if(generation!==this.version||!this.room||this.inFlight)return;
  const before=this.room,started=Date.now();this.lastSend=started;this.inFlight=true;
  if(!this.pending){
   this.pending={p_room:before.id,p_round:before.round,p_batch:before.batch+1,p_ack:this.ack,p_pose:before.status==='playing'?this.samplePose():null,p_events:this.queue.splice(0,24),p_ready:this.wantReady};
  }
  const sent=this.pending;let result;
  try{result=await this.deadline(this.rpc('exchange',sent));}
  catch(e){
   if(generation!==this.version)return;
   this.inFlight=false;this.retrying=true;
   if(fatal(e)||Date.now()-this.lastReply>18000){this.fail(message(e));return;}
   this.status('Kapcsolat helyreállítása…');this.schedule(500,generation);return;
  }
  if(generation!==this.version||!this.room)return;
  if(!result||result.id!==before.id){this.fail('A szoba már nem elérhető.');return;}
  if(result.status==='closed'){this.fail(result.reason==='sync_limit'?'A szobában túl sok feldolgozatlan esemény gyűlt össze.':'A másik játékos kilépett vagy megszakadt a kapcsolata.');return;}
  this.inFlight=false;this.retrying=false;this.lastReply=Date.now();this.rtt=this.rtt?this.rtt*.75+(this.lastReply-started)*.25:this.lastReply-started;this.pending=null;this.room=result;
  if(result.round!==before.round){this.ack=0;this.queue=[];this.wantReady=false;this.lastLive=0;this.goAt=Date.now()+Number(result.wait_ms||0);}
  if(sent.p_ready&&result.round===before.round&&result.ready?.[result.side])this.wantReady=false;
  if(!['waiting','round_over','finished'].includes(result.status))this.wantReady=false;
  try{
   this.status('');this.snapshot(result,before);
   for(const e of result.events||[])this.ack=Math.max(this.ack,Number(e.id)||0);
  }catch(e){console.error('Arena online synchronization',e);this.fail('A játékszinkron megszakadt.');return;}
  // RTT naturally reduces the rate; lobby polling is deliberately slower.
  this.schedule(Math.max(15,(result.status==='playing'?(this.queue.length?70:this.liveFresh()?150:100):this.wantReady?100:500)-(Date.now()-started)),generation);
 }
 fail(text){this.stop();this.disconnect(text);}
 stop(){
  ++this.version;clearTimeout(this.timer);clearTimeout(this.liveTimer);this.timer=null;this.liveTimer=null;this.liveHandle?.close();this.liveHandle=null;this.liveConnected=false;this.lastLive=0;this.rtt=0;this.inFlight=false;this.retrying=false;this.opening=false;
  const room=this.room;this.room=null;this.queue=[];this.pending=null;this.ack=0;this.wantReady=false;
  if(room)void this.rpc('leave',{p_room:room.id}).catch(()=>{});
 }
}
global.ArenaOnlineClient=ArenaOnlineClient;
})(typeof window==='undefined'?globalThis:window);
