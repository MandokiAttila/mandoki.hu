(() => {
'use strict';
const $=id=>document.getElementById(id);
const slugPattern=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const reserved=new Set(['admin','mandoki','mandoki-hu','mandokiattila','mandoki-attila','support','help','login','register','sajat','index','api','system','moderator']);
const themes=new Set(['classic','midnight','ocean','forest','light']);
const pathMatch=location.pathname.match(/^\/(?:profil|u)\/([a-z0-9-]+)\/?$/);
const querySlug=new URLSearchParams(location.search).get('u');
let route=pathMatch?.[1]||querySlug||'', db=null, user=null, own=null, mode='login', pendingEmail='', busy=false, epoch=0, recovery=false, initialized=false, demo=false, dirty=false, dragRow=null, saving=false;
if(querySlug&&slugPattern.test(querySlug)&&!pathMatch)history.replaceState(null,'','/u/'+querySlug+location.hash);
const note=(s='',error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error);};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const pageUrl=s=>location.origin+'/u/'+s;
const show=id=>{['landing','public-view','empty-view','workspace'].forEach(k=>$(k).hidden=k!==id);if(id!=='public-view')clearPublicTheme();};
const check=r=>{if(r.error)throw r.error;return r.data;};
function niceError(e){
 const s=String(e?.message||e||'');
 const messages={slug_taken:'Ez az egyedi cím már foglalt.',invalid_slug:'Ez a cím nem megengedett.',invalid_profile:'Ellenőrizd a profilmezőket.',invalid_avatar:'A profilképhez érvényes HTTPS-cím szükséges.',invalid_links:'Egy link címe vagy felirata érvénytelen.',verified_email_required:'Erősítsd meg az e-mail-címedet.',page_conflict:'Közben megváltozott az oldalad. Frissítsd az oldalt mentés előtt.',authentication_required:'Jelentkezz be újra.',page_blocked:'Az adminisztrátor letiltotta a közzétételt.'};
 for(const [key,msg] of Object.entries(messages))if(s.includes(key))return msg;
 if(/invalid login credentials/i.test(s))return 'Hibás e-mail-cím vagy jelszó.';
 if(/email not confirmed/i.test(s))return 'Az e-mail-cím még nincs megerősítve.';
 if(/token.*(expired|invalid)|otp.*expired/i.test(s))return 'Érvénytelen vagy lejárt kód.';
 if(/rate limit|too many|security purposes/i.test(s))return 'Túl sok próbálkozás. Várj egy kicsit.';
 if(/network|fetch|connection/i.test(s))return 'Hálózati hiba. Próbáld újra.';
 if(/could not find.*function|schema cache/i.test(s))return 'A profiloldalak adatbázis-frissítése még nincs telepítve.';
 return 'A művelet nem sikerült. Ellenőrizd az adatokat, vagy próbáld újra később.';
}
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
function widget(type='link',opts={}){
 return {type,title:WIDGETS[type][0],text:'',url:'',size:['image','text','gallery','divider','quote'].includes(type)?'full':'half',hidden:false,icon:'auto',color:'',images:[],...opts};
}
function asWidgets(p){return Array.isArray(p?.widgets)?p.widgets.map(w=>widget(Object.hasOwn(WIDGETS,w?.type)?w.type:'link',w)):(p?.links||[]).map(x=>widget('link',{title:x.label,url:x.url,size:'full'}));}
function themeData(p={}){
 const theme=Object.hasOwn(BACKGROUNDS,p.theme)?p.theme:'classic';const pair=BACKGROUNDS[theme];
 return {theme,bg1:goodColor(p.bg1)?p.bg1:pair[0],bg2:goodColor(p.bg2)?p.bg2:pair[1],accent:goodColor(p.accent)?p.accent:palette[theme],
 design:Object.hasOwn(STYLES,p.design)?p.design:'glass',gradient:pick(p.gradient,['diagonal','vertical','horizontal','radial'],'diagonal'),
 pattern:pick(p.pattern,['none','dots','grid','waves'],'none'),layout:pick(p.layout,['bento','stack'],'bento'),radius:pick(p.radius,['soft','round','sharp'],'soft'),font:pick(p.font,['sans','serif','mono'],'sans'),
 iconStyle:pick(p.iconStyle,['badge','circle','plain'],'badge'),spacing:pick(p.spacing,['normal','compact','wide'],'normal'),alignment:pick(p.alignment,['center','left'],'center'),avatarShape:pick(p.avatarShape,['circle','rounded','square'],'circle')};
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function lum(hex){return rgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
function mix(a,b,t){return '#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function foreground(bg){return lum(bg)>.179?'#151922':'#ffffff';}
function colors(d){
 const mean=mix(d.bg1,d.bg2,.5),light=lum(mean)>.46||d.design==='editorial';
 const card=light?mix(mean,'#ffffff',.90):mix(mean,'#080b14',.76);
 const head=light?mix(mean,'#ffffff',.91):mix(mean,'#080b14',.78);
 const ink=foreground(card),headInk=foreground(head);
 const gradient=d.gradient==='radial'?'radial-gradient(ellipse at 30% 20%,'+d.bg1+','+d.bg2+')':'linear-gradient('+({diagonal:'135deg',vertical:'180deg',horizontal:'90deg'}[d.gradient]||'135deg')+','+d.bg1+','+d.bg2+')';
 const pattern=({none:'none',dots:'radial-gradient(circle,#ffffff14 1px,transparent 1px)',grid:'repeating-linear-gradient(0deg,#ffffff12 0 1px,transparent 1px 24px)',waves:'repeating-linear-gradient(135deg,#ffffff10 0 1px,transparent 1px 18px)'})[d.pattern];
 return {card,head,ink,headInk,gradient,pattern};
}
function publicTheme(p){
 const d=themeData(p),c=colors(d),b=document.body;
 b.classList.add('public-profile-mode');
 for(const [key,val] of Object.entries({'--body-bg':d.bg1,'--body-background':c.gradient,'--body-pattern':c.pattern,'--body-pattern-size':d.pattern==='dots'?'18px 18px':'auto','--body-head':c.head,'--body-ink':c.headInk}))b.style.setProperty(key,val);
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
function card(holder,p,preview=false){
 const d=themeData(p),col=colors(d),c=el('div','profile-card v62');
 Object.assign(c.dataset,{theme:d.theme,layout:d.layout,radius:d.radius,font:d.font,design:d.design,gradient:d.gradient,pattern:d.pattern,iconStyle:d.iconStyle,spacing:d.spacing,alignment:d.alignment,avatarShape:d.avatarShape});
 for(const [key,val] of Object.entries({'--p-bg1':d.bg1,'--p-bg2':d.bg2,'--p-accent':d.accent,'--p-card':col.card,'--p-ink':col.ink,'--p-head':col.head,'--p-head-ink':col.headInk,'--p-head-sub':col.headInk}))c.style.setProperty(key,val);
 const header=el('div','profile-header'),av=el('div','avatar',initials(p.name)),avUrl=validUrl(p.avatar,true);
 if(avUrl){const i=image(avUrl,'');i.addEventListener('error',()=>av.replaceChildren(document.createTextNode(initials(p.name))));av.replaceChildren(i);}
 const identity=el('div','profile-identity');identity.append(el('h2','',p.name||'A neved'),el('p','handle','@'+(p.slug||'felhasznalonev')));if(p.bio)identity.append(el('p','bio',p.bio));header.append(av,identity);c.append(header);
 const grid=el('div','widget-grid');
 for(const item of asWidgets(p)){
   if(!item||item.hidden===true||!Object.hasOwn(WIDGETS,item.type))continue;
   const type=item.type,url=['link','social','music','video','contact'].includes(type)?validUrl(item.url):null;
   const a=el(url&&!preview?'a':'article','widget-card widget-'+type+(item.size==='full'?' full':''));
   if(goodColor(item.color)){a.style.setProperty('--w-bg',item.color);a.style.setProperty('--w-ink',foreground(item.color));a.style.setProperty('--w-accent',foreground(item.color));}
   if(url&&!preview){a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer nofollow ugc';}}
   if(type==='image'&&validUrl(item.url,true)){const i=image(validUrl(item.url,true),item.title||'Kép');i.className='widget-image';i.addEventListener('error',()=>i.replaceWith(el('p','image-placeholder','A kép nem tölthető be.')));a.append(i);}
   if(type==='gallery'){const gallery=el('div','gallery-grid');for(const src of (Array.isArray(item.images)?item.images:[]).slice(0,3)){const v=validUrl(src,true);if(v){const i=image(v,item.title||'Galéria');i.addEventListener('error',()=>i.replaceWith(el('p','image-placeholder','Nem elérhető')));gallery.append(i);}}if(gallery.childElementCount)a.append(gallery);else if(preview)a.append(el('p','image-placeholder','Adj hozzá képeket.'));}
   const head=el('div','widget-heading'),chosen=safeIcon(item.icon),i=fa(chosen,autoIcon(item));
   if(i&&(chosen!=='auto'||!['image','gallery','divider'].includes(type))){const wrap=el('span','widget-icon');wrap.append(i);head.append(wrap);}
   if(item.title)head.append(el('strong','widget-title',item.title));if(url)head.append(el('span','widget-arrow','↗'));
   if(head.childElementCount)a.append(head);
   if(type==='countdown'){const count=el('strong','countdown-value',countdown(item.url));count.dataset.date=item.url;a.append(count);}
   if(item.text)a.append(el(type==='stat'?'strong':'p',type==='stat'?'stat-value':'widget-text',item.text));
   if(type==='image'&&!validUrl(item.url,true))a.append(el('p','image-placeholder','Nincs kép'));
   grid.append(a);
 }
 if(!grid.childElementCount&&preview)grid.append(el('p','full','Válassz widgeteket a szerkesztőben.'));
 c.append(grid);const made=el(preview?'span':'a','made','mandoki.hu');if(!preview)made.href='/';c.append(made);holder.replaceChildren(c);
 if(!preview)publicTheme(p);
}
let rows=[];
function formDocument(){
 return {slug:$('slug').value.trim().toLowerCase(),name:$('name').value.trim(),bio:$('bio').value.trim(),avatar:$('avatar').value.trim(),
 theme:$('theme').value,accent:$('accent').value,radius:$('radius').value,font:$('font').value,layout:$('layout').value,
 bg1:$('bg1').value,bg2:$('bg2').value,design:$('style').value,gradient:$('gradient').value,pattern:$('pattern').value,iconStyle:$('icon-style').value,spacing:$('spacing').value,alignment:$('alignment').value,avatarShape:$('avatar-shape').value,
 widgets:rows.map(r=>({...r.data,images:[...r.data.images]}))};
}
function preview(){
 const doc=formDocument();card($('preview-card'),doc,true);
 $('bg1-value').textContent=doc.bg1.toUpperCase();$('bg2-value').textContent=doc.bg2.toUpperCase();
 $('gradient-sample').style.background=colors(themeData(doc)).gradient;
 for(const b of document.querySelectorAll('[data-design-style]'))b.setAttribute('aria-pressed',String(b.dataset.designStyle===doc.design));
 for(const b of document.querySelectorAll('[data-color-pair]'))b.setAttribute('aria-pressed',String(b.dataset.colorPair===doc.bg1+'|'+doc.bg2));
}
function mark(){dirty=true;preview();}
function switchPanel(id){
 for(const tab of document.querySelectorAll('[data-panel]')){const active=tab.dataset.panel===id;tab.setAttribute('aria-selected',String(active));$(tab.dataset.panel).hidden=!active;}
}
for(const tab of document.querySelectorAll('[data-panel]'))tab.onclick=()=>switchPanel(tab.dataset.panel);
$('jump-preview').onclick=()=>$('preview-area').scrollIntoView?.({behavior:'smooth',block:'start'});
$('back-editor').onclick=()=>$('editor').scrollIntoView?.({behavior:'smooth',block:'start'});
for(const [value,title] of Object.entries(STYLES)){const b=el('button','style-tile');b.type='button';b.dataset.designStyle=value;const sample=el('span','style-sample');sample.dataset.style=value;sample.append(el('i'),el('i'));b.append(sample,el('span','',title));b.onclick=()=>{$('style').value=value;mark();};$('style-tiles').append(b);}
for(const [a,b,title] of COLOR_PAIRS){const sw=el('button','color-preset');sw.type='button';sw.dataset.colorPair=a+'|'+b;sw.title=title;sw.setAttribute('aria-label',title);const color=el('span');color.style.background='linear-gradient(135deg,'+a+','+b+')';sw.append(color);sw.onclick=()=>{$('bg1').value=a;$('bg2').value=b;mark();};$('color-presets').append(sw);}
for(const [type,[title,icon]] of Object.entries(WIDGETS)){const b=el('button','quiet');b.type='button';b.dataset.widget=type;if(type==='link')b.id='add-link';const i=fa('solid:'+icon);if(i)b.append(i);b.append(el('span','',title));b.onclick=()=>{addRow(widget(type),true);mark();};$('widget-palette').append(b);}
function addRow(item={},open=false){
 if(rows.length>=24){note('Legfeljebb 24 widget adható meg.',true);return;}
 const data=widget(Object.hasOwn(WIDGETS,item.type)?item.type:'link',{...item});data.icon=safeIcon(data.icon);data.color=goodColor(data.color)?data.color:'';data.images=Array.isArray(data.images)?data.images.slice(0,3):[];
 const row=el('div','link-row'),fields=el('div','fields'),controls=el('div','controls'),head=el('div','widget-row-top'),grip=el('span','drag-grip','⠿'),toggle=el('button','row-toggle'),labelText=el('span','',data.title||WIDGETS[data.type][0]);
 grip.draggable=true;grip.title='Húzd át a widgetet';toggle.type='button';toggle.append(labelText,el('span','row-chevron','⌄'));head.append(grip,toggle,controls);row.append(head,fields);fields.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.onclick=()=>{fields.hidden=!fields.hidden;toggle.setAttribute('aria-expanded',String(!fields.hidden));};
 const r={row,data};
 grip.ondragstart=e=>{dragRow=r;e.dataTransfer.setData('text/plain','widget');e.dataTransfer.effectAllowed='move';};
 grip.ondragend=()=>{dragRow=null;};row.ondragover=e=>{if(dragRow)e.preventDefault();};row.ondrop=e=>{if(!dragRow)return;e.preventDefault();const i=rows.indexOf(dragRow),j=rows.indexOf(r);if(i!==j&&i>=0&&j>=0){rows.splice(i,1);rows.splice(j,0,dragRow);reorder();mark();}dragRow=null;};
 const field=(title,key,inputType='text',max=80)=>{const label=el('label','',title),input=el(inputType==='textarea'?'textarea':'input');if(inputType!=='textarea')input.type=inputType;
  if(inputType==='datetime-local'){const d=new Date(data[key]);if(Number.isFinite(d.getTime()))input.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  else{input.value=data[key]||'';input.maxLength=max;}
  input.setAttribute('aria-label',title+' – '+WIDGETS[data.type][0]);input.oninput=()=>{if(inputType==='datetime-local'){const d=new Date(input.value);data[key]=input.value&&Number.isFinite(d.getTime())?d.toISOString().slice(0,16)+'Z':'';}else data[key]=input.value;if(key==='title')labelText.textContent=data.title||WIDGETS[data.type][0];if(key==='url')updateIcon();mark();};label.append(input);fields.append(label);};
 field('Cím','title');if(data.type!=='divider')field(data.type==='stat'?'Érték (pl. 1 200)':'Leírás','text',data.type==='stat'?'text':'textarea',500);
 if(['link','social','image','contact','music','video','countdown'].includes(data.type)){
  field(data.type==='countdown'?'Időpont (helyi idő)':data.type==='contact'?'mailto: vagy tel:':data.type==='image'?'Kép HTTPS-címe':'Link címe','url',data.type==='countdown'?'datetime-local':'text',500);
 }
 if(data.type==='gallery')for(let j=0;j<3;j++){const label=el('label','','Kép '+(j+1)+' HTTPS-címe'),input=el('input');input.type='url';input.maxLength=500;input.value=data.images[j]||'';input.oninput=()=>{while(data.images.length<3)data.images.push('');data.images[j]=input.value;mark();};label.append(input);fields.append(label);}
 const appearance=el('div','widget-appearance');const iconLabel=el('label','','Ikon'),iconButton=el('button','quiet icon-select-btn');iconButton.type='button';iconLabel.append(iconButton);
 function updateIcon(){iconButton.replaceChildren();const i=fa(safeIcon(data.icon),autoIcon(data));if(i)iconButton.append(i);iconButton.append(el('span','',data.icon==='auto'?'Automatikus':data.icon==='none'?'Nincs ikon':data.icon.split(':')[1]));}
 updateIcon();iconButton.onclick=()=>openIconPicker(data.icon,value=>{data.icon=value;updateIcon();mark();});appearance.append(iconLabel);
 const colorLabel=el('label','','Saját kártyaszín'),color=el('input');color.type='color';color.value=data.color||'#26334d';const reset=el('button','text-btn','Alapértelmezett');reset.type='button';color.oninput=()=>{data.color=color.value;mark();};reset.onclick=()=>{data.color='';color.value='#26334d';mark();};colorLabel.append(color,reset);appearance.append(colorLabel);fields.append(appearance);
 const sizeLabel=el('label','','Widget szélessége'),size=el('select');for(const [v,t] of [['half','Fél sor'],['full','Teljes sor']]){const opt=el('option','',t);opt.value=v;size.append(opt);}size.value=data.size;size.onchange=()=>{data.size=size.value;mark();};sizeLabel.append(size);fields.append(sizeLabel);
 const hide=el('label','widget-check'),check=el('input');check.type='checkbox';check.checked=data.hidden===true;check.onchange=()=>{data.hidden=check.checked;row.classList.toggle('widget-hidden',data.hidden);mark();};hide.append(check,el('span','','Elrejtés'));fields.append(hide);row.classList.toggle('widget-hidden',data.hidden===true);
 const button=(txt,title,fn)=>{const b=el('button','quiet',txt);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;controls.append(b);};
 function move(d){const i=rows.indexOf(r),j=i+d;if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];reorder();mark();}
 button('↑','Widget feljebb',()=>move(-1));button('↓','Widget lejjebb',()=>move(1));button('⧉','Widget másolása',()=>{addRow({...data,images:[...data.images]},true);mark();});button('×','Widget törlése',()=>{rows=rows.filter(x=>x!==r);row.remove();reorder();mark();});
 rows.push(r);$('link-editor').append(row);reorder();
}
function reorder(){for(const r of rows)$('link-editor').append(r.row);$('widget-count').textContent=rows.length+' / 24';for(const b of document.querySelectorAll('[data-widget]'))b.disabled=rows.length>=24;preview();}
function editor(p){
 show('workspace');document.title='Saját oldal – Mandoki Profiles';
 $('workspace-title').textContent=demo?'Próba szerkesztő':p?'Profilstúdió':'Saját oldal létrehozása';
 $('workspace-description').textContent=demo?'A próba nem ment adatokat. A publikáláshoz lépj be.':'A piszkozat mentése nem módosítja a nyilvános oldalt.';
 $('slug').value=p?.slug||'';$('slug').readOnly=!!p?.revision&&!demo;$('name').value=p?.name||user?.user_metadata?.nickname||'';$('bio').value=p?.bio||'';$('avatar').value=p?.avatar||'';
 const d=themeData(p||{});for(const [id,value] of Object.entries({theme:d.theme,accent:d.accent,radius:d.radius,font:d.font,layout:d.layout,bg1:d.bg1,bg2:d.bg2,style:d.design,gradient:d.gradient,pattern:d.pattern,'icon-style':d.iconStyle,spacing:d.spacing,alignment:d.alignment,'avatar-shape':d.avatarShape}))$(id).value=value;
 $('publish-state').textContent=demo?'Próba mód · nincs online mentés':p?.blocked?'Letiltva · csak piszkozat menthető':p?.published?'Nyilvános változat elérhető':'Még nincs közzétéve';
 $('publish').disabled=!!p?.blocked;$('unpublish').hidden=demo||!p?.published;$('delete-page').hidden=demo||!p?.revision||!!p.blocked;$('open-page').hidden=demo||!p?.revision;$('cancel').hidden=!p?.revision&&!demo;
 $('cancel').textContent=demo?'Próba bezárása':'Mégse';
 $('save').textContent=demo?'Belépés a mentéshez':'Piszkozat mentése';$('publish').textContent=demo?'Saját profil készítése':'Közzététel';
 if(p?.revision)$('open-page').href=pageUrl(p.slug);
 rows=[];$('link-editor').replaceChildren();for(const item of asWidgets(p))addRow(item);reorder();dirty=false;
}
function normalizeSlug(){ $('slug').value=$('slug').value.toLowerCase().replace(/[^a-z0-9-]/g,''); }
$('slug').addEventListener('input',normalizeSlug);$('editor').addEventListener('input',mark);$('editor').addEventListener('change',mark);
$('desktop-preview').onclick=()=>{$('preview-frame').classList.remove('mobile');$('desktop-preview').setAttribute('aria-pressed','true');$('mobile-preview').setAttribute('aria-pressed','false');};
$('mobile-preview').onclick=()=>{$('preview-frame').classList.add('mobile');$('desktop-preview').setAttribute('aria-pressed','false');$('mobile-preview').setAttribute('aria-pressed','true');};
let demoDraft=null;
$('demo').onclick=()=>{demo=true;switchPanel('profile-panel');editor({slug:'pelda',name:'Saját profilod',bio:'Rólam, a projektjeimről és a kedvenc dolgaimról.',theme:'classic',widgets:[widget('status',{title:'Jelenleg',text:'Új projekteken dolgozom'}),widget('social',{title:'Instagram',url:'https://instagram.com/'}),widget('text',{title:'Bemutatkozás',text:'Itt oszthatod meg, ami fontos neked.'}),widget('stat',{title:'Projektek',text:'12'}),widget('music',{title:'Kedvenc zenék'})]});note('Próba mód: szabadon szerkesztheted, de nem menti online.');};
function authMode(next){
 mode=next;const reg=next==='register',login=next==='login',confirm=next==='confirm',forgot=next==='forgot',recoverCode=next==='recover-code',newPassword=next==='new-password';
 const titles={login:'Bejelentkezés',register:'Regisztráció',confirm:'E-mail megerősítése',forgot:'Jelszó visszaállítása','recover-code':'Megerősítő kód','new-password':'Új jelszó'};
 const submits={login:'Bejelentkezés',register:'Fiók létrehozása',confirm:'Megerősítés',forgot:'Kód kérése','recover-code':'Ellenőrzés','new-password':'Jelszó mentése'};
 $('auth-title').textContent=titles[next];$('auth-submit').textContent=submits[next];
 $('auth-note').textContent=confirm||recoverCode?'Írd be az e-mailben kapott kódot.':newPassword?'Adj meg egy legalább 8 karakteres új jelszót.':login?'A meglévő mandoki.hu fiókodat is használhatod.':reg?'Ugyanezt a fiókot használhatod a játékközpontban is.':'Add meg a fiókodhoz tartozó e-mail-címet.';
 for(const [id,visible] of [['nickname',reg],['email',reg||login||forgot],['password',reg||login||newPassword],['otp',confirm||recoverCode]]){$(id+'-label').hidden=!visible;$(id).required=visible;}
 $('password').autocomplete=reg||newPassword?'new-password':'current-password';$('password').value='';$('otp').value='';
 $('auth-toggle').textContent=login?'Nincs fiókod? Regisztrálj':'Vissza a bejelentkezéshez';$('auth-toggle').hidden=newPassword;
 $('forgot').hidden=!login;$('resend').hidden=!(confirm||recoverCode);
}
$('auth-toggle').onclick=()=>{note();authMode(mode==='login'?'register':'login');};
$('forgot').onclick=()=>{note();authMode('forgot');};
$('resend').onclick=()=>run(async()=>{if(mode==='confirm')check(await db.auth.resend({type:'signup',email:pendingEmail}));else check(await db.auth.resetPasswordForEmail(pendingEmail));note('Ha a kód küldhető, az e-mail hamarosan megérkezik.');});
$('auth-form').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(!db)throw Error('connection');
 const email=$('email').value.trim(),password=$('password').value,nickname=$('nickname').value.trim(),token=$('otp').value.trim();
 if(mode==='register'){
   if(nickname.length<2||nickname.length>24||password.length<8){note('A becenév 2–24, a jelszó legalább 8 karakteres legyen.',true);return;}
   const nameCheck=nickname.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[013457@$]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s'})[c]).replace(/[^a-z]/g,'');
   if(/(?:kurva|baszd|bazdmeg|geci|fasz|picsa|szar|kocsog|rohadek|ciganyoz|fuck|shit|bitch|cunt|asshole|motherfucker|nigger|faggot)/.test(nameCheck)){note('Válassz másik becenevet.',true);return;}
   const data=check(await db.auth.signUp({email,password,options:{data:{nickname}}}));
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
 const id=++epoch,uid=user?.id;own=null;dirty=false;$('edit').hidden=true;$('logout').hidden=!user;
 if(recovery){show('landing');authMode('new-password');return;}
 try{
   const [mine,other]=await Promise.all([uid?db.rpc('mandoki_profile_me_v611'):Promise.resolve({data:null}),route?db.rpc('mandoki_profile_public_v611',{p_slug:route}):Promise.resolve({data:null})]);
   if(id!==epoch||user?.id!==uid)return;
   // A private lookup failure must not hide a valid public profile or grant editing.
   own=mine.error?null:mine.data;
   if(route){
     if(other.error)throw other.error;
     const isOwner=!!own&&own.slug===route,p=other.data||(isOwner?own:null);
     if(!p){show('empty-view');note();return;}
     card($('public-card'),p);show('public-view');document.title=p.name+' – mandoki.hu';$('edit').hidden=!isOwner;
     note(isOwner&&own.blocked?'A közzététel letiltva. Csak te láthatod a piszkozatot.':isOwner&&!own.published?'Privát piszkozat. Csak te láthatod.':'');
   }else if(user){
     if(mine.error)throw mine.error;
     editor(own||demoDraft);if(demoDraft&&!own){note('A próbában készített oldalad betöltve. Mentsd vagy tedd közzé!');}else note();demoDraft=null;
   }else{show('landing');authMode('login');note();}
 }catch(e){if(id===epoch){show(route?'empty-view':'landing');note(niceError(e),true);}}
}
async function changeUser(next,force=false){
 const old=user?.id;user=next||null;if(user)demo=false;
 if(recovery){$('logout').hidden=true;return;}
 if(!force&&initialized&&old===user?.id)return;initialized=true;
 await refresh();
}
$('logout').onclick=()=>run(async()=>{check(await db.auth.signOut({scope:'local'}));recovery=false;await changeUser(null,true);});
$('edit').onclick=()=>{if(user&&own&&own.slug===route)editor(own);};
$('cancel').onclick=()=>{if(demo){demo=false;dirty=false;show('landing');authMode('login');note();}else if(own&&(!dirty||confirm('Eldobod a nem mentett változtatásokat?')))location.assign(pageUrl(own.slug));};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(pageUrl(route));note('A profiloldal címe kimásolva.');}catch{note('Másold ki a címet a böngésző címsorából.');}};
$('delete-page').onclick=()=>run(async()=>{
 if(!user||!own||own.blocked||!confirm('Biztosan törlöd a profiloldaladat? Ezzel a link és a tartalom törlődik, a játékfiókod megmarad.'))return;
 check(await db.rpc('mandoki_page_delete_v61',{p_revision:own.revision}));own=null;location.assign('/profil/');
});
async function saveProfile(action){
 if(demo){demoDraft=formDocument();demo=false;dirty=false;show('landing');authMode(action==='publish'?'register':'login');note('Jelentkezz be vagy regisztrálj a saját oldalad mentéséhez.');return;}
 if(!user||recovery){note('Jelentkezz be újra.',true);return;}
 if(saving||busy)return;
 saving=true;
 await run(async()=>{
  const doc=formDocument(),uid=user.id;
  if(!slugPattern.test(doc.slug)||reserved.has(doc.slug)){switchPanel('profile-panel');throw Error('invalid_slug');}
  if(doc.name.length<2||doc.name.length>60||doc.bio.length>240||!goodColor(doc.accent)||!goodColor(doc.bg1)||!goodColor(doc.bg2)){switchPanel('profile-panel');throw Error('invalid_profile');}
  if(doc.avatar){doc.avatar=validUrl(doc.avatar,true);if(!doc.avatar||doc.avatar.length>500)throw Error('invalid_avatar');}
  for(const w of doc.widgets){
   if(['link','contact','music','image','social','video'].includes(w.type)&&w.url){const val=validUrl(w.url.replace(/^tel:(.*)$/,(_,v)=>'tel:'+v.replace(/ /g,'')),!['link','contact'].includes(w.type));if(!val||val.length>500||(w.type==='contact'&&!/^(mailto:|tel:)/.test(val)))throw Error('invalid_links');w.url=val;}
   if(w.type==='countdown'&&w.url&&!Number.isFinite(Date.parse(w.url)))throw Error('invalid_links');
   if(w.type==='gallery'){w.images=w.images.map(v=>String(v||'').trim()).filter(Boolean).map(v=>{const u=validUrl(v,true);if(!u||u.length>500)throw Error('invalid_links');return u;});}else w.images=[];
  }
  if(action==='publish'&&!confirm('A látható tartalmakat bárki elérheti a profilcímeden. Közzéteszed?'))return;
  if(action==='unpublish'&&!confirm('A nyilvános oldal eltűnik, a piszkozat megmarad. Folytatod?'))return;
  const result=check(await db.rpc('mandoki_profile_save_v611',{p_document:doc,p_revision:own?.revision||0,p_action:action}));
  if(user?.id!==uid)return;own=result;dirty=false;route=result.slug;history.replaceState(null,'','/u/'+route);editor(own);
  note(action==='publish'?'A profilod nyilvános: '+pageUrl(route):action==='unpublish'?'A profil már nem nyilvános.':'Piszkozat mentve. A nyilvános oldal nem változott.');
 });
 saving=false;if(own?.blocked)$('publish').disabled=true;
}
$('editor').onsubmit=e=>{e.preventDefault();void saveProfile('save');};
$('publish').onclick=()=>void saveProfile('publish');$('unpublish').onclick=()=>void saveProfile('unpublish');
window.addEventListener('beforeunload',e=>{if(dirty&&!demo){e.preventDefault();e.returnValue='';}});
setInterval(()=>{for(const n of document.querySelectorAll('.countdown-value'))n.textContent=countdown(n.dataset.date);},60000);
if(route&&!slugPattern.test(route)){show('empty-view');note();return;}
const cfg=window.GAME_ACCOUNT_CONFIG;
if(!cfg?.url||!cfg?.key||!window.supabase||cfg.url.includes('PROJECT-REF')||cfg.key.includes('REPLACE_ME')){
 show(route?'empty-view':'landing');note('A mandoki.hu fiókrendszer konfigurációja még nem érhető el.',true);return;
}
try{
 db=window.supabase.createClient(cfg.url,cfg.key);
 db.auth.onAuthStateChange((event,session)=>{setTimeout(()=>{
   if(event==='PASSWORD_RECOVERY'){recovery=true;user=session?.user||null;show('landing');authMode('new-password');$('logout').hidden=true;return;}
   if(event==='SIGNED_OUT'){recovery=false;demo=false;}
   // The form already handles explicit login / OTP; ignore duplicate event during it.
   if(busy&&event!=='SIGNED_OUT')return;
   void changeUser(session?.user||null);
 },0);});
 db.auth.getSession().then(r=>{const data=check(r);if(!initialized)void changeUser(data.session?.user||null);}).catch(e=>{show(route?'empty-view':'landing');note(niceError(e),true);});
}catch(e){show(route?'empty-view':'landing');note(niceError(e),true);}
})();
