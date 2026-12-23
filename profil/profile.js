(() => {
'use strict';
const $=id=>document.getElementById(id);
const slugPattern=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const reserved=new Set(['admin','mandoki','mandoki-hu','mandokiattila','mandoki-attila','support','help','login','register','sajat','index','api','system','moderator']);
const themes=new Set(['classic','midnight','ocean','forest','light']);
const pathMatch=location.pathname.match(/^\/profil\/([a-z0-9-]+)\/?$/);
const querySlug=new URLSearchParams(location.search).get('u');
let route=pathMatch?.[1]||querySlug||'', db=null, user=null, own=null, mode='login', pendingEmail='', busy=false, epoch=0, recovery=false, initialized=false;
if(querySlug&&slugPattern.test(querySlug)&&!pathMatch)history.replaceState(null,'','/profil/'+querySlug+location.hash);
const note=(s='',error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error);};
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const pageUrl=s=>location.origin+'/profil/'+s;
const show=id=>['landing','public-view','empty-view','workspace'].forEach(k=>$(k).hidden=k!==id);
const check=r=>{if(r.error)throw r.error;return r.data;};
function niceError(e){
 const s=String(e?.message||e||'');
 const messages={slug_taken:'Ez az egyedi cím már foglalt.',invalid_slug:'Ez a cím nem megengedett.',invalid_profile:'Ellenőrizd a profilmezőket.',invalid_avatar:'A profilképhez érvényes HTTPS-cím szükséges.',invalid_links:'Egy link címe vagy felirata érvénytelen.',verified_email_required:'Erősítsd meg az e-mail-címedet.',page_conflict:'Közben megváltozott az oldalad. Frissítsd az oldalt mentés előtt.',authentication_required:'Jelentkezz be újra.'};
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
function card(holder,p,preview=false){
 const c=el('div','profile-card');c.dataset.theme=themes.has(p.theme)?p.theme:'classic';
 const av=el('div','avatar',initials(p.name));
 const image=validUrl(p.avatar,true);if(image){const i=el('img');i.alt='';i.referrerPolicy='no-referrer';i.loading='lazy';i.addEventListener('error',()=>av.replaceChildren(document.createTextNode(initials(p.name))));i.src=image;av.replaceChildren(i);}
 c.append(av,el('h2','',p.name||'A neved'),el('p','handle','@'+(p.slug||'felhasznalonev')));
 if(p.bio)c.append(el('p','bio',p.bio));
 const links=el('div','links');
 for(const item of Array.isArray(p.links)?p.links:[]){
   const url=validUrl(item?.url);if(!url||!item?.label)continue;
   const a=el(preview?'div':'a','profile-link');
   if(!preview){a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer nofollow ugc';}}
   a.append(el('span','',item.label),el('span','','↗'));links.append(a);
 }
 if(!links.childElementCount&&preview)links.append(el('p','','Itt jelennek majd meg a linkjeid.'));
 c.append(links);const made=el(preview?'span':'a','made','mandoki.hu');if(!preview)made.href='/';c.append(made);holder.replaceChildren(c);
}
let rows=[];
function formDocument(){
 return {slug:$('slug').value.trim().toLowerCase(),name:$('name').value.trim(),bio:$('bio').value.trim(),avatar:$('avatar').value.trim(),theme:$('theme').value,links:rows.map(r=>({label:r.label.value.trim(),url:r.url.value.trim()})),published:$('published').checked};
}
function preview(){card($('preview-card'),formDocument(),true);}
function addRow(item={}){
 if(rows.length>=20){note('Legfeljebb 20 link adható meg.',true);return;}
 const row=el('div','link-row'),fields=el('div','fields'),controls=el('div','controls');
 const label=el('input');label.placeholder='Link neve (pl. Instagram)';label.setAttribute('aria-label','Link neve');label.maxLength=60;label.required=true;label.value=item.label||'';
 const url=el('input');url.placeholder='https://… / mailto:… / tel:…';url.setAttribute('aria-label','Link címe');url.maxLength=500;url.required=true;url.value=item.url||'';
 fields.append(label,url);row.append(fields,controls);const data={row,label,url};
 const button=(txt,title,fn)=>{const b=el('button','quiet',txt);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;controls.append(b);};
 function move(d){const i=rows.indexOf(data),j=i+d;if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];reorder();}
 button('↑','Link feljebb',()=>move(-1));button('↓','Link lejjebb',()=>move(1));button('×','Link törlése',()=>{rows=rows.filter(r=>r!==data);row.remove();reorder();});
 rows.push(data);$('link-editor').append(row);reorder();
}
function reorder(){for(const r of rows)$('link-editor').append(r.row);$('add-link').disabled=rows.length>=20;preview();}
function editor(p){
 show('workspace');document.title='Saját oldal – mandoki.hu';
 $('workspace-title').textContent=p?'Saját oldal szerkesztése':'Saját oldal létrehozása';
 $('slug').value=p?.slug||'';$('name').value=p?.name||user?.user_metadata?.nickname||'';$('bio').value=p?.bio||'';$('avatar').value=p?.avatar||'';$('theme').value=p?.theme||'classic';$('published').checked=p?.published===true;
 $('delete-page').hidden=!p;$('open-page').hidden=!p;$('cancel').hidden=!p;
 if(p)$('open-page').href=pageUrl(p.slug);
 rows=[];$('link-editor').replaceChildren();for(const link of p?.links||[])addRow(link);reorder();
}
function normalizeSlug(){ $('slug').value=$('slug').value.toLowerCase().replace(/[^a-z0-9-]/g,''); }
$('slug').addEventListener('input',normalizeSlug);$('editor').addEventListener('input',preview);$('editor').addEventListener('change',preview);$('add-link').onclick=()=>addRow();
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
 const id=++epoch,uid=user?.id;own=null;$('edit').hidden=true;$('logout').hidden=!user;
 if(recovery){show('landing');authMode('new-password');return;}
 try{
   const [mine,other]=await Promise.all([uid?db.rpc('mandoki_page_me_v61'):Promise.resolve({data:null}),route?db.rpc('mandoki_page_public_v61',{p_slug:route}):Promise.resolve({data:null})]);
   if(id!==epoch||user?.id!==uid)return;
   // A private lookup failure must not hide a valid public profile or grant editing.
   own=mine.error?null:mine.data;
   if(route){
     if(other.error)throw other.error;
     const isOwner=!!own&&own.slug===route,p=isOwner?own:other.data;
     if(!p){show('empty-view');note();return;}
     card($('public-card'),p);show('public-view');document.title=p.name+' – mandoki.hu';$('edit').hidden=!isOwner;
     note(isOwner&&!own.published?'Az oldalad jelenleg privát. Csak te láthatod.':'');
   }else if(user){
     if(mine.error)throw mine.error;
     editor(own);note();
   }else{show('landing');authMode('login');note();}
 }catch(e){if(id===epoch){show(route?'empty-view':'landing');note(niceError(e),true);}}
}
async function changeUser(next,force=false){
 const old=user?.id;user=next||null;
 if(recovery){$('logout').hidden=true;return;}
 if(!force&&initialized&&old===user?.id)return;initialized=true;
 await refresh();
}
$('logout').onclick=()=>run(async()=>{check(await db.auth.signOut({scope:'local'}));recovery=false;await changeUser(null,true);});
$('edit').onclick=()=>{if(user&&own&&own.slug===route)editor(own);};
$('cancel').onclick=()=>{if(own)location.assign(pageUrl(own.slug));};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(pageUrl(route));note('A profiloldal címe kimásolva.');}catch{note('Másold ki a címet a böngésző címsorából.');}};
$('delete-page').onclick=()=>run(async()=>{
 if(!user||!own||!confirm('Biztosan törlöd a profiloldaladat? Ezzel a link és a tartalom törlődik, a játékfiókod megmarad.'))return;
 check(await db.rpc('mandoki_page_delete_v61',{p_revision:own.revision}));own=null;location.assign('/profil/');
});
$('editor').onsubmit=e=>{e.preventDefault();void run(async()=>{
 if(!user||recovery)throw Error('authentication_required');
 const doc=formDocument(),uid=user.id;
 if(!slugPattern.test(doc.slug)||reserved.has(doc.slug))throw Error('invalid_slug');
 if(doc.name.length<2||doc.name.length>60||doc.bio.length>240)throw Error('invalid_profile');
 if(doc.avatar){doc.avatar=validUrl(doc.avatar,true);if(!doc.avatar||doc.avatar.length>500)throw Error('invalid_avatar');}
 for(const link of doc.links){link.url=validUrl(link.url.replace(/^tel:(.*)$/,(_,v)=>'tel:'+v.replace(/ /g,'')));if(!link.label||!link.url||link.url.length>500)throw Error('invalid_links');}
 if(own&&own.slug!==doc.slug&&!confirm('A régi profilcímed megszűnik. Biztosan átnevezed?'))return;
 if(doc.published&&!own?.published&&!confirm('Közzéteszed a profiloldalt? A megadott elérhetőségek ezután bárki számára láthatók lesznek.'))return;
 const result=check(await db.rpc('mandoki_page_save_v61',{p_document:doc,p_revision:own?.revision||0}));
 if(user?.id!==uid)return;
 own=result;route=result.slug;history.replaceState(null,'','/profil/'+route);await refresh();
 note(result.published?'Az oldalad mentve és nyilvános.':'A profiloldal privátként mentve.');
});};
if(route&&!slugPattern.test(route)){show('empty-view');note();return;}
const cfg=window.GAME_ACCOUNT_CONFIG;
if(!cfg?.url||!cfg?.key||!window.supabase||cfg.url.includes('PROJECT-REF')||cfg.key.includes('REPLACE_ME')){
 show(route?'empty-view':'landing');note('A mandoki.hu fiókrendszer konfigurációja még nem érhető el.',true);return;
}
try{
 db=window.supabase.createClient(cfg.url,cfg.key);
 db.auth.onAuthStateChange((event,session)=>{setTimeout(()=>{
   if(event==='PASSWORD_RECOVERY'){recovery=true;user=session?.user||null;show('landing');authMode('new-password');$('logout').hidden=true;return;}
   if(event==='SIGNED_OUT')recovery=false;
   // The form already handles explicit login / OTP; ignore duplicate event during it.
   if(busy&&event!=='SIGNED_OUT')return;
   void changeUser(session?.user||null);
 },0);});
 db.auth.getSession().then(r=>{const data=check(r);if(!initialized)void changeUser(data.session?.user||null);}).catch(e=>{show(route?'empty-view':'landing');note(niceError(e),true);});
}catch(e){show(route?'empty-view':'landing');note(niceError(e),true);}
})();
