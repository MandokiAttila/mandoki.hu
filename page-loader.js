/* V69.2 – initial document readiness, no artificial minimum duration. */
(()=>{'use strict';
 const root=document.documentElement, pending=new Set();let dom=false,done=false,frame=0;
 const style=document.createElement('style');style.textContent=`
 html.mandoki-boot,html.mandoki-boot body{background:#0b0d12!important;overflow:hidden!important}
 html.mandoki-boot[data-theme=light],html.mandoki-boot[data-theme=light] body{background:#f4f6fb!important}
 html.mandoki-boot body>:not(#mandoki-page-loader){opacity:0!important;visibility:hidden!important;pointer-events:none!important}
 #mandoki-page-loader[hidden]{display:none!important}
 html.mandoki-boot #mandoki-page-loader{display:grid!important;visibility:visible!important;position:fixed;inset:0;z-index:2147483647;place-items:center;background:#0b0d12;color:#93aaff;pointer-events:auto}
 html.mandoki-boot[data-theme=light] #mandoki-page-loader{background:#f4f6fb;color:#4668da}
 #mandoki-page-loader>span{display:block;width:34px;height:34px;box-sizing:border-box;border:3px solid currentColor;border-right-color:transparent;border-bottom-color:transparent;border-radius:50%;animation:mandokiBootSpin .75s linear infinite}
 @keyframes mandokiBootSpin{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){#mandoki-page-loader>span{animation:none}}
 `;document.head.append(style);
 root.classList.add('mandoki-boot');
 const finish=(timedOut=false)=>{if(done)return;done=true;clearTimeout(timer);cancelAnimationFrame(frame);root.classList.remove('mandoki-boot');const overlay=document.getElementById('mandoki-page-loader');if(overlay)overlay.hidden=true;if(timedOut){const status=document.querySelector('body[data-view] #status')||document.getElementById('status');if(status&&status.textContent.trim()==='Betöltés…')status.textContent='A betöltés túl sokáig tart. Frissítsd az oldalt, ha szükséges.';console.warn('Mandoki: initial load timeout');}};
 const timer=setTimeout(()=>finish(true),12000);
 function check(){if(done||!dom||pending.size||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!pending.size)finish();});}
 function wait(promise){if(!promise||done)return promise;const token={};pending.add(token);Promise.resolve(promise).then(settle,settle);function settle(){pending.delete(token);check();}return promise;}
 function image(img){if(!img)return Promise.resolve();img.loading='eager';return typeof img.decode==='function'?img.decode().catch(()=>{}):img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});}
 window.MandokiBoot={wait,image,get active(){return !done;}};
 function ready(){if(dom)return;dom=true; // Force layout so font readiness reflects the actual visible text.
  document.body?.getBoundingClientRect();if(document.fonts)wait(document.fonts.ready);check();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
