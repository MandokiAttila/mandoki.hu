// V71 entry screen: bounded plain text, whitelisted colors and transitions.
window.MandokiEntry71={normalize(raw){raw=raw&&typeof raw==='object'?raw:{};const color=(v,d)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:d;return {desktop:String(raw.desktop||'').trim().slice(0,60),mobile:String(raw.mobile||'').trim().slice(0,60),bg:color(raw.bg,'#000000'),fg:color(raw.fg,'#ffffff'),animation:['fade','slide','none'].includes(raw.animation)?raw.animation:'fade',always:raw.always===true};},label(cfg,mobile){return (mobile?cfg.mobile:cfg.desktop)||(mobile?'Koppints a megtekintéshez':'Kattints a megtekintéshez');},style(d,cfg){d.dataset.animation71=cfg.animation;d.style.setProperty('--entry-bg71',cfg.bg);d.style.setProperty('--entry-fg71',cfg.fg);},leave(d,finish){if(d.dataset.animation71==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}d.classList.add('entry-leaving66');d.addEventListener('animationend',finish,{once:true});setTimeout(finish,850);}};
/* Mandoki V70.3 – az eredeti sorrend megtartva. */

/* ===== profil/media-v65.js ===== */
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
 particles:'none',avatarMotion:'none',titleMotion:'none',cursor:'default',gradientMotion:false};
}
const fonts=[['sans','Rendszer / Modern'],['serif','Georgia / Elegáns'],['mono','Monospace'],['inter','Inter'],['montserrat','Montserrat'],['poppins','Poppins'],['nunito','Nunito'],['space','Space Grotesk'],['raleway','Raleway'],['oswald','Oswald'],['playfair','Playfair Display'],['lora','Lora'],['caveat','Caveat'],['dmmono','DM Mono'],['barlow','Barlow Condensed']];
const controls={dim:'media-dim',blur:'media-blur',volume:'media-volume',loop:'media-loop',entry:'media-entry',entryText:'media-entry-text'};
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
   const del=button('Törlés',async()=>{if(activePaths().includes(p))return;if(!confirm('Végleg törlöd ezt a feltöltött fájlt?'))return;del.disabled=true;try{const r=await storage().remove([p]);if(r.error||!r.data?.length)throw Error('referenced');sessionUrls.delete(p);await library();}catch{note.textContent='A fájl nem törölhető: lehet, hogy még mentett piszkozat, profilbiztonsági mentés vagy nyilvános oldal használja. Előbb távolítsd el és mentsd vagy publikáld újra.';del.disabled=false;}},'quiet danger');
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
 const cfg=normalize(p?.media),entry=window.MandokiEntry71.normalize(p?.entry71),card=holder.querySelector(':scope > .profile-card');applyEffects(card,cfg);if(!preview)document.body.dataset.profileCursor=cfg.cursor;
 const isMobile=preview?!!holder.closest('#preview-frame.mobile'):mobile.matches;
 const video=isMobile?(cfg.mobile||cfg.desktop):(cfg.desktop||cfg.mobile);
 const cfgKey=JSON.stringify({tracks:cfg.tracks.map(t=>t.path),preview}),key=JSON.stringify({cfgKey,video});
 const prior=mounts.get(holder);
 if(prior?.key===key){prior.lastProfile=p;prior.layer.dataset.pattern=p.pattern||'none';prior.layer.style.setProperty('--video-dim65',cfg.dim/100);prior.layer.style.setProperty('--video-blur65',cfg.blur+'px');prior.layer.classList.toggle('gradient-motion65',cfg.gradientMotion);prior.layer.style.backgroundImage=cfg.gradientMotion?(card?.style.getPropertyValue('--p-render-gradient')||'none'):preview?(card?.style.getPropertyValue('--p-render-pattern')||'none')+','+(card?.style.getPropertyValue('--p-render-gradient')||'none'):'none';setParticles(prior.particleHost||prior.layer,cfg.particles);if(prior.audio){prior.audio.loop=cfg.loop;if(preview)prior.audio.volume=cfg.volume/100;}return;}
 if(prior&&!preview&&prior.cfgKey===cfgKey&&prior.video&&video){prior.key=key;prior.lastProfile=p;prior.switchVideo(video);return;}
 if(prior)clean(prior);
 if(!preview&&!video&&!cfg.tracks.length&&!entry.always&&cfg.particles==='none'&&!cfg.gradientMotion)return;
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
 if(!preview&&(video||cfg.tracks.length||entry.always)){const d=make('dialog','media-entry65'),startBtn=button(window.MandokiEntry71.label(entry,window.matchMedia('(pointer: coarse)').matches),()=>{if(m.entered)return;m.entered=true;m.startVideo?.();m.startAudio?.();card?.classList.add('entered661');if(cfg.titleMotion==='fade'&&card){delete card.dataset.titleMotion;requestAnimationFrame(()=>requestAnimationFrame(()=>{card.dataset.titleMotion='fade';}));}const finish=()=>{if(d.open)d.close();d.remove();};window.MandokiEntry71.leave(d,finish);},'entry-trigger66');window.MandokiEntry71.style(d,entry);d.setAttribute('aria-label','Profil megtekintése');d.addEventListener('cancel',e=>e.preventDefault());d.append(startBtn);document.body.append(d);m.entry=d;queueMicrotask(()=>{if(!m.dead&&document.body.dataset.view==='public-view'&&!d.open)d.showModal();});}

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

;

