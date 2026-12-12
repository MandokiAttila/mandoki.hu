(()=>{
 const states=new Map(), cards=new Map();let maintenance=false;
 for(const c of document.querySelectorAll('.menu-grid .game-card')){const id=c.getAttribute('onclick')?.match(/openGame\('([^']+)'\)/)?.[1];if(id)cards.set(id,c);}
 window.MandokiProject={blocked:id=>maintenance||['hidden','disabled'].includes(states.get(id))};
 const set=(s,v)=>{const e=document.querySelector(s);if(e&&typeof v==='string')e.textContent=v;};
 function apply(d){maintenance=d.maintenance===true;set('.brand-title',d.title);const subs=document.querySelectorAll('.brand-sub');if(subs[0]&&typeof d.subtitle==='string')subs[0].textContent=d.subtitle;if(subs[1]&&typeof d.social==='string')subs[1].textContent=d.social;set('.hero h1',d.heading);set('.hero p',d.description);if(typeof d.title==='string')document.title=d.title;MandokiSite.colors(d);
 const notice=document.getElementById('site-announcement');notice.textContent=[maintenance?'Karbantartás miatt a játékok átmenetileg nem elérhetők.':'',d.announcement||''].filter(Boolean).join('\n');notice.hidden=!notice.textContent;
 for(const g of Array.isArray(d.games)?d.games:[]){const c=cards.get(g.id);if(!c)continue;states.set(g.id,g.status);c.hidden=g.status==='hidden';const name=c.querySelector('.game-name'),desc=c.querySelector('.game-desc');if(typeof g.name==='string'){if(name.textContent!==g.name){name.textContent=g.name;const h=document.getElementById('game-'+g.id)?.querySelector('.game-title-group h2');if(h)h.textContent=g.name;}}if(typeof g.description==='string')desc.textContent=g.description;MandokiSite.icon(c.querySelector('.game-icon'),g.icon);c.parentElement.append(c);}
 for(const [id,c] of cards){const disabled=window.MandokiProject.blocked(id);c.dataset.adminDisabled=String(disabled);c.disabled=disabled||(id==='arena'&&mobileGameView.matches);if(disabled){c.title='Átmenetileg nem elérhető';if(!c.querySelector('.site-disabled-note')){const note=document.createElement('span');note.className='site-disabled-note';note.textContent='Átmenetileg nem elérhető';c.append(note);}}else{c.querySelector('.site-disabled-note')?.remove();if(id!=='arena')c.removeAttribute('title');}}
 }
 MandokiSite.load('project').then(d=>{if(d)apply(d);});
})();
