'use strict';
// Rich input, typography and audio stay in the browser. The campaign and 3D world run in Unity.
const $=id=>document.getElementById(id);
const stage=$('stage'),overlay=$('overlay');
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const join=list=>list.join('');
const plus=n=>(n>0?'+':'')+n;
const word=(n,one,few,many)=>n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many;
const coins=n=>n+' '+word(n,'монета','монеты','монет');
const year=t=>265-t+' г. до н. э.';
const badge=n=>n?`<span class="badge">${n}</span>`:'';
const label=text=>`<div class="overline">${text}</div>`;
const btn=(a,html,cls='btn',title='',off=false)=>`<button type="button" data-do="${a}" class="${cls}"${title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}${off?' disabled':''}>${html}</button>`;
const iconBtn=(a,icon,text,cls='iconBtn',off=false)=>btn(a,ic(icon),cls,text,off);
const row=(l,r,c='')=>`<div class="row ${c}"><span>${l}</span><b>${r}</b></div>`;
const line='<span class="rule"><i></i></span>';
const bodyOf=html=>'<div class="flow">'+html+'</div>';
const callout=(symbol,msg,cls='')=>`<div class="callout ${cls}">${ic(symbol)}<span>${msg}</span></div>`;
const check=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const sideName=i=>book.realms[i]?.name||'';
const ownName=i=>book.sites[i]?.n||'';
const startDate=year(1);
const lengths=[18,30,50],goals=[145,310,550],levels=['Лёгкая','Обычная','Сложная'];
let book=null,G=null,room=null,view='home',panel='',busy=false,returnFocus,modalOK;
let conf={side:0,length:1,difficulty:1,coop:false};
const routes=new Map(),edges=[];
function linked(i,j){return routes.get(i*100+j)}
function toast(text,icon='info',duration=3700){
  if(!text)return;
  const el=document.createElement('div');el.className='toast';
  el.innerHTML=ic(icon)+'<span>'+esc(text)+'</span>';
  const list=$('alerts');
  el.dataset.level=icon;
  while(list.children.length>=(panel?1:3))list.firstChild.remove();
  list.appendChild(el);setTimeout(()=>{el.classList.add('gone');setTimeout(()=>el.remove(),300)},duration);
}
function warn(e){toast(e?.message||String(e),'risk',5200)}
function pop(id,title,html,options={}){
   if(!panel)returnFocus=document.activeElement;
   for(const el of $('alerts').children)if(el.dataset.level!=='risk')el.classList.add('gone');
   const sc=panel===id?overlay.querySelector('.sheetBody')?.scrollTop||0:0;
   panel=id;stage.inert=true;
   overlay.innerHTML=`<div class="shade"><section class="sheet surface ${options.cls||''}" role="dialog" aria-modal="true" aria-labelledby="popTitle" tabindex="-1">
   <header>${options.icon?ic(options.icon,25):''}<h2 id="popTitle">${title}</h2>${iconBtn('close','close','Закрыть')}</header>
   <div class="sheetBody">${html}</div>${options.footer?'<footer>'+options.footer+'</footer>':''}
   </section></div>`;
   overlay.querySelector('.sheetBody').scrollTop=sc;
   overlay.querySelector('.sheet').focus({preventScroll:true});
}
function closePop(){
   if(!panel)return;
   panel='';overlay.innerHTML='';stage.inert=false;modalOK=null;
   if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
   returnFocus=null;
}
function confirmAction(title,text,yes,fn){
   modalOK=fn;
   pop('confirm',title,'<p>'+esc(text)+'</p>',{cls:'small',footer:btn('close','Отмена','btn')+btn('confirm',yes,'btn primary')});
}
async function clipboard(str){
 try{await navigator.clipboard.writeText(str);toast('Скопировано','check')}
 catch{
   const temp=document.createElement('textarea');temp.value=str;overlay.appendChild(temp);
   temp.select();let ok=false;try{ok=document.execCommand('copy')}catch{}temp.remove();
   if(ok)toast('Скопировано','check');
   else pop('copy','Скопируйте текст','<textarea class="token" readonly>'+esc(str)+'</textarea>',{footer:btn('close','Закрыть')});
 }
}
function engineStatus(){
 const ok=Engine.status==='ready',error=Engine.status==='error',pct=Math.round(Engine.progress*100);
 for(const el of document.querySelectorAll('.waitUnity')){
    el.disabled=!ok||busy||el.dataset.blocked==='true';
    const span=el.querySelector('[data-caption]');
    if(span)span.textContent=ok?span.dataset.caption:error?'Ошибка загрузки':'Загрузка · '+pct+'%';
 }
 for(const el of document.querySelectorAll('.loadStatus')){
    el.hidden=ok;el.classList.toggle('failed',error);
    el.innerHTML=ok?'':error?esc(Engine.error):`<span>Подготовка карты · ${pct}%</span><meter min="0" max="1" value="${Engine.progress}"></meter>`;
 }
 if(G&&error&&panel!=='engine')pop('engine','Карта недоступна',callout('risk',esc(Engine.error)),{cls:'small',footer:btn('reload','Перезагрузить','btn primary')});
}
function launchBtn(action,text,blocked=false){
  return `<button type="button" data-do="${action}" class="btn primary large waitUnity" data-blocked="${blocked}" ${blocked||busy||Engine.status!=='ready'?'disabled':''}>
  <span data-caption="${esc(text)}">${esc(text)}</span>${ic('arrow',21)}</button>`;
}
function waitOnly(fn){
 if(busy)return;
 busy=true;engineStatus();
 return Promise.resolve().then(fn).catch(warn).finally(()=>{busy=false;engineStatus()});
}
function setMode(k,v){
   prefs[k]=v;Gfx.set();if(k==='quality'){Engine.size();G?.chart.resize()}
   if(G)G.chart.update();
   for(const el of document.querySelectorAll('[data-setting="'+k+'"] button')){
     const selected=String(v)===el.dataset.value;
     el.classList.toggle('on',selected);el.setAttribute('aria-pressed',String(selected));
   }
   for(const el of document.querySelectorAll('[data-do="mute"]')){
     el.title=el.ariaLabel=prefs.mute?'Включить звук':'Выключить звук';
     el.innerHTML=ic(prefs.mute?'mute':'sound');
   }
   if($('musicState'))$('musicState').textContent=prefs.mute?'Звук выключен':'Звук включён';
}
async function dispatch(a,x,y,b){
   if(a==='close'){closePop();return}
   if(a==='confirm'){const fn=modalOK;closePop();if(fn)await fn();return}
   if(a==='reload'){location.reload();return}
   if(a==='mute'){setMode('mute',!prefs.mute);return}
   if(a==='set'){setMode(x,y==='true'||y==='false'?y==='true':+y);return}
   if(a==='expand'){
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else toast('Браузер не поддерживает полноэкранный режим');
      return;
   }
   if(a==='guide'){guide(+x||0);return}
   if(a==='settings'){options();return}
   if(a==='about'){credits();return}
   if(a==='licenses')return licenses();
   if(a==='saves'){saves();return}
   if(a==='save'||a==='restore'||a==='import'||a==='export'||a==='continue'||a==='resumeRoom')return saveAction(a,x);
   if(a==='quit'){confirmLeave();return}
   if(a==='home'){await leave();return}
   if(a==='new'){conf={side:0,length:1,difficulty:1,coop:false};setupScreen();return}
   if(a==='side'||a==='option'){setCampaign(a,x,y);return}
   if(a==='start')return waitOnly(()=>beginGame());
   if(networkActions.has(a))return networkAction(a,x,y,b);
   if(G)return gameAction(a,x,y,b);
}
function run(action,b){
 const [a,x,y]=action.split(':');
 Sound.play(['guide','saves','settings','events','diplomacy','reforms','realm','new','multi','ledger'].includes(a)?'scroll':'tap');
 return Promise.resolve().then(()=>dispatch(a,x,y,b)).catch(warn);
}
document.addEventListener('click',e=>{
   const t=e.target.closest('button[data-do]');
   if(t&&!t.disabled&&!t.closest('[inert]'))run(t.dataset.do,t);
   else if(e.target.classList.contains('shade'))closePop();
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.dataset.volume){
   setMode(el.dataset.volume,+el.value);
   el.nextElementSibling.textContent=el.value+'%';
 }else if(el.id==='troops'&&G)changeTroops(+el.value);
 else if(el.id==='playerName')nickname=el.value;
 else if(el.id==='roomCode')typedCode=el.value;
});
document.addEventListener('change',e=>{
 if(e.target.id==='loadFile')readSave(e.target.files[0]).catch(warn);
});
document.addEventListener('fullscreenchange',()=>{
 for(const b of document.querySelectorAll('[data-do="expand"]')){
   b.innerHTML=ic(document.fullscreenElement?'shrink':'expand');
   b.title=b.ariaLabel=document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
    if(panel)closePop();
    else if(G)escapeMap();
    else if(view!=='home')confirmLeave();
    return;
 }
 if(e.key==='Enter'&&e.target.id==='roomCode'){run('join');return}
 if(e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey||!G||panel)return;
 if(e.repeat&&!e.code.startsWith('Arrow'))return;
 const c=G.chart;
 if(e.code.startsWith('Arrow')){
   const delta=c.scale*.14;
   c.pan(c.x+(e.code==='ArrowRight'?delta:e.code==='ArrowLeft'?-delta:0),c.z+(e.code==='ArrowUp'?delta:e.code==='ArrowDown'?-delta:0));
   e.preventDefault();return;
 }
 const act={KeyZ:'undo',KeyM:'layer',KeyH:'guide',KeyD:'diplomacy',KeyR:'reforms',KeyC:'capital',KeyO:'ledger',KeyE:'events',KeyF:'realm',
   Equal:'in',Minus:'out',NumpadAdd:'in',NumpadSubtract:'out',Space:'capital'}[e.code];
 if(act&&!(e.code==='Space'&&document.activeElement?.matches('button'))){e.preventDefault();run(act)}
});
window.addEventListener('engine-progress',engineStatus);
addEventListener('pagehide',()=>room?.close());
async function init(){
 try{
   if(location.protocol==='file:'&&!window.offline)throw Error('Для запуска с диска откройте «Играть.html». Распакованному сайту нужен HTTP-сервер.');
   book=window.atlasData||await fetch('atlas.json').then(r=>r.json());
   for(const s of book.sites)edges.push([]);
   for(const l of book.links){
     routes.set(l.a*100+l.b,l);routes.set(l.b*100+l.a,l);edges[l.a].push(l.b);edges[l.b].push(l.a);
   }
   const code=Network.clean(new URLSearchParams(location.hash.slice(1)).get('room'));
   if(Network.codeOK(code)){typedCode=code;multiScreen()}
   else home();
   Engine.start();
 }catch(e){stage.innerHTML='<div class="failure"><h1>Mare Concordia</h1><p>'+esc(e.message)+'</p>'+btn('reload','Попробовать снова')+'</div>'}
}
init();
