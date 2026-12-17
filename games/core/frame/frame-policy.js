/* V35.3 – common game frame policy, loaded once in each document. */
(()=>{'use strict';if(window.MandokiFramePolicy)return;window.MandokiFramePolicy=true;
const interactive=e=>e.target?.closest?.('input,textarea,select,button,a,label,[contenteditable=true],[role=button]');
let previous=null;
document.addEventListener('dblclick',e=>{if(!e.target?.closest?.('input,textarea,select,[contenteditable=true]'))e.preventDefault()},true);
document.addEventListener('touchend',e=>{const t=e.changedTouches?.[0];if(!t||interactive(e)){previous=null;return}const now=performance.now();if(previous&&now-previous.at<350&&Math.hypot(t.clientX-previous.x,t.clientY-previous.y)<36&&e.cancelable)e.preventDefault();previous={at:now,x:t.clientX,y:t.clientY};},{capture:true,passive:false});
for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,e=>{if(!e.target?.closest?.('input,textarea,select,[contenteditable=true]')&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
// Future same-origin game iframes receive the shared files, even if a game author forgets the links.
const base=new URL('/games/core/frame/frame-policy.js?v=35.3',document.baseURI);const seen=new WeakSet();
function install(frame){if(seen.has(frame))return;seen.add(frame);const inject=()=>{try{const d=frame.contentDocument;if(!d?.head||d.URL==='about:blank')return;if(!d.querySelector('link[data-mandoki-frame-policy]')){const l=d.createElement('link');l.rel='stylesheet';l.href=new URL('/games/core/frame/frame-policy.css?v=35.3',base).href;l.dataset.mandokiFramePolicy='';d.head.append(l)}if(!frame.contentWindow.MandokiFramePolicy&&!d.querySelector('script[data-mandoki-frame-policy]')){const s=d.createElement('script');s.src=base.href;s.dataset.mandokiFramePolicy='';d.head.append(s)}}catch(e){/* cross-origin frames cannot be modified */}};frame.addEventListener('load',inject);inject()}
if(window===parent){const scan=()=>document.querySelectorAll('.game-view iframe').forEach(install);scan();new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('iframe')||n.querySelector?.('iframe')))))scan()}).observe(document.documentElement,{childList:true,subtree:true});}
})();
