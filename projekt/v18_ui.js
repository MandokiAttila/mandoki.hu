(()=>{'use strict';
const $=id=>document.getElementById(id);let lang='hu';try{lang=localStorage.getItem('mandoki-language')==='en'?'en':'hu';}catch{}
const pairs=`Böngészős játékközpont|Browser gaming hub
Ha tetszik kövess be instán! • mandoki.attila|Follow me on Instagram! • mandoki.attila
Főmenü|Main menu
Vendég mód|Guest mode
Bejelentkezés|Sign in
Jelentkezz be az XP-hez|Sign in to earn XP
Kattints a profiladataid megtekintéséhez|Click to view your profile
Válassz egy játékot|Choose a game
Kattints bármelyik gombra az oldalon belüli indításhoz.|Click any game to play here.
Játssz a gép ellen, öt nehézségi fokozaton.|Play against the computer at five difficulty levels.
Csúsztasd és egyesítsd az azonos számokat, érd el a 2048-at és döntsd meg a rekordod.|Slide and merge matching numbers, reach 2048 and beat your record.
Klasszikus Snake|Classic Snake
Gyűjtsd össze a pontokat, gyorsulj egyre jobban, és ne ütközz falnak vagy önmagadba.|Collect points, speed up and avoid the walls and your tail.
Növekedj egy hatalmas neon arénában, versenyezz különböző méretű és ügyességű botokkal!|Grow in a huge neon arena and compete with bots of different sizes and skills!
Foglalj területet a neon arénában, zárd be a nyomvonalad, és előzd meg a botokat!|Claim territory in the neon arena, close your trail and outplay the bots!
Forgasd és illeszd egymáshoz az alakzatokat, tüntesd el a sorokat és gyűjts pontokat.|Rotate and fit the pieces, clear rows and score points.
Dínós játék|Dino game
Dínó|Dino
Ugorj át az akadályokon, és próbálj minél tovább életben maradni!|Jump over obstacles and survive as long as possible!
Reflex teszt|Reaction test
Várd meg a zöld jelzést, majd nyomd meg a SPACE-t, és mérd le a reakcióidődet.|Wait for green, then press SPACE to measure your reaction time.
Pasziánsz|Solitaire
Klasszikus Klondike pasziánsz, időmérővel|Classic Klondike solitaire with a timer
Helyezd el a színes blokkokat, töltsd ki a sorokat és oszlopokat, és döntsd meg a rekordod!|Place blocks, clear rows and columns, and beat your record!
WPM – Gépelési teszt|WPM – Typing test
Gépeld le a szavakat minél gyorsabban és pontosabban, és döntsd meg a rekordodat!|Type as quickly and accurately as possible to beat your record!
Száguldj a háromsávos futurisztikus pályán, kerüld ki az akadályokat és gyűjts minél több érmét!|Race along a futuristic three-lane track, avoid obstacles and collect coins!
Gurulj végig a neonpályán, használd a gyorsítókat és ugratókat, ugorj át a piros akadályokon!|Roll down the neon track, use boosts and ramps, and jump over red obstacles!
Telefonon nem elérhető|Unavailable on phones
Átmenetileg nem elérhető|Temporarily unavailable
Karbantartás miatt a játékok átmenetileg nem elérhetők.|Games are temporarily unavailable for maintenance.
Biliárdozz a gép ellen vagy egy ismerősöddel online, szobakóddal.|Play pool against a bot or a friend online using a room code.
Hibajelentés / ötlet|Report a bug / Suggest an idea
Húzd az egeret vagy az ujjad a célzáshoz. Állítsd be az erőt, majd lökj. A fekete 8-as legyen az utolsó!|Aim with the mouse or your finger. Set the power and shoot. Pocket the black 8-ball last!
Válassz játékmódot|Choose a game mode
Gép ellen|Against the bot
Szoba létrehozása|Create room
Csatlakozás|Join
Erő|Power
Lökés|Shoot
Új játék|New game
Új játék indítása|Start a new game
Irányítás:|Controls:
Irányítás: Nyilak vagy WASD (mobilon húzás vagy gombok).|Controls: Arrow keys or WASD (swipe or buttons on mobile).
Nyilak|Arrow keys
vagy|or
(mobilon húzás vagy gombok).|(swipe or buttons on mobile).
Gratulálok!|Congratulations!
Elérted a 2048-as lapkát!|You reached the 2048 tile!
Játék vége!|Game over!
Szünet|Pause
Folytatás|Resume
Indítás|Start
Sakk|Chess
Pont:|Score:
Rekord:|Best:
Max lapka:|Max tile:
Sebesség:|Speed:
Eredmény:|Result:
Méret:|Size:
Helyezés:|Rank:
Terület:|Territory:
Idő:|Time:
Lépések:|Moves:
Játékidő:|Time:
Érmék:|Coins:
Pontosság:|Accuracy:
Időtartam:|Duration:
Új teszt|New test
Teszt vége!|Test finished!
Pontosság|Accuracy
Helyes szó|Correct words
Játék egyedül|Single player
Játékos ellen|Against a player
Online, szobakóddal|Online with a room code
Játssz a gép ellen, válassz az öt nehézségi fokozat és a két szín közül. Nem szükséges internetkapcsolat a partihoz.|Play the computer, choose one of five difficulty levels and either side. No internet connection is needed.
Tovább|Next
Parti készítése|Create match
Belépés partiba|Join match
Időkeret játékosonként|Time per player
Válaszd ki a parti hosszát. Nincs lépésenkénti időjóváírás.|Choose the match length. No time increment per move.
∞ Végtelen|∞ Unlimited
Szobád elkészült|Your room is ready
Kód másolása|Copy code
Mégse|Cancel
Várakozás a másik játékosra…|Waiting for the other player…
Szoba keresése|Find room
Parti beállításai|Match settings
Elfogadás és belépés|Accept and join
Nehézség|Difficulty
Könnyű|Easy
Normál|Normal
Nehéz|Hard
Melyik színnel játszol?|Which side will you play?
Fehér|White
Fekete|Black
Véletlen|Random
Gép|Bot
Te|You
Vége a partinak|Match over
Vezér|Queen
Bástya|Rook
Futó|Bishop
Huszár|Knight
Új parti|New match
Visszavétel|Undo
Húzd a lapot a helyére, vagy kattints rá az automatikus lépéshez.|Drag a card into place or click it for an automatic move.
Gratulálok, kivitted!|Congratulations, you won!
Rakd az ászokat az alapokra, és építs csökkenő sorrendű, váltakozó színű sorokat!|Build foundations from aces and descending columns in alternating colors!
Húzd az alakzatokat a táblára, vagy válassz egy elemet és koppints a helyére. A teljes sorok és oszlopok eltűnnek.|Drag pieces onto the board or select a piece and tap its destination. Full rows and columns disappear.
Helyezd el a három alakzatot!|Place all three pieces!
Irányítás: ← → mozgatás, ↑ forgatás, ↓ gyorsítás, SPACE leejtés. Játék vége után SPACE: újrakezdés.|Controls: ← → move, ↑ rotate, ↓ soft drop, SPACE hard drop. After game over: SPACE to restart.
Csúsztasd az ujjad a pályán jobbra vagy balra. Forgatáshoz és leejtéshez használd az alsó gombokat.|Swipe left or right. Use the buttons below to rotate or drop.
Betelt a pálya. Próbáld újra!|The board is full. Try again!
Forgatás|Rotate
Leejtés|Drop
Ugrás: ↑, W vagy koppintás a pályára. Játék vége után SPACE: újrakezdés.|Jump with ↑, W or tap the game. After game over, SPACE restarts.
Ugrás|Jump
↑ Ugrás|↑ Jump
Nekimentél egy akadálynak. Próbáld újra!|You hit an obstacle. Try again!
Új próba|New attempt
SPACE vagy kattintás: indítás, reakciómérés és újrapróbálás. Várd meg, amíg pirosról zöldre vált! Ha túl korán nyomsz, a próba érvénytelen lesz.|SPACE or click to start, react or retry. Wait for red to turn green! An early press invalidates the attempt.
Készen állsz?|Ready?
Indítsd el a próbát a mezőre kattintva vagy az „Új próba” gombbal.|Click the area or the New attempt button to start.
Írd le a kijelölt szót, majd nyomj szóközt a következőhöz. Az idő az első betűnél indul. A hibákat visszatörléssel javíthatod.|Type the highlighted word, then press space for the next. The timer starts with the first letter. Use backspace to correct errors.
Kezdj el gépelni az időmérő indításához!|Start typing to begin the timer!
WPM = helyesen rögzített karakterek / 5 / perc. A pontosság az összes beírt karakter helyességét méri, a javított elütéseket is beleszámítva. Külön rekord minden nyelvhez és időtartamhoz.|WPM = correct characters / 5 / minute. Accuracy includes all typed characters, including corrected mistakes. Each language and duration has its own record.
Nyilak / WASD: sávváltás, ugrás és csúszás. Mobilon húzd az ujjad a megfelelő irányba, vagy használd a gombokat.|Arrow keys / WASD: change lanes, jump and slide. Swipe or use buttons on mobile.
Három sáv, végtelen pálya. Gyűjts érméket és kerüld ki az akadályokat!|Three lanes, endless track. Collect coins and avoid obstacles!
Egér / WASD / nyilak: irányítás · SPACE vagy egérgomb: gyorsítás (méretbe kerül) · P: szünet. Telefonon húzd az ujjad a pályán!|Mouse / WASD / arrows to steer · SPACE or mouse button to boost (costs size) · P to pause. Swipe on mobile!
Aréna ranglista|Arena leaderboard
Gyűjts fénygömböket és növekedj!|Collect orbs and grow!
Gyorsítás|Boost
WASD / nyilak: fordulás · P: szünet · Mobilon húzd az ujjad vagy használd a nyilakat. Térj vissza a saját területedre, hogy új mezőket foglalj!|WASD / arrows to turn · P to pause · Swipe or use arrows on mobile. Return to your territory to claim new tiles!
Foglalj területet!|Claim territory!
← → / A D: kormányzás · ↑ / W: ugrás · SPACE / P: szünet. Telefonon tartsd nyomva a bal vagy jobb gombot, a középső gombbal pedig ugorj.|← → / A D: steer · ↑ / W: jump · SPACE / P: pause. On mobile, hold left or right and use the middle button to jump.
Használd a gyorsítókat és rámpákat, ugord át a piros akadályokat!|Use boosts and ramps, and jump over red obstacles!
← Balra|← Left
Jobbra →|Right →
Új rekord!|New record!
Becenév|Nickname
E-mail cím|Email address
Jelszó|Password
Megerősítőkód|Verification code
Új fiók létrehozása|Create account
Elfelejtett jelszó|Forgot password
Már van megerősítőkódom|I already have a verification code
Új kód küldése|Resend code
Felhőben mentett rekordok|Cloud records
Becenevem és XP-m megjelenhet a ranglistán|Allow my nickname and XP on the leaderboard
XP-ranglista megnyitása|Open XP leaderboard
Kijelentkezés|Sign out
Regisztráció|Register
E-mail megerősítése|Verify email
Megerősítőkód küldése|Send verification code
Fiók megerősítése|Verify account
Kód küldése|Send code
Visszaállítási kód|Recovery code
Kód ellenőrzése|Verify code
Új jelszó|New password
Jelszó mentése|Save password
Saját profil|My profile
Már van fiókom|I already have an account
Vissza|Back
Betöltés…|Loading…
Szinkronhiba|Sync error
Mentésre vár…|Waiting to save…
Még nincs elmentett rekord.|No saved records yet.
Még nincs nyilvános résztvevő.|No public participants yet.
Írd be az e-mailben kapott egyszer használható kódot.|Enter the one-time code sent by email.
A felhasználónév legyen becenév, ne személyes adat.|Use a nickname rather than personal information.
A megadott e-mail címre küldünk kódot.|We will send a code to the email address.
Az admin látja a becenevedet, e-mail-címedet és a jelentésedet. Ne adj meg jelszót vagy más érzékeny adatot.|The admin can see your nickname, email address and report. Do not include passwords or sensitive information.
Típus|Type
Hibajelentés|Bug report
Ötlet|Suggestion
Játék|Game
Üzenet|Message
Küldés|Send
Bezárás|Close
Elérhetőségeim|Contact me
E-mail|Email
Megtekintések:|Views:
Másolva a vágólapra!|Copied to clipboard!
Sötét mód|Dark mode
Világos mód|Light mode
Karbantartás|Maintenance
Még nincs rekord.|No record yet.
Nyertél!|You won!
Döntetlen!|Draw!
Vesztettél!|You lost!
A játék megállt. Folytasd, amikor készen állsz.|The game is paused. Resume when you are ready.
Leestél a pályáról!|You fell off the track!
Nekiütköztél egy piros akadálynak!|You hit a red obstacle!
Helyezd el a kártyákat!|Place the cards!
Játék vége|Game over
Játékos|Player
Kezdő|Beginner
Haladó|Advanced
Mester|Expert
Teljes képernyő|Fullscreen
Kilépés a teljes képernyőből|Exit fullscreen
Kész|Done
Várj…|Wait…
Most!|Now!
Kattints!|Click!
Túl korán!|Too early!`;
const dict=new Map(pairs.split('\n').map(l=>l.split('|')));const original=new WeakMap();const overrides=new WeakMap();
const tr=(hu,en)=>lang==='en'?en:hu;
function translate(s){if(dict.has(s))return dict.get(s);if(/^Kimásolva: /.test(s))return s.replace('Kimásolva: ','Copied: ');if(/^Másold ki kézzel: /.test(s))return s.replace('Másold ki kézzel: ','Copy manually: ');if(/^Bejelentkezve mint: /.test(s))return s.replace('Bejelentkezve mint: ','Signed in as: ');if(/^\d+\. szint$/.test(s))return 'Level '+s.split('.')[0];if(/^\d+ \/ \d+ XP · \d+ összesen$/.test(s))return s.replace('összesen','total');if(/^\d+ XP · \d+ játék · \d+ győzelem$/.test(s))return s.replace('játék','games').replace('győzelem','wins');if(/^Nekimentél a falnak vagy önmagadnak\. Végső pontszám: /.test(s))return s.replace('Nekimentél a falnak vagy önmagadnak. Végső pontszám: ','You hit a wall or your tail. Final score: ');return s;}
function one(n){if(n.nodeType!==3||!n.parentElement||n.parentElement.closest('script,style,textarea,input,#pool-status,#pool-groups,#pool-net,#feedback-status,#feedback-hint,#feedback-game,#ac-rank-list,#ac-nickname'))return;const raw=n.nodeValue;const old=original.get(n);let src=old&&raw===old.out?old.src:raw;const trim=src.trim();if(!trim)return;const replacement=lang==='en'?((n.parentElement.childNodes.length===1?overrides.get(n.parentElement):undefined)??translate(trim)):trim;const out=src.replace(trim,replacement);original.set(n,{src,out});if(raw!==out)n.nodeValue=out;}
function walk(node){if(node.nodeType===3){one(node);return;}if(node.nodeType!==1&&node.nodeType!==9)return;const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);while(walker.nextNode())one(walker.currentNode);}
const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')one(r.target);else for(const n of r.addedNodes)walk(n);}});observer.observe(document.body,{subtree:true,childList:true,characterData:true});
function refresh(){document.documentElement.lang=lang;walk(document.body);if($('lang-switch')){$('lang-switch').textContent=lang==='hu'?'HU / EN':'EN / HU';$('lang-switch').setAttribute('aria-label',lang==='hu'?'Switch to English':'Váltás magyarra');}feedbackAvailability();window.dispatchEvent(new CustomEvent('mandoki-language'));}
if($('lang-switch'))$('lang-switch').onclick=()=>{lang=lang==='hu'?'en':'hu';try{localStorage.setItem('mandoki-language',lang);}catch{}refresh();};function setEnglish(el,value){if(!el)return;if(typeof value==='string'&&value.trim())overrides.set(el,value.trim());else overrides.delete(el);}
function project(d){if(d){for(const [sel,key] of [['.brand-title','titleEn'],['.hero h1','headingEn'],['.hero p','descriptionEn']])setEnglish(document.querySelector(sel),d[key]);const subs=document.querySelectorAll('.brand-sub');setEnglish(subs[0],d.subtitleEn);setEnglish(subs[1],d.socialEn);for(const g of d.games||[]){const c=[...document.querySelectorAll('.menu-grid .game-card')].find(x=>x.getAttribute('onclick')===`openGame('${g.id}')`),sec=document.getElementById('game-'+g.id);setEnglish(c?.querySelector('.game-name'),g.nameEn);setEnglish(c?.querySelector('.game-desc'),g.descriptionEn);setEnglish(sec?.querySelector('.game-title-group h2'),g.nameEn);if(g.id==='tetris'){setEnglish(sec?.querySelector('.tetris-key-hint'),g.controlsEn);setEnglish(sec?.querySelector('.tetris-touch-hint'),g.controlsMobileEn);}else setEnglish(sec?.querySelector('.controls-hint'),g.controlsEn);}}walk(document.body);}
function home(d){if(d){setEnglish(document.querySelector('.bio'),d.bioEn);setEnglish(document.querySelector('h1'),d.nameEn);const cards=document.querySelectorAll('.link-card'),links=d.links||[];cards.forEach(c=>{const i=Number(c.dataset.homeLinkIndex);setEnglish(c.querySelector('.link-title'),links[i]?.titleEn);setEnglish(c.querySelector('.link-subtitle'),links[i]?.subtitleEn);});}walk(document.body);}
window.MandokiLanguage={project,home,tr};
function feedbackAvailability(){if(!$('feedback-open'))return;const ok=!!window.MandokiFeedback?.signedIn();$('feedback-open').disabled=!ok;$('feedback-hint').textContent=ok?tr('Mondd el, mit javítsunk vagy fejlesszünk!','Tell us what to fix or improve!'):tr('A visszajelzéshez jelentkezz be.','Sign in to send feedback.');if(!ok&&$('feedback-dialog').open)$('feedback-dialog').close();}
if($('feedback-open')){window.addEventListener('mandoki-auth',feedbackAvailability);$('feedback-open').onclick=()=>{if(!window.MandokiFeedback?.signedIn())return;const select=$('feedback-game');select.replaceChildren();let opt=new Option(tr('Általános / oldal','General / website'),'');select.append(opt);for(const c of document.querySelectorAll('.menu-grid .game-card')){const id=c.getAttribute('onclick')?.match(/openGame\('([^']+)'\)/)?.[1];if(id)select.append(new Option(c.querySelector('.game-name').textContent,id));}$('feedback-status').textContent='';$('feedback-dialog').showModal();};$('feedback-close').onclick=()=>$('feedback-dialog').close();$('feedback-form').onsubmit=async e=>{e.preventDefault();const button=$('feedback-send');if(button.disabled||!window.MandokiFeedback?.signedIn())return;button.disabled=true;$('feedback-status').textContent=tr('Küldés…','Sending…');try{await window.MandokiFeedback.send($('feedback-kind').value,$('feedback-game').value,$('feedback-text').value);$('feedback-text').value='';$('feedback-status').textContent=tr('Köszönjük! Az üzenet megérkezett.','Thank you! Your message has been received.');}catch(e){$('feedback-status').textContent=tr('Nem sikerült elküldeni: ','Could not send: ')+String(e.message||e);}finally{button.disabled=false;}};}
if(window.MandokiHomeDocument)home(window.MandokiHomeDocument);refresh();
})();
