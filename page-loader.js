/* V69.3 revised – isolated SVG spinner and gentle reveal. */
(()=>{'use strict';
 const root=document.documentElement,pending=new Set();let dom=false,done=false,frame=0,observer;
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const style=document.createElement('style');style.textContent=`
 html.mandoki-boot,html.mandoki-boot body{background:#0b0d12!important;overflow:hidden!important}
 html.mandoki-boot[data-theme=light],html.mandoki-boot[data-theme=light] body{background:#f4f6fb!important}
 html.mandoki-boot body>:not(#mandoki-page-loader){opacity:0!important;visibility:hidden!important;pointer-events:none!important}
 #mandoki-page-loader[hidden]{display:none!important}
 html.mandoki-boot #mandoki-page-loader,html.mandoki-reveal #mandoki-page-loader{display:grid!important;visibility:visible!important;position:fixed!important;inset:0!important;z-index:2147483647!important;place-items:center!important;background:#0b0d12!important;color:#93aaff!important;pointer-events:auto!important;margin:0!important;padding:0!important;border:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important}
 html.mandoki-boot[data-theme=light] #mandoki-page-loader,html.mandoki-reveal[data-theme=light] #mandoki-page-loader{background:#f4f6fb!important;color:#4668da!important}
 #mandoki-page-loader>span{display:block;width:34px;height:34px;box-sizing:border-box;border:3px solid currentColor;border-right-color:transparent;border-bottom-color:transparent;border-radius:50%;transform-origin:50% 50%;animation:mandokiBootFallback693 .75s linear infinite!important;animation-play-state:running!important}
 @keyframes mandokiBootFallback693{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){#mandoki-page-loader>span{animation-duration:1.6s!important}}
 `;document.head.append(style);
 root.classList.add('mandoki-boot');
 // The SVG has its own animation timeline, in a shadow tree isolated from page CSS.
 function mount(){const overlay=document.getElementById('mandoki-page-loader');if(!overlay)return null;
  if(!overlay.shadowRoot&&overlay.attachShadow){const shadow=overlay.attachShadow({mode:'open'});shadow.innerHTML=`<style>:host{isolation:isolate}svg{display:block;width:34px;height:34px;overflow:visible}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="3"/><g id="rotor"><path d="M20 4 A16 16 0 1 1 4 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" from="0 20 20" to="360 20 20" dur="${reduced()?'1.6s':'.75s'}" repeatCount="indefinite"/></g></svg>`;
   const svg=shadow.querySelector('svg');if(svg.unpauseAnimations)svg.unpauseAnimations();}
  if(observer)observer.disconnect();return overlay;}
 observer=new MutationObserver(mount);observer.observe(root,{childList:true,subtree:true});mount();
 function finish(timedOut=false){if(done)return;done=true;clearTimeout(timer);cancelAnimationFrame(frame);const overlay=mount();if(observer)observer.disconnect();
  if(timedOut){const status=document.querySelector('body[data-view] #status')||document.getElementById('status');if(status&&status.textContent.trim()==='Betöltés…')status.textContent='A betöltés túl sokáig tart. Frissítsd az oldalt, ha szükséges.';console.warn('Mandoki: initial load timeout');}
  if(!overlay){root.classList.remove('mandoki-boot');return;}
  // Reveal the prepared page behind the opaque overlay, then fade only the overlay.
  root.classList.add('mandoki-reveal');root.classList.remove('mandoki-boot');overlay.hidden=false;
  const duration=reduced()?120:240;let cleaned=false;
  function cleanup(){if(cleaned)return;cleaned=true;overlay.hidden=true;root.classList.remove('mandoki-reveal');overlay.style.removeProperty('opacity');overlay.style.removeProperty('transition');}
  if(typeof overlay.animate==='function'){const fade=overlay.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out',fill:'forwards'});fade.onfinish=()=>{cleanup();fade.cancel();};setTimeout(()=>{cleanup();fade.cancel();},duration+100);}
  else{overlay.style.transition=`opacity ${duration}ms ease-out`;overlay.style.opacity='1';overlay.getBoundingClientRect();overlay.style.opacity='0';setTimeout(cleanup,duration+100);}
 }
 const timer=setTimeout(()=>finish(true),12000);
 function check(){if(done||!dom||pending.size||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!pending.size)finish();});}
 function wait(promise){if(!promise||done)return promise;const token={};pending.add(token);Promise.resolve(promise).then(settle,settle);function settle(){pending.delete(token);check();}return promise;}
 function image(img){if(!img)return Promise.resolve();img.loading='eager';return typeof img.decode==='function'?img.decode().catch(()=>{}):img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});}
 window.MandokiBoot={wait,image,get active(){return !done;}};
 function ready(){if(dom)return;dom=true;mount();document.body?.getBoundingClientRect();if(document.fonts)wait(document.fonts.ready);check();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