/* ===== profil/profile.js ===== */
(() => {
'use strict';
const $=id=>document.getElementById(id),M65=window.MandokiMedia65;
const slugPattern=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const reserved=new Set(['admin','mandoki','mandoki-hu','mandokiattila','mandoki-attila','support','help','login','register','sajat','index','api','system','moderator','root','games','profil','profile','u']);
const themes=new Set(['classic','midnight','ocean','forest','light']);
const pathMatch=location.pathname.match(/^\/(?:profil|u)\/([a-z0-9-]+)\/?$/);
const querySlug=new URLSearchParams(location.search).get('u');
let route=pathMatch?.[1]||querySlug||'', db=null, user=null, own=null, account=null, mode='login', pendingEmail='', busy=false, epoch=0, recovery=false, initialized=false, demo=false, dirty=false, dragRow=null, saving=false;
if(querySlug&&slugPattern.test(querySlug)&&!pathMatch)history.replaceState(null,'','/u/'+querySlug+location.hash);
const note=(s='',error=false)=>{for(const id of ['status','landing-dialog-status']){$(id).textContent=s;$(id).classList.toggle('error',error);}};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const pageUrl=s=>location.origin+'/u/'+s;
let profileInitialDone;const profileInitial=new Promise(resolve=>{profileInitialDone=resolve;});window.MandokiBoot?.wait(profileInitial);
const show=id=>{if(id!=='public-view')clearSchedule71();$('stats-privacy70').hidden=id!=='public-view';M65.view(id);['landing','public-view','empty-view','workspace'].forEach(k=>$(k).hidden=k!==id);document.body.dataset.view=id;$('create-link').hidden=id!=='public-view';syncHeader672(id);if(id!=='public-view'){$('share').hidden=true;$('edit').hidden=true;clearPublicTheme();}if(id!=='landing')restoreLandingPanel();window.scrollTo(0,0);queueMicrotask(()=>{if(window.MandokiBoot?.active){const images=[...document.querySelectorAll('section:not([hidden]) .avatar img')];for(const img of images)window.MandokiBoot.wait(window.MandokiBoot.image(img));}profileInitialDone();});};
function closeHeader672(){ $('header-more672').setAttribute('aria-expanded','false');$('header-panel672').classList.remove('open672'); }
function syncHeader672(view){closeHeader672();const pub=view==='public-view';$('header-more672').hidden=!pub;$('header-account672').hidden=!pub||!user||!account;$('dashboard-link').querySelector('span').textContent=pub&&!user?'Bejelentkezés':'Saját oldalam';}
$('header-more672').onclick=()=>{const open=$('header-more672').getAttribute('aria-expanded')!=='true';$('header-more672').setAttribute('aria-expanded',String(open));$('header-panel672').classList.toggle('open672',open);};
$('header-account672').onclick=()=>{closeHeader672();$('account-settings').click();};
document.addEventListener('click',e=>{if(!$('header-menu672').contains(e.target))closeHeader672();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('header-more672').getAttribute('aria-expanded')==='true'){closeHeader672();$('header-more672').focus();}});
const check=r=>{if(r.error)throw r.error;return r.data;};
function niceError(e){
 const s=String(e?.message||e||'');
 const messages={invalid_schedule:'A widget kezdő időpontjának a záró időpont előtt kell lennie.',username_taken:'Ez a felhasználónév már foglalt.',username_invalid:'A felhasználónév nem megengedett. Használj 3–30 kisbetűt, számot vagy kötőjelet.',display_name_invalid:'A megjelenített név nem megengedett (2–24 karakter).',slug_taken:'Ez az egyedi cím már foglalt.',invalid_slug:'Ez a cím nem megengedett.',invalid_media:'Ellenőrizd a feltöltött médiafájlokat és a beállításokat.',invalid_profile:'Ellenőrizd a profilmezőket.',invalid_avatar:'A profilképhez érvényes HTTPS-cím szükséges.',invalid_links:'Egy link címe vagy felirata érvénytelen.',verified_email_required:'Erősítsd meg az e-mail-címedet.',page_conflict:'Közben megváltozott az oldalad. Frissítsd az oldalt mentés előtt.',authentication_required:'Jelentkezz be újra.',page_blocked:'Az adminisztrátor letiltotta a közzétételt.'};
 for(const [key,msg] of Object.entries(messages))if(s.includes(key))return msg;
 if(/database error saving new user/i.test(s))return 'Nem sikerült a regisztráció. Lehet, hogy közben lefoglalták a felhasználónevet. Ellenőrizd az adatokat.';
 if(/invalid login credentials/i.test(s))return 'Hibás e-mail-cím vagy jelszó.';
 if(/email not confirmed/i.test(s))return 'Az e-mail-cím még nincs megerősítve.';
 if(/token.*(expired|invalid)|otp.*expired/i.test(s))return 'Érvénytelen vagy lejárt kód.';
 if(/rate limit|too many|security purposes/i.test(s))return 'Túl sok próbálkozás. Várj egy kicsit.';
 if(/network|fetch|connection/i.test(s))return 'Hálózati hiba. Próbáld újra.';
 if(/could not find.*function|schema cache/i.test(s))return 'A profiloldalak adatbázis-frissítése még nincs telepítve.';
 return 'A művelet nem sikerült. Ellenőrizd az adatokat, vagy próbáld újra később.';
}
const mobileLanding=window.matchMedia('(max-width:850px)'),landingDialog=$('landing-dialog');
function restoreLandingPanel(){
 if(landingDialog.open)landingDialog.close();
 const target=$('landing');for(const id of ['auth-card','landing-templates']){const panel=id==='landing-templates'?$(id).closest('.template-section'):$(id);if(panel.parentElement!==target)target.append(panel);}
}
function openLandingPanel(which){
 if(!mobileLanding.matches)return false;
 restoreLandingPanel();const panel=which==='auth'?$('auth-card'):$('landing-templates').closest('.template-section');$('landing-dialog-content').append(panel);$('landing-dialog-status').textContent=$('status').textContent;landingDialog.showModal();return true;
}
landingDialog.addEventListener('close',()=>{if(!landingDialog.open)restoreLandingPanel();});
$('landing-close').onclick=restoreLandingPanel;
mobileLanding.addEventListener('change',()=>{if(!mobileLanding.matches)restoreLandingPanel();});
$('mobile-login').onclick=()=>{authMode('login');openLandingPanel('auth');};
$('mobile-templates').onclick=()=>openLandingPanel('templates');
$('dashboard-link').onclick=e=>{if(document.body.dataset.view==='landing'){e.preventDefault();authMode('login');if(!openLandingPanel('auth'))$('email').focus({preventScroll:true});}};
async function run(fn){
 if(busy)return;busy=true;const controls=[...document.querySelectorAll('button,input,textarea,select')];
 const states=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);note();
 try{await fn();}catch(e){note(niceError(e),true);}finally{busy=false;controls.forEach((c,i)=>c.disabled=states[i]);}
}
function validUrl(value,avatar=false){
 const v=String(value||'').trim();
 if(!v||/[\u0000-\u0020\u007f\\]/.test(v))return null;
 if(!avatar&&/^mailto:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v))return v;
 if(!avatar&&/^tel:\+?[0-9][0-9()-]{2,30}$/.test(v))return v;
 try{const u=new URL(v);if(u.protocol==='https:'&&v.startsWith('https://')&&!u.username&&!u.password&&u.hostname)return u.href;}catch{}
 return null;
}
function initials(name){return (String(name||'').trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase()||'MA');}
const STYLES={glass:'Üveghatás',solid:'Tömör',outline:'Körvonalas',minimal:'Minimalista',neon:'Neon',editorial:'Retro'};
const BACKGROUNDS={classic:['#172a5c','#3c195d'],midnight:['#101014','#343446'],ocean:['#092333','#0d717b'],forest:['#14271e','#2a7551'],light:['#f0f3fa','#c8d8f6']};
const COLOR_PAIRS=[['#172a5c','#3c195d','Indigó'],['#0b2447','#20b4c6','Óceán'],['#16191d','#424858','Éjfekete'],['#143b2b','#88c47c','Erdő'],['#fdca90','#e35d85','Naplemente'],['#f5e8ff','#b4d8ff','Pasztell'],['#9b152d','#2b122c','Bordó'],['#f5f2e8','#d0d5df','Világos']];
const WIDGETS={link:['Link','arrow-up-right-from-square'],social:['Közösségi','share-nodes'],text:['Szöveg','align-left'],image:['Kép','image'],gallery:['Galéria','images'],status:['Státusz','circle'],contact:['Kapcsolat','envelope'],music:['Zene','music'],video:['Videó','circle-play'],countdown:['Visszaszámlálás','clock'],quote:['Idézet','quote-left'],stat:['Adat / szám','chart-simple'],divider:['Elválasztó','minus']};
const palette={classic:'#7798ff',midnight:'#b9b9cf',ocean:'#81e7e4',forest:'#94d4a0',light:'#3b5ca0'};
const goodColor=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
const pick=(v,allowed,fallback)=>allowed.includes(v)?v:fallback;
const catalog=window.MANDOKI_FA_FREE||{solid:[],regular:[],brands:[]};
const iconSet=new Set(Object.entries(catalog).flatMap(([group,items])=>items.map(it=>group+':'+it[0])));
const safeIcon=s=>typeof s==='string'&&(s==='auto'||s==='none'||iconSet.has(s))?s:'auto';
const socialHosts={'instagram.com':'instagram','tiktok.com':'tiktok','youtube.com':'youtube','youtu.be':'youtube','github.com':'github','discord.com':'discord','discord.gg':'discord','twitch.tv':'twitch','spotify.com':'spotify','x.com':'x-twitter','twitter.com':'x-twitter','facebook.com':'facebook','linkedin.com':'linkedin','reddit.com':'reddit','steamcommunity.com':'steam','snapchat.com':'snapchat','pinterest.com':'pinterest','telegram.org':'telegram','t.me':'telegram','whatsapp.com':'whatsapp','threads.net':'threads','soundcloud.com':'soundcloud'};
function autoIcon(item){
 try{const h=new URL(item.url).hostname.toLowerCase();for(const [host,name] of Object.entries(socialHosts))if(h===host||h.endsWith('.'+host))return 'brands:'+name;}catch{}
 if(item.url?.startsWith('mailto:'))return 'solid:envelope';
 if(item.url?.startsWith('tel:'))return 'solid:phone';
 return 'solid:'+(WIDGETS[item.type]?.[1]||'link');
}
function fa(icon,automatic='solid:link'){
 const chosen=icon==='auto'?automatic:icon;
 if(chosen==='none')return null;
 const [group,name]=String(chosen).split(':');
 if(!['solid','regular','brands'].includes(group)||!name||!/^[a-z0-9-]+$/.test(name))return null;
 if(iconSet.size&&!iconSet.has(chosen))return null;
 const i=el('i','fa-'+group+' fa-'+name);i.setAttribute('aria-hidden','true');return i;
}
const LINE_STYLES=['solid','dashed','dotted','double'];
function dividerSettings(w){
 const match=/^line:v1:([1-8]):(solid|dashed|dotted|double)$/.exec(String(w?.text||''));
 const style=match?match[2]:'solid';
 return {style,width:Math.max(style==='double'?3:1,match?Number(match[1]):1),color:goodColor(w?.color)?w.color:''};
}
function writeDivider(w,line){
 const style=LINE_STYLES.includes(line.style)?line.style:'solid',width=Math.max(style==='double'?3:1,Math.min(8,Math.round(Number(line.width)||1)));
 Object.assign(w,{title:'',text:'line:v1:'+width+':'+style,url:'',icon:'none',size:'full',images:[],color:goodColor(line.color)?line.color:''});
}
function widget(type='link',opts={}){
 const w={type,title:WIDGETS[type][0],text:'',url:'',startAt:'',endAt:'',size:['image','text','gallery','divider','quote'].includes(type)?'full':'half',hidden:false,icon:'auto',color:'',images:[],...opts};if(type==='divider')writeDivider(w,dividerSettings(w));return w;
}
function asWidgets(p){return Array.isArray(p?.widgets)?p.widgets.filter(w=>!['image','gallery','video','status'].includes(w?.type)).map(w=>widget(Object.hasOwn(WIDGETS,w?.type)?w.type:'link',w)):(p?.links||[]).map(x=>widget('link',{title:x.label,url:x.url,size:'full'}));}
function themeData(p={}){
 const theme=Object.hasOwn(BACKGROUNDS,p.theme)?p.theme:'classic';const pair=BACKGROUNDS[theme];
 return {theme,bg1:goodColor(p.bg1)?p.bg1:pair[0],bg2:goodColor(p.bg2)?p.bg2:pair[1],accent:goodColor(p.accent)?p.accent:palette[theme],
 design:Object.hasOwn(STYLES,p.design)?p.design:'glass',gradient:pick(p.gradient,['diagonal','vertical','horizontal','radial'],'diagonal'),
 pattern:pick(p.pattern,['none','dots','grid','waves'],'none'),layout:pick(p.layout,['bento','stack'],'bento'),radius:pick(p.radius,['soft','round','sharp'],'soft'),font:pick(p.font,M65.fonts.map(x=>x[0]),'sans'),
 iconStyle:pick(p.iconStyle,['badge','circle','plain'],'badge'),spacing:pick(p.spacing,['normal','compact','wide'],'normal'),alignment:pick(p.alignment,['center','left'],'center'),avatarShape:pick(p.avatarShape,['circle','rounded','square'],'circle')};
}
const TEMPLATES=[
 ['studio','Studio','Letisztult, modern',{theme:'light',bg1:'#d9e3f7',bg2:'#a9b5ed',accent:'#5865be',design:'glass',layout:'stack'}],
 ['sunset','Sunset','Meleg, barátságos',{theme:'light',bg1:'#ffb389',bg2:'#f19bc5',accent:'#98566f',design:'glass',layout:'bento'}],
 ['aurora','Aurora','Friss, kreatív',{theme:'ocean',bg1:'#8ed8cc',bg2:'#bfd8ff',accent:'#276e73',design:'outline',layout:'bento'}],
 ['night','Nightfall','Sötét, elegáns',{theme:'midnight',bg1:'#151d32',bg2:'#49376c',accent:'#b5aaff',design:'glass',layout:'stack'}],
 ['paper','Paper','Szerkesztőségi stílus',{theme:'light',bg1:'#e5d7c5',bg2:'#f4ece2',accent:'#855b40',design:'editorial',radius:'sharp',font:'serif',layout:'stack'}],
 ['mint','Mint','Egyszerű, természetes',{theme:'forest',bg1:'#d8efd1',bg2:'#8cbfb1',accent:'#36745a',design:'minimal',layout:'bento',iconStyle:'plain'}]
];
function setTheme(d){for(const [id,value] of Object.entries({theme:d.theme,accent:d.accent,radius:d.radius,font:d.font,layout:d.layout,bg1:d.bg1,bg2:d.bg2,style:d.design,gradient:d.gradient,pattern:d.pattern,'icon-style':d.iconStyle,spacing:d.spacing,alignment:d.alignment,'avatar-shape':d.avatarShape}))$(id).value=value;}
function templateThumb(template,large=false){
 const d=themeData(template[3]),c=colors(d),a=el('div','template-thumb'+(large?' hero-thumb':''));
 a.dataset.miniStyle=d.design;
 for(const [k,v] of Object.entries({'--thumb-bg':c.gradient,'--thumb-card':c.card,'--thumb-ink':c.pageInk,'--thumb-accent':c.accent}))a.style.setProperty(k,v);
 a.append(el('div','mini-avatar',template[0]==='night'?'N':'M'));
 if(large){a.append(el('strong','mini-name',template[0]==='night'?'Noel Studio':'Mira Kovács'),el('span','mini-bio',template[0]==='night'?'Fotó · design · projektek':'Tartalomkészítő · utazás'));}
 else{a.append(el('span','mini-name-line'));}
 const links=el('div','mini-links');for(const [icon,label] of [['brands:instagram','Instagram'],['solid:link','Projektjeim'],['brands:spotify','Kedvenc zenék']]){const r=el('span','mini-link');r.append(fa(icon),el('span','',large?label:''));if(large)r.append(el('span','mini-arrow','↗'));links.append(r);}
 a.append(links);return a;
}
for(const t of TEMPLATES){
 for(const [id,landing] of [['landing-templates',true],['editor-templates',false]]){const b=el('button','template-button');b.type='button';b.dataset.template=t[0];b.append(templateThumb(t),el('span','template-name',t[1]),el('small','template-description',t[2]));b.onclick=()=>{if(landing)startDemo(t);else{setTheme(themeData(t[3]));mark();}};$(id).append(b);}
}
for(const t of [TEMPLATES[3],TEMPLATES[1]])$('hero-showcase').append(templateThumb(t,true));
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function lum(hex){return rgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
function mix(a,b,t){return '#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function foreground(bg){return lum(bg)>.179?'#151922':'#ffffff';}
function colors(d){
 const mean=mix(d.bg1,d.bg2,.5),[r,g,b]=rgb(mean);
 const light=d.design==='editorial'||(d.design!=='neon'&&(lum(mean)>.25||(r>205&&g>45&&r>b+40)));
 // Soft color washes preserve selected hues while making text and links readable.
 // Solid remains more colorful, Neon uses a dark stage, Minimal is intentionally airy.
 const neutral=light?'#f8f6f3':'#11141c',wash=({glass:.68,solid:.52,outline:.74,minimal:.84,neon:.77,editorial:.74})[d.design];
 const a=mix(d.bg1,neutral,wash),z=mix(d.bg2,neutral,wash);
 const card=light?mix(mean,'#ffffff',.94):mix(mean,'#1b202b',.86);
 const ink=light?'#20212a':'#f6f7fb',sub=light?'#505565':'#c0c6d3';
 const pageInk=light?'#24232a':'#f7f8fb',pageSub=light?'#4c4652':'#cad0df';
 const accent=light?mix(d.accent,'#161b29',.34):mix(d.accent,'#ffffff',.14);
 const gradient=d.gradient==='radial'?'radial-gradient(ellipse at 30% 20%,'+a+','+z+')':'linear-gradient('+({diagonal:'135deg',vertical:'180deg',horizontal:'90deg'}[d.gradient]||'135deg')+','+a+','+z+')';
 const patternColor=light?'#24192d0c':'#ffffff09';
 const pattern=({none:'none',dots:'radial-gradient(circle,'+patternColor+' 1px,transparent 1px)',grid:'linear-gradient('+patternColor+' 1px,transparent 1px),linear-gradient(90deg,'+patternColor+' 1px,transparent 1px)',waves:'repeating-linear-gradient(135deg,'+patternColor+' 0 1px,transparent 1px 28px)'})[d.pattern];
 return {light,a,z,card,ink,sub,pageInk,pageSub,accent,gradient,pattern};
}
function publicTheme(p){
 const d=themeData(p),c=colors(d),b=document.body;
 b.classList.add('public-profile-mode');
 b.dataset.profileTone=c.light?'light':'dark';
 const patternSize=d.pattern==='dots'?'20px 20px':d.pattern==='grid'?'28px 28px,28px 28px':'auto';
 const repeats=d.pattern==='grid'?'repeat,repeat,no-repeat':'repeat,no-repeat';
 for(const [key,val] of Object.entries({'--body-bg':c.a,'--body-background':c.gradient,'--body-pattern':c.pattern,'--body-pattern-size':patternSize,'--body-pattern-repeat':repeats,'--body-head':c.card,'--body-ink':c.pageInk,'--body-sub':c.pageSub,'--body-accent':c.accent}))b.style.setProperty(key,val);
}
function clearPublicTheme(){document.body?.classList.remove('public-profile-mode');}
let iconGroup='solid',iconCurrent='auto',iconCallback=null,iconMatches=[],iconLoaded=0;
const iconDialog=$('icon-dialog'),iconSearch=$('icon-search'),iconGrid=$('icon-grid'),iconScroll=$('icon-scroll');
const iconGroups=['solid','regular','brands'];
const normalizeSearch=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const searchAliases={haz:'house home',sziv:'heart',csillag:'star',ember:'user person',zene:'music song',kep:'image photo',jatek:'game controller',telefon:'phone',level:'envelope mail letter',auto:'car',ora:'clock watch',kamera:'camera',kereses:'search magnifying glass',nyil:'arrow',pajzs:'shield',lakat:'lock'};
function appendIcons(){
 const end=Math.min(iconLoaded+140,iconMatches.length);
 for(let j=iconLoaded;j<end;j++){
  const [name,label]=iconMatches[j],value=iconGroup+':'+name,b=el('button','icon-choice');b.type='button';b.title=label+' (fa-'+name+')';b.setAttribute('aria-label',label+' '+iconGroup);b.setAttribute('aria-pressed',String(value===iconCurrent));const i=fa(value);if(i)b.append(i);b.append(el('span','',label));b.onclick=()=>chooseIcon(value);iconGrid.append(b);
 }
 iconLoaded=end;$('icon-more').hidden=iconLoaded>=iconMatches.length;
}
function renderIcons(){
 const search=normalizeSearch(iconSearch.value);const alias=searchAliases[search];const terms=search.split(/\s+/).filter(Boolean);
 const filter=([name,label,keywords])=>{const indexed=normalizeSearch(name+' '+label+' '+keywords);return terms.every(q=>indexed.includes(q))||(alias&&alias.split(' ').some(q=>indexed.includes(q)));};
 const results=Object.fromEntries(iconGroups.map(group=>[group,(catalog[group]||[]).filter(filter)]));
 const priority=([name,label])=>{const n=normalizeSearch(name),l=normalizeSearch(label);return n===search||l===search?0:n.startsWith(search)?1:n.includes(search)||l.includes(search)?2:3;};
 iconMatches=results[iconGroup];if(search)iconMatches.sort((a,b)=>priority(a)-priority(b)||a[0].localeCompare(b[0]));
 iconGrid.replaceChildren();iconLoaded=0;iconScroll.scrollTop=0;$('icon-count').textContent=iconMatches.length+' ikon';
 for(const b of document.querySelectorAll('[data-icon-group]')){const group=b.dataset.iconGroup;b.setAttribute('aria-pressed',String(group===iconGroup));b.textContent=group[0].toUpperCase()+group.slice(1)+' ('+results[group].length+')';}
 appendIcons();
}
function chooseIcon(value){if(value!=='auto'&&value!=='none'&&!iconSet.has(value))return;const cb=iconCallback;iconCallback=null;iconDialog.close();if(cb)cb(value);}
function openIconPicker(value,callback){iconCurrent=safeIcon(value);iconCallback=callback;iconGroup=iconGroups.includes(iconCurrent.split(':')[0])?iconCurrent.split(':')[0]:'solid';iconSearch.value='';renderIcons();if(!iconDialog.open)iconDialog.showModal();iconSearch.focus();}
for(const b of document.querySelectorAll('[data-icon-group]'))b.onclick=()=>{iconGroup=b.dataset.iconGroup;renderIcons();};
iconSearch.addEventListener('input',renderIcons);iconScroll.addEventListener('scroll',()=>{if(iconScroll.scrollHeight-iconScroll.scrollTop-iconScroll.clientHeight<100&&iconLoaded<iconMatches.length)appendIcons();});
$('icon-more').onclick=appendIcons;$('icon-auto').onclick=()=>chooseIcon('auto');$('icon-none').onclick=()=>chooseIcon('none');$('icon-close').onclick=()=>iconDialog.close();iconDialog.addEventListener('close',()=>{iconCallback=null;});

function countdown(s){const t=Date.parse(s);if(!s||!Number.isFinite(t))return 'Időpont megadása';const m=Math.max(0,Math.ceil((t-Date.now())/60000));return !m?'Elérkezett!':Math.floor(m/1440)+' nap · '+Math.floor(m%1440/60)+' óra · '+m%60+' perc';}
function image(src,alt){const i=el('img');i.alt=alt;i.referrerPolicy='no-referrer';i.loading='lazy';i.src=src;return i;}
function widgetReady(w){
 if(!w||!Object.hasOwn(WIDGETS,w.type))return false;
 const text=String(w.text||'').trim();
 if(['link','social','music','video','contact'].includes(w.type))return !!validUrl(w.url,!['link','contact'].includes(w.type))||!!text;
 if(w.type==='image')return !!validUrl(w.url,true);
 if(w.type==='gallery')return Array.isArray(w.images)&&w.images.some(src=>validUrl(src,true));
 if(w.type==='countdown')return !!w.url&&Number.isFinite(Date.parse(w.url));
 if(w.type==='divider')return true;
 return !!text||(['text','status','quote'].includes(w.type)&&String(w.title||'').trim()!==''&&w.title!==WIDGETS[w.type][0]);
}
function youtubeId65(url){try{const u=new URL(url);if(u.protocol!=='https:')return '';const host=u.hostname.toLowerCase();let id='';if(host==='youtu.be')id=u.pathname.split('/')[1];else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host))id=u.pathname==='/watch'?u.searchParams.get('v'):['embed','shorts','live'].includes(u.pathname.split('/')[1])?u.pathname.split('/')[2]:'';return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:'';}catch{return '';}}
// V70: private analytics and opt-in public counter. Never track editor/preview.
let stats70=null,statsSeq70=0,statsPeriod70=30,statsSession70=null,publicVisit70=null;
const format70=n=>new Intl.NumberFormat('hu-HU').format(Math.max(0,Number(n)||0));
function date70(d){return String(d||'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$1. $2. $3.');}
function session70(){
 if(statsSession70)return statsSession70;
 try{const saved=sessionStorage.getItem('mandoki-profile-stats-v70');if(saved&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved))return statsSession70=saved;}catch{}
 if(!window.crypto?.getRandomValues)return null;
 if(window.crypto.randomUUID)statsSession70=crypto.randomUUID();else{const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');statsSession70=hex.replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');}try{sessionStorage.setItem('mandoki-profile-stats-v70',statsSession70);}catch{}return statsSession70;
}
function counter70(p,preview){
 if(p.showViews!==true)return null;
 const counter=el('span','profile-views70');counter.setAttribute('role','img');const eye=fa('solid:eye');if(eye)counter.append(eye);else counter.append(el('span','','◉'));
 const count=el('span','profile-views-count70',preview?(stats70?format70(stats70.views):demo||!own?.revision?'0':'–'):'');counter.append(count);counter.title='Összes megtekintés';counter.setAttribute('aria-label','Összes megtekintés'+(preview?': '+count.textContent:''));counter.hidden=!preview;return counter;
}
$('stats-privacy70').onclick=()=>$('stats-privacy-dialog70').showModal();
$('stats-privacy-close70').onclick=()=>$('stats-privacy-dialog70').close();
function visit70(p){
 const token=session70();if(!db||!token)return;
 const key=p.slug;const node=$('public-card').querySelector('.profile-views70');
 const task=Promise.resolve(db.rpc('mandoki_profile_event_v70',{p_slug:key,p_session:token})).then(r=>{
  const data=check(r);if(node?.isConnected&&data?.total!=null){const count=format70(data.total);node.querySelector('.profile-views-count70').textContent=count;node.setAttribute('aria-label','Összes megtekintés: '+count);node.hidden=false;}return !!data;
 }).catch(()=>false);publicVisit70={key,task};if(node&&window.MandokiBoot?.active)window.MandokiBoot.wait(task);
}
function click70(p,item){
 const token=session70();if(!db||!token||!publicVisit70||publicVisit70.key!==p.slug)return;
 const visit=publicVisit70.task;void visit.then(ok=>{if(ok)return db.rpc('mandoki_profile_event_v70',{p_slug:p.slug,p_session:token,p_kind:item.type,p_title:item.title,p_url:item.url});}).catch(()=>{});
}
function clearStats70(){stats70=null;statsSeq70++;$('stats-content70').hidden=true;for(const id of ['stats-summary70','stats-chart70','stats-daily70','stats-links70'])$(id).replaceChildren();$('stats-status70').textContent='Nyisd meg a statisztikát a betöltéshez.';}
function renderStats70(){
 if(!stats70)return;
 const d=stats70,summary=$('stats-summary70');summary.replaceChildren();
 for(const [label,value] of [['Összes megtekintés',format70(d.views)],['Ma',format70(d.today)],['Utolsó 7 nap',format70(d.week)],['Utolsó 30 nap',format70(d.month)],['Összes linkkattintás',format70(d.clicks)],['Kattintások · 30 nap',format70(d.month_clicks)],['Legjobb nap',d.best?format70(d.best.views)+' · '+date70(d.best.day):'–']]){const card=el('div','stats-metric70');card.append(el('small','',label),el('strong','',value));summary.append(card);}
 const daily=(Array.isArray(d.daily)?d.daily:[]).slice(-statsPeriod70),max=Math.max(1,...daily.flatMap(x=>[Number(x.views)||0,Number(x.clicks)||0]));
 const chart=$('stats-chart70');chart.replaceChildren();chart.style.setProperty('--stats-days',Math.max(1,daily.length));
 for(const [i,day] of daily.entries()){const item=el('div','stats-day70'),bars=el('div','stats-bars70');for(const [kind,value] of [['view',day.views],['click',day.clicks]]){const bar=el('span','stats-bar70 '+kind);bar.style.height=(Math.max(0,Number(value)||0)/max*100)+'%';bars.append(bar);}const description=date70(day.day)+': '+format70(day.views)+' megtekintés, '+format70(day.clicks)+' kattintás';item.title=description;item.setAttribute('aria-label',description);item.append(bars,el('small','',i===0||i===daily.length-1||statsPeriod70===7?String(day.day).slice(5).replace('-','.') : ''));chart.append(item);}
 const table=el('table','stats-table70');const head=el('tr');for(const title of ['Dátum','Megtekintés','Kattintás'])head.append(el('th','',title));const thead=el('thead');thead.append(head);table.append(thead);const body=el('tbody');for(const day of [...daily].reverse()){const row=el('tr');for(const value of [date70(day.day),format70(day.views),format70(day.clicks)])row.append(el('td','',value));body.append(row);}table.append(body);$('stats-daily70').replaceChildren(table);
 const links=$('stats-links70');links.replaceChildren();if(!d.links?.length)links.append(el('p','stats-note70','Még nincs mért linkkattintás.'));else for(const link of d.links){const row=el('div','stats-link70'),copy=el('div','stats-link-copy70'),amount=el('div','stats-link-amount70');copy.append(el('strong','',link.label||'Névtelen link'),el('small','',link.target||''));amount.append(el('strong','',format70(link.month_clicks)+' / 30 nap'),el('small','',format70(link.clicks)+' összesen'));row.append(copy,amount);links.append(row);}
 $('stats-content70').hidden=false;
}
async function loadStats70(){
 const seq=++statsSeq70,uid=user?.id;const status=$('stats-status70');
 if(demo||!uid){status.textContent='A statisztikához saját, közzétett profil szükséges.';$('stats-content70').hidden=true;return;}
 if(!own?.revision){status.textContent='Még nincs mentett oldalad. A mérés a közzététel után indul.';$('stats-content70').hidden=true;return;}
 status.textContent='Statisztika betöltése…';
 try{const data=check(await db.rpc('mandoki_profile_stats_v70'));if(seq!==statsSeq70||uid!==user?.id)return;if(!data){clearStats70();status.textContent='Még nincs mentett oldalad.';return;}stats70=data;renderStats70();status.textContent='Frissítve · '+new Date().toLocaleTimeString('hu-HU',{hour:'2-digit',minute:'2-digit'});if(document.body.dataset.view==='workspace')preview();}
 catch(e){if(seq===statsSeq70&&uid===user?.id)status.textContent='A statisztika nem érhető el. Ellenőrizd a kapcsolatot és a V70 adatbázis-frissítést, majd próbáld újra.';}
}
$('stats-reload70').onclick=()=>void loadStats70();
for(const b of document.querySelectorAll('[data-period70]'))b.onclick=()=>{statsPeriod70=Number(b.dataset.period70);for(const n of document.querySelectorAll('[data-period70]'))n.setAttribute('aria-pressed',String(n===b));renderStats70();};
// V71 editor and public helpers. Demo state is memory-only; online mutations use scoped RPCs.
const entry71=window.MandokiEntry71;
const badgeNames71={verified:['Ellenőrzött profil','circle-check'],founder:['Alapító','crown'],admin:['Adminisztrátor','shield-halved'],early:['Korai felhasználó','star']};
let profileHeartCount71=null,heartSeq71=0,demoHeart71=false,demoHeartCount71=0,demoSnapshots71={design:[],backup:[]},snapshotSeq71=0,snapshotBusy71=false;
function readEntry71(){return entry71.normalize({desktop:$('entry-desktop71').value,mobile:$('entry-mobile71').value,bg:$('entry-bg71').value,fg:$('entry-fg71').value,animation:$('entry-animation71').value,always:$('entry-always71').checked});}
function setEntry71(raw){const e=entry71.normalize(raw);for(const k of ['desktop','mobile','bg','fg','animation'])$('entry-'+k+'71').value=e[k];$('entry-always71').checked=e.always;}
$('entry-test71').onclick=()=>{const cfg=readEntry71(),d=el('dialog','media-entry65'),b=el('button','entry-trigger66',entry71.label(cfg,$('preview-frame').classList.contains('mobile')));b.type='button';entry71.style(d,cfg);d.setAttribute('aria-label','Belépő előnézete');let done=false;const finish=()=>{if(done)return;done=true;if(d.open)d.close();d.remove();};b.onclick=()=>entry71.leave(d,finish);d.addEventListener('cancel',e=>{e.preventDefault();finish();});d.append(b);document.body.append(d);d.showModal();};
let scheduleTimer71=0,scheduleGeneration71=0;
function clearSchedule71(){clearTimeout(scheduleTimer71);scheduleTimer71=0;scheduleGeneration71++;}
function armSchedule71(p){clearSchedule71();const generation=scheduleGeneration71,slug=p.slug,wait=Date.parse(p.nextScheduleAt71)-Date.parse(p.serverNow71);if(!p.nextScheduleAt71||!Number.isFinite(wait))return;
 const clock=performance.now();const task=async()=>{if(generation!==scheduleGeneration71||document.body.dataset.view!=='public-view')return;if(document.hidden){scheduleTimer71=setTimeout(task,15000);return;}const remaining=wait-(performance.now()-clock);if(remaining>100){scheduleTimer71=setTimeout(task,Math.min(remaining+150,2147480000));return;}try{const next=check(await db.rpc('mandoki_profile_public_v611',{p_slug:slug}));if(generation!==scheduleGeneration71)return;if(!next){show('empty-view');return;}const grid=$('public-card').querySelector('.widget-grid');if(grid)grid.replaceWith(widgetGrid71(next,false));armSchedule71(next);}catch{if(generation===scheduleGeneration71){for(const node of $('public-card').querySelectorAll('[data-end71]'))if(Date.parse(node.dataset.end71)<=Date.parse(p.nextScheduleAt71))node.hidden=true;scheduleTimer71=setTimeout(task,30000);}}};scheduleTimer71=setTimeout(task,Math.max(150,Math.min(wait+150,2147480000)));}
