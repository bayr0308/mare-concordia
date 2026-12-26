'use strict';
const stocks=[
 ['gold','coin','Казна'],['food','grain','Зерно'],['science','science','Знания'],['fame','laurel','Слава']
];
const seasons=[
 ['Спокойный год','Обычные условия для всех держав. Каждый третий ход приносит особое событие.','sun'],
 ['Богатый урожай','Каждая держава получает дополнительно 6 зерна.','grain'],
 ['Засуха','В этом году каждый получает на 6 зерна меньше.','sun'],
 ['Ярмарка','Торговцы привезли по 6 дополнительных монет каждой державе.','trade'],
 ['Встречный ветер','Морские походы стоят 5 зерна вместо 2. Освобождения от пошлины сохраняются.','ship'],
 ['Артели каменщиков','Все постройки в этом году дешевле на 3 монеты.','wall'],
 ['Великие игры','За городские игры в разделе «Держава» получите 10 славы вместо 6.','laurel']
];
const yields={
 m:['Железо','Набор дешевле на 2 монеты. Защита +1.','army'],
 g:['Зерно','+3 зерна каждый год','grain'],
 p:['Порт','+2 монеты каждый год','ship'],
 v:['Вино','+1 монета каждый год','trade'],
 s:['Школа','+1 знание каждый год','science']
};
const techs=[
 ['Зернохранилища','+5 зерна за ход','grain'],
 ['Монетный двор','+1 монета с города каждый ход','coin'],
 ['Строевая подготовка','+12% к силе походов','army'],
 ['Зодчество','Строительство дешевле на 4 монеты','temple'],
 ['Морское дело','Морской путь без затрат зерна и с бонусом 20% к силе','ship'],
 ['Философия','+3 славы за ход','laurel']
];
const works=[['Набор','army',''],['Рынок','trade','market'],['Поля','grain','farm'],['Стены','wall','wall'],['Храм','temple','temple']];
const overlays=['Обычная карта','Державы','Рельеф'];
const useful=()=>G.state.history.filter(r=>r.mask&(1<<G.side));
const lastEvents=()=>useful().filter(r=>r.turn===(G.state.winner===-1?G.state.turn-1:G.state.turn));
const change=n=>`<span class="${n<0?'danger':'gain'}">${plus(n)}</span>`;
const bit=(n,i)=>!!(n&(1<<i));
const isAlly=i=>i!==G.side&&i<8&&bit(G.state.team,i)&&bit(G.state.team,G.side);
const pact=i=>i!==G.side&&i<8?Math.max(0,G.state.until[G.side*8+i]-G.state.turn):0;
const offers=i=>G.state.offer[i*8+G.side]>0&&G.state.offer[i*8+G.side]===G.state.turn-1;
const asked=i=>G.orders.some(o=>(o.k===6||o.k===9)&&o.a===i);
const unanswered=()=>G.state.realms.filter((r,i)=>offers(i)&&!asked(i)).length;
const canStudy=()=>G.vm.tech.some(t=>!t.error);
const bestTown=i=>{
   const s=G.state.towns;
   if(s[i*3]?.owner===i)return i*3;
   const own=s.findIndex(t=>t.owner===i);
   return own>=0?own:i*3;
};
function expense(p,withAP=false){
 if(!p)return '';
 let items=join(stocks.slice(0,3).map(([k,icon])=>p[k]?`<span class="unit ${k}">${ic(icon,15)}${p[k]}</span>`:''));
 if(withAP&&p.ap)items+='<span class="unit">'+ic('scroll',15)+p.ap+'</span>';
 return items?'<span class="expense">'+items+'</span>':'';
}
const cmd=(k,a=0,b=0,n=0)=>({k,a,b,n});
function describeOrder(o){
 const site=ownName(o.a);
 if(o.k<=4)return [works[o.k][1],works[o.k][0]+' · '+site];
 if(o.k===5)return ['march',site+' → '+ownName(o.b)+' · '+o.n];
 if(o.k===6||o.k===9)return ['diplomacy',(o.k===9?'Отказ':offers(o.a)?'Принятие договора':'Предложение мира')+' · '+sideName(o.a)];
 if(o.k===7)return ['science',techs[o.a][0]];
 return o.k===8?['laurel','Городские игры']:['grain','Закупка зерна'];
}
function mountBoard(side,state,vm,orders=[],isNew=false){
 G?.chart.dispose();closePop();view='play';
 G={side,state,vm,orders,chart:null,aim:false,target:-1,selected:-1,drawer:true,troops:1,editing:false,sending:false,
    calculating:false,mini:true,unread:!isNew&&state.turn>1,quoteId:0,turnId:0,summary:null};
 G.selected=bestTown(side);G.drawer=!isOut()&&(innerWidth>=760&&innerWidth>innerHeight*.94);
 stage.className='play';
 stage.innerHTML=`<div id="chart" aria-label="Карта"></div><div class="vignette"></div>
 <div id="top"></div><div id="objectives"></div><div id="news"></div>
 <div id="navigator"><div id="navButtons"></div><div class="miniFrame"><canvas id="mini" width="372" height="180" aria-label="Обзорная карта"></canvas></div></div>
 <aside id="drawer" class="surface" hidden></aside><div id="bottom"></div>`;
 G.chart=new Chart($('chart'),(i,right)=>pickTown(i,right),()=>G);
 drawHUD();G.chart.focus(G.selected,true,true);saveNow();
 if(isNew)Sound.play('herald');
 if(state.winner>=0||isOut())ending();
 else if(isNew&&!G.drawer)toast('Коснитесь своей столицы, чтобы отдать приказы.','pin',3600);
}
function adoptTurn(state,vm){
 if(!G)return;
 const old=G.state;
 const lostNow=living(G,old)&&!living(G,state);
 const id=++G.turnId;
 G.summary={towns:vm.income[G.side].towns-G.vm.income[G.side].towns,fame:state.realms[G.side].fame-old.realms[G.side].fame};
 Object.assign(G,{state,vm,orders:[],aim:false,target:-1,sending:false,calculating:false,editing:false,unread:true});
 G.quoteId++;
 if(G.selected>=0&&old.towns[G.selected].owner===G.side&&state.towns[G.selected].owner!==G.side)G.drawer=true;
 closePop();saveNow();drawHUD();
 G.chart.results(old,state,G.side);
 if(state.winner>=0||lostNow){ending();return}
 Sound.play('scroll');
 if(prefs.full){events(false);return}
 const [title,,image]=seasons[state.weather];
 const eventsCount=lastEvents().length;
 $('news').innerHTML=btn('events',ic(image,22)+`<span><b>Ход ${state.turn} · ${title}</b><small>Слава ${plus(G.summary.fame)} · Города ${plus(G.summary.towns)}${eventsCount?' · События '+eventsCount:''}</small></span>`+ic('right',16),'noticeStrip');
 setTimeout(()=>{if(G&&G.turnId===id&&$('news'))$('news').innerHTML=''},4900);
}
function drawHUD(map=true){
 if(!G)return;
 const {state,vm,side}=G,f=book.realms[side];
 const [title,hint,icon]=seasons[state.weather];
 const currency=join(stocks.map(([key,sym,l])=>{
    const v=vm.me[key],n=vm.forecast[key];
    return btn('economy:'+key,ic(sym,24)+`<span class="stockData"><small>${l}</small><b>${v} ${change(n)}</b></span>`,'stock '+key+(v+n<0?' shortage':''),l+' · '+v+' · прогноз за год '+plus(n));
 }));
 $('top').innerHTML=`<div class="topBar">
 ${btn('realm',crest(side,46)+`<div><b>${f.name}</b><small>Ход ${state.turn}/${state.maxTurns} · ${year(state.turn)}</small></div><small class="phoneTurn">Ход ${state.turn}</small>`,'sovereign')}
 <div class="resources">${currency}</div>
 <div class="rightTop">${btn('forecast',ic(icon,22)+'<span>'+title+'</span>','forecast'+(state.weather?' gold':''),hint)}
 ${room?btn('players',ic('friends',20)+'<b>'+readyCount()+'/'+room.players.filter(p=>living(p)).length+'</b>','attendance','Игроки'):''}
 ${iconBtn('guide','help','Как играть · H','iconBtn assist')}
 ${iconBtn('menu','menu','Меню · Esc','iconBtn menuBtn')}</div></div>`;
 $('objectives').innerHTML=btn('victory',ic('laurel',19)+vm.me.fame+' / '+state.goal+'<i></i>'+ic('crown',19)+vm.income[side].capitals+' / 4','objective','Условия победы');
 const go=vm.left,ready=room?.me?.ready,count=room?.players.filter(p=>living(p)).length;
 const working=G.calculating||G.sending||room?.processing;
 const action=disconnected?'Нет связи':state.winner>=0?'Итоги':isOut()?'Наблюдение':working?'Ждём ответ…':ready?'Отозвать':room?'Готов':'Завершить ход';
 const note=state.winner>=0?'Кампания завершена':isOut()?'Держава выбыла':ready?'Готовы '+readyCount()+' из '+count:'Приказы '+go+' из '+vm.limit;
 const slotIcon=ready?'undo':isOut()?'eye':state.winner>=0?'laurel':'arrow';
 const navItem=(a,icn,name,count=0)=>btn(a,ic(icn,23)+`<span>${name}</span>`+badge(count),'tabBtn',name);
 $('bottom').innerHTML=`<div class="bottomBar">
 <div class="lowerTools">${iconBtn('capital','target','К столице · C')+iconBtn('layer','layers',overlays[G.chart.mode]+' · Сменить вид карты · M')}</div>
 <nav class="council">${navItem('realm','temple','Держава')}${navItem('diplomacy','diplomacy','Дипломатия',unanswered())}
 ${navItem('reforms','science','Реформы',canStudy()?'!':0)}${navItem('events','historic','События',G.unread?lastEvents().length:0)}
 ${navItem('ledger','scroll','Приказы',G.orders.length)}</nav>
 <div class="commit">${iconBtn('undo','undo','Отменить последний приказ · Z','iconBtn undo',!G.orders.length||!canCommand())}
 ${btn('end',`<span><b>${action}</b><small>${note}</small></span>`+ic(slotIcon,25),'finish primary '+(ready?'ready':''),'',working)}</div></div>`;
 $('navButtons').innerHTML=iconBtn('mini','map','Обзорная карта')+iconBtn('out','minus','Отдалить')+iconBtn('in','plus','Приблизить')+iconBtn('overview','expand','Вся карта');
 $('navigator').classList.toggle('collapsed',!G.mini);
 stage.classList.toggle('withDrawer',G.drawer);
 renderDrawer();
 if(map)G.chart.refresh();
}
function escapeMap(){
 if(G.aim){cancelAim();return}
 if(G.drawer){clearTown();return}
 menuInGame();
}
function clearTown(){
 if(!G)return;
 G.aim=false;G.target=-1;G.selected=-1;G.drawer=false;G.quoteId++;
 stage.classList.remove('withDrawer');renderDrawer();G.chart.refresh();
}
function visit(i,zoom=false){
 if(!G||!book.sites[i])return;
 closePop();G.aim=false;G.target=-1;G.selected=i;G.drawer=true;G.quoteId++;
 stage.classList.add('withDrawer');renderDrawer(true);G.chart.refresh();G.chart.focus(i,zoom);
}
function pickTown(i,right=false){
 if(!G||panel||G.calculating)return;
 if(i>=0)$('alerts').querySelector('.i-pin')?.parentElement.remove();
 if(i<0){if(G.aim)cancelAim();else clearTown();return}
 if(G.aim||right&&G.selected>=0&&G.vm.towns[G.selected].owner===G.side){
   if(i===G.selected)return cancelAim();
   if(!linked(G.selected,i))return toast('Выберите соседний город, соединённый с вашим путём.','pin');
   return aimAt(i);
 }
 Sound.play('tap');visit(i);
}
function renderDrawer(reset=false){
 const el=$('drawer');if(!el)return;
 const {selected:i,drawer,vm,side}=G;
 el.hidden=!drawer||i<0;
 if(el.hidden){el.innerHTML='';return}
 const pos=reset?0:el.scrollTop,t=vm.towns[i],o=t.owner,site=book.sites[i],mine=o===side;
 const [res,detail,sym]=yields[site.r]||['Община','','city'];
 const buildings=works.slice(1).map(([name,sym,key])=>`<span title="${name}">${ic(sym,17)} ${t[key]}</span>`).join('');
 const crestId=o===8?8:o;
 const art=o===8?closestNation(i):o;
 const header=portrait(art,`<div class="townTitle">${crest(crestId,43)}<div>
 <small>${site.cap?'Столица · ':''}${sideName(o)}</small><h2>${site.n}</h2></div></div>
 ${iconBtn('clearTown','close','Закрыть','closeDrawer iconBtn')}`,'townView');
 const stats=`<div class="stats">
 <div title="Гарнизон после приказов">${ic('army',19)}<b>${t.army}</b><small>Отряды</small></div>
 <div title="Защита с учётом укреплений и подкреплений">${ic('wall',19)}<b>${vm.guard[i]}</b><small>Защита</small></div>
 ${btn('siteInfo',ic(sym,18)+'<b>'+res+'</b>','localYield',detail)}
 </div>`;
 const scroll=G.aim?marchHTML():mine?townOrders(i,t):
   `<div class="foreign">${label('Постройки')}<div class="otherWorks">${buildings}</div>
    ${callout('info',o===8?'Независимый гарнизон защищает город.':isAlly(o)?'Ваш постоянный союзник.':pact(o)?'Действует мир. Осталось ходов — '+pact(o)+'.':book.realms[o].bonus)}
    ${o<8?btn('diplomacy:'+o,ic('diplomacy')+' Дипломатия','btn wideBtn'):''}
    ${approaches(i)}
   </div>`;
 el.innerHTML=header+stats+'<div class="drawerBody">'+scroll+'</div>';
 el.scrollTop=pos;
 if(G.aim&&G.target>=0)updateQuote();
}
function closestNation(i){
 const p=project(book.sites[i]);
 let best=Infinity,index=0;
 for(let j=0;j<8;j++){
    const q=project(book.sites[j*3]),d=(q.x-p.x)**2+(q.z-p.z)**2;
    if(d<best){best=d;index=j}
 }
 return index;
}
function approaches(i){
 const opts=edges[i].filter(j=>G.vm.towns[j].owner===G.side);
 if(!canCommand()||!opts.length||isAlly(G.vm.towns[i].owner)||pact(G.vm.towns[i].owner))return '';
 return label('Поход из города')+join(opts.map(j=>btn('from:'+j,ic('march',18)+ownName(j)+'<small>'+G.vm.towns[j].army+'</small>'+ic('right',15),'routeRow')));
}
function townOrders(i,t){
 const {side,vm}=G;
 const hints=['+'+(side===0?4:3)+' отряда','+'+coins(side===7?5:3),'+4 зерна','+'+(side===6?4:3)+' к защите','+2 знания'];
 const prices=vm.townActions.slice(i*5,i*5+5),can=canCommand();
 const action=(k)=>{
   const [name,icon,key]=works[k],p=prices[k],level=t[key];
   const done=k===0?vm.used[i]&1:level===3||G.orders.some(o=>o.a===i&&o.k===k);
   const nameInfo=k?`<span class="levels">${[1,2,3].map(x=>'<i class="'+(level>=x?'lit':'')+'"></i>').join('')}</span>`:'';
   return btn('order:'+k+':'+i,ic(icon,22)+`<span class="actionLabel"><b>${name}${nameInfo}</b><small>${done?p.error||'Назначено':hints[k]}</small></span>`+(done?ic('check',18):expense(p)),
   'work '+(done?'done ':'' )+(k===0?'muster':''),p.error||name+' · '+hints[k]+' · 1 приказ',!can||!!p.error);
 };
 const marchError=vm.used[i]&4?'Поход назначен':t.army<2?'Нужны отряды':vm.left<1?'Нет приказов':'';
 return `<div class="localActions">
 ${action(0)}
 ${btn('march',ic('march',23)+'<b>'+(marchError||'Поход')+'</b>'+ic('right',18),'btn goMarch',marchError||'Выберите соседний город',!can||!!marchError)}
 <div class="sectionLine">${label('Строительство')}${iconBtn('siteInfo','info','О городе','iconBtn slim')}</div>
 <div class="works">${[1,2,3,4].map(action).join('')}</div>
 <div class="nextTowns">${iconBtn('cycle:-1','left','Предыдущий город','slim iconBtn')}${btn('cities',ic('city',16)+' Все города · '+vm.income[side].towns,'textBtn')}${iconBtn('cycle:1','right','Следующий город','slim iconBtn')}</div>
 </div>`;
}


