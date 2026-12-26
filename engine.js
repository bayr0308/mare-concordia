'use strict';
// Access local storage defensively, e.g. when an embedded browser disables it.
const gameAsset=p=>window.portableResources?.[p]||p;
const Store = {
  read(key, fallback) {
    try {const v=localStorage.getItem('mc.3.'+key);return v===null?fallback:JSON.parse(v)}
    catch {return fallback}
  },
  put(key,data) {
    try {localStorage.setItem('mc.3.'+key,JSON.stringify(data));return true}
    catch {return false}
  }
};
const prefs=Object.assign({music:28,fx:65,mute:false,quality:1,still:matchMedia('(prefers-reduced-motion: reduce)').matches,
  names:1,routes:true,full:false},Store.read('prefs',{}));
const Gfx = {
  set(){document.documentElement.classList.toggle('still',!!prefs.still);Store.put('prefs',prefs);Sound.sync()}
};
const Sound=(()=>{
 const sources={},last={};
 let unlocked=false;
 function track(n){
   if(!sources[n]){
     const a=new Audio(gameAsset('audio-'+n+'.mp3'));
     a.preload='none';a.loop=n==='horizon'||n==='waves';sources[n]=a;
   }
   return sources[n];
 }
 function sync(){
   if(!unlocked)return;
   for(const [name,v] of [['horizon',prefs.music/100*.65],['waves',prefs.fx/100*.29]]){
     const a=track(name);
     a.volume=prefs.mute?0:v;
     if(!a.volume||document.hidden){a.pause();continue}
     if(a.paused)a.play().catch(()=>{});
   }
 }
 function unlock(){if(!unlocked){unlocked=true;sync()}}
 function play(name){
   if(!unlocked||prefs.mute||!prefs.fx||document.hidden)return;
   if(last[name]&&performance.now()-last[name]<85)return;
   last[name]=performance.now();
   const a=track(name);
   a.volume=prefs.fx/100*(name==='herald'?.51:name==='tap'?.82:.55);
   try{a.currentTime=0;a.play().catch(()=>{})}catch{}
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pointerdown',unlock,{once:true,capture:true});
 window.addEventListener('keydown',unlock,{once:true,capture:true});
 return {sync,play,unlock};
})();
Gfx.set();

const Engine=(()=>{
  let unity,boot,next=0,status='loading',error='',progress=0;
  let wake,reject;
  const waiting=new Map(), ready=new Promise((ok,no)=>{wake=ok;reject=no});
  ready.catch(()=>{});
  function notify(){window.dispatchEvent(new CustomEvent('engine-progress',{detail:{status,progress,error}}))}
  function fail(message){
    if(status==='error')return;
    status='error';error=message;notify();reject(Error(message));
  }
  function finish(){if(unity&&boot&&status!=='ready'){status='ready';progress=1;wake(boot);notify()}}
  window.concordiaIn=(id,fault,body)=>{
    if(id===0){boot=JSON.parse(body);finish();return}
    const q=waiting.get(id);if(!q)return;
    clearTimeout(q.timeout);waiting.delete(id);
    if(fault){q.reject(Error(fault));return}
    try{q.resolve(JSON.parse(body))}catch{q.reject(Error('Некорректный ответ игры'))}
  };
  function start(){
    if(location.protocol==='file:'&&!window.offline){fail('Откройте игру через «Играть» или по HTTP. При прямом открытии файла браузер блокирует WebGL.');return}
    const canvas=document.getElementById('unity-canvas');
    canvas.addEventListener('webglcontextlost',()=>fail('Связь с видеокартой прервана. Перезагрузите страницу и продолжите с сохранения.'));
    const script=document.createElement('script');
    const {loaderUrl,...opts}=window.unityOptions;
    script.src=loaderUrl;
    script.onerror=()=>fail('Не загрузился движок. Проверьте, что папка Build находится рядом с index.html.');
    script.onload=()=>{
      const dpi=Math.min(devicePixelRatio||1,prefs.quality===0?1:1.5);
      const config={...opts,devicePixelRatio:dpi,matchWebGLToCanvasSize:false,arguments:[],
        showBanner:(m,k)=>{if(k==='error')fail('Не удалось запустить Unity. Нужен современный браузер с WebGL 2 и WebAssembly.')},
        printError:m=>console.error('[Unity]',m)};
      size();
      createUnityInstance(canvas,config,p=>{progress=Math.min(.99,p);notify()})
        .then(u=>{unity=u;size();finish();setTimeout(()=>{if(!boot)fail('Карта не ответила. Перезагрузите страницу.')},30000)})
        .catch(e=>{console.error(e);fail('Не удалось открыть карту. Проверьте поддержку WebGL 2 и доступность файлов игры.')});
    };
    document.head.appendChild(script);
  }
  function size(){
    const c=document.getElementById('unity-canvas');
    const limit=[1280,1920,2560][prefs.quality]||1920;
    const ratio=Math.min(devicePixelRatio||1,limit/Math.max(1,innerWidth,innerHeight));
    const w=Math.max(2,Math.round(innerWidth*ratio)),h=Math.max(2,Math.round(innerHeight*ratio));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  }
  function ask(kind,params={}){
    return new Promise((resolve,reject)=>{
      if(!unity||status!=='ready'){reject(Error(error||'Карта загружается'));return}
      const id=++next;
      const timeout=setTimeout(()=>{waiting.delete(id);reject(Error('Карта не ответила. Повторите действие.'))},20000);
      waiting.set(id,{resolve,reject,timeout});
      try{unity.SendMessage('Campaign','Dispatch',JSON.stringify({...params,id,kind}))}
      catch(e){clearTimeout(timeout);waiting.delete(id);reject(e)}
    });
  }
  function look(view){
    if(unity&&status==='ready')unity.SendMessage('Campaign','Look',JSON.stringify(view));
  }
  addEventListener('resize',size);
  return {start,ask,look,ready,size,get boot(){return boot},get status(){return status},get progress(){return progress},get error(){return error}};
})();
