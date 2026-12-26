'use strict';
let nickname=String(Store.read('nickname','')).slice(0,20);
let typedCode='',resumeState=null,directText='',directBusy=false,disconnected=false;
const accepted=new Map(),validating=new Set();
const networkActions=new Set(['multi','host','hostDirect','join','drop','broker','direct','offer','answer','applyAnswer','copyCode','copyLink','copyDirect','players','remove','rejoin','leaveLobby','resync','noResume']);
const netNote='Прямая связь WebRTC. Коды работают через PeerJS. Для поиска сетевого адреса используется STUN. Передавайте приглашения только друзьям. В некоторых сетях прямое соединение невозможно.';
const playerName=()=>`<label class="field">${label('Ваше имя')}<input id="playerName" maxlength="20" placeholder="Например, Марк" value="${esc(nickname)}" autocomplete="off"></label>`;
function multiScreen(){
 view='multi';
 const z=resumeState;
 const ret=z?callout('historic',`Продолжение партии · ход ${z.state.turn} из ${z.state.maxTurns}. Все игроки заново выбирают уцелевшие державы. Приказы текущего хода нужно подтвердить снова. ${btn('noResume','Сбросить','textBtn')}`):'';
 frame('Сетевая игра',`<section class="network surface">
 ${ret}${playerName()}
 <div class="netWays">
 <div>${ic('flag',34)}<h2>Создать комнату</h2><p>До четырёх друзей за одной картой. Участники выбирают державы. Остальными управляют боты.</p>
 ${btn('host',ic('plus')+(z?'Продолжить по сети':'Создать комнату'),'btn primary large')}</div>
 ${z?'':`<div>${ic('friends',34)}<h2>Войти по коду</h2>
  <input id="roomCode" maxlength="15" class="codeInput" value="${esc(typedCode)}" placeholder="Код из 8 знаков" aria-label="Код комнаты" spellcheck="false" autocapitalize="characters" autocomplete="off">
  ${btn('join','Подключиться '+ic('arrow'),'btn large')}</div>`}
 </div>
 <div id="netStatus" role="status">${esc(room?.status||'')}</div>
 <div class="netFoot">${btn('guide:5',ic('help',17)+' Справка','textBtn')}${btn('hostDirect',ic('flag',17)+' Создать без кода','textBtn')}${z?'':btn('direct',ic('copy',17)+' Прямой обмен','textBtn')}</div>
 <p class="note">${netNote}</p>
 </section>`,'leaveLobby','netStart');
}
function codeCard(){
 if(room.directOnly)return callout('friends','Комната без сервиса кодов. Для входа нужен прямой обмен приглашениями.');
 const canShare=!window.offline&&location.protocol!=='file:';
 return `<div class="codeCard">
 <div>${label('Код комнаты')}<b class="roomKey">${esc(room.code)}</b></div>
 ${iconBtn('copyCode','copy','Скопировать код')}
 ${canShare?btn('copyLink','Ссылка','btn compact'):''}
 </div>`;
}
function seats(inGame=false){
 const result=[];
 for(let i=0;i<4;i++){
   const p=room.players.find(v=>v.slot===i);
   if(!p){
     if(!inGame)result.push('<div class="seat empty">'+ic('plus',17)+'Свободное место</div>');
     continue;
   }
   const out=inGame&&G&&!G.state.towns.some(t=>t.owner===p.side);
   const detail=out?'Выбыл':!p.online?'Нет связи':inGame?(p.ready?'Готов':'Решает'):i===0?'Ведущий':'В сети';
   result.push(`<div class="seat">${crest(p.side,34)}<div><b>${esc(p.name)}${room.local===i?' · вы':''}</b><small>${sideName(p.side)}</small></div>
     <small class="${!p.online?'danger':p.ready?'gain':''}">${detail}</small>${room.leader&&i>0?iconBtn('remove:'+i,'close',inGame?'Передать державу боту':'Освободить место','iconBtn slim',room.processing):''}
   </div>`);
 }
 return '<div class="seats">'+join(result)+'</div>';
}
function lobby(){
 if(!room?.me||room.running)return;
 view='lobby';const p=room.me,leader=room.leader,f=book.realms[p.side],prev=stage.scrollTop;
 const canStart=room.players.length>=2&&room.players.every(q=>q.online);
 frame('Комната',`<section class="lobby surface">
   <div class="lobbyLeft">
    ${codeCard()}
    <div class="presence"><i class="${room.online||!leader||room.directOnly?'live':''}"></i><span id="netStatus" role="status">${esc(room.status)}</span>${leader&&!room.online&&!room.directOnly?iconBtn('broker','undo','Подключить код повторно','iconBtn slim'):''}</div>
    ${label('Игроки · '+room.players.length+' / 4')}${seats()}
    ${leader?btn('direct',ic('copy',17)+' Прямой обмен','btn'):''}
    <p class="note">${leader?'Дождитесь всех друзей и начните кампанию. Во время игры держите эту вкладку открытой.':'Выберите державу. Кампанию запускает ведущий, когда все друзья присоединились.'}</p>
   </div>
   <div class="lobbyRight">
    ${label('Выберите державу')}${factionList(p.side,true)}
    <div class="trait">${ic('laurel',23)}<div><b>${f.trait}</b><p>${f.bonus}</p></div></div>
    ${campaignSettings(room.opts,!leader||!!resumeState,true)}
    <div class="goBar">
    <small>${room.opts.coop?'Общая победа':'Каждый за себя'}<br>${8-room.players.length} ${word(8-room.players.length,'держава','державы','держав')} под управлением ботов</small>
    ${leader?launchBtn('start',canStart?'Начать игру':'Ждём игроков',!canStart):'<b>Ждём ведущего</b>'}</div>
    <div class="loadStatus"></div>
   </div>
 </section>`,'leaveLobby');
 stage.scrollTop=prev;
}
function manualModal(){
 const host=room?.leader,hasText=!!directText;
 const text=host?'Для каждого друга нужен отдельный текст. Отправьте приглашение, затем вставьте ответ этого друга. Приглашение действует пять минут.':'Вставьте всё приглашение, которое прислал ведущий. Сформируйте ответ и передайте его ведущему. Оставьте это окно открытым.';
 const result=hasText?`<label class="field">${label(host?'Приглашение гостю':'Ответ ведущему')}<textarea id="directOut" class="token" readonly>${esc(directText)}</textarea></label>
 ${btn('copyDirect',ic('copy',16)+' Скопировать','btn compact')}`:'';
 const input=`<label class="field">${label(host?'Ответ гостя':'Приглашение ведущего')}<textarea id="directIn" class="token" spellcheck="false" maxlength="24000" placeholder="MC3.…"></textarea></label>`;
 pop('direct','Прямой обмен',bodyOf(
   '<p>'+text+'</p>'+result+((host&&hasText||!host&&!hasText)?input:'')+'<p class="note">Этот способ не требует сервиса кодов. Приглашение может содержать сетевые адреса. Используйте личный чат.</p><div id="exchangeStatus" role="status"></div>'),
 {icon:'friends',footer:btn('close','Закрыть')+(host?(hasText?btn('offer','Заново','btn compact')+btn('applyAnswer','Принять ответ','btn primary'):btn('offer','Создать приглашение','btn primary')):hasText?'':btn('answer','Сформировать ответ','btn primary'))});
}
function roomPanel(){
 if(!room)return;
 pop('players','Игроки',bodyOf(codeCard()+seats(true)+
   '<p class="note">'+(room.directOnly?'Для возврата гостя ведущий создаёт новое приглашение. Гость использует ту же вкладку.':room.leader?'При потере связи гость может вернуться с тем же кодом в той же вкладке. Можно передать его державу боту до конца партии.':'Для возвращения используйте эту же вкладку и код комнаты.')+'</p>'+
   '<p class="note">'+(room.opts.coop?'Все игроки состоят в постоянном союзе.':'Каждая держава играет за себя.')+'</p>'),
   {icon:'friends',footer:(room.leader?btn('direct','Прямой обмен'):btn('resync','Сверить ход'))+btn('close','К карте','btn primary')});
}
function freshRoom(host){
 room?.close();disconnected=false;
 nickname=Network.nameOf(nickname||'Игрок');Store.put('nickname',nickname);
 accepted.clear();validating.clear();directText='';
 const r=new Network.Room(host,nickname,{
   notice(msg){
     if(room!==r)return;
     if($('netStatus'))$('netStatus').textContent=msg;
     if($('exchangeStatus'))$('exchangeStatus').textContent=msg;
     if(view==='lobby'&&!r.running)lobby();
   },
   change(){
     if(room!==r)return;
     if(!r.running){
       if(panel==='direct'&&!r.pending){directText='';closePop()}
       lobby();return;
     }
     if(G){
       if(r.me?.ready)G.sending=false;
       drawHUD(false);
       if(panel==='players')roomPanel();
       if(panel==='direct'&&!r.pending){directText='';roomPanel()}
     }
   },
   sync(next){
     if(room!==r)return;
     syncGuest(r,next).catch(e=>{warn(e);connectionLost('Полученные данные не прошли проверку.')});
   },
   submit(slot,orders,turn){acceptOrders(r,slot,orders,turn).catch(warn)},
   cancel(slot){withdraw(r,slot)},
   removed(slot){accepted.delete(slot);if(r.running)queueMicrotask(()=>testReady(r))},
   rejected(message){if(G){G.sending=false;drawHUD(false)}toast(message,'risk',5800)},
   closed(message){if(room===r)connectionLost(message)}
 });
 room=r;
 return r;
}
function connectionLost(message){
 const code=room?.code,direct=room?.directOnly;
 disconnected=true;
 if(!G){room?.close();room=null;closePop();multiScreen();toast(message,'risk',7000);return}
 drawHUD(false);
 pop('dropped','Соединение прервано',bodyOf('<p>'+esc(message)+'</p><p>'+(direct?'Запросите у ведущего новое приглашение. Откройте «Сетевая игра» → «Прямой обмен» в этой вкладке.':'Комната <b>'+esc(code)+'</b>. Если окно ведущего ещё открыто, попробуйте вернуться.')+' Последний полученный ход можно открыть в сохранениях.</p><div id="netStatus"></div>'),
 {icon:'risk',cls:'small',footer:btn('home','В меню')+(direct?'':btn('rejoin','Вернуться','btn primary'))});
}
async function networkAction(a,x){
 switch(a){
   case 'multi':resumeState=null;multiScreen();return;
   case 'noResume':resumeState=null;multiScreen();return;
   case 'host':case 'hostDirect':{
     if(!window.RTCPeerConnection)throw Error('Для сетевой игры нужен браузер с WebRTC');
     const state=resumeState?.state;
     const allow=state?state.towns.reduce((mask,t)=>t.owner<8?mask|(1<<t.owner):mask,0):255;
     if(state&&new Set(state.towns.filter(t=>t.owner<8).map(t=>t.owner)).size<2)throw Error('Не хватает уцелевших держав');
     const side=state?((allow>>resumeState.side)&1?resumeState.side:state.towns.find(t=>t.owner<8).owner):0;
     const r=freshRoom(true);
     conf={side,length:state?lengths.indexOf(state.maxTurns):1,difficulty:state?.difficulty??1,coop:!!state?.team};
     r.setup(side,conf,allow,a!=='hostDirect');lobby();return;
   }
   case 'join':case 'rejoin':{
     const code=Network.clean(a==='rejoin'?room?.code:typedCode);
     if(!Network.codeOK(code))throw Error('Проверьте код комнаты из восьми знаков');
     typedCode=code;const r=freshRoom(false);
     if(G)disconnected=true;
     r.join(code);return;
   }
   case 'broker':room?.broker();return;
   case 'copyCode':return clipboard(room.code);
   case 'copyLink':return clipboard(location.href.split('#')[0]+'#room='+room.code);
   case 'copyDirect':return clipboard(directText);
   case 'players':if(disconnected){connectionLost('Нет связи с ведущим.');return}roomPanel();return;
   case 'resync':if(!room?.send({op:'resync'}))throw Error('Нет связи с ведущим');return;
   case 'leaveLobby':return confirmLeave();
   case 'remove':{
      const p=room?.players.find(v=>v.slot===+x);if(!p||!room.leader)return;
      confirmAction('Освободить место?',p.name+' покинет игру.'+(G?' До конца кампании державой будет управлять бот.':''),'Освободить',()=>{room?.remove(+x);if(G)roomPanel()});
      return;
   }
   case 'direct':{
     if(!room?.leader&&!room?.pending)freshRoom(false);
     if(!room?.pending)directText='';
     manualModal();return;
   }
   case 'answer':case 'offer':case 'applyAnswer':{
     if(directBusy)return;
     directBusy=true;
     const r=room;
     if($('exchangeStatus'))$('exchangeStatus').textContent='Подготовка соединения…';
     try{
       if(a==='applyAnswer'){
          await r.finalize($('directIn').value);if(r!==room)return;
          if($('exchangeStatus'))$('exchangeStatus').textContent='Ждём соединения…';
       }else{
          const data=await r.manual(a==='answer'?$('directIn').value:'');if(r!==room)return;
          directText=data;if(panel==='direct')manualModal();
       }
     }catch(e){if($('exchangeStatus'))$('exchangeStatus').textContent='';throw e}
     finally{directBusy=false}
   }
 }
}
function confirmLeave(){
 if(G||room?.leader&&room.players.length>1){
   confirmAction('Выйти в меню?',room?.leader?'Комната закроется для всех участников.'+(G?' Кампания останется в сохранениях.':''):G?'Партия останется в сохранениях.':'Вы покинете комнату.','Выйти',leave);
 }else return leave();
}
async function leave(){
 room?.close();room=null;resumeState=null;disconnected=false;directText='';accepted.clear();validating.clear();
 if(G){
   G.chart.dispose();G=null;
   if(Engine.status==='ready')await Engine.ask('hide').catch(()=>{});
 }
 closePop();home();
}


