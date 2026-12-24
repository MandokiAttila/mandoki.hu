/* V65 profile media: only user-supplied, privately stored files. */
(() => {
'use strict';
const $=id=>document.getElementById(id), make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const BUCKET='mandoki-profile-media-v65',MAX_BYTES=20*1024*1024;
const pathPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(mp4|webm|mp3|ogg|wav|m4a)$/;
const direct=p=>{if(typeof p!=='string')return '';try{const u=new URL(p);return u.protocol==='https:'&&!u.username&&!u.password&&p.length<=500?u.href:'';}catch{return '';}};
const videoPath=p=>typeof p==='string'&&pathPattern.test(p)&&/\.(mp4|webm)$/.test(p)?p:direct(p);
const audioPath=p=>typeof p==='string'&&pathPattern.test(p)&&/\.(mp3|ogg|wav|m4a)$/.test(p)?p:direct(p);
const pick=(v,a,d)=>a.includes(v)?v:d,number=(v,d,max)=>Number.isFinite(Number(v))&&v!==null?Math.min(max,Math.max(0,Math.round(Number(v)))):d;
function normalize(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 return {desktop:videoPath(raw.desktop),mobile:videoPath(raw.mobile),dim:number(raw.dim,45,90),blur:number(raw.blur,0,12),
 tracks:(Array.isArray(raw.tracks)?raw.tracks:[]).filter(t=>audioPath(t?.path)).slice(0,1).map(t=>({path:t.path,title:String(t.title||'Zeneszám').trim().slice(0,80)||'Zeneszám'})),
 volume:number(raw.volume,40,100),loop:raw.loop!==false,entry:true,entryText:'Kattints a megtekintéshez',
 particles:pick(raw.particles,['none','stars','snow','bubbles'],'none'),avatarMotion:pick(raw.avatarMotion,['none','float','pulse','spin'],'none'),
 titleMotion:pick(raw.titleMotion,['none','glow','fade'],'none'),cursor:pick(raw.cursor,['default','crosshair','star','heart'],'default'),gradientMotion:raw.gradientMotion===true};
}
const fonts=[['sans','Rendszer / Modern'],['serif','Georgia / Elegáns'],['mono','Monospace'],['inter','Inter'],['montserrat','Montserrat'],['poppins','Poppins'],['nunito','Nunito'],['space','Space Grotesk'],['raleway','Raleway'],['oswald','Oswald'],['playfair','Playfair Display'],['lora','Lora'],['caveat','Caveat'],['dmmono','DM Mono'],['barlow','Barlow Condensed']];
const controls={dim:'media-dim',blur:'media-blur',volume:'media-volume',loop:'media-loop',entry:'media-entry',entryText:'media-entry-text',particles:'media-particles',avatarMotion:'media-avatar-motion',titleMotion:'media-title-motion',cursor:'media-cursor',gradientMotion:'media-gradient-motion'};
let state=normalize(),api,uploading=false,uploadSlot='',libraryEpoch=0,folderCache=null;
const names=new Map(),sessionUrls=new Map(),mounts=new Map();
const kindOf=p=>videoPath(p)?'video':audioPath(p)?'audio':'';
function fileName(p){return names.get(p)||state.tracks.find(t=>t.path===p)?.title||(videoPath(p)?'Videó':'Hangfájl')+' · '+p.split('/').pop().slice(0,8);}
function callout(msg,error=false){const n=$('media-upload-note65');n.textContent=msg;n.classList.toggle('error',error);}
function storage(){const db=api?.db();if(!db?.storage)throw Error('A médiafájlok tárolása nem elérhető.');return db.storage.from(BUCKET);}
async function folder(){const uid=api.user()?.id;if(!uid)throw Error('login');if(folderCache?.uid===uid)return folderCache.folder;const r=await api.db().rpc('mandoki_media_folder_v65');if(r.error||!/^([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.test(r.data)||api.user()?.id!==uid)throw Error('folder');folderCache={uid,folder:r.data};return r.data;}
function ownPath(p){return typeof p==='string'&&pathPattern.test(p)&&!!folderCache&&folderCache.uid===api.user()?.id&&p.startsWith(folderCache.folder+'/');}
function activePaths(){return [state.desktop,state.mobile,...state.tracks.map(t=>t.path)].filter(Boolean);}
function button(text,fn,cls='quiet'){const b=make('button',cls,text);b.type='button';b.onclick=fn;return b;}
function updateFields(){for(const k of ['desktop','mobile','track']){const n=$('direct-'+k);if(n)n.value=k==='track'?(direct(state.tracks[0]?.path)||''):(direct(state[k])||'');}
 for(const [k,id] of Object.entries(controls)){const n=$(id);if(!n)continue;if(n.type==='checkbox')n.checked=state[k];else n.value=state[k];}
 updateLabels();renderTracks();
}
function updateLabels(){
 $('dim-read65').textContent=state.dim+'%';$('blur-read65').textContent=state.blur+' px';$('volume-read65').textContent=state.volume+'%';
 $('media-desktop-name').textContent=state.desktop?fileName(state.desktop):'Nincs videó';
 $('media-mobile-name').textContent=state.mobile?fileName(state.mobile):'Az asztali háttér használata';
 for(const b of document.querySelectorAll('[data-remove-media]'))b.disabled=!state[b.dataset.removeMedia]||uploading;
 for(const b of document.querySelectorAll('[data-upload-media]'))b.disabled=uploading;
}
function renderTracks(){
 const list=$('track-list65');list.replaceChildren();
 if(!state.tracks.length)list.append(make('p','media-hint65','Még nincs zeneszám hozzáadva.'));
 state.tracks.forEach((t,index)=>{
  const row=make('div','track-edit65'),input=make('input');input.value=t.title;input.maxLength=80;input.setAttribute('aria-label','Zeneszám címe '+(index+1));input.oninput=()=>{t.title=input.value.trim().slice(0,80)||'Zeneszám';};
  const move=d=>{const to=index+d;if(to<0||to>=state.tracks.length)return;[state.tracks[index],state.tracks[to]]=[state.tracks[to],state.tracks[index]];renderTracks();api.mark();};
  const up=button('↑',()=>move(-1)),down=button('↓',()=>move(1)),remove=button('×',()=>{state.tracks.splice(index,1);updateFields();api.mark();});up.disabled=index===0;down.disabled=index===state.tracks.length-1;up.setAttribute('aria-label','Zeneszám feljebb');down.setAttribute('aria-label','Zeneszám lejjebb');remove.setAttribute('aria-label','Zeneszám eltávolítása');
  row.append(input,remove);list.append(row);
 });
}
function load(p){state=normalize(p?.media);updateFields();callout('');}
function serialize(){return normalize(state);}
function setSlot(slot,p,title){
 if(!ownPath(p))return false;
 if(slot==='track'){if(!audioPath(p))return false;state.tracks=[];state.tracks.push({path:p,title:String(title||fileName(p)).slice(0,80)||'Zeneszám'});}
 else if(['desktop','mobile'].includes(slot)&&videoPath(p))state[slot]=p;
 else return false;
 updateFields();api.mark();return true;
}
const mime={mp4:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',m4a:'audio/mp4'};
async function upload(file,slot){
 if(uploading||!file)return;
 if(api.demo()||!api.user()){callout('Feltöltéshez jelentkezz be. A többi beállítást kipróbálhatod fiók nélkül.',true);return;}
 const ext=file.name.split('.').pop().toLowerCase(),valid=slot==='track'?['mp3','ogg','wav','m4a']:['mp4','webm'];
 if(!valid.includes(ext)||file.size<=0||file.size>MAX_BYTES){callout('Nem támogatott fájl vagy túl nagy méret (max. 20 MB).',true);return;}
 
 const uid=api.user().id;
 uploading=true;updateLabels();callout('Feltöltés folyamatban…');
 try{
  const namespace=await folder();if(api.user()?.id!==uid)return;const p=namespace+'/'+crypto.randomUUID()+'.'+ext;
  const result=await storage().upload(p,file,{contentType:mime[ext],upsert:false,cacheControl:'60'});
  if(result.error)throw result.error;
  if(api.user()?.id!==uid)return;
  names.set(p,file.name);setSlot(slot,p,file.name.replace(/\.[^.]+$/,'').slice(0,80));callout('Feltöltve. Mentsd a piszkozatot a megőrzéshez.');
 }catch(e){if(api.user()?.id===uid)callout('Nem sikerült feltölteni. Ellenőrizd a tárhelyet, a 12 fájlos keretet és a V65 SQL-t.',true);}
 finally{uploading=false;updateLabels();}
}
async function library(){
 if(api.demo()||!api.user()){callout('A feltöltött fájlokhoz jelentkezz be.',true);return;}
 const dialog=$('media-library-dialog65'),list=$('media-library-list65'),note=$('media-library-note65'),uid=api.user().id,seq=++libraryEpoch;
 if(!dialog.open)dialog.showModal();list.replaceChildren(make('p','','Betöltés…'));note.textContent='';
 try{
  const namespace=await folder();if(api.user()?.id!==uid)return;const r=await storage().list(namespace,{limit:100,sortBy:{column:'created_at',order:'desc'}});if(r.error)throw r.error;
  if(seq!==libraryEpoch||api.user()?.id!==uid)return;list.replaceChildren();
  const files=(r.data||[]).filter(x=>kindOf(namespace+'/'+x.name));
  if(!files.length){list.append(make('p','media-hint65','Nincs feltöltött fájl.'));return;}
  for(const f of files){const p=namespace+'/'+f.name,row=make('div','library-file65'),info=make('div','library-info65');
   info.append(make('strong','',fileName(p)),make('small','media-hint65',((Number(f.metadata?.size)||0)/1048576).toFixed(1)+' MB · '+f.name.split('.').pop().toUpperCase()));row.append(info);
   const actions=make('div','media-buttons65');
   if(videoPath(p)){actions.append(button('Asztalra',()=>{setSlot('desktop',p);dialog.close();}),button('Mobilra',()=>{setSlot('mobile',p);dialog.close();}));}
   else{const add=button('Zenéhez',()=>{if(setSlot('track',p))dialog.close();});add.disabled=false;actions.append(add);}
   const del=button('Törlés',async()=>{if(activePaths().includes(p))return;if(!confirm('Végleg törlöd ezt a feltöltött fájlt?'))return;del.disabled=true;try{const r=await storage().remove([p]);if(r.error||!r.data?.length)throw Error('referenced');sessionUrls.delete(p);await library();}catch{note.textContent='A fájl nem törölhető: lehet, hogy még mentett piszkozat vagy nyilvános oldal használja. Előbb távolítsd el és mentsd vagy publikáld újra.';del.disabled=false;}},'quiet danger');
   del.disabled=activePaths().includes(p);actions.append(del);row.append(actions);list.append(row);
  }
 }catch{if(seq===libraryEpoch){list.replaceChildren();note.textContent='A fájllista nem tölthető be. Ellenőrizd a V65 migrációt.';}}
}
async function signed(path){
 if(direct(path))return direct(path);
 if(!pathPattern.test(path))return '';
 const cache=sessionUrls.get(path);if(cache&&cache.expires>Date.now()+30000)return cache.url;
 const r=await storage().createSignedUrl(path,600);if(r.error||!r.data?.signedUrl)throw Error('media_unavailable');
 const url=new URL(r.data.signedUrl);if(url.protocol!=='https:'&&url.origin!==location.origin)throw Error('media_unavailable');
 sessionUrls.set(path,{url:url.href,expires:Date.now()+570000});return url.href;
}
const motion=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 700px)');
function clean(m){
 m.dead=true;m.video?.pause();m.audio?.pause();if(m.video){m.video.removeAttribute('src');m.video.load();}if(m.audio){m.audio.removeAttribute('src');m.audio.load();}
 m.layer?.remove();m.particleHost?.querySelector(':scope > .particles65')?.remove();m.player?.remove();m.entry?.remove();m.holder.classList.remove('has-preview-video65','has-media-preview65');if(!m.preview)document.body.classList.remove('has-public-video65','has-player65','motion-gradient65');mounts.delete(m.holder);
}
function view(id){if(id!=='public-view')delete document.body.dataset.profileCursor;for(const m of [...mounts.values()])if(m.preview?id!=='workspace':id!=='public-view')clean(m);}
function applyEffects(card,m){if(!card)return;card.dataset.avatarMotion=m.avatarMotion;card.dataset.titleMotion=m.titleMotion;card.dataset.profileCursor=m.cursor;}
function setParticles(layer,kind){const old=layer.querySelector(':scope > .particles65');if(old?.dataset.kind===kind)return;old?.remove();if(kind==='none')return;const particles=make('div','particles65');particles.dataset.kind=kind;for(let i=0;i<20;i++){const dot=make('i');dot.style.setProperty('--x',(i*43%100)+'%');dot.style.setProperty('--y',(i*29%100)+'%');dot.style.setProperty('--delay',-(i%12)+'s');dot.style.setProperty('--dur',(8+i%7)+'s');particles.append(dot);}layer.append(particles);}
function render(holder,p,preview){
 const cfg=normalize(p?.media),card=holder.querySelector(':scope > .profile-card');applyEffects(card,cfg);if(!preview)document.body.dataset.profileCursor=cfg.cursor;
 const isMobile=preview?!!holder.closest('#preview-frame.mobile'):mobile.matches;
 const video=isMobile?(cfg.mobile||cfg.desktop):(cfg.desktop||cfg.mobile);
 const cfgKey=JSON.stringify({tracks:cfg.tracks.map(t=>t.path),preview}),key=JSON.stringify({cfgKey,video});
 const prior=mounts.get(holder);
 if(prior?.key===key){prior.lastProfile=p;prior.layer.dataset.pattern=p.pattern||'none';prior.layer.style.setProperty('--video-dim65',cfg.dim/100);prior.layer.style.setProperty('--video-blur65',cfg.blur+'px');prior.layer.classList.toggle('gradient-motion65',cfg.gradientMotion);prior.layer.style.backgroundImage=cfg.gradientMotion?(card?.style.getPropertyValue('--p-render-gradient')||'none'):preview?(card?.style.getPropertyValue('--p-render-pattern')||'none')+','+(card?.style.getPropertyValue('--p-render-gradient')||'none'):'none';setParticles(prior.particleHost||prior.layer,cfg.particles);if(prior.audio){prior.audio.loop=cfg.loop;if(preview)prior.audio.volume=cfg.volume/100;}return;}
 if(prior&&!preview&&prior.cfgKey===cfgKey&&prior.video&&video){prior.key=key;prior.lastProfile=p;prior.switchVideo(video);return;}
 if(prior)clean(prior);
 if(!preview&&!video&&!cfg.tracks.length&&cfg.particles==='none'&&!cfg.gradientMotion)return;
 const m={holder,preview,key,cfgKey,cfg,lastProfile:p,dead:false,video:null,audio:null,layer:null,player:null,entry:null};mounts.set(holder,m);
 const layer=make('div','profile-media-layer65 '+(preview?'media-preview65':'media-public65'));layer.setAttribute('aria-hidden','true');layer.style.setProperty('--video-dim65',cfg.dim/100);layer.style.setProperty('--video-blur65',cfg.blur+'px');m.layer=layer;const gradient=card?.style.getPropertyValue('--p-render-gradient')||'none',pattern=card?.style.getPropertyValue('--p-render-pattern')||'none';if(cfg.gradientMotion)layer.style.backgroundImage=gradient;else if(preview){layer.style.backgroundImage=pattern+','+gradient;layer.dataset.pattern=p.pattern||'none';}
 if(cfg.gradientMotion)layer.classList.add('gradient-motion65');
 const particleHost=preview?holder:document.body;m.particleHost=particleHost;setParticles(particleHost,cfg.particles);m.particles=particleHost.querySelector(':scope > .particles65');
 if(preview){holder.classList.add('has-media-preview65');holder.prepend(layer);}else document.body.prepend(layer);
 const updateVideoFlag=on=>{if(m.dead)return;(preview?holder:document.body).classList.toggle(preview?'has-preview-video65':'has-public-video65',on);layer.classList.toggle('video-ready65',on);};
 let player=null;
 function ensurePlayer(){if(player)return player;player=make('div','media-player65 '+(preview?'player-preview65':'player-public65'));player.setAttribute('aria-label','Média vezérlése');m.player=player;if(preview)holder.append(player);else{document.body.append(player);document.body.classList.add('has-player65');}return player;}
 if(video){
  const v=make('video','background-video65');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.autoplay=preview;v.setAttribute('muted','');v.setAttribute('playsinline','');v.disablePictureInPicture=true;layer.prepend(v);m.video=v;
  let videoToken=0;
  const shouldPlay=()=>!m.dead&&(preview||m.entered===true);
  function startVideo(){if(!shouldPlay()||!v.getAttribute('src'))return;v.muted=true;v.loop=true;v.play().catch(e=>{if(!m.dead&&e.name!=='AbortError')console.warn('Háttérvideó:',e.name);});}
  m.startVideo=startVideo;
  v.addEventListener('loadeddata',()=>{updateVideoFlag(true);startVideo();});
  v.addEventListener('canplay',()=>{if(v.paused)startVideo();});
  v.addEventListener('ended',()=>{if(shouldPlay()){v.currentTime=0;startVideo();}});
  v.addEventListener('error',()=>{updateVideoFlag(false);console.warn('Háttérvideó nem elérhető',v.error?.code);});
  m.switchVideo=path=>{const seq=++videoToken;v.pause();updateVideoFlag(false);signed(path).then(url=>{if(!m.dead&&seq===videoToken){v.src=url;v.load();startVideo();}}).catch(()=>{if(!m.dead&&seq===videoToken)updateVideoFlag(false);});};m.switchVideo(video);
 }
 if(cfg.tracks.length){
  const audio=make('audio');audio.preload='metadata';audio.volume=cfg.volume/100;audio.loop=cfg.loop;m.audio=audio;let index=0,token=0,ready=false,wantPlay=false;
  const panel=make('div','audio-controls65'),caption=make('div','audio-caption65'),title=make('strong','',cfg.tracks[0].title),info=make('small','','Betöltés…');caption.append(title,info);
  const play=button('▶',()=>{if(!ready){wantPlay=true;info.textContent='Betöltés…';return;}if(audio.paused)start();else{wantPlay=false;audio.pause();}},'media-control65 icon-control65');play.setAttribute('aria-label','Zene indítása');
  const prev=button('‹',()=>select((index+cfg.tracks.length-1)%cfg.tracks.length,!audio.paused),'media-control65 icon-control65'),next=button('›',()=>select((index+1)%cfg.tracks.length,!audio.paused),'media-control65 icon-control65');prev.setAttribute('aria-label','Előző zeneszám');next.setAttribute('aria-label','Következő zeneszám');prev.hidden=next.hidden=cfg.tracks.length===1;
  let lastVolume=cfg.volume/100||.4;const mute=button('',()=>{if(audio.muted||audio.volume===0){if(audio.volume===0)audio.volume=lastVolume;audio.muted=false;if(audio.paused)start();}else{lastVolume=audio.volume;audio.muted=true;}update();},'media-control65 icon-control65');mute.setAttribute('aria-label','Zene némítása');
  const volume=make('input','volume65');volume.type='range';volume.min='0';volume.max='100';volume.value=String(cfg.volume);volume.setAttribute('aria-label','Zene hangereje');volume.oninput=()=>{audio.volume=Number(volume.value)/100;if(audio.volume>0){lastVolume=audio.volume;audio.muted=false;}update();};
  const stop=button('■',()=>{wantPlay=false;audio.pause();try{audio.currentTime=0;}catch{}update();},'media-control65 icon-control65');stop.setAttribute('aria-label','Zene leállítása');
  function update(){if(m.dead)return;play.textContent=audio.paused?'▶':'Ⅱ';play.setAttribute('aria-label',audio.paused?'Zene indítása':'Zene szüneteltetése');const icon=make('i','fa-solid '+(audio.muted||audio.volume===0?'fa-volume-xmark':audio.volume<.5?'fa-volume-low':'fa-volume-high'));icon.setAttribute('aria-hidden','true');mute.replaceChildren(icon);mute.setAttribute('aria-pressed',String(audio.muted||audio.volume===0));mute.setAttribute('aria-label',audio.muted?'Némítás feloldása':'Zene némítása');volume.value=String(audio.muted?0:Math.round(audio.volume*100));if(ready)info.textContent=(index+1)+' / '+cfg.tracks.length+(audio.paused?' · Szünet':' · Lejátszás');}
  function start(){if(m.dead)return;if(!ready){wantPlay=true;return;}wantPlay=false;audio.play().catch(()=>{if(!m.dead)info.textContent='Kattints a lejátszásra a hang indításához.';});}
  async function select(i,auto=false){const seq=++token;index=i;ready=false;wantPlay=auto;audio.pause();title.textContent=cfg.tracks[i].title;info.textContent='Betöltés…';try{const url=await signed(cfg.tracks[i].path);if(m.dead||seq!==token)return;audio.src=url;ready=true;update();if(wantPlay)start();}catch{if(!m.dead&&seq===token){info.textContent='A zeneszám nem elérhető.';wantPlay=false;}}}
  audio.addEventListener('play',update);audio.addEventListener('pause',update);audio.addEventListener('volumechange',update);audio.addEventListener('error',()=>{if(!m.dead)info.textContent='A zeneszám nem játszható le.';});
  audio.addEventListener('ended',()=>{if(index+1<cfg.tracks.length)void select(index+1,true);else if(cfg.loop)void select(0,true);else update();});
  panel.append(audio,mute,volume);ensurePlayer().append(panel);void select(0);m.startAudio=start;

 }
 if(!preview&&(video||cfg.tracks.length)){const d=make('dialog','media-entry65'),startBtn=button('Kattints a megtekintéshez',()=>{if(m.entered)return;m.entered=true;m.startVideo?.();m.startAudio?.();d.classList.add('entry-leaving66');card?.classList.add('entered661');if(cfg.titleMotion==='fade'&&card){delete card.dataset.titleMotion;requestAnimationFrame(()=>requestAnimationFrame(()=>{card.dataset.titleMotion='fade';}));}const finish=()=>{if(d.open)d.close();d.remove();};if(motion.matches)finish();else{d.animate([{opacity:1},{opacity:0}],{duration:800,easing:'ease-in-out',fill:'forwards'}).finished.then(finish,finish);}},'entry-trigger66');d.setAttribute('aria-label','Profil megtekintése');d.addEventListener('cancel',e=>e.preventDefault());d.append(startBtn);document.body.append(d);m.entry=d;queueMicrotask(()=>{if(!m.dead&&document.body.dataset.view==='public-view'&&!d.open)d.showModal();});}

}
function init(callbacks){
 api=callbacks;
 for(const k of ['desktop','mobile','track'])$('direct-'+k).addEventListener('change',()=>{const n=$('direct-'+k),v=direct(n.value.trim());if(n.value.trim()&&!v){callout('Érvényes HTTPS médiafájllink szükséges.',true);return;}if(k==='track')state.tracks=v?[{path:v,title:'Háttérzene'}]:[];else state[k]=v;updateFields();api.mark();});
 for(const [key,id] of Object.entries(controls))$(id).addEventListener('input',()=>{const n=$(id);state[key]=n.type==='checkbox'?n.checked:n.type==='range'?Number(n.value):n.value;updateLabels();api.mark();});
 for(const b of document.querySelectorAll('[data-upload-media]'))b.onclick=()=>{if(api.demo()||!api.user()){callout('Feltöltéshez jelentkezz be.',true);return;}uploadSlot=b.dataset.uploadMedia;const input=$('media-file65');input.value='';input.accept=uploadSlot==='track'?'.mp3,.ogg,.wav,.m4a':'.mp4,.webm';input.click();};
 $('media-file65').onchange=e=>void upload(e.target.files?.[0],uploadSlot);
 for(const b of document.querySelectorAll('[data-remove-media]'))b.onclick=()=>{state[b.dataset.removeMedia]='';updateFields();api.mark();};
 $('media-library65').onclick=()=>void library();$('media-library-close65').onclick=()=>{$('media-library-dialog65').close();++libraryEpoch;};
 for(const [key,label] of fonts){const opt=make('option','',label);opt.value=key;$('font').append(opt);const b=button('',()=>{$('font').value=key;api.mark();},'font-sample65');b.dataset.font=key;b.append(make('strong','','Árvíztűrő'),make('small','',label));$('font-grid65').append(b);}
 for(const b of document.querySelectorAll('[data-design-tab]'))b.onclick=()=>{for(const t of document.querySelectorAll('[data-design-tab]')){const active=t===b;t.setAttribute('aria-selected',String(active));$(t.dataset.designTab).hidden=!active;}};
 mobile.addEventListener('change',()=>{for(const m of [...mounts.values()])if(!m.preview){const p=m.lastProfile;if(p)render(m.holder,p,false);}});
 // Explicitly selected background media is independent of decorative reduced-motion effects.
 updateFields();
}
window.MandokiMedia65={normalize,fonts,init,load,serialize,view,render:(holder,p,preview)=>{render(holder,p,preview);const m=mounts.get(holder);if(m)m.lastProfile=p;},isUploading:()=>uploading,clearSession:()=>{folderCache=null;sessionUrls.clear();names.clear();for(const m of [...mounts.values()])clean(m);}};
})();