function cancelAim(){
 G.aim=false;G.target=-1;G.quoteId++;renderDrawer(true);G.chart.refresh();
}
function aimAt(target=-1){
 const g=G,i=g.selected,t=g.vm.towns[i];
 if(!canCommand()||t?.owner!==g.side)return;
 if(g.vm.used[i]&4)return toast('Из города уже назначен поход.','info');
 if(t.army<2||g.vm.left<1)return toast(t.army<2?'Оставьте в городе хотя бы один отряд.':'Приказы исчерпаны.','risk');
 if(target!==-1&&!linked(i,target))return;
 g.aim=true;g.target=target;g.drawer=true;stage.classList.add('withDrawer');
 if(target>=0){
    const same=g.vm.towns[target].owner===g.side;
    const need=same?Math.floor(t.army/2):g.vm.guard[target]+2-g.vm.march[target];
    g.troops=clamp(need,1,t.army-1);
 }
 renderDrawer(true);g.chart.refresh();
 if(target>=0)g.chart.focus(target,false);
}
function marchHTML(){
 const {target:i,selected:src,side,vm,troops:n}=G;
 if(i<0){
    return `<div class="maneuver">
    <div class="sectionLine">${label('Куда направить отряды?')}${iconBtn('cancelAim','back','К городу','iconBtn slim')}</div>
    <p class="note">Выберите город здесь или на карте.</p>${join(edges[src].map(to=>{
       const t=vm.towns[to],edge=linked(src,to),partner=isAlly(t.owner)||pact(t.owner);
       return btn('to:'+to,ic(edge.sea?'ship':'march',19)+`<span><b>${ownName(to)}</b><small>${partner?'Мирный договор':t.owner===side?'Подкрепление':sideName(t.owner)}</small></span>${ic('wall',16)}${vm.guard[to]}${ic('right',16)}`,'routeRow',edge.sea?'Морской путь':'Сухопутный путь',!!partner);
    }))}${btn('cancelAim','Отмена','btn wideBtn')}</div>`;
 }
 const target=vm.towns[i],own=target.owner===side,limit=vm.towns[src].army-1;
 return `<div class="maneuver">
   <div class="sectionLine">${label(own?'Подкрепление':'Поход')}${btn('march','Другая цель','textBtn')}</div>
   <div class="dest">${ic(linked(src,i).sea?'ship':'march',23)}<div><b>${ownName(i)}</b><small>${sideName(target.owner)}</small></div>${crest(target.owner,37)}</div>
   <div class="sectionLine"><span>Отправить отрядов</span><strong id="amount">${n}</strong></div>
   <div class="counter">${iconBtn('count:-1','minus','Меньше','iconBtn slim')}<input id="troops" type="range" min="1" max="${limit}" value="${n}" aria-label="Количество отрядов" ${limit===1?'disabled':''}>${iconBtn('count:1','plus','Больше','iconBtn slim')}</div>
   <div id="preview"></div>
   ${btn('sendMarch',ic(own?'army':'march')+' Отдать приказ','btn primary wideBtn','',true)}
   ${btn('cancelAim','Отмена','textBtn wideBtn')}
 </div>`;
}
function changeTroops(v){
 if(!G?.aim||G.target<0||!$('troops'))return;
 const n=G.troops=clamp(v,1,G.vm.towns[G.selected].army-1);
 $('troops').value=n;$('amount').textContent=n;updateQuote();
}
async function updateQuote(){
 const g=G,{selected:a,target:b,troops:n,side,vm}=g;
 const id=++g.quoteId;
 try{
    const p=await Engine.ask('quote',{turn:g.state.turn,side,orders:g.orders,plans:[{side,orders:[cmd(5,a,b,n)]}]});
    if(G!==g||g.quoteId!==id||!$('preview'))return;
    const own=vm.towns[b].owner===side,force=p.power+vm.march[b];
    $('preview').innerHTML=`<div class="analysis">${row('Останется в городе',vm.towns[a].army-n)}
    ${p.error?'':own?row('Защита цели',vm.guard[b]+' → '+(vm.guard[b]+n)):
         row('Сила / защита','<em class="'+(force>p.guard?'gain':'danger')+'">'+force+'</em> / '+p.guard)}
    ${row('Цена',expense(p,true))}</div>
    <p class="note ${p.error?'danger':''}">${esc(p.error)||(own?'Прибудут до расчёта захватов.':force>p.guard?'Преимущество по текущим данным. Возможны подкрепления.':'Силы пока недостаточно. Можно отправить ещё один поход из другого города.')}</p>`;
    const go=$('drawer').querySelector('[data-do="sendMarch"]');if(go)go.disabled=!!p.error||!canCommand();
 }catch(e){if(g===G)warn(e)}
}
function siteInfo(){
 const {selected:i,side,vm}=G;
 const t=vm.towns[i],site=book.sites[i],o=t.owner,[name,detail,sym]=yields[site.r];
 const gold=2+(o===7?5:3)*t.market+(site.r==='p'?2:site.r==='v'?1:0)+(o<8&&bit((o===side?vm.me:G.state.realms[o]).tech,1)?1:0);
 const food=1+t.farm*4+(site.r==='g'?3:0),knowledge=2*t.temple+(site.r==='s'?1:0);
 pop('site',site.n,bodyOf(callout(sym,name+' · '+detail)+label('Доход города за ход')+
 row('Монеты',plus(gold))+row('Зерно',plus(food))+row('Знания',plus(knowledge))+
 label('Уровни построек')+join(works.slice(1).map(([name,sym,k])=>row(name,t[k]+' / 3')))+
 '<p class="note">В городе доступна одна стройка за ход. Каждый уровень храма даёт 2 знания. Сумма уровней храмов, делённая на два с округлением вверх, приносит славу.</p>'),
 {icon:'city',cls:'small',footer:btn('close','Закрыть','btn primary')});
}
async function applyOrders(next,what,undo=false){
 const g=G;if(!g||!canCommand()||g.editing)return;
 g.editing=true;
 try{
    const vm=await plan(g.side,g.state,next);
    if(G!==g||!canCommand())return;
    g.orders=next;g.vm=vm;g.target=-1;g.aim=false;g.quoteId++;
    saveNow();drawHUD();
    if(what){
      const [icon,description]=describeOrder(what);
      toast((undo?'Отменено · ':'')+description,undo?'undo':icon,2000);
      if(!undo)Sound.play(what.k<=4||what.k===10?'coin':'scroll');
    }
    if(panel==='ledger')ledger();
    if(panel==='diplomacy')diplomacy();
    if(panel==='reforms')reforms();
    if(panel==='realm')realm();
    if(panel==='economy')economy();
 }catch(e){warn(e)}
 finally{g.editing=false}
}
function issue(o){return applyOrders([...G.orders,o],o)}
function ledger(){
 const {orders,vm}=G;
 pop('ledger','Приказы',bodyOf(
   row('Осталось приказов',vm.left+' из '+vm.limit)+
   (orders.length?join(orders.map((o,i)=>{
      const [icon,description]=describeOrder(o);
      const show=o.k<6;
      return `<div class="cmdLine">${ic(icon,22)}<span>${description}</span>${show?iconBtn('visit:'+o.a,'pin','На карте','iconBtn slim'):''}
      ${iconBtn('removeOrder:'+i,'close','Отменить приказ','iconBtn slim',!canCommand())}</div>`;
   })):callout('scroll','Список пока пуст. Выберите свой город на карте, чтобы отдать приказ.'))+
   '<p class="note">Приказы исполняются одновременно у всех держав. Если следующий приказ требует набранных отрядов или купленного зерна, отмените его первым.</p>'),
   {icon:'scroll',footer:btn('clearOrders','Отменить все','btn','',!orders.length||!canCommand())+btn('close','К карте','btn primary')});
}
function cities(){
 const {vm,side}=G;
 pop('cities','Ваши города',bodyOf(join(vm.towns.map((t,i)=>t.owner!==side?'':btn('visit:'+i,
    ic(book.sites[i].cap?'crown':'city',21)+`<span><b>${ownName(i)}</b><small>${yields[book.sites[i].r][0]}</small></span>${ic('army',17)}${t.army}${ic('wall',17)}${vm.guard[i]}${ic('right',17)}`,
    'routeRow')))||callout('flag','У державы нет городов.')),{icon:'city',footer:btn('close','К карте','btn primary')});
}
function menuInGame(){
 const nav=(a,s,t)=>btn(a,ic(s,20)+'<span>'+t+'</span>'+ic('right',16),'entry');
 pop('menu','Кампания',bodyOf(
   '<div class="intro">'+crest(G.side,44)+'<div><b>'+sideName(G.side)+'</b><small>Ход '+G.state.turn+' · '+year(G.state.turn)+'</small></div></div>'+
   (room?nav('players','friends','Игроки'):'' )+nav('saves','save','Сохранения')+nav('settings','settings','Настройки')+
   nav('guide','book','Как играть')+nav('quit','home','Главное меню')+utilities()),
   {cls:'small',footer:btn('close','К карте','btn primary wideBtn')});
}
function forecast(){
 const [title,info,sym]=seasons[G.state.weather];
 pop('forecast',title,bodyOf(callout(sym,info)+row('Текущий год',year(G.state.turn))+row('Ход',G.state.turn+' из '+G.state.maxTurns)+
 '<p class="note">Временные условия меняются в начале хода. Все державы получают одинаковое событие.</p>'),
 {icon:'sun',cls:'small',footer:btn('close','К карте','btn primary')});
}
function economy(){
 const {vm}=G,c=vm.forecast;
 pop('economy','Ресурсы',bodyOf('<div class="account">'+
 '<div><span>Запасы</span><b>Сейчас</b><b>Доход</b><b>Итог</b></div>'+
 join(stocks.map(([k,sym,l])=>`<div><span>${ic(sym,19)} ${l}</span><b>${vm.me[k]}</b><b>${change(c[k])}</b><b>${vm.me[k]+c[k]}</b></div>`))+'</div>'+
 row('Отряды в армии',c.army)+row('Содержание армии','−'+coins(c.upkeep)+' · −'+c.consumption+' зерна')+
 row('Доход от торговли','+'+coins(c.trade))+
 (vm.me.food+c.food<0||vm.me.gold+c.gold<0?callout('risk','Ожидается дефицит. Вы рискуете потерять отряды и 2 славы.','danger'):'')+
 '<p class="note">Прогноз учитывает приказы, текущие торговые договоры и события года. Захваты, потери и награды за игры станут известны после расчёта хода.</p>'),
 {icon:'coin',footer:btn('realm','Держава')+btn('close','К карте','btn primary')});
}
function realm(){
 const {side,vm,state}=G,f=book.realms[side],c=vm.forecast;
 const d=(a,name,description,i,p)=>btn(a,ic(i,23)+'<span><b>'+name+'</b><small>'+(p.error||description)+'</small></span>'+expense(p),'routeRow',p.error||description,!!p.error||!canCommand());
 pop('realm','Держава',bodyOf(
  portrait(side,`<div class="bannerTitle">${crest(side,50)}<div>${label(f.title)}<h2>${f.name}</h2></div></div>`,'smallVista')+
  '<div class="trait">'+ic('laurel',25)+'<div><b>'+f.trait+'</b><p>'+f.bonus+'</p></div></div>'+
  '<div class="facts">'+row('Города',c.towns)+row('Отряды',c.army)+row('Договоры',c.pacts+'/3')+'</div>'+
  label('Распоряжения · 1 приказ')+
  d('order:8:0','Городские игры','+'+(state.weather===6?10:6)+' славы в конце хода','laurel',vm.extra[0])+
  d('order:10:0','Закупка зерна','+12 зерна сразу','grain',vm.extra[1])+
  '<div class="group push">'+btn('cities',ic('city',18)+' Города')+btn('economy',ic('coin',18)+' Ресурсы')+btn('victory',ic('crown',18)+' Рейтинг')+'</div>'),
  {icon:'temple',footer:btn('close','К карте','btn primary')});
}
function reforms(){
 const {vm,side,state}=G,known=state.realms[side].tech;
 const items=techs.map(([name,detail,symbol],i)=>{
    const learned=bit(known,i),pending=bit(vm.me.tech,i)&&!learned,p=vm.tech[i];
    return `<button type="button" class="research ${learned||pending?'done':''}" data-do="order:7:${i}" ${p.error||!canCommand()?'disabled':''} title="${esc(learned?'Проведена':pending?'Назначена':p.error||detail)}">
    <span>${ic(symbol,25)}${learned||pending?'<small>'+ic('check',16)+(learned?'Изучено':'В планах')+'</small>':expense(p)}</span><b>${name}</b><small>${detail}</small></button>`;
 });
 pop('reforms','Реформы',bodyOf(row('Запас знаний',ic('science',18)+' '+vm.me.science+' '+change(vm.forecast.science))+
   '<div class="technology">'+join(items)+'</div><p class="note">Одна реформа за ход без затрат приказов. Храмы увеличивают приток знаний. Каждая следующая реформа дороже на 5 знаний. Скидки и военные бонусы доступны со следующего хода.</p>'),
   {icon:'science',cls:'wide',footer:btn('ledger','Приказы')+btn('close','К карте','btn primary')});
}


