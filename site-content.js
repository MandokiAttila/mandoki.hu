/* Public content only. No privileged credentials or executable settings. */
window.MandokiSite=(()=>{
  const cfg=window.GAME_ACCOUNT_CONFIG;
  async function load(key){try{if(!cfg)return null;const res=await fetch(cfg.url+'/rest/v1/site_content?scope=eq.'+encodeURIComponent(key)+'&select=document',{headers:{apikey:cfg.key},cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(7000):undefined});if(!res.ok)throw Error('HTTP '+res.status);const rows=await res.json();return rows[0]?.document||null;}catch(e){console.warn('A weboldal beállításai nem elérhetők; alapbeállítások maradnak.',e);return null;}}
  function safeUrl(value,contact){if(typeof value!=='string'||!value.trim())return null;try{const u=new URL(value,location.origin==='null'?'https://mandoki.hu/':location.origin+'/');if(u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin||(contact&&['mailto:','tel:'].includes(u.protocol)))return u.href;}catch{}return null;}
  function icon(el,value){el.replaceChildren();const v=String(value||'');if(/^fa-(solid|regular|brands) fa-[a-z0-9-]+$/.test(v)){const i=document.createElement('i');i.className=v;i.setAttribute('aria-hidden','true');el.append(i);}else el.textContent=v.slice(0,12)||'•';}
  // Choose readable text across the full gradient, including mixed colors.
  const validColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16));
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const hex=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join('');
  const luminance=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  function gradient(a,b){
    const levels=Array.from({length:101},(_,i)=>luminance(mix(a,b,i/100)));
    if(Math.max(...levels)<=1.05/4.5-.05)return [hex(a),hex(b),'#ffffff'];
    if(Math.min(...levels)>=.175)return [hex(a),hex(b),'#000000'];
    for(let i=1;i<=100;i++){
      const x=mix(a,[255,255,255],i/100),y=mix(b,[255,255,255],i/100);
      if(Array.from({length:101},(_,j)=>luminance(mix(x,y,j/100))).every(v=>v>=.18))return [hex(x),hex(y),'#000000'];
    }
    return ['#ffffff','#ffffff','#000000'];
  }
  function colors(d){
    const root=document.documentElement;
    const a=validColor(d.accent)?d.accent:'#3b82f6',b=validColor(d.accent2)?d.accent2:'#8b5cf6';
    const [start,end,ink]=gradient(rgb(a),rgb(b));
    for(const [key,value] of Object.entries({'--accent':a,'--accent-2':b,'--theme-primary-start':start,'--theme-primary-end':end,'--theme-on-primary':ink}))root.style.setProperty(key,value);
    root.dataset.mandokiPalette='active';
  }
  // Static head is authoritative fallback; saved SEO overrides are optional and text-only.
  function seo(d){
    if(!d||typeof d!=='object')return;
    const valid=(v,max)=>typeof v==='string'&&v.trim()&&v.trim().length<=max;
    const set=(sel,value)=>{const el=document.querySelector(sel);if(el)el.setAttribute('content',value);};
    if(valid(d.seoTitle,100)){const v=d.seoTitle.trim();document.title=v;set('meta[property="og:title"]',v);set('meta[name="twitter:title"]',v);}
    if(valid(d.seoDescription,300)){const v=d.seoDescription.trim();set('meta[name="description"]',v);set('meta[property="og:description"]',v);set('meta[name="twitter:description"]',v);}
  }
  return {load,safeUrl,icon,colors,seo};
})();
