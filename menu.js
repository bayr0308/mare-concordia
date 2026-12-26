'use strict';
const splash='<div class="harbour" aria-hidden="true"></div>';
const screenLogo=()=>`<div class="logo">${emblem()}<span>Mare Concordia</span></div>`;
function utilities(){
 return `<nav class="utilities">${iconBtn('mute',prefs.mute?'mute':'sound',prefs.mute?'Включить звук':'Выключить звук')}
 ${iconBtn('settings','settings','Настройки')}${document.fullscreenEnabled?iconBtn('expand',document.fullscreenElement?'shrink':'expand','На весь экран'):''}</nav>`;
}
function home(){
 view='home';closePop();stage.className='home';
 const save=getSave('auto'),last=save&&save.state.winner===-1&&save.state.towns.some(t=>t.owner===save.side);
 const item=(action,icon,text,extra='')=>btn(action,ic(icon,22)+'<span>'+text+'</span>'+extra+ic('right',17),'entry');
 stage.innerHTML=splash+`<div class="front">
   <div class="mainBlock">
     <header class="wordmark">${emblem()}
       <h1><span>MARE</span>CONCORDIA</h1>
       <div class="date"><i></i>Средиземноморье &nbsp;·&nbsp; 264 до н. э.<i></i></div>
     </header>
     <nav class="choices" aria-label="Главное меню">
      ${btn(last?'continue':'new',ic('play',22)+'<span>'+(last?'Продолжить':'Новая кампания')+'</span>'+(last?'<small>'+sideName(save.side)+' · '+save.state.turn+'</small>':''),'primary mainChoice')}
      ${last?item('new','flag','Новая кампания'):''}
      ${item('multi','friends','Сетевая игра','<small>2–4</small>')}
      ${item('saves','save','Сохранения')}
      ${item('guide','book','Как играть')}
     </nav>
     <div class="loadStatus"></div>
   </div>
   <div class="homeFoot">${utilities()}${btn('about','Об игре','textBtn')}</div>
  </div>`;
 engineStatus();
}
function frame(title,html,action='home',cls=''){
 stage.className='submenu '+cls;
 stage.innerHTML=splash+`<div class="subFrame">
 <header class="subTitle">${btn(action,ic('back',19)+'Назад','backBtn')}<h1>${title}</h1>${utilities()}</header>
 ${html}</div>`;
 engineStatus();
}
const imageClass=i=>'scene sheet'+(i>>2)+' x'+(i&1)+' y'+((i>>1)&1);
function portrait(i,html='',cls=''){
 return `<div class="vista ${cls}"><div class="${imageClass(i)}"></div>${html}</div>`;
}
function nation(i,canEdit=true){
 const f=book.realms[i];
 return `<div class="nation">
 ${portrait(i,`<div class="bannerTitle">${crest(i,65)}<div>${label(f.title)}<h2>${f.name}</h2></div></div>`)}
 <div class="nationText">
 <p>${f.story}</p>
 <div class="trait">${ic('laurel',25)}<div><b>${f.trait}</b><p>${f.bonus}</p></div></div>
 </div></div>`;
}
function segments(action,names,current,disabled=false,extra=''){
 return '<div class="segments" '+extra+'>'+join(names.map((str,k)=>`<button type="button" class="${k===current?'on':''}" data-do="${action}:${k}" aria-pressed="${k===current}" ${disabled?'disabled':''}>${str}</button>`))+'</div>';
}
function campaignSettings(c,disable=false,online=false){
 return `<div class="campaignSettings">
 ${online?'<div>'+label('Режим')+segments('option:coop',['Соперники','Союзники'],+c.coop,disable)+'</div>':''}
 <div>${label('Ходов в кампании')}${segments('option:length',lengths,c.length,disable)}</div>
 <div>${label('Сложность')}${segments('option:difficulty',levels,c.difficulty,disable)}</div></div>`;
}
function factionList(selected,net=false){
 return '<div class="factions">'+join(book.realms.slice(0,8).map((f,i)=>{
    const taken=net&&room.players.find(p=>p.side===i);
    const unavailable=net&&!room.available(i,room.local);
    return `<button type="button" data-do="side:${i}" class="faction ${selected===i?'on':''}" aria-pressed="${selected===i}" ${unavailable?'disabled':''}>
       ${crest(i,net?34:39)}<span>${f.name}${net?'<small>'+(!((room.allow>>i)&1)?'Выбыла':taken?esc(taken.name):'Бот')+'</small>':''}</span>
       ${selected===i?ic('check',18):ic('right',16)}
    </button>`;
 }))+'</div>';
}
function setupScreen(){
 view='new';
 frame('Новая кампания',`<section class="setup surface">
   <div class="choose">${label('Выберите державу')}${factionList(conf.side)}</div>
   <div class="chosen">${nation(conf.side)}${campaignSettings(conf)}
    <div class="goBar">${btn('guide:1',ic('laurel',22)+'<span>'+goals[conf.length]+' славы или 4 столицы</span>','goalBtn')}${launchBtn('start','Начать кампанию')}</div>
    <div class="loadStatus"></div>
   </div></section>`);
}
function setCampaign(a,x,y){
 if(room?.running)return;
 if(a==='side'){
   if(!check(+x,0,7))return;
   if(room){room.select(+x);return}
   conf.side=+x;
 }else if(['length','difficulty','coop'].includes(x)){
   if(room&&(!room.leader||resumeState))return;
   conf[x]=x==='coop'?!!+y:+y;
   if(room){room.opts[x]=conf[x];room.share();return}
 }
 const scroll=stage.scrollTop;
 setupScreen();stage.scrollTop=scroll;
}
function options(){
 const slider=(k,l)=>`<label class="volume"><span>${l}</span><input aria-label="${l}" type="range" min="0" max="100" value="${prefs[k]}" data-volume="${k}"><output>${prefs[k]}%</output></label>`;
 const choice=(k,l,names,values=names.map((_,i)=>i))=>`<div class="optionLine"><span>${l}</span><div class="segments" data-setting="${k}">${join(names.map((v,i)=>`<button type="button" class="${prefs[k]===values[i]?'on':''}" data-do="set:${k}:${values[i]}" data-value="${values[i]}" aria-pressed="${prefs[k]===values[i]}">${v}</button>`))}</div></div>`;
 pop('settings','Настройки',bodyOf(
   `<div class="audioTitle">${iconBtn('mute',prefs.mute?'mute':'sound','Переключить звук')}<b id="musicState">${prefs.mute?'Звук выключен':'Звук включён'}</b></div>`+
   slider('music','Музыка')+slider('fx','Эффекты')+line+
   choice('quality','Графика',['Низкая','Средняя','Высокая'])+
   choice('names','Названия городов',['Скрыть','Авто','Все'])+
   choice('routes','Пути между городами',['Скрыть','Показать'],[false,true])+
   choice('still','Движение карты',['Плавное','Сократить'],[false,true])+
   choice('full','Сводка за ход',['Краткая','Подробная'],[false,true])+
   '<p class="note">На слабом компьютере выберите низкое качество. Это уменьшит разрешение карты и скроет часть растительности. Настройки сохраняются автоматически.</p>'),
   {icon:'settings',footer:btn('about','Об игре','textBtn')+btn('close','Готово','btn primary')});
}
const helpTitles=['Первый ход','Победа','Города','Походы','Договоры','По сети','Клавиши'];
function guide(i=0){
 const page=(name,text)=>'<h3>'+name+'</h3><p>'+text+'</p>';
 const hint=(icon,name,text)=>'<div class="lesson">'+ic(icon,25)+'<div>'+page(name,text)+'</div></div>';
 const pages=[
   hint('city','1. Выберите свой город','Нажмите на город с вашей печатью или его область. Чтобы осмотреть земли, перетаскивайте карту. Масштаб меняют колесо мыши и жест двумя пальцами.')+
   hint('army','2. Наберите отряды','В столице нажмите «Набор». Отряды сразу доступны для похода. Выберите «Поход», затем соседний вольный город с небольшим гарнизоном.')+
   hint('march','3. Назначьте поход','Установите силу выше защиты. Приказ появится в списке. Последнее действие можно отменить до завершения хода.')+
   hint('grain','4. Подготовьте следующий год','На оставшийся приказ постройте поля или рынок. Нажмите «Завершить ход». Все державы действуют одновременно. В «Событиях» смотрите итоги.'),
   page('Условия победы','Наберите <b>'+(G?G.state.goal:goals[conf.length])+' славы</b>, удерживайте <b>4 столицы</b> по итогам хода или останьтесь последней державой. В конце кампании побеждает лидер по славе, затем по числу городов и отрядов. Условия проверяются после общего хода.')+
   page('Как набрать славу','Каждый ход славу дают города, столицы, храмы, торговля и особые умения державы. Захват обычного города даёт 2 славы, столицы — 10. Устройте игры в разделе «Держава», чтобы получить ещё 6 славы.')+
   page('Задачи державы','Вы начинаете с тремя городами. За ход можно отдать 3 приказа, а при 6 городах — 4. Реформы и ответы на предложения о мире не требуют приказа. Новые условия года появляются каждый третий ход.'),
   page('Постройки','За ход в каждом городе можно начать одну стройку, набрать отряды и назначить один поход, если хватит приказов. У зданий три уровня. Рынок приносит монеты, поля — зерно, стены укрепляют защиту, храмы дают знания и славу.')+
   page('Казна и зерно','Показатели наверху уже учитывают расходы по вашим приказам. Зелёные и красные числа показывают ожидаемый доход без действий противника. На каждые три отряда уходит одна мера зерна с округлением вверх. Каждые четыре отряда стоят монету в год.')+
   page('Дефицит','Если в конце хода не хватит припасов или монет, держава потеряет 2 славы и часть отрядов. Закупите зерно в разделе «Держава». Исследуйте реформы, чтобы усилить экономику.'),
   page('Поход и подкрепление','Выберите город отправления, нажмите «Поход» и выберите соседний город. Можно сразу щёлкнуть по цели правой кнопкой мыши. В гарнизоне должен остаться один отряд. Отправка в свой город усиливает защиту до расчёта захватов.')+
   page('Как решается исход','Силы нескольких походов одной державы складываются. Для захвата превзойдите защиту и натиск каждого соперника. К защите прибавится половина силы второго претендента с округлением вниз. Ничья в пользу обороны. Действия соперников до расчёта скрыты.')+
   page('Морские пути','Переправа стоит 2 зерна, при встречном ветре — 5. На море сила меньше на 5%. «Морское дело» отменяет расход и даёт 20% к силе морского похода. Карфаген не платит за плавание с начала кампании.'),
   page('Мир и торговля','Предложить договор стоит 1 приказ. Встречные предложения вступают в силу после расчёта. В ином случае у второй державы будет ход на ответ. Принять или отклонить можно бесплатно. Поход против участника сорвёт переговоры.')+
   page('Срок договора','Договор защищает от взаимных нападений на следующие 5 ходов. Каждый партнёр приносит 5 монет и 1 славу в год, для Карфагена — 8 и 2. Можно иметь до трёх договоров.')+
   page('Союзники','До начала сетевой игры ведущий может объединить всех игроков в союз. Союзники не нападают друг на друга и делят победу. Союз действует всю кампанию и не приносит торгового дохода.'),
   page('Создайте комнату','Каждый открывает одинаковую версию игры. В разделе «Сетевая игра» укажите имя. Ведущий создаёт комнату и передаёт друзьям код. Остальные вводят код и выбирают свободные державы. Дождитесь всех до начала игры.')+
   page('Одновременный ход','После отправки приказов дождитесь других игроков. Пока остальные решают, можно отозвать приказы. Ведущий должен держать вкладку открытой. При разрыве связи гость может вернуться с тем же кодом в той же вкладке, пока место свободно для него.')+
   page('Если не получается подключиться','Ведущий выбирает «Создать без кода», затем «Прямой обмен». Гость нажимает «Прямой обмен» в сетевом меню. Ведущий отправляет приглашение каждому игроку отдельно и принимает его ответ. Браузеры используют WebRTC и службы STUN. Сервис PeerJS помогает найти комнату по коду. Без сервера пересылки некоторые сети не соединятся. Передавайте коды только друзьям. При прямой связи участники могут узнать сетевые адреса друг друга.'),
   '<div class="shortcuts">'+join([['Колесо или + / −','Масштаб'],['Перетаскивание или стрелки','Перемещение карты'],['Правая кнопка','Поход в соседний город'],['C или пробел','К столице'],['M','Сменить вид карты'],['F / D / R','Держава, дипломатия, реформы'],['E / O','События, приказы'],['Z','Отменить последний приказ'],['H','Открыть справку'],['Esc','Назад или меню']].map(([l,r])=>row(l,r)))+'</div>'
 ];
 pop('guide','Как играть',`<nav class="tabs">${join(helpTitles.map((t,k)=>btn('guide:'+k,t,'tab '+(i===k?'on':''))))}</nav><div class="reading">${pages[i]||''}</div>`,
 {cls:'wide guide',icon:'book',footer:btn(i?'guide:'+(i-1):'close',i?'Назад':'Закрыть','btn')+btn(i<6?'guide:'+(i+1):'close',i<6?'Дальше '+ic('arrow',17):'Готово','btn primary')});
}
function credits(){
 pop('about','Об игре',bodyOf(screenLogo()+
 '<p>Самостоятельная пошаговая стратегия для 1–4 игроков. Карта, границы и баланс созданы для игры и условно отражают Средиземноморье III века до н. э.</p>'+
 row('Версия','1.0 · Unity Web')+row('Карта','76 городов · 8 держав')+
 '<p class="note">Рельеф на основе Terrain Tiles (Mapzen). Берега по Natural Earth. Шрифты Cinzel, Cormorant Garamond и Golos Text. Сеть работает через WebRTC и PeerJS. Иллюстрации и звук созданы при помощи генеративных инструментов.</p>'+
 '<p class="note">Сохранения находятся в этом браузере. Для переноса используйте экспорт. Для игры по коду браузер обращается к PeerJS и STUN. Одиночная кампания работает локально.</p>'),
 {icon:'info',footer:btn('licenses','Источники и лицензии','textBtn')+btn('close','Закрыть')});
}


