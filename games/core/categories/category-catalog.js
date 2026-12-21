/* V34 – shared category catalogue, no account data. */
window.MandokiCategories=(()=>{
 const defaults=[
 {id:'arcade',name:'Arcade',icon:'fa-solid fa-gamepad',color:'#818cf8'},
 {id:'logic',name:'Logikai',icon:'fa-solid fa-brain',color:'#c084fc'},
 {id:'arena',name:'Aréna és túlélés',icon:'fa-solid fa-users',color:'#4ade80'},
 {id:'skill',name:'Ügyességi és reflex',icon:'fa-solid fa-bolt',color:'#facc15'},
 {id:'strategy',name:'Kártya és stratégia',icon:'fa-solid fa-chess-knight',color:'#fb7185'},
 {id:'sport',name:'Sport',icon:'fa-solid fa-futbol',color:'#38bdf8'}];
 const map={snake:'arcade',tetris:'arcade',dino:'arcade',neonjump:'arcade',runner:'arcade',g2048:'logic',blast:'logic',wordle:'logic',melymerules:'logic',snakeio:'arena',paperio:'arena',arena:'arena',arena1v1:'arena',survivalrace:'arena',slope:'skill',neondash:'skill',neontunnel:'skill',reaction:'skill',wpm:'skill','21':'strategy',solitaire:'strategy',chess:'strategy',football:'sport',pixelhoops:'sport',neonstack:'skill',neonmerge:'logic'};
 const valid=c=>!!c&&typeof c.id==='string'&&/^[a-z][a-z0-9_-]{0,39}$/.test(c.id)&&!['all','favorites'].includes(c.id)&&typeof c.name==='string'&&c.name.trim().length>0&&c.name.length<=40&&typeof c.icon==='string'&&/^fa-(solid|regular) fa-[a-z0-9-]+$/.test(c.icon)&&typeof c.color==='string'&&/^#[a-f0-9]{6}$/i.test(c.color);
 function read(raw){if(!Array.isArray(raw)||!raw.length||raw.length>20||!raw.every(valid)||new Set(raw.map(c=>c.id)).size!==raw.length)return defaults.map(c=>({...c}));return raw.map(c=>({...c,name:c.name.trim()}));}
 function get(game,categories){const id=game?.category||map[game?.id];return categories.some(c=>c.id===id)?id:categories.some(c=>c.id===map[game?.id])?map[game.id]:categories[0].id;}
 function getAll(game,categories){const ids=new Set(categories.map(c=>c.id)),raw=Array.isArray(game?.categories)?game.categories:[game?.category];const found=[...new Set(raw.filter(id=>typeof id==='string'&&ids.has(id)))];return found.length?found:[get(game,categories)];}
 return {read,get,getAll,valid,gameIds:Object.freeze(Object.keys(map))};
})();
