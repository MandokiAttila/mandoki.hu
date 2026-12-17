
  // WPM: valódi szövegbevitel, így fizikai és mobilos billentyűzeten is működik.
  const wpmLists={
    hu:`ablak asztal alma állat autó árnyék álom áram barát béke betű bicikli bolt boríték busz cipő csend csillag csapat család dal darab dél dió dob erdő eső este évszak fa fal falu felhő fény film folyó föld fű füzet gép gyerek gyümölcs hang hajnal hal hegy hely híd hó hold homok hosszú idő játék jelen jel kép kérdés kert kéz könyv kör körte közös kő kutya lámpa lap levél ló madár mag malom meleg mező méz mondat mozi munka nap narancs név nyár nyelv nyitott óra ország oldal otthon ősz ötlet pad papír park patak part perc piros polc pont posta pihenő rádió reggel rét ruha sárga sebesség séta sík sor szó szél sziget szoba szőlő tábla táj táska tea telefon tél tenger tér tinta tó toll torony út utca üveg város virág víz vonal vonat zene zöld zászló zaj zebra zsák könnyű gyors lassú magas alacsony tiszta erős kerek szabad kedves vidám világos sötét messze közel tegnap holnap ma mindig néha gyakran előre hátra jobbra balra mellett alatt felett együtt egyedül kész új régi szép nagy kicsi vastag vékony kezdés vég válasz ablakok feladat iskola tanulás világ erő öröm álmodik olvas ír rajzol figyel hallgat játszik keres talál fut lép épít mosolyog`.split(/\s+/),
    en:`apple river house chair light cloud music water green happy little world time friend table book paper street garden morning night window flower animal road bridge station train letter school yellow blue silver stone forest mountain ocean island summer winter spring autumn quiet sunny bright dark sound picture story word answer question pencil keyboard screen phone travel city village family people person room floor wall door glass fruit orange bread field grass rain snow wind star moon earth sky tree leaf bird fish horse dog cat rabbit turtle boat ship plane car bus bicycle wheel clock minute hour day week month year today tomorrow yesterday again always often never sometimes easy simple clear quick slow small large short long high low open close left right down up near far early late begin finish read write learn think play work walk run stand sit sleep smile listen speak watch draw build make find bring carry hold move change follow start stop number point space line page color shape circle square triangle round soft hard clean warm cold fresh sweet strong kind calm brave ready new old first last next other same every some many more most less best good great true help home light place path map game score test`.split(/\s+/)
  };
  const wpmEl=id=>document.getElementById('wpm-'+id);
  let wpmDuration=60,wpmLanguage='hu',wpmState=null,wpmTimer=null,wpmComposing=false;
  const wpmInput=wpmEl('input');
  function wpmKey(){return `games_wpm_best_${wpmLanguage}_${wpmDuration}`;}
  function wpmBest(){try{return Math.max(0,Number(gameRecordGet(wpmKey()))||0);}catch{return 0;}}
  function stopWpm(){if(wpmTimer!==null){clearInterval(wpmTimer);wpmTimer=null;} if(wpmState&&!wpmState.finished)wpmState.cancelled=true; wpmComposing=false;}
  function wpmGenerate(){const words=wpmLists[wpmLanguage];let word;do{word=words[Math.floor(Math.random()*words.length)];}while(word===wpmState.words[wpmState.words.length-1]);wpmState.words.push(word);}
  function wpmEnsure(){while(wpmState.words.length<wpmState.index+18)wpmGenerate();}
  function wpmRender(){
    const st=wpmState;wpmEnsure();const frag=document.createDocumentFragment();
    const start=Math.max(0,st.index-2),end=st.index+12;
    for(let i=start;i<end;i++){
      const el=document.createElement('span');el.className='wpm-word';const word=st.words[i];
      if(i<st.index){el.classList.add(st.completed[i]?'done-right':'done-wrong');el.textContent=word;}
      else if(i===st.index){el.classList.add('current');const chars=[...word],typed=[...st.current];
        for(let j=0;j<Math.max(chars.length,Math.min(typed.length,chars.length+8));j++){const c=document.createElement('span');c.className='wpm-letter'+(j<typed.length?(typed[j]===chars[j]?' right':' wrong'):j===typed.length?' next':'');c.textContent=chars[j]??typed[j];el.append(c);}
        if(typed.length>chars.length+8){const extra=document.createElement('span');extra.className='wpm-letter extra';extra.textContent='… (+'+(typed.length-chars.length-8)+')';el.append(extra);}}
      else el.textContent=word;
      frag.append(el);
    }
    const windowEl=wpmEl('words');
    const oldScroll=windowEl.scrollTop;
    windowEl.replaceChildren(frag);
    windowEl.scrollTop=oldScroll;
    const current=windowEl.querySelector('.current');
    if(current){const a=current.getBoundingClientRect(),b=windowEl.getBoundingClientRect();
      if(a.top<b.top+4)windowEl.scrollTop+=a.top-b.top-8;
      else if(a.bottom>b.bottom-4)windowEl.scrollTop+=a.bottom-b.bottom+8;
    }
  }
  function wpmStats(now=performance.now()){
    const st=wpmState;const elapsed=st.started===null?0:Math.min(wpmDuration,Math.max(0,(now-st.started)/1000));
    const speed=elapsed>=1?Math.round(st.goodChars/5/(elapsed/60)):0;
    const accuracy=st.attempts?Math.round(st.correct/st.attempts*100):100;
    return {elapsed,speed,accuracy};
  }
  function wpmUpdate(now=performance.now()){
    const m=wpmStats(now);wpmEl('time').textContent=Math.max(0,Math.ceil(wpmDuration-m.elapsed));wpmEl('speed').textContent=m.speed;wpmEl('accuracy').textContent=m.accuracy;wpmEl('progress').style.width=`${Math.max(0,100*(1-m.elapsed/wpmDuration))}%`;
  }
  function initWpm(focus=false){
    stopWpm();wpmState={words:[],index:0,current:'',completed:[],goodChars:0,correctWords:0,attempts:0,correct:0,started:null,finished:false,cancelled:false};
    wpmInput.disabled=false;wpmInput.value='';wpmInput.lang=wpmLanguage;wpmEl('words').scrollTop=0;wpmEl('results').hidden=true;wpmEl('results').parentElement.classList.remove('is-finished');wpmEl('results').parentElement.scrollTop=0;wpmEl('best').textContent=wpmBest();wpmEl('status').textContent='Kezdj el gépelni az időmérő indításához!';
    for(const b of document.querySelectorAll('[data-wpm-time]'))b.setAttribute('aria-pressed',String(Number(b.dataset.wpmTime)===wpmDuration));
    for(const b of document.querySelectorAll('[data-wpm-lang]'))b.setAttribute('aria-pressed',String(b.dataset.wpmLang===wpmLanguage));
    wpmRender();wpmUpdate();if(focus)wpmInput.focus({preventScroll:true});
  }
  function wpmFinish(){
    const st=wpmState;if(!st||st.finished||st.cancelled)return;st.finished=true;clearInterval(wpmTimer);wpmTimer=null;
    // A határidő pillanatában pontosan beírt utolsó szó szóköz nélkül is beszámít.
    if(st.current===st.words[st.index]){st.goodChars+=[...st.current].length;st.correctWords++;st.completed[st.index]=true;st.index++;st.current='';}
    const now=st.started+wpmDuration*1000;const m=wpmStats(now),previous=wpmBest(),record=m.speed>previous;
    if(record){try{gameRecordSet(wpmKey(),String(m.speed));}catch{}}
    gameAccountResult(wpmKey(),m.speed);
    wpmEl('best').textContent=wpmEl('final-best').textContent=Math.max(previous,m.speed);
    wpmEl('final-speed').textContent=m.speed;
    wpmEl('final-accuracy').textContent=m.accuracy+'%';
    wpmEl('final-words').textContent=st.correctWords;
    wpmEl('final-context').textContent=wpmDuration+' mp · '+(wpmLanguage==='hu'?'Magyar':'Angol');
    wpmEl('final-detail').textContent='Helyes leütés: '+st.correct+' / '+st.attempts+' · Hibás leütés: '+(st.attempts-st.correct);
    wpmEl('result-title').textContent=record?'Új rekord!':'Teszt vége';
    wpmInput.blur();wpmInput.disabled=true;wpmUpdate(now);
    const card=wpmEl('results'),stage=card.parentElement;
    stage.style.zoom='';stage.classList.add('is-finished');card.hidden=false;stage.scrollTop=0;
  }
  function wpmTick(){if(!wpmState||wpmState.cancelled||wpmState.finished||activeGame!=='wpm'){stopWpm();return;}const now=performance.now();if(now-wpmState.started>=wpmDuration*1000)wpmFinish();else wpmUpdate(now);}
  function wpmProcess(raw){
    const st=wpmState;if(!st||st.finished||st.cancelled||activeGame!=='wpm')return;
    const now=performance.now();if(st.started!==null&&now-st.started>=wpmDuration*1000){wpmFinish();return;}
    const original=raw;
    const caret=wpmInput.selectionStart??original.length;
    raw=raw.normalize('NFC').toLocaleLowerCase(wpmLanguage==='hu'?'hu-HU':'en-US').replace(/\s/g,' ');
    if(st.started===null){if(!raw.trim()){if(wpmInput.value)wpmInput.value='';return;}st.started=now;wpmEl('status').textContent='Az idő fut – gépelj tovább!';wpmTimer=setInterval(wpmTick,100);}
    // A változatlan elő- és utótag ne számítson új leütésnek középen történő szerkesztésnél sem.
    const previous=[...st.current],incoming=[...raw];let prefix=0,suffix=0;
    while(prefix<previous.length&&prefix<incoming.length&&previous[prefix]===incoming[prefix])prefix++;
    while(suffix<previous.length-prefix&&suffix<incoming.length-prefix&&previous[previous.length-1-suffix]===incoming[incoming.length-1-suffix])suffix++;
    let targetIndex=st.index,token='';
    for(let j=0;j<incoming.length;j++){
      const ch=incoming[j],target=st.words[targetIndex];
      const inserted=j>=prefix&&j<incoming.length-suffix;
      if(ch===' '){
        if(!token)continue;
        const exact=token===target;
        if(inserted){st.attempts++;if(exact)st.correct++;}
        if(exact){st.goodChars+=[...target].length+1;st.correctWords++;}
        st.completed[targetIndex]=exact;targetIndex++;st.index=targetIndex;token='';wpmEnsure();
      }else{
        if(inserted){st.attempts++;if(ch===[...target][[...token].length])st.correct++;}
        token+=ch;
      }
    }
    st.current=token;
    // Ne írjuk újra a DOM mezőt minden leütésnél: megmarad a kurzor és a mobil billentyűzet állapota.
    if(wpmInput.value!==token){
      wpmInput.value=token;
      const lastSpace=raw.lastIndexOf(' ');
      const pos=Math.max(0,Math.min(token.length,caret-(lastSpace+1)));
      wpmInput.setSelectionRange(pos,pos);
    }
    wpmRender();wpmUpdate(now);
  }
  wpmInput.addEventListener('compositionstart',()=>{wpmComposing=true;});
  wpmInput.addEventListener('compositionend',()=>{wpmComposing=false;wpmProcess(wpmInput.value);});
  wpmInput.addEventListener('input',e=>{
    if(wpmComposing||e.isComposing)return;
    if(['insertFromPaste','insertFromDrop'].includes(e.inputType)){wpmInput.value=wpmState?.current||'';return;}
    wpmProcess(wpmInput.value);
  });
  wpmInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!wpmComposing){e.preventDefault();wpmProcess(wpmInput.value+' ');}});
  for(const name of ['paste','drop'])wpmInput.addEventListener(name,e=>{e.preventDefault();wpmEl('status').textContent='A tesztben a szavakat kézzel kell begépelni.';});
  wpmInput.addEventListener('beforeinput',e=>{if(['insertFromPaste','insertFromDrop'].includes(e.inputType)&&!e.isComposing&&e.cancelable)e.preventDefault();});
  document.querySelectorAll('[data-wpm-time]').forEach(b=>b.addEventListener('click',()=>{wpmDuration=Number(b.dataset.wpmTime);initWpm(false);}));
  document.querySelectorAll('[data-wpm-lang]').forEach(b=>b.addEventListener('click',()=>{wpmLanguage=b.dataset.wpmLang;initWpm(false);}));