function canCommand(){
 return !!G&&G.state.winner===-1&&G.vm.income[G.side].towns>0&&!G.sending&&!G.calculating&&!disconnected&&!room?.me?.ready&&!room?.processing;
}
function living(p,state=G.state){return state.towns.some(t=>t.owner===p.side)}
const isOut=()=>!!G&&!living(G);
async function plan(side,state,orders){
 return Engine.ask('plan',{side,turn:state.turn,orders});
}
async function beginGame(){
 await Engine.ready;
 if(room&&(!room.leader||room.players.length<2||room.running||room.players.some(p=>!p.online)))return;
 const side=room?room.me.side:conf.side;
 const settings=room?room.opts:conf;
 const team=room&&settings.coop?room.players.reduce((n,p)=>n|(1<<p.side),0):0;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0]&0x7fffffff;
 const s=resumeState&&room?
    await Engine.ask('load',{side,state:{...resumeState.state,team}}):
    await Engine.ask('begin',{seed,side,length:settings.length,difficulty:settings.difficulty,team});
 const vm=await plan(side,s,[]);
 if(room)room.publish(s);
 resumeState=null;
 mountBoard(side,s,vm,[],true);
}
async function startFromSave(data){
 const s=await Engine.ask('load',{side:data.side,state:data.state});
 let vm,list=data.orders;
 try{vm=await plan(data.side,s,list)}
 catch{list=[];vm=await plan(data.side,s,[]);toast('Не удалось восстановить приказы. Ход можно спланировать заново.','risk')}
 mountBoard(data.side,s,vm,list,false);
}
async function syncGuest(r,raw){
 const state=parseWorld(raw);
 await Engine.ready;
 if(room!==r||r.closed||r.world!==raw)return;
 const side=r.me.side,prior=getSave('online');
 const keep=prior&&prior.state.turn===state.turn&&state.seed===prior.state.seed&&side===prior.side&&state.winner<0;
 const list=keep?prior.orders:[];
 const s=await Engine.ask('load',{state,side});
 let vm,orders=list;
 try{vm=await plan(side,s,list)}catch{orders=[];vm=await plan(side,s,[])}
 if(room!==r||r.closed||r.world!==raw)return;
 disconnected=false;
 if(G&&G.state.seed===s.seed&&G.side===side&&G.state.turn!==s.turn)adoptTurn(s,vm);
 else mountBoard(side,s,vm,orders,!G);
}
function readyCount(){
 if(!room)return 0;
 return room.players.filter(p=>living(p)&&p.ready).length;
}
async function acceptOrders(r,slot,orders,turn){
 if(room!==r||r.processing||!G||G.state.turn!==turn||G.state.winner>=0||validating.has(slot))return;
 const p=r.players.find(q=>q.slot===slot);
 if(!p||p.ready||!living(p))return;
 validating.add(slot);
 try{
    await Engine.ask('check',{side:p.side,turn,orders});
    if(room!==r||r.processing||!G||G.state.turn!==turn||!r.players.includes(p))return;
    accepted.set(slot,{side:p.side,orders});p.ready=true;
    r.share();await testReady(r);
 }catch(e){
    if(slot===0){G.sending=false;warn(e);drawHUD(false)}
    else r.links.get(slot)?.send({op:'reject',message:e.message});
 }finally{validating.delete(slot)}
}
function withdraw(r,slot){
 if(room!==r||r.processing||!G||G.calculating)return;
 const p=r.players.find(v=>v.slot===slot);if(!p)return;
 accepted.delete(slot);p.ready=false;r.share();
}
async function testReady(r){
 if(!r||room!==r||!G||!r.running||r.processing||!r.leader||G.calculating||G.state.winner!==-1)return;
 const active=r.players.filter(p=>living(p));
 if(!active.length){drawHUD(false);return}
 if(!active.every(p=>p.ready&&accepted.has(p.slot)))return;
 r.processing=true;r.share();
 await resolveTurn(active.map(p=>accepted.get(p.slot)),r);
}
async function endOrders(){
 if(!G||G.calculating||G.sending||G.editing||room?.processing)return;
 if(disconnected)return connectionLost('Связь с ведущим прервалась.');
 if(G.state.winner>=0)return ending();
 if(room?.me?.ready){
    if(room.leader)withdraw(room,0);
    else if(!room.send({op:'unready',turn:G.state.turn}))connectionLost('Нет связи с ведущим.');
    return;
 }
 if(isOut()){
   if(!room)return ending();
   if(!room.players.some(p=>living(p)))return ending();
   return roomPanel();
 }
 if(!canCommand())return;
 closePop();G.aim=false;G.target=-1;G.sending=true;
 drawHUD();saveNow();
 if(!room)return resolveTurn([{side:G.side,orders:G.orders}],null);
 if(room.leader)return acceptOrders(room,0,G.orders,G.state.turn);
 if(!room.send({op:'orders',turn:G.state.turn,orders:G.orders})){
    G.sending=false;connectionLost('Не удалось отправить приказы.');return;
 }
 const mark=G;
 setTimeout(()=>{
    if(G!==mark||!G.sending||room?.me?.ready)return;
    G.sending=false;drawHUD(false);
    toast('Нет подтверждения от ведущего. Проверьте соединение и повторите.','risk');
 },10000);
}
async function resolveTurn(plans,r){
 const game=G;
 G.calculating=true;G.sending=false;drawHUD(false);
 try{
    const s=await Engine.ask('advance',{turn:G.state.turn,side:G.side,plans});
    const vm=await plan(G.side,s,[]);
    if(G!==game||room!==r)return;
    accepted.clear();
    if(r)r.publish(s);
    adoptTurn(s,vm);
 }catch(e){
    if(G!==game)return;
    accepted.clear();G.calculating=false;G.sending=false;
    if(r){r.processing=false;for(const p of r.players)p.ready=false;r.share()}
    drawHUD(false);warn(e);
 }
}