async function licenses(){
 const list=['elevation','peerjs','cinzel','cormorant-garamond','golos-text'];
 const text=await Promise.all(list.map(async f=>{
    const loc='licenses-'+f+'.txt';
    return window.portableTexts?.[loc]??await fetch(loc).then(x=>x.text());
 }));
 pop('licenses','Источники и лицензии','<p>Natural Earth · naturalearthdata.com · Public domain</p>'+join(list.map((f,i)=>'<details><summary>'+['Terrain Tiles и исходные данные','PeerJS','Cinzel','Cormorant Garamond','Golos Text'][i]+'</summary><pre>'+esc(text[i])+'</pre></details>')),
 {cls:'wide',footer:btn('about','Назад')});
}
// Allow only fields and integers that belong to format 3. Unity performs a second,
// rule-level check on load. Never forward arbitrary properties into the WebAssembly bridge.
function parseWorld(raw){
 const fail=()=>{throw Error('Повреждённое или несовместимое сохранение')};
 function v(n,min=0,max=1000000){return check(n,min,max)?n:fail()}
 function seq(a,n,fn){return Array.isArray(a)&&a.length===n?a.map(x=>fn(x)):fail()}
 if(!raw||raw.version!==3||!Array.isArray(raw.history)||raw.history.length>100)fail();
 const s={version:3,seed:v(raw.seed,-2147483648,2147483647),turn:v(raw.turn,1,50),maxTurns:v(raw.maxTurns,18,50),
  goal:v(raw.goal,145,550),difficulty:v(raw.difficulty,0,2),team:v(raw.team,0,255),winner:v(raw.winner,-1,7),
  weather:v(raw.weather,0,6),towns:seq(raw.towns,book.sites.length,t=>({owner:v(t.owner,0,8),army:v(t.army,1,5000),
   market:v(t.market,0,3),farm:v(t.farm,0,3),wall:v(t.wall,0,3),temple:v(t.temple,0,3)})),
  realms:seq(raw.realms,8,r=>({gold:v(r.gold),food:v(r.food),science:v(r.science),fame:v(r.fame),tech:v(r.tech,0,63)})),
  until:seq(raw.until,64,n=>v(n,0,raw.maxTurns+8)),offer:seq(raw.offer,64,n=>v(n,0,raw.turn)),
  history:raw.history.map(r=>({turn:v(r.turn,1,raw.turn),city:v(r.city,-1,book.sites.length-1),mask:v(r.mask,0,255),kind:v(r.kind,0,4),
      text:typeof r.text==='string'&&r.text.length<=400?r.text:fail()}))};
 if(s.turn>s.maxTurns||s.goal!==goals[lengths.indexOf(s.maxTurns)]||!s.towns.some(t=>t.owner<8)||
 s.until.some((n,k)=>n!==s.until[k%8*8+Math.floor(k/8)]))fail();
 return s;
}
function parseSave(z){
 if(!z||!check(z.side,0,7)||!check(z.at,0,8640000000000000)||!Array.isArray(z.orders)||z.orders.length>12)throw Error('Файл не является сохранением Mare Concordia');
 const orders=z.orders.map(o=>{
    if(!['k','a','b','n'].every(k=>check(o[k],0,5000)))throw Error('Ошибка в списке приказов');
    return {k:o.k,a:o.a,b:o.b,n:o.n};
 });
 return {state:parseWorld(z.state),side:z.side,at:z.at,orders,net:!!z.net};
}
const tempSaves=new Map();
let warnedSave=false;
function getSave(id){
 if(id==='auto')id=tempSaves.get('last')||Store.read('last','solo');
 try{return parseSave(tempSaves.get(id)||Store.read('slot.'+id,null))}catch{return null}
}
function saveNow(id){
 if(!G)return;
 const data={state:G.state,at:Date.now(),side:G.side,orders:G.orders.slice(),net:!!room};
 if(!id){
    id=room?'online':'solo';
    tempSaves.set('last',id);Store.put('last',id);
 }
 tempSaves.set(id,data);
 const ok=Store.put('slot.'+id,data);
 if(!ok&&!warnedSave){warnedSave=true;toast('Браузер запретил сохранения. Скачайте кампанию в файл, прежде чем закрыть игру.','risk',10000)}
 return ok;
}
function saveRow(id,title){
 const s=getSave(id),manual=/^[123]$/.test(id),name=s?sideName(s.side):'';
 return `<div class="saveRow">
 ${s?crest(s.side,42):ic('save',28)}
 <div class="saveText">${label(title)}
 ${s?'<b>'+name+' · ход '+s.state.turn+' из '+s.state.maxTurns+(s.state.winner>=0?' · конец':'')+'</b><small>'+new Date(s.at).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})+(s.net?' · по сети':'')+'</small>':'<b class="dim">Свободно</b>'}</div>
 <div class="group">
 ${G&&manual?iconBtn('save:'+id,'save','Сохранить в ячейку '+id):''}
 ${s?iconBtn('export:'+id,'load','Скачать файл'):''}
 ${!G&&s&&s.state.winner===-1?iconBtn('resumeRoom:'+id,'friends','Создать комнату с этого хода'):''}
 ${s&&!room?btn('restore:'+id,'Открыть','btn compact'):''}
 </div></div>`;
}
function saves(){
 pop('saves','Сохранения',bodyOf(
   saveRow('solo','Авто · одиночная игра')+saveRow('online','Авто · сетевая игра')+
   join([1,2,3].map(n=>saveRow(String(n),'Ячейка '+n)))+
   (getSave('file')?saveRow('file','Из файла'):'')+
   '<p class="note">'+(G?'Нажмите на дискету, чтобы сохранить партию. ':'')+
   (room?'Чтобы продолжить по сети, откройте сохранения в главном меню и создайте новую комнату.':'«Открыть» загрузит партию с ботами. Чтобы продолжить с друзьями, зайдите в сохранения через главное меню и нажмите на значок игроков.')+
   ' Скачайте файл для резервной копии.</p><input type="file" id="loadFile" accept=".json,application/json" hidden>'),
   {icon:'save',cls:'wide',footer:(room?'':btn('import',ic('load',16)+' Из файла'))+btn('close','Закрыть','btn primary')});
}
async function readSave(file){
 if(!file)return;
 if(file.size>300000)throw Error('Файл слишком большой');
 let d;
 try{d=parseSave(JSON.parse(await file.text()))}catch{throw Error('Не удалось прочитать сохранение этой версии игры')}
 tempSaves.set('file',d);saves();overlay.querySelector('.sheetBody').scrollTop=10000;
 toast('Файл проверен. Выберите «Открыть» или создайте комнату.','check');
}
async function saveAction(a,id){
 if(a==='import'){$('loadFile')?.click();return}
 if(a==='save'&&G){
   const store=()=>{const ok=saveNow(id);saves();toast(ok?'Кампания сохранена':'Доступно только до закрытия вкладки',ok?'save':'risk')};
   if(getSave(id))confirmAction('Заменить сохранение?','В ячейке '+id+' уже есть партия. Её заменит текущая кампания.','Заменить',store);
   else store();
   return;
 }
 const data=getSave(a==='continue'?'auto':id);if(!data)return toast('Нет сохранения','risk');
 if(a==='export'){
    const href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    const a=document.createElement('a');a.href=href;a.download='MareConcordia-'+data.side+'-turn-'+data.state.turn+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),8000);return;
 }
 if(room)return;
 if(a==='resumeRoom'&&!G){
    if(data.state.winner!==-1)throw Error('Кампания завершена');
    closePop();resumeState=data;multiScreen();return;
 }
 const restore=()=>waitOnly(async()=>{
    if(Engine.status!=='ready'){toast('Ждём карту…','map');await Engine.ready}
    await startFromSave(data);
 });
 if(G)confirmAction('Открыть сохранение?','Одиночное автосохранение заменится выбранной партией.','Открыть',restore);
 else await restore();
}
