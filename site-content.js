/* Public content only. No privileged credentials or executable settings. */
window.MandokiSite=(()=>{
  const cfg=window.GAME_ACCOUNT_CONFIG;
  async function load(key){try{if(!cfg)return null;const res=await fetch(cfg.url+'/rest/v1/site_content?scope=eq.'+encodeURIComponent(key)+'&select=document',{headers:{apikey:cfg.key},cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(7000):undefined});if(!res.ok)throw Error('HTTP '+res.status);const rows=await res.json();return rows[0]?.document||null;}catch(e){console.warn('A weboldal beállításai nem elérhetők; alapbeállítások maradnak.',e);return null;}}
  function safeUrl(value,contact){if(typeof value!=='string'||!value.trim())return null;try{const u=new URL(value,location.origin==='null'?'https://mandoki.hu/':location.origin+'/');if(u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin||(contact&&['mailto:','tel:'].includes(u.protocol)))return u.href;}catch{}return null;}
  function icon(el,value){el.replaceChildren();const v=String(value||'');if(/^fa-(solid|regular|brands) fa-[a-z0-9-]+$/.test(v)){const i=document.createElement('i');i.className=v;i.setAttribute('aria-hidden','true');el.append(i);}else el.textContent=v.slice(0,12)||'•';}
  function colors(d){for(const [k,css] of [['accent','--accent'],['accent2','--accent-2']])if(/^#[0-9a-f]{6}$/i.test(d[k]||''))document.documentElement.style.setProperty(css,d[k]);}
  return {load,safeUrl,icon,colors};
})();