function widgetActive71(w,now=Date.now()){return !w.hidden&&(!w.startAt||Date.parse(w.startAt)<=now)&&(!w.endAt||Date.parse(w.endAt)>now);}
function heartToken71(create=false){try{let token=localStorage.getItem('mandoki-profile-heart-v71');if(token&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token))return token;if(create&&window.crypto?.getRandomValues){if(crypto.randomUUID)token=crypto.randomUUID();else{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;token=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');}localStorage.setItem('mandoki-profile-heart-v71',token);return token;}}catch{}return null;}
function heartButton71(p,preview){if(p.showHearts!==true)return null;const b=el('button','profile-heart71');b.type='button';const icon=fa('solid:heart')||el('span','','♥'),count=el('span','heart-count71',preview?(demo?format70(demoHeartCount71):profileHeartCount71==null?'–':format70(profileHeartCount71)):'–');b.append(icon,count);b.setAttribute('aria-label','Szív adása');b.setAttribute('aria-pressed','false');b.disabled=true;if(preview&&demo){b.disabled=false;b.setAttribute('aria-pressed',String(demoHeart71));b.onclick=()=>{demoHeart71=!demoHeart71;demoHeartCount71=demoHeart71?1:0;previewCard71();};}return b;}
function previewCard71(){preview();}
async function mountHeart71(p){const b=$('public-card').querySelector('.profile-heart71');if(!b||!db)return;let liked=false,pending=false;const paint=data=>{if(!b.isConnected||!data)return;liked=data.liked===true;b.querySelector('.heart-count71').textContent=format70(data.total);b.setAttribute('aria-pressed',String(liked));b.setAttribute('aria-label',liked?'Szív visszavonása':'Szív adása');b.disabled=data.canReact!==true;};
 try{paint(check(await db.rpc('mandoki_profile_heart_v71',{p_slug:p.slug,p_token:heartToken71()})));}catch{b.title='A szívek nem tölthetők be.';return;}
 b.onclick=async()=>{if(pending)return;const token=heartToken71(true);if(!token){b.title='A szívhez engedélyezd a böngésző helyi tárolását.';note(b.title,true);return;}pending=true;b.disabled=true;try{const data=check(await db.rpc('mandoki_profile_heart_v71',{p_slug:p.slug,p_token:token,p_on:!liked}));if(data)paint(data);else b.title='A reakció már nem elérhető.';}catch{b.disabled=false;b.title='Nem sikerült menteni a szívet. Próbáld újra.';note(b.title,true);}finally{pending=false;}};
}
async function loadHeartCount71(){const seq=++heartSeq71,uid=user?.id;profileHeartCount71=null;$('heart-total71').textContent='Összes szív: –';if(demo||!uid||!own?.revision)return;try{const n=check(await db.rpc('mandoki_profile_heart_count_v71'));if(seq!==heartSeq71||user?.id!==uid)return;if(n==null)return;profileHeartCount71=n;$('heart-total71').textContent='Összes szív: '+format70(n);if(document.body.dataset.view==='workspace')preview();}catch{if(seq===heartSeq71)$('heart-total71').textContent='A szívek száma nem tölthető be.';}}
const snapshotDesignKeys71=['theme','accent','radius','font','layout','bg1','bg2','design','gradient','pattern','iconStyle','spacing','alignment','avatarShape','entry71'];
function snapshotDoc71(kind,doc){return kind==='design'?Object.fromEntries(snapshotDesignKeys71.filter(k=>Object.hasOwn(doc,k)).map(k=>[k,doc[k]])):doc;}
function snapshotStatus71(text){$('library-status71').textContent=text;}
function snapshotKind71(kind){return kind==='design'?'design':'backup';}
async function snapshotRPC71(kind,action='list',args={}){if(demo){const list=demoSnapshots71[kind];if(action==='get')return list.find(x=>x.id===args.p_id)?.document||null;if(action==='save'){if(list.length>=(kind==='design'?8:10))throw Error('snapshot_limit');list.unshift({id:crypto.randomUUID?.()||String(Date.now()),name:args.p_name,created_at:new Date().toISOString(),document:structuredClone(snapshotDoc71(kind,args.p_document))});}if(action==='delete')demoSnapshots71[kind]=list.filter(x=>x.id!==args.p_id);return demoSnapshots71[kind];}if(!user||(!own?.revision&&action!=='list'))throw Error('save_profile_first');return check(await db.rpc('mandoki_profile_snapshots_v71',{p_kind:kind,p_action:action,...args}));}
function snapshotError71(e){const msg=String(e?.message||e);return msg.includes('snapshot_limit')?'A mentési keret betelt. Törölj egy régebbi mentést.':msg.includes('save_profile_first')?'Előbb mentsd el a profilod piszkozatát.':niceError(e);}
function paintSnapshots71(kind,list){const root=$(kind+'-list71');root.replaceChildren();if(!Array.isArray(list)||!list.length){root.append(el('p','media-hint65','Még nincs mentés.'));return;}for(const item of list){const row=el('div','v71-snapshot'),label=el('div','v71-snapshot-label'),buttons=el('div','v71-snapshot-actions');label.append(el('strong','',item.name),el('small','',new Date(item.created_at).toLocaleString('hu-HU')));for(const [text,fn] of [['Betöltés',()=>restoreSnapshot71(kind,item)],['Törlés',()=>deleteSnapshot71(kind,item)]]){const b=el('button','quiet',text);b.type='button';b.onclick=fn;buttons.append(b);}row.append(label,buttons);root.append(row);}}
async function loadSnapshots71(){const seq=++snapshotSeq71,uid=user?.id,isDemo=demo;snapshotStatus71('Betöltés…');for(const kind of ['design','backup'])$(kind+'-list71').replaceChildren();try{const data=await Promise.all(['design','backup'].map(k=>snapshotRPC71(k)));if(seq!==snapshotSeq71||uid!==user?.id||isDemo!==demo)return;for(const [i,k] of ['design','backup'].entries())paintSnapshots71(k,data[i]);snapshotStatus71(demo?'Próba mód: csak a jelenlegi próbában tárolódik.':!own?.revision?'Előbb mentsd el a profilod.':'');}catch(e){if(seq===snapshotSeq71)snapshotStatus71(snapshotError71(e));}}
async function snapshotAction71(fn){if(snapshotBusy71||busy||saving||M65.isUploading())return;snapshotBusy71=true;const uid=user?.id,isDemo=demo;try{await fn(()=>uid===user?.id&&isDemo===demo);}catch(e){if(uid===user?.id&&isDemo===demo)snapshotStatus71(snapshotError71(e));}finally{snapshotBusy71=false;}}
function saveSnapshot71(kind){return snapshotAction71(async same=>{const input=$(kind+'-name71'),name=input.value.trim();if(!name){snapshotStatus71('Adj nevet a mentésnek.');input.focus();return;}const doc=formDocument();const list=await snapshotRPC71(kind,'save',{p_name:name,p_document:doc});if(!same())return;paintSnapshots71(kind,list);input.value='';snapshotStatus71('Mentés elkészült.');});}
function restoreSnapshot71(kind,item){return snapshotAction71(async same=>{if(!confirm(kind==='design'?'Betöltöd ezt a dizájnt? A widgetek és a profil tartalma megmarad.':'Visszaállítod ezt a mentést a szerkesztőbe? A jelenlegi mentetlen módosítások elvesznek. A nyilvános oldal nem változik.'))return;const doc=await snapshotRPC71(kind,'get',{p_id:item.id});if(!same()||!doc)return;if(kind==='design'){setTheme(themeData(doc));setEntry71(doc.entry71);}else{const currentSlug=$('slug').value;editor({...doc,slug:currentSlug,revision:own?.revision,published:own?.published,blocked:own?.blocked,badges71:own?.badges71});}mark();snapshotStatus71('Betöltve a szerkesztőbe. Mentsd vagy tedd közzé, ha megfelel.');});}
function deleteSnapshot71(kind,item){return snapshotAction71(async same=>{if(!confirm('Végleg törlöd ezt a mentést?'))return;const list=await snapshotRPC71(kind,'delete',{p_id:item.id});if(!same())return;paintSnapshots71(kind,list);snapshotStatus71('Mentés törölve.');});}
for(const kind of ['design','backup']){$(kind+'-save71').onclick=()=>void saveSnapshot71(kind);for(const type of ['input','change'])$(kind+'-name71').addEventListener(type,e=>e.stopPropagation());$(kind+'-name71').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void saveSnapshot71(kind);}});}