function diplomacy(focus=-1){
 const {side,vm,state}=G,b=book.realms;
 const items=[0,1,2,3,4,5,6,7].filter(i=>i!==side).sort((a,b)=>(b===focus)-(a===focus)||+offers(b)-+offers(a)||vm.income[b].towns-vm.income[a].towns);
 const table=items.map(i=>{
   const p=vm.trade[i],c=vm.income[i],ally=isAlly(i),active=pact(i),pending=asked(i),received=offers(i),dead=!c.towns;
   const player=room?.players.find(m=>m.side===i);
   const answer=state.offer[side*8+i]===state.turn-1&&state.turn>1;
   const status=dead?'Выбыла':ally?'Союзник':active?'Мир · ещё '+active+' х.':pending?'Решение принято':received?'Предлагает договор':answer?'Ждём ответ':'Нет договора';
   const choose=!ally&&!active&&!dead&&!pending;
   const accept=choose?btn('order:6:'+i,received?'Принять':'Предложить','btn compact '+(received?'primary':''),p.error||(received?'Принять договор':'Предложить мир и торговлю · 1 приказ'),!canCommand()||!!p.error||answer):'';
   const decline=choose&&received?iconBtn('order:9:'+i,'close','Отклонить','iconBtn slim',!canCommand()):'';
   return `<div class="treaty ${received&&!pending?'waiting':''}">
    ${btn('visit:'+bestTown(i),crest(i,39)+`<span><b>${b[i].name}</b><small>${player?esc(player.name):'Бот'} · ${c.towns} гор. · ${state.realms[i].fame} сл.</small></span>`,'otherNation','На карте · '+b[i].name)}
    <small class="status ${active||ally?'gain':received&&!pending?'gold':''}">${status}</small>
    <div class="group">${accept}${decline}</div>
   </div>`;
 });
 pop('diplomacy','Дипломатия',bodyOf(
   row('Мир и торговля',vm.forecast.pacts+' / 3')+
   '<p class="note">За каждый договор в течение 5 ходов вы получаете '+(side===1?'8 монет и 2 славы':'5 монет и 1 славу')+' за ход. Предложение стоит 1 приказ. Ответ бесплатный.</p>'+
   '<div class="treaties">'+join(table)+'</div>'),
 {icon:'diplomacy',cls:'wide',footer:btn('guide:4','Правила','textBtn')+btn('close','К карте','btn primary')});
}
function ranking(){
 const {state,vm,side}=G;
 const ids=[0,1,2,3,4,5,6,7].sort((a,b)=>+!!vm.income[b].towns- +!!vm.income[a].towns||
   state.realms[b].fame-state.realms[a].fame||vm.income[b].towns-vm.income[a].towns||vm.income[b].army-vm.income[a].army);
 return '<div class="rank"><div><span>Держава</span><b>Города</b><b>Столицы</b><b>Слава</b></div>'+
 join(ids.map(i=>`<div class="${i===side?'me':!vm.income[i].towns?'out':''}"><span>${crest(i,29)}${sideName(i)}${i===state.winner?ic('crown',16):isAlly(i)?ic('friends',16):''}</span>
 <b>${vm.income[i].towns}</b><b>${vm.income[i].capitals}</b><b>${state.realms[i].fame}</b></div>`))+'</div>';
}
function victory(){
 pop('victory','Путь к победе',bodyOf(
   callout('laurel','Наберите <b>'+G.state.goal+' славы</b>, удерживайте <b>4 столицы</b> или останьтесь последней державой.'+(G.state.team&&bit(G.state.team,G.side)?' Ваши союзники разделят победу.':''))+
   row('Рейтинг · начало хода',G.state.turn+' из '+G.state.maxTurns)+ranking()),
   {icon:'crown',footer:btn('guide:1','Правила','textBtn')+btn('close','К карте','btn primary')});
}
function events(world=false){
 const history=world?G.state.history:useful();
 G.unread=false;drawHUD(false);$('news').innerHTML='';
 let t=0,text='';
 for(const e of history){
   if(t!==e.turn){t=e.turn;text+=label('Ход '+t+' · '+year(t))}
   const s=ic(['scroll','flag','laurel','risk','crown'][e.kind],19)+'<span>'+esc(e.text)+'</span>';
   text+=e.city>=0?btn('visit:'+e.city,s+ic('pin',17),'report type'+e.kind):'<div class="report type'+e.kind+'">'+s+'</div>';
 }
 pop('events','События',bodyOf(
   '<div class="tabs">'+btn('events','Моя держава','tab '+(!world?'on':''))+btn('events:1','Весь мир','tab '+(world?'on':''))+'</div>'+
   (G.summary?callout('historic','За последний ход · Слава '+plus(G.summary.fame)+' · Города '+plus(G.summary.towns)):'')+
   (text||'<p class="note">За последнее время важных событий не было. Итоги появятся после общего хода.</p>')),
   {icon:'historic',footer:(unanswered()?btn('diplomacy','Договоры '+badge(unanswered())):'')+btn('close','К карте','btn primary')});
}
function ending(){
 const {state,side}=G,w=state.winner,hasWon=w>=0&&(w===side||isAlly(w));
 const title=w<0?'Держава пала':hasWon?'Победа':'Кампания завершена';
 const name=w<0?sideName(side):sideName(w);
 const cause=w<0?'Вы потеряли последний город.':G.vm.income[w].capitals>=4?'Под контролем победителя четыре столицы.':
    state.realms[w].fame>=state.goal?'Достигнута цель по славе.':state.turn>=state.maxTurns?'Истёк срок кампании.':'Соперников не осталось.';
 if(w>=0)Sound.play('herald');
 pop('ending',title,bodyOf(portrait(w<0?side:w,`<div class="bannerTitle">${crest(w<0?side:w,51)}<div>${label(w<0?'Последний ход':'Победитель')}<h2>${name}</h2></div></div>`,'smallVista')+
   '<p>'+cause+' '+(hasWon&&w!==side?'Союзник принёс вам общую победу.':'')+' Ход '+state.turn+' · '+year(state.turn)+'.</p>'+ranking()),
   {icon:'laurel',footer:btn('close',w<0&&room?'Наблюдать':'Осмотреть карту')+btn(room?'quit':'home','Главное меню','btn primary')});
}
async function gameAction(a,x,y,b){
 const c=G.chart;
 switch(a){
   case 'end':return endOrders();
   case 'menu':return menuInGame();
   case 'layer':c.mode=(c.mode+1)%3;c.update();drawHUD(false);toast(overlays[c.mode],'layers',1800);return;
   case 'capital':return visit(bestTown(G.side),true);
   case 'in':case 'out':c.zoom(a==='in'?.78:1.28);return;
   case 'mini':G.mini=!G.mini;drawHUD(false);c.update();return;
   case 'overview':clearTown();c.pan(0,0,c.max,true);return;
   case 'visit':visit(+x,true);return;
   case 'cycle':{
      const eligible=G.vm.towns.map((t,i)=>t.owner===G.side?i:-1).filter(i=>i>=0);
      if(eligible.length)visit(eligible[(eligible.indexOf(G.selected)+ +x+eligible.length)%eligible.length],false);return;
   }
   case 'clearTown':clearTown();return;
   case 'order':return issue(cmd(+x,+y));
   case 'undo':if(G.orders.length)return applyOrders(G.orders.slice(0,-1),G.orders.at(-1),true);return;
   case 'clearOrders':if(G.orders.length)return applyOrders([],null);return;
   case 'removeOrder':return applyOrders(G.orders.filter((o,i)=>i!==+x),G.orders[+x],true);
   case 'march':return aimAt();
   case 'from':{const dest=G.selected;G.selected=+x;return aimAt(dest)}
   case 'to':return aimAt(+x);
   case 'cancelAim':return cancelAim();
   case 'count':return changeTroops(G.troops+ +x);
   case 'sendMarch':if(G.aim&&G.target>=0)return issue(cmd(5,G.selected,G.target,G.troops));return;
   case 'siteInfo':return siteInfo();
   case 'realm':return realm();
   case 'cities':return cities();
   case 'economy':return economy();
   case 'ledger':return ledger();
   case 'events':return events(!!+x);
   case 'forecast':return forecast();
   case 'diplomacy':return diplomacy(x===undefined?-1:+x);
   case 'reforms':return reforms();
   case 'victory':return victory();
 }
}