function widgetGrid71(p,preview){
 const d=themeData(p),col=colors(d);
 const grid=el('div','widget-grid');
 for(const item of asWidgets(p)){
   if(!item||item.hidden===true||!widgetReady(item)||(preview&&!widgetActive71(item)))continue;
   const type=item.type;
   if(type==='divider'){
     const line=dividerSettings(item),hr=el('hr','divider-line widget-divider full');
     hr.style.setProperty('--line-color',line.color||'color-mix(in srgb, var(--p-head-ink) 32%, transparent)');
     if(item.endAt&&!preview)hr.dataset.end71=item.endAt;hr.style.setProperty('--line-width',line.width+'px');hr.style.setProperty('--line-style',line.style);grid.append(hr);continue;
   }
   const url=['link','social','music','video','contact'].includes(type)?validUrl(item.url,!['link','contact'].includes(type)):null;
   const youtube=type==='video'&&youtubeId65(item.url);
   const a=el(url&&!preview&&!youtube?'a':'article','widget-card widget-'+type+(item.size==='half'?' half':' full'));if(item.endAt&&!preview)a.dataset.end71=item.endAt;
   if(goodColor(item.color)){
     const color=d.design==='solid'?item.color:mix(item.color,col.card,col.light ? .82 : .75);
     a.style.setProperty('--w-bg',color);a.style.setProperty('--w-ink',['minimal','outline'].includes(d.design)?col.ink:foreground(color));a.style.setProperty('--w-accent',item.color);a.classList.add('custom-widget-color');
   }
   if(url&&!preview&&!youtube){a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer nofollow ugc';}if(['link','social','music','contact'].includes(type)){a.addEventListener('click',()=>click70(p,item));a.addEventListener('auxclick',e=>{if(e.button===1)click70(p,item);});}}
   if(type==='image'&&validUrl(item.url,true)){const i=image(validUrl(item.url,true),item.title||'Kép');i.className='widget-image';i.addEventListener('error',()=>i.replaceWith(el('p','image-placeholder','A kép nem tölthető be.')));a.append(i);}
   const head=el('div','widget-heading'),chosen=safeIcon(item.icon),i=fa(chosen,autoIcon(item));
   if(i&&(chosen!=='auto'||!['image','gallery','divider','quote'].includes(type))){const wrap=el('span','widget-icon');wrap.append(i);head.append(wrap);}
   const copy=el('div','widget-copy');if(item.title&&type!=='quote'&&(type!=='divider'||item.title!==WIDGETS.divider[0]))copy.append(el('strong','widget-title',item.title));
   if(item.text&&['link','social','music','video','contact'].includes(type))copy.append(el('p','widget-text',item.text));
   if(copy.childElementCount)head.append(copy);if(url&&!youtube){const arrow=el('span','widget-arrow');const f=fa('solid:arrow-up-right-from-square');if(f)arrow.append(f);else arrow.textContent='↗';head.append(arrow);}
   if(head.childElementCount)a.append(head);
   if(youtube){const frame=el('iframe','youtube-player65');frame.title=item.title||'YouTube lejátszó';frame.src='https://www.youtube-nocookie.com/embed/'+youtube;frame.dataset.videoId=youtube;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';frame.allowFullscreen=true;frame.loading='lazy';a.append(frame);const fallback=el('a','youtube-fallback661','Megnyitás a YouTube-on');fallback.href='https://www.youtube.com/watch?v='+youtube;fallback.target='_blank';fallback.rel='noopener noreferrer';a.append(fallback);}
   if(type==='quote'){const quote=String(item.text||'').trim().replace(/^[„“”«»"']+|[„“”«»"']+$/g,'');if(quote)a.append(el('blockquote','quote-text661','„'+quote+'”'));if(item.title&&item.title!==WIDGETS.quote[0])a.append(el('p','quote-author661','– '+item.title));}

   if(type==='gallery'){const gallery=el('div','gallery-grid');for(const src of (Array.isArray(item.images)?item.images:[]).slice(0,3)){const v=validUrl(src,true);if(v){const i=image(v,item.title||'Galéria');i.addEventListener('error',()=>i.replaceWith(el('p','image-placeholder','Nem elérhető')));gallery.append(i);}}if(gallery.childElementCount)a.append(gallery);}
   if(type==='countdown'){
     const count=el('strong','countdown-value',countdown(item.url));count.dataset.date=item.url;a.append(count);
   }
   if(item.text&&!['link','social','music','video','contact','quote'].includes(type))a.append(el(type==='stat'?'strong':'p',type==='stat'?'stat-value':'widget-text',item.text));
   grid.append(a);
 }
 if(!grid.childElementCount&&preview)grid.append(el('p','full preview-empty','A kitöltött widgetek itt jelennek meg.'));
 return grid;
}
function card(holder,p,preview=false){
 const d=themeData(p),col=colors(d),c=el('div','profile-card v62 v63');
 Object.assign(c.dataset,{theme:d.theme,tone:col.light?'light':'dark',layout:d.layout,radius:d.radius,font:d.font,design:d.design,gradient:d.gradient,pattern:d.pattern,iconStyle:d.iconStyle,spacing:d.spacing,alignment:d.alignment,avatarShape:d.avatarShape});
 for(const [key,val] of Object.entries({'--p-bg1':d.bg1,'--p-bg2':d.bg2,'--p-accent':col.accent,'--p-card':col.card,'--p-ink':col.ink,'--p-muted':col.sub,'--p-head-ink':col.pageInk,'--p-head-sub':col.pageSub,'--p-head':col.card,'--p-render-gradient':col.gradient,'--p-render-pattern':col.pattern,'--p-tinted-start':col.a,'--p-tinted-end':col.z}))c.style.setProperty(key,val);
 const header=el('div','profile-header'),av=el('div','avatar',initials(p.name)),avUrl=validUrl(p.avatar,true);
 if(avUrl){const i=image(avUrl,'');i.addEventListener('error',()=>av.replaceChildren(document.createTextNode(initials(p.name))));av.replaceChildren(i);}
 const identity=el('div','profile-identity');identity.append(el(preview?'h2':'h1','',p.name||'A neved'),el('p','handle','@'+(p.slug||'felhasznalonev')));if(p.bio)identity.append(el('p','bio',p.bio));const viewCounter=counter70(p,preview);if(viewCounter)identity.append(viewCounter);const badges=el('div','profile-badges71');for(const id of (Array.isArray(p.badges71)?p.badges71:[])){const badge=badgeNames71[id];if(!badge)continue;const chip=el('span','profile-badge71 badge-'+id);chip.append(fa('solid:'+badge[1])||el('span','','◆'),el('span','',badge[0]));badges.append(chip);}if(badges.childElementCount)identity.append(badges);const heart=heartButton71(p,preview);if(heart)identity.append(heart);header.append(av,identity);c.append(header);
 const grid=widgetGrid71(p,preview);
 c.append(grid);const previous=holder.querySelector(':scope > .profile-card');if(previous&&preview&&typeof c.moveBefore==='function'){holder.append(c);const oldFrames=[...previous.querySelectorAll('iframe[data-video-id]')];for(const frame of c.querySelectorAll('iframe[data-video-id]')){const old=oldFrames.find(x=>x.dataset.videoId===frame.dataset.videoId);if(old){oldFrames.splice(oldFrames.indexOf(old),1);old.title=frame.title;frame.parentNode.moveBefore(old,frame);frame.remove();}}previous.remove();}else if(previous)previous.replaceWith(c);else holder.append(c);
 if(!preview)publicTheme(p);M65.render(holder,p,preview);
}
let rows=[];
function formDocument(){
 return {slug:$('slug').value.trim().toLowerCase(),name:$('name').value.trim(),bio:$('bio').value.trim(),avatar:$('avatar').value.trim(),
 theme:$('theme').value,accent:$('accent').value,radius:$('radius').value,font:$('font').value,layout:$('layout').value,
 bg1:$('bg1').value,bg2:$('bg2').value,design:$('style').value,gradient:$('gradient').value,pattern:$('pattern').value,iconStyle:$('icon-style').value,spacing:$('spacing').value,alignment:$('alignment').value,avatarShape:$('avatar-shape').value,
 showViews:$('show-views70').checked,showHearts:$('show-hearts71').checked,entry71:readEntry71(),media:M65.serialize(),widgets:rows.map(r=>({...r.data,images:[...r.data.images]}))};
}
function preview(){
 const doc=formDocument();card($('preview-card'),{...doc,badges71:demo?['verified','early']:own?.badges71},true);
 for(const b of document.querySelectorAll('.font-sample65'))b.setAttribute('aria-pressed',String(b.dataset.font===doc.font));
 $('bg1-value').textContent=doc.bg1.toUpperCase();$('bg2-value').textContent=doc.bg2.toUpperCase();
 $('gradient-sample').style.background=colors(themeData(doc)).gradient;
 const incomplete=rows.filter(r=>!r.data.hidden&&!widgetReady(r.data)).length;for(const r of rows){r.row.classList.toggle('widget-incomplete',!r.data.hidden&&!widgetReady(r.data));if(r.indicator){r.indicator.hidden=r.data.hidden||widgetReady(r.data);}}
 const scheduled=rows.filter(r=>!r.data.hidden&&!widgetActive71(r.data)).length; $('preview-note').textContent=scheduled?scheduled+' időzített widget jelenleg rejtett.':incomplete?incomplete+' hiányos widget nem jelenik meg a nyilvános oldalon.':'A közzétett oldal előnézete.';
 for(const b of document.querySelectorAll('#editor-templates [data-template]')){const t=themeData(TEMPLATES.find(t=>t[0]===b.dataset.template)[3]),d=themeData(doc);b.setAttribute('aria-pressed',String(Object.keys(t).every(k=>t[k]===d[k])));}
 for(const b of document.querySelectorAll('[data-design-style]'))b.setAttribute('aria-pressed',String(b.dataset.designStyle===doc.design));
 for(const b of document.querySelectorAll('[data-color-pair]'))b.setAttribute('aria-pressed',String(b.dataset.colorPair===doc.bg1+'|'+doc.bg2));
}
function updateDirty67(){ $('dirty-state67').textContent=dirty?'Nem mentett módosítások':demo?'Próba mód':'Nincs mentetlen módosítás'; $('dirty-state67').classList.toggle('unsaved67',dirty); }
function mark(){dirty=true;updateDirty67();preview();}
function switchPanel(id){
 for(const tab of document.querySelectorAll('[data-panel]')){const active=tab.dataset.panel===id;tab.setAttribute('aria-selected',String(active));$(tab.dataset.panel).hidden=!active;}
 if(id==='stats-panel70'){void loadStats70();void loadHeartCount71();}if(id==='library-panel71')void loadSnapshots71();
}
for(const tab of document.querySelectorAll('[data-panel]'))tab.onclick=()=>switchPanel(tab.dataset.panel);
$('jump-preview').onclick=()=>$('preview-area').scrollIntoView?.({behavior:'smooth',block:'start'});
$('back-editor').onclick=()=>$('editor').scrollIntoView?.({behavior:'smooth',block:'start'});
for(const [value,title] of Object.entries(STYLES)){const b=el('button','style-tile');b.type='button';b.dataset.designStyle=value;const sample=el('span','style-sample');sample.dataset.style=value;sample.append(el('i'),el('i'));b.append(sample,el('span','',title));b.onclick=()=>{$('style').value=value;mark();};$('style-tiles').append(b);}
for(const [a,b,title] of COLOR_PAIRS){const sw=el('button','color-preset');sw.type='button';sw.dataset.colorPair=a+'|'+b;sw.title=title;sw.setAttribute('aria-label',title);const color=el('span');color.style.background='linear-gradient(135deg,'+a+','+b+')';sw.append(color);sw.onclick=()=>{$('bg1').value=a;$('bg2').value=b;mark();};$('color-presets').append(sw);}
const picker65=$('widget-picker65');let widgetCategory65='all';
const widgetGroups65={links:['link','social','contact'],content:['text','music','countdown','quote','stat','divider']};
function filterWidgets65(){
 const q=normalizeSearch($('widget-search65').value);let count=0;
 for(const b of document.querySelectorAll('[data-widget]')){const show=(widgetCategory65==='all'||widgetGroups65[widgetCategory65]?.includes(b.dataset.widget))&&normalizeSearch(b.textContent+' '+b.dataset.widget).includes(q);b.hidden=!show;if(show)count++;}
 let socialCount=0;for(const b of document.querySelectorAll('[data-quick-social]')){b.hidden=!(widgetCategory65==='all'||widgetCategory65==='links')||!normalizeSearch(b.textContent).includes(q);if(!b.hidden)socialCount++;}
 for(const group of document.querySelectorAll('.widget-group661'))group.hidden=!Array.from(group.querySelectorAll('[data-widget]')).some(b=>!b.hidden);$('quick-social-title65').hidden=socialCount===0;$('quick-social').hidden=socialCount===0;$('widget-no-results65').hidden=count+socialCount!==0;
}
function setWidgetSearch69(open,focus=false){
 const toggle=$('widget-search-toggle69'),panel=$('widget-search-panel69'),input=$('widget-search65');
 toggle.setAttribute('aria-expanded',String(open));panel.hidden=!open;
 if(!open){input.value='';filterWidgets65();if(focus)toggle.focus({preventScroll:true});}
 else if(focus)input.focus({preventScroll:true});
}
$('widget-search-toggle69').onclick=()=>setWidgetSearch69($('widget-search-toggle69').getAttribute('aria-expanded')!=='true',true);
$('widget-search65').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setWidgetSearch69(false,true);}};
$('open-widget-picker').onclick=()=>{if(rows.length>=24)return;widgetCategory65='all';for(const b of document.querySelectorAll('[data-widget-cat]'))b.setAttribute('aria-pressed',String(b.dataset.widgetCat==='all'));setWidgetSearch69(false);picker65.showModal();picker65.scrollTop=0;$('widget-search-toggle69').focus({preventScroll:true});};
$('widget-picker-close65').onclick=()=>picker65.close();$('widget-search65').oninput=filterWidgets65;
for(const b of document.querySelectorAll('[data-widget-cat]'))b.onclick=()=>{widgetCategory65=b.dataset.widgetCat;for(const x of document.querySelectorAll('[data-widget-cat]'))x.setAttribute('aria-pressed',String(x===b));filterWidgets65();};
function afterWidget65(){if(picker65.open)picker65.close();rows.at(-1)?.row.scrollIntoView({behavior:'smooth',block:'nearest'});}
for(const [group,types] of Object.entries(widgetGroups65)){const section=el('section','widget-group661');section.append(el('h3','',({links:'Linkek',media:'Média',content:'Tartalom'})[group]));const grid=el('div','widget-palette');section.append(grid);$('widget-palette').append(section);for(const type of types){const [title,icon]=WIDGETS[type];const b=el('button','quiet');b.type='button';b.dataset.widget=type;if(type==='link')b.id='add-link';const i=fa('solid:'+icon);if(i)b.append(i);b.append(el('span','',title));b.onclick=()=>{const w=widget(type);if($('layout').value==='stack')w.size='full';addRow(w,true);mark();afterWidget65();};const plus=fa('solid:plus');if(plus)b.append(plus);grid.append(b);}}
for(const [brand,name] of [['instagram','Instagram'],['tiktok','TikTok'],['youtube','YouTube'],['github','GitHub'],['discord','Discord'],['spotify','Spotify']]){const b=el('button','quick-social-button');b.type='button';b.dataset.quickSocial=brand;b.title=name+' hozzáadása';b.append(fa('brands:'+brand),el('span','',name));b.onclick=()=>{addRow(widget('social',{title:name,icon:'brands:'+brand,size:$('layout').value==='stack'?'full':'half'}),true);mark();afterWidget65();};$('quick-social').append(b);}
function addRow(item={},open=false){
 if(rows.length>=24){note('Legfeljebb 24 widget adható meg.',true);return;}
 const data=widget(Object.hasOwn(WIDGETS,item.type)?item.type:'link',{...item});data.icon=safeIcon(data.icon);data.color=goodColor(data.color)?data.color:'';data.images=Array.isArray(data.images)?data.images.slice(0,3):[];
 const row=el('div','link-row'),fields=el('div','fields'),controls=el('div','controls'),head=el('div','widget-row-top'),grip=el('span','drag-grip','⠿'),toggle=el('button','row-toggle'),labelText=el('span','',data.title||WIDGETS[data.type][0]);
 grip.draggable=true;grip.title='Húzd át a widgetet';toggle.type='button';const typeIcon=fa('solid:'+WIDGETS[data.type][1]);if(typeIcon)toggle.append(typeIcon);toggle.append(labelText,el('span','row-chevron','⌄'));head.append(grip,toggle,controls);row.append(head,fields);fields.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.onclick=()=>{fields.hidden=!fields.hidden;toggle.setAttribute('aria-expanded',String(!fields.hidden));};
 const indicator=el('span','widget-incomplete-chip','Hiányos');toggle.insertBefore(indicator,toggle.lastChild);const r={row,data,indicator};
 grip.ondragstart=e=>{dragRow=r;e.dataTransfer.setData('text/plain','widget');e.dataTransfer.effectAllowed='move';};
 grip.ondragend=()=>{dragRow=null;};row.ondragover=e=>{if(dragRow)e.preventDefault();};row.ondrop=e=>{if(!dragRow)return;e.preventDefault();const i=rows.indexOf(dragRow),j=rows.indexOf(r);if(i!==j&&i>=0&&j>=0){rows.splice(i,1);rows.splice(j,0,dragRow);reorder();mark();}dragRow=null;};
 let updateIcon=()=>{};
 const field=(title,key,inputType='text',max=80,target=fields)=>{const label=el('label','',title),input=el(inputType==='textarea'?'textarea':'input');if(inputType!=='textarea')input.type=inputType;
  if(inputType==='datetime-local'){const d=new Date(data[key]);if(Number.isFinite(d.getTime()))input.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  else{input.value=data[key]||'';input.maxLength=max;}
  input.setAttribute('aria-label',title+' – '+WIDGETS[data.type][0]);input.oninput=()=>{if(inputType==='datetime-local'){const d=new Date(input.value);data[key]=input.value&&Number.isFinite(d.getTime())?d.toISOString().slice(0,16)+'Z':'';}else data[key]=input.value;if(key==='title')labelText.textContent=data.title||WIDGETS[data.type][0];if(key==='url')updateIcon();mark();};label.append(input);target.append(label);};
 if(data.type==='divider'){
  const line=dividerSettings(data),opts=el('div','divider-settings');
  const colorLabel=el('label','','Vonalszín'),color=el('input');color.type='color';color.value=line.color||'#a9b0c1';
  const reset=el('button','text-btn','Automatikus szín');reset.type='button';colorLabel.append(color,reset);
  const widthLabel=el('label','','Vastagság'),width=el('input'),readout=el('output','line-readout',line.width+' px');width.type='range';width.min=line.style==='double'?'3':'1';width.max='8';width.step='1';width.value=String(line.width);width.setAttribute('aria-label','Vonal vastagsága');widthLabel.append(width,readout);
  const styleLabel=el('label','','Vonalstílus'),styles=el('select');styles.setAttribute('aria-label','Vonalstílus');
  for(const [v,t] of [['solid','Folytonos'],['dashed','Szaggatott'],['dotted','Pontozott'],['double','Dupla']]){const opt=el('option','',t);opt.value=v;styles.append(opt);}styles.value=line.style;styleLabel.append(styles);
  const sample=el('div','divider-sample'),hr=el('hr');sample.append(hr);
  function updateLine(){writeDivider(data,line);const actual=dividerSettings(data);line.width=actual.width;width.min=line.style==='double'?'3':'1';width.value=String(line.width);readout.value=line.width+' px';hr.style.borderTop=line.width+'px '+line.style+' '+(line.color||'#a9b0c1');}
  color.oninput=()=>{line.color=color.value;updateLine();mark();};reset.onclick=()=>{line.color='';color.value='#a9b0c1';updateLine();mark();};width.oninput=()=>{line.width=Number(width.value);updateLine();mark();};styles.onchange=()=>{line.style=styles.value;updateLine();mark();};
  opts.append(colorLabel,widthLabel,styleLabel);fields.append(opts,sample);updateLine();
 }else{
 field('Cím','title');field(data.type==='stat'?'Érték (pl. 1 200)':'Leírás','text',data.type==='stat'?'text':'textarea',500);
 if(['link','social','image','contact','music','video','countdown'].includes(data.type)){
  field(data.type==='countdown'?'Időpont (helyi idő)':data.type==='contact'?'mailto: vagy tel:':data.type==='image'?'Kép HTTPS-címe':'Link címe','url',data.type==='countdown'?'datetime-local':'text',500);
 }
 if(data.type==='gallery')for(let j=0;j<3;j++){const label=el('label','','Kép '+(j+1)+' HTTPS-címe'),input=el('input');input.type='url';input.maxLength=500;input.value=data.images[j]||'';input.oninput=()=>{while(data.images.length<3)data.images.push('');data.images[j]=input.value;mark();};label.append(input);fields.append(label);}
 const appearance=el('div','widget-appearance');const iconLabel=el('label','','Ikon'),iconButton=el('button','quiet icon-select-btn');iconButton.type='button';iconLabel.append(iconButton);
 updateIcon=()=>{iconButton.replaceChildren();const i=fa(safeIcon(data.icon),autoIcon(data));if(i)iconButton.append(i);iconButton.append(el('span','',data.icon==='auto'?'Automatikus':data.icon==='none'?'Nincs ikon':data.icon.split(':')[1]));};
 updateIcon();iconButton.onclick=()=>openIconPicker(data.icon,value=>{data.icon=value;updateIcon();mark();});appearance.append(iconLabel);
 const colorLabel=el('label','','Saját kártyaszín'),color=el('input');color.type='color';color.value=data.color||'#26334d';const reset=el('button','text-btn','Alapértelmezett');reset.type='button';color.oninput=()=>{data.color=color.value;mark();};reset.onclick=()=>{data.color='';color.value='#26334d';mark();};colorLabel.append(color,reset);appearance.append(colorLabel);fields.append(appearance);
 const sizeLabel=el('div','widget-size-field'),legend=el('span','size-legend','Widget szélessége'),choices=el('div','widget-size-choices');
 for(const [v,t,desc] of [['half','Fél sor','Két kártya egymás mellett'],['full','Teljes sor','Egy kártya az egész sorban']]){
  const b=el('button','widget-size-option');b.type='button';b.dataset.widgetSize=v;b.setAttribute('aria-pressed',String(data.size===v));
  const drawing=el('span','size-drawing');drawing.dataset.size=v;drawing.setAttribute('aria-hidden','true');drawing.append(el('i'));if(v==='half')drawing.append(el('i'));
  b.append(drawing,el('strong','',t),el('small','',desc));
  b.onclick=()=>{data.size=v;for(const x of choices.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.widgetSize===v));mark();};
  choices.append(b);
 }
 sizeLabel.append(legend,choices);fields.append(sizeLabel);
 }
 const timing=el('details','v71-schedule');timing.append(el('summary','','Időzített megjelenés'));field('Megjelenés kezdete (helyi idő)','startAt','datetime-local',80,timing);field('Megjelenés vége (helyi idő)','endAt','datetime-local',80,timing);timing.append(el('small','media-hint65','Üres mező = nincs korlát. A kezdő és záró időpontot a rendszer UTC-ben tárolja.'));timing.open=!!(data.startAt||data.endAt);fields.append(timing);
 const hide=el('label','widget-check'),check=el('input');check.type='checkbox';check.checked=data.hidden===true;check.onchange=()=>{data.hidden=check.checked;row.classList.toggle('widget-hidden',data.hidden);mark();};hide.append(check,el('span','','Elrejtés'));fields.append(hide);row.classList.toggle('widget-hidden',data.hidden===true);
 const button=(txt,title,fn)=>{const b=el('button','quiet',txt);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;controls.append(b);};
 function move(d){const i=rows.indexOf(r),j=i+d;if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];reorder();mark();}
 button('↑','Widget feljebb',()=>move(-1));button('↓','Widget lejjebb',()=>move(1));button('⧉','Widget másolása',()=>{addRow({...data,images:[...data.images]},true);mark();});button('×','Widget törlése',()=>{rows=rows.filter(x=>x!==r);row.remove();reorder();mark();});
 rows.push(r);$('link-editor').append(row);reorder();
}
function reorder(){for(const r of rows)$('link-editor').append(r.row);$('widget-empty65').hidden=rows.length>0;$('open-widget-picker').disabled=rows.length>=24;$('widget-count').textContent=rows.length+' / 24';for(const b of document.querySelectorAll('[data-widget],[data-quick-social]'))b.disabled=rows.length>=24;preview();}
let usageUser64=null,usageAt64=0,usagePending64=false;
async function touchUsage64(){
 const uid=user?.id;if(!uid||recovery||!db||!navigator.onLine||demo||document.body.dataset.view!=='workspace')return;
 if(usageUser64===uid&&(usagePending64||Date.now()-usageAt64<900000))return;
 usageUser64=uid;usagePending64=true;usageAt64=Date.now();
 try{const result=await db.rpc('mandoki_account_touch_v64',{p_service:'profiles',p_user:uid});if(result.error&&usageUser64===uid)usageAt64=Date.now()-840000;}
 catch{if(usageUser64===uid)usageAt64=Date.now()-840000;}
 finally{if(usageUser64===uid)usagePending64=false;}
}
function editor(p){
 clearStats70();$('show-views70').checked=p?.showViews===true;$('show-hearts71').checked=p?.showHearts===true;setEntry71(p?.entry71);profileHeartCount71=null;heartSeq71++;$('heart-total71').textContent='Összes szív: –';
 show('workspace');if(!demo)void touchUsage64();document.title='Saját oldal – Mandoki Profiles';
 $('workspace-title').textContent=demo?'Próba szerkesztő':p?'Profilstúdió':'Saját oldal létrehozása';
 $('workspace-description').textContent=demo?'A próba nem ment adatokat. A publikáláshoz lépj be.':'A piszkozat mentése nem módosítja a nyilvános oldalt.';
 $('slug').value=p?.slug||account?.username||'';$('slug').readOnly=!!p?.revision&&!demo;$('name').value=p?.name||account?.display_name||user?.user_metadata?.nickname||'';$('bio').value=p?.bio||'';$('avatar').value=p?.avatar||'';
 const d=themeData(p||TEMPLATES[0][3]);setTheme(d);M65.load(p);
 $('publish-state').textContent=demo?'Próba mód · nincs online mentés':p?.blocked?'Letiltva · csak piszkozat menthető':p?.published?'Nyilvános változat elérhető':'Még nincs közzétéve';
 $('rename-slug').hidden=demo||!p?.revision;$('rename-slug').disabled=!!p?.blocked;$('account-settings').hidden=demo||!user||!account; $('publish').disabled=!!p?.blocked;$('unpublish').hidden=demo||!p?.published;$('delete-page').hidden=demo||!p?.revision||!!p.blocked;$('open-page').hidden=demo||!p?.revision;$('cancel').hidden=!p?.revision&&!demo;
 $('publish-state').dataset.state=demo?'demo':p?.blocked?'blocked':p?.published?'public':'draft';
 $('page-management67').hidden=demo||!user;$('slug-hint671').hidden=$('slug').readOnly;$('page-management67').open=false;
 $('cancel').textContent=demo?'Próba bezárása':'Mégse';
 $('save').textContent=demo?'Belépés a mentéshez':'Piszkozat mentése';$('publish').textContent=demo?'Saját profil készítése':'Közzététel';
 if(p?.revision)$('open-page').href=pageUrl(p.slug);
 rows=[];$('link-editor').replaceChildren();for(const item of asWidgets(p))addRow(item);reorder();dirty=false;updateDirty67();if(!$('library-panel71').hidden)void loadSnapshots71();if(!$('stats-panel70').hidden){void loadStats70();void loadHeartCount71();}else if(p?.showViews===true&&!demo&&own?.revision)void loadStats70();
}
function cleanHandle(v){return String(v||'').trim().toLowerCase();}
function normalizeSlug(){ $('slug').value=cleanHandle($('slug').value).replace(/[^a-z0-9-]/g,''); }
for(const id of ['username','account-username','rename-input'])$(id).addEventListener('input',()=>{$(id).value=$(id).value.toLowerCase().replace(/[^a-z0-9-]/g,'');});

$('slug').addEventListener('input',normalizeSlug);$('editor').addEventListener('input',mark);$('editor').addEventListener('change',mark);
$('desktop-preview').onclick=()=>{$('preview-frame').classList.remove('mobile');$('desktop-preview').setAttribute('aria-pressed','true');$('mobile-preview').setAttribute('aria-pressed','false');preview();};
$('mobile-preview').onclick=()=>{$('preview-frame').classList.add('mobile');$('desktop-preview').setAttribute('aria-pressed','false');$('mobile-preview').setAttribute('aria-pressed','true');preview();};
let demoDraft=null;
function startDemo(t=TEMPLATES[0]){demo=true;demoSnapshots71={design:[],backup:[]};demoHeart71=false;demoHeartCount71=0;switchPanel('profile-panel');editor({slug:'pelda',name:'Saját profilod',bio:'Rólam, a projektjeimről és a kedvenc dolgaimról.',...t[3],widgets:[widget('social',{title:'Instagram',url:'https://instagram.com/'}),widget('text',{title:'Bemutatkozás',text:'Itt oszthatod meg, ami fontos neked.'}),widget('stat',{title:'Projektek',text:'12'}),widget('music',{title:'Kedvenc zenék',url:'https://open.spotify.com/',icon:'brands:spotify'})].map(w=>t[3].layout==='stack'?{...w,size:'full'}:w)});if(t!==TEMPLATES[0])switchPanel('design-panel');note('Próba mód: szabadon szerkesztheted, de nem menti online.');window.scrollTo(0,0);}
$('demo').onclick=()=>startDemo();
$('start-free').onclick=()=>{authMode('register');if(!openLandingPanel('auth'))$('auth-card').scrollIntoView({behavior:'smooth',block:'center'});$('username').focus({preventScroll:true});};
function authMode(next){
 mode=next;$('auth-form').dataset.authMode=next;const reg=next==='register',login=next==='login',confirm=next==='confirm',forgot=next==='forgot',recoverCode=next==='recover-code',newPassword=next==='new-password';
 const titles={login:'Bejelentkezés',register:'Regisztráció',confirm:'E-mail megerősítése',forgot:'Jelszó visszaállítása','recover-code':'Megerősítő kód','new-password':'Új jelszó'};
 const submits={login:'Bejelentkezés',register:'Fiók létrehozása',confirm:'Megerősítés',forgot:'Kód kérése','recover-code':'Ellenőrzés','new-password':'Jelszó mentése'};
 $('auth-title').textContent=titles[next];$('auth-submit').textContent=submits[next];
 $('auth-note').textContent=confirm||recoverCode?'Írd be az e-mailben kapott kódot.':newPassword?'Adj meg egy legalább 8 karakteres új jelszót.':login?'A meglévő mandoki.hu fiókodat is használhatod.':reg?'Hozd létre a fiókodat a saját profilodhoz.':'Add meg a fiókodhoz tartozó e-mail-címet.';
 for(const [id,visible] of [['username',reg],['nickname',reg],['email',reg||login||forgot],['password',reg||login||newPassword],['otp',confirm||recoverCode]]){$(id+'-label').hidden=!visible;$(id).required=visible;}
 $('password').autocomplete=reg||newPassword?'new-password':'current-password';$('password').value='';$('otp').value='';
 $('auth-toggle').textContent=login?'Nincs fiókod? Regisztrálj':'Vissza a bejelentkezéshez';$('auth-toggle').hidden=newPassword;
 $('forgot').hidden=!login;$('auth-resume').hidden=!login;$('resend').hidden=!(confirm||recoverCode);
}
$('auth-toggle').onclick=()=>{note();authMode(mode==='login'?'register':'login');};
$('forgot').onclick=()=>{note();authMode('forgot');};
$('auth-resume').onclick=()=>{if(!$('email').checkValidity()||!$('email').value.trim()){$('email').reportValidity();return;}pendingEmail=$('email').value.trim();authMode('confirm');note('Írd be a korábban kapott kódot, vagy kérj újat.');};
$('resend').onclick=()=>run(async()=>{if(mode==='confirm')check(await db.auth.resend({type:'signup',email:pendingEmail}));else check(await db.auth.resetPasswordForEmail(pendingEmail));note('Ha a kód küldhető, az e-mail hamarosan megérkezik.');});
$('auth-form').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(!db)throw Error('connection');
 const email=$('email').value.trim(),password=$('password').value,nickname=$('nickname').value.trim(),username=cleanHandle($('username').value),token=$('otp').value.trim();
 if(mode==='register'){
   if(nickname.length<2||nickname.length>24||password.length<8){note('A becenév 2–24, a jelszó legalább 8 karakteres legyen.',true);return;}
   const nameCheck=nickname.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[013457@$]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s'})[c]).replace(/[^a-z]/g,'');
   if(/(?:kurva|baszd|bazdmeg|geci|fasz|picsa|szar|kocsog|rohadek|ciganyoz|fuck|shit|bitch|cunt|asshole|motherfucker|nigger|faggot)/.test(nameCheck)){note('Válassz másik becenevet.',true);return;}
   if(!check(await db.rpc('mandoki_username_available_v631',{p_username:username})))throw Error('username_taken');
   const data=check(await db.auth.signUp({email,password,options:{data:{nickname,mandoki_username:username,mandoki_service:'profiles'}}}));
   if(data.session){await db.auth.signOut({scope:'local'});note('Az e-mailes megerősítés nincs beállítva. Kérd az admin segítségét.',true);return;}
   pendingEmail=email;authMode('confirm');note('Ellenőrizd a postaládádat és a spam mappát.');
 }else if(mode==='confirm'){
   const data=check(await db.auth.verifyOtp({email:pendingEmail,token,type:'email'}));await changeUser(data.user,true);
 }else if(mode==='login'){
   const data=check(await db.auth.signInWithPassword({email,password}));await changeUser(data.user,true);
 }else if(mode==='forgot'){
   pendingEmail=email;check(await db.auth.resetPasswordForEmail(email));authMode('recover-code');note('Ha a fiók létezik, megérkezik a visszaállítási kód.');
 }else if(mode==='recover-code'){
   recovery=true;try{check(await db.auth.verifyOtp({email:pendingEmail,token,type:'recovery'}));}catch(e){recovery=false;throw e;}authMode('new-password');
 }else if(mode==='new-password'){
   const data=check(await db.auth.updateUser({password}));recovery=false;await changeUser(data.user,true);note('A jelszavad módosítva.');
 }
});};
async function refresh(){
 const id=++epoch,uid=user?.id;clearStats70();publicVisit70=null;clearSchedule71();own=null;account=null;dirty=false;$('edit').hidden=true;$('logout').hidden=!user;
 if(recovery){show('landing');authMode('new-password');openLandingPanel('auth');return;}
 try{
   const [mine,other,identity]=await Promise.all([uid?db.rpc('mandoki_profile_me_v611'):Promise.resolve({data:null}),route?db.rpc('mandoki_profile_public_v611',{p_slug:route}):Promise.resolve({data:null}),uid?db.rpc('mandoki_account_me_v631'):Promise.resolve({data:null})]);
   if(id!==epoch||user?.id!==uid)return;
   // A private lookup failure must not hide a valid public profile or grant editing.
   own=mine.error?null:mine.data;account=identity.error?null:identity.data;
   if(route){
     if(other.error)throw other.error;
     const isOwner=!!own&&own.slug===route,p=other.data||(isOwner?own:null);
     if(!p){show('empty-view');note();return;}
     card($('public-card'),other.data?p:{...p,widgets:asWidgets(p).filter(w=>widgetActive71(w))});show('public-view');if(other.data){visit70(other.data);void mountHeart71(other.data);armSchedule71(other.data);}$('share').hidden=!other.data;document.title='@'+(p.username||(isOwner&&account?.username)||p.slug||route);$('edit').hidden=!isOwner;$('create-link').hidden=isOwner;syncHeader672('public-view');
     note(isOwner&&own.blocked?'A közzététel letiltva. Csak te láthatod a piszkozatot.':isOwner&&!own.published?'Privát piszkozat. Csak te láthatod.':'');
   }else if(user){
     if(mine.error)throw mine.error;if(identity.error)throw identity.error;
     if(demoDraft&&!own&&account){if(!demoDraft.slug||demoDraft.slug==='pelda')demoDraft.slug=account.username;if(!demoDraft.name||demoDraft.name==='Saját profilod')demoDraft.name=account.display_name;}
     editor(own||demoDraft);if(demoDraft&&!own){note('A próbában készített oldalad betöltve. Mentsd vagy tedd közzé!');}else note();demoDraft=null;
   }else{show('landing');authMode('login');note();}
 }catch(e){if(id===epoch){show(route?'empty-view':'landing');note(niceError(e),true);}}
}
async function changeUser(next,force=false){
 const old=user?.id;if(old!==next?.id){M65.clearSession();snapshotSeq71++;heartSeq71++;demoSnapshots71={design:[],backup:[]};}user=next||null;if(user)demo=false;
 if(recovery){$('logout').hidden=true;return;}
 if(!force&&initialized&&old===user?.id)return;initialized=true;
 await refresh();
}
$('logout').onclick=()=>run(async()=>{check(await db.auth.signOut({scope:'local'}));recovery=false;await changeUser(null,true);});
$('edit').onclick=()=>{if(user&&own&&own.slug===route)editor(own);};
$('cancel').onclick=()=>{if(demo){demo=false;dirty=false;show('landing');authMode('login');note();}else if(own&&(!dirty||confirm('Eldobod a nem mentett változtatásokat?')))location.assign(pageUrl(own.slug));};
// Account name and profile address are deliberately independent. Renaming a
// published address must not publish unsaved edits or reset the current editor.
const accountDialog=$('account-dialog'),renameDialog=$('rename-dialog');
$('account-settings').onclick=()=>{if(!user||!account)return;$('account-username').value=account.username;$('account-display').value=account.display_name;$('account-feedback').textContent='';accountDialog.showModal();void loadDelete64();};
let deleteStatus64=null,deleteBusy64=false,deleteSeq64=0;
function renderDelete64(){
 $('account-delete-request').disabled=deleteBusy64||!['none','rejected'].includes(deleteStatus64);
 $('account-delete-cancel').hidden=deleteStatus64!=='pending';$('account-delete-cancel').disabled=deleteBusy64;
 $('account-delete-status').textContent=({pending:'A kérelem adminisztrátori jóváhagyásra vár.',rejected:'Az előző kérelmet elutasították. Új kérelmet küldhetsz.',protected:'Az adminisztrátori fiók innen nem törölhető.',none:'Nincs függőben lévő kérelmed.',error:'A kérelem állapota nem tölthető be. Nyisd meg újra a fiókbeállításokat.'})[deleteStatus64]||'Betöltés…';
}
async function loadDelete64(){const uid=user?.id,seq=++deleteSeq64;deleteStatus64=null;renderDelete64();if(!uid)return;
 try{const state=check(await db.rpc('game_deletion_status_v22'));if(user?.id===uid&&seq===deleteSeq64)deleteStatus64=['pending','rejected','protected','none'].includes(state)?state:'error';}catch{if(user?.id===uid&&seq===deleteSeq64)deleteStatus64='error';}
 if(user?.id===uid&&seq===deleteSeq64)renderDelete64();
}
async function changeDelete64(cancel){
 const uid=user?.id;if(!uid||deleteBusy64||(cancel?deleteStatus64!=='pending':!['none','rejected'].includes(deleteStatus64)))return;
 if(!confirm(cancel?'Visszavonod a törlési kérelmet?':'A TELJES mandoki.hu-fiókod törlését kéred. Jóváhagyás után a saját oldalad, korábbi címeid és minden kapcsolódó felhőadat végleg törlődik. Biztosan kéred?'))return;
 deleteBusy64=true;renderDelete64();
 try{check(await db.rpc(cancel?'game_cancel_deletion_v22':'game_request_deletion_v22'));if(user?.id===uid)await loadDelete64();}
 catch(e){if(user?.id===uid){await loadDelete64();$('account-delete-status').textContent=niceError(e);}}
 finally{deleteBusy64=false;renderDelete64();}
}
$('account-delete-request').onclick=()=>void changeDelete64(false);$('account-delete-cancel').onclick=()=>void changeDelete64(true);
$('account-close').onclick=()=>accountDialog.close();
$('account-form').onsubmit=async e=>{e.preventDefault();if(!user||!account||busy)return;const uid=user.id,old={...account},n=cleanHandle($('account-username').value),display=$('account-display').value.trim();if(!slugPattern.test(n)||reserved.has(n)){$('account-feedback').textContent=niceError('username_invalid');return;}busy=true;const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;$('account-feedback').textContent='Mentés…';try{const result=check(await db.rpc('mandoki_account_update_v631',{p_username:n===old.username?null:n,p_display_name:display===old.display_name?null:display}));if(user?.id!==uid)return;account=result;if(!own){if($('slug').value===old.username)$('slug').value=result.username;if($('name').value===old.display_name)$('name').value=result.display_name;preview();}accountDialog.close();note('A fiókadataid módosítva.');}catch(e){$('account-feedback').textContent=niceError(e);}finally{busy=false;button.disabled=false;}};
$('rename-slug').onclick=()=>{if(!own||own.blocked||!user)return;$('rename-input').value=own.slug;$('rename-feedback').textContent='';renameDialog.showModal();};
$('rename-close').onclick=()=>renameDialog.close();
$('rename-form').onsubmit=async e=>{e.preventDefault();if(!own||!user||busy)return;const slug=cleanHandle($('rename-input').value),uid=user.id,rev=own.revision;if(!slugPattern.test(slug)||reserved.has(slug)){$('rename-feedback').textContent=niceError('invalid_slug');return;}if(slug===own.slug){renameDialog.close();return;}busy=true;const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;$('rename-feedback').textContent='Mentés…';try{const result=check(await db.rpc('mandoki_profile_rename_v631',{p_slug:slug,p_revision:rev}));if(user?.id!==uid)return;own=result;route=result.slug;$('slug').value=route;$('open-page').href=pageUrl(route);history.replaceState(null,'','/u/'+route);preview();renameDialog.close();note('Az új profilcímed: '+pageUrl(route));}catch(e){$('rename-feedback').textContent=niceError(e);}finally{busy=false;button.disabled=false;}};
const shareDialog=$('share-dialog');
$('share').onclick=()=>{
 const link=pageUrl(route);$('share-url').value=link;$('share-feedback').textContent='';$('share-native').hidden=typeof navigator.share!=='function';
 try{const q=window.qrcode(0,'M');q.addData(link);q.make();const n=q.getModuleCount(),canvas=$('qr-canvas'),scale=Math.max(1,Math.floor(320/(n+8))),size=(n+8)*scale;canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,size,size);ctx.fillStyle='#080a10';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))ctx.fillRect((c+4)*scale,(r+4)*scale,scale,scale);$('qr-download').disabled=false;canvas.hidden=false;}catch{$('qr-download').disabled=true;$('qr-canvas').hidden=true;$('share-feedback').textContent='A QR-kód nem érhető el. A link megosztható.';}
 if(!shareDialog.open)shareDialog.showModal();
};
$('share-close').onclick=()=>shareDialog.close();
$('share-copy').onclick=async()=>{try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText($('share-url').value);else{$('share-url').select();if(!document.execCommand('copy'))throw Error();}$('share-feedback').textContent='A link kimásolva.';}catch{$('share-url').select();$('share-feedback').textContent='A link kijelölve. Másold ki kézzel.';}};
$('qr-download').onclick=()=>{const a=el('a');a.href=$('qr-canvas').toDataURL('image/png');a.download=route+'-qr.png';a.click();};
$('share-native').onclick=async()=>{try{await navigator.share({title:document.title,url:$('share-url').value});}catch(e){if(e.name!=='AbortError')$('share-feedback').textContent='A megosztás nem sikerült.';}};
async function deletePage68(){
 if(!user||own?.blocked||!confirm('Végleg törlöd a profiloldaladat és feltöltött fájljait? A közös fiók és a játékadatok megmaradnak.'))return;
 const uid=user.id;
 try{
 if(own?.revision){check(await db.rpc('mandoki_page_delete_v61',{p_revision:own.revision}));own=null;dirty=false;}
 const paths=check(await db.rpc('mandoki_page_media_delete_list_v68'));
 if(user?.id!==uid)throw Error('A fiók megváltozott.');
 if(paths.length){const r=await db.storage.from('mandoki-profile-media-v65').remove(paths);if(r.error)throw r.error;}
 if(check(await db.rpc('mandoki_page_media_delete_list_v68')).length)throw Error('A médiafájlok törlése nem teljes.');
 location.assign('/profil/');
 }catch(e){$('page-delete-status68').textContent='A törlés nem teljes: '+niceError(e)+' Próbáld újra a fiókbeállításokban.';note($('page-delete-status68').textContent,true);}
}
$('delete-page').onclick=()=>run(deletePage68);
$('account-delete-page68').onclick=()=>run(deletePage68);
async function saveProfile(action){
 if(demo){demoDraft=formDocument();demo=false;dirty=false;show('landing');authMode(action==='publish'?'register':'login');note('Jelentkezz be vagy regisztrálj a saját oldalad mentéséhez.');openLandingPanel('auth');return;}
 if(!user||recovery){note('Jelentkezz be újra.',true);return;}
 if(M65.isUploading()){note('Várd meg a médiafájl feltöltését.',true);return;}
 if(saving||busy)return;
 saving=true;
 await run(async()=>{
  const doc=formDocument(),uid=user.id;
  if(!slugPattern.test(doc.slug)||(reserved.has(doc.slug)&&own?.slug!==doc.slug)){switchPanel('profile-panel');throw Error('invalid_slug');}
  if(doc.name.length<2||doc.name.length>60||doc.bio.length>240||!goodColor(doc.accent)||!goodColor(doc.bg1)||!goodColor(doc.bg2)){switchPanel('profile-panel');throw Error('invalid_profile');}
  if(doc.avatar){doc.avatar=validUrl(doc.avatar,true);if(!doc.avatar||doc.avatar.length>500)throw Error('invalid_avatar');}
  for(const w of doc.widgets){
   if(w.startAt&&w.endAt&&Date.parse(w.startAt)>=Date.parse(w.endAt)){switchPanel('widgets-panel');throw Error('invalid_schedule');}
   if(['link','contact','music','image','social','video'].includes(w.type)&&w.url){const val=validUrl(w.url.replace(/^tel:(.*)$/,(_,v)=>'tel:'+v.replace(/ /g,'')),!['link','contact'].includes(w.type));if(!val||val.length>500||(w.type==='contact'&&!/^(mailto:|tel:)/.test(val)))throw Error('invalid_links');w.url=val;}
   if(w.type==='countdown'&&w.url&&!Number.isFinite(Date.parse(w.url)))throw Error('invalid_links');
   if(w.type==='gallery'){w.images=w.images.map(v=>String(v||'').trim()).filter(Boolean).map(v=>{const u=validUrl(v,true);if(!u||u.length>500)throw Error('invalid_links');return u;});}else w.images=[];
  }
  if(action==='publish'){const incomplete=doc.widgets.filter(w=>!w.hidden&&!widgetReady(w)).length;const msg=incomplete?incomplete+' hiányos widget egyelőre nem jelenik meg. A kitöltött tartalmak nyilvánosak lesznek. Közzéteszed?':'A látható tartalmakat bárki elérheti a profilcímeden. Közzéteszed?';if(!confirm(msg))return;}
  if(action==='unpublish'&&!confirm('A nyilvános oldal eltűnik, a piszkozat megmarad. Folytatod?'))return;
  const result=check(await db.rpc('mandoki_profile_save_v611',{p_document:doc,p_revision:own?.revision||0,p_action:action}));
  if(user?.id!==uid)return;own=result;dirty=false;route=result.slug;history.replaceState(null,'','/u/'+route);editor(own);
  note(action==='publish'?'A profilod nyilvános: '+pageUrl(route):action==='unpublish'?'A profil már nem nyilvános.':'Piszkozat mentve. A nyilvános oldal nem változott.');
 });
 saving=false;if(own?.blocked)$('publish').disabled=true;
}
$('editor').onsubmit=e=>{e.preventDefault();void saveProfile('save');};
$('publish').onclick=()=>void saveProfile('publish');$('unpublish').onclick=()=>void saveProfile('unpublish');
window.addEventListener('online',()=>void touchUsage64());window.addEventListener('focus',()=>void touchUsage64());setInterval(()=>{if(!document.hidden)void touchUsage64();},60000);
window.addEventListener('beforeunload',e=>{if(dirty&&!demo){e.preventDefault();e.returnValue='';}});
setInterval(()=>{for(const n of document.querySelectorAll('.countdown-value'))n.textContent=countdown(n.dataset.date);if(document.body.dataset.view==='workspace'&&rows.some(r=>r.data.startAt||r.data.endAt))preview();},15000);
M65.init({db:()=>db,user:()=>user,demo:()=>demo,mark,note});
if(route&&!slugPattern.test(route)){show('empty-view');note();return;}
const cfg=window.GAME_ACCOUNT_CONFIG;
if(!cfg?.url||!cfg?.key||!window.supabase||cfg.url.includes('PROJECT-REF')||cfg.key.includes('REPLACE_ME')){
 show(route?'empty-view':'landing');note('A mandoki.hu fiókrendszer konfigurációja még nem érhető el.',true);return;
}
try{
 db=window.supabase.createClient(cfg.url,cfg.key);
 db.auth.onAuthStateChange((event,session)=>{setTimeout(()=>{
   if(event==='PASSWORD_RECOVERY'){recovery=true;user=session?.user||null;show('landing');authMode('new-password');openLandingPanel('auth');$('logout').hidden=true;return;}
   if(event==='SIGNED_OUT'){recovery=false;demo=false;}
   // The form already handles explicit login / OTP; ignore duplicate event during it.
   if(busy&&event!=='SIGNED_OUT')return;
   void changeUser(session?.user||null);
 },0);});
 db.auth.getSession().then(r=>{const data=check(r);if(!initialized)void changeUser(data.session?.user||null);}).catch(e=>{show(route?'empty-view':'landing');note(niceError(e),true);});
}catch(e){show(route?'empty-view':'landing');note(niceError(e),true);}
})();

;
