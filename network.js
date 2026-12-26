'use strict';
// A single star of ordered WebRTC data channels. Only the host accepts commands.
// A PeerServer brokers the initial exchange. No state or commands go through that service.
const Network=(()=>{
 const version=3,prefix='mc3-room-',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const ice={iceServers:[{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:stun.l.google.com:19302'}]};
 const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x&31]).join('');
 const nameOf=s=>[...String(s||'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/g,'').trim()].slice(0,20).join('')||'Гость';
 const clean=s=>String(s||'').trim().toUpperCase().replace(/[\s-]/g,'');
 const codeOK=s=>typeof s==='string'&&s.length===8&&[...s].every(x=>alphabet.includes(x));
 const validSide=s=>Number.isInteger(s)&&s>=0&&s<8;
 const isSlot=s=>Number.isInteger(s)&&s>=0&&s<4;
 const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const goodPlayer=p=>isObj(p)&&isSlot(p.slot)&&validSide(p.side)&&typeof p.name==='string'&&p.name.length<=42;
 function saveSeat(code,secret){try{sessionStorage.setItem('mc-seat-'+code,secret)}catch{}}
 function seat(code){try{return sessionStorage.getItem('mc-seat-'+code)||''}catch{return ''}}
 let loading=null;
 function loadPeer(){
   if(window.Peer)return Promise.resolve();
   if(window.peerjs?.Peer){window.Peer=window.peerjs.Peer;return Promise.resolve()}
   if(loading)return loading;
   loading=new Promise((ok,no)=>{
     const script=document.createElement('script');
     script.src=window.concordiaPeerURL||'vendor-peerjs.min.js';
     script.onload=()=>{window.Peer=window.Peer||window.peerjs?.Peer;window.Peer?ok():no(Error('Не удалось открыть PeerJS'))};
     script.onerror=()=>{loading=null;no(Error('Не найден модуль подключения'))};
     document.head.appendChild(script);
   });
   return loading;
 }
 function describe(pc){
    if(pc.iceGatheringState==='complete')return Promise.resolve();
    return new Promise(ok=>{
      const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);ok()};
      const changed=()=>{if(pc.iceGatheringState==='complete')done()};
      const timer=setTimeout(done,5200);
      pc.addEventListener('icegatheringstatechange',changed);
    });
 }
 function pack(data){return 'MC3.'+btoa(JSON.stringify(data)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'')}
 function unpack(text,type){
    try{
       const raw=text.replace(/\s+/g,'');
       if(!raw.startsWith('MC3.')||raw.length>24000)throw Error();
       const m=JSON.parse(atob(raw.slice(4).replace(/-/g,'+').replace(/_/g,'/')));
       if(!codeOK(m.code)||m.desc?.type!==type||typeof m.desc.sdp!=='string'||m.desc.sdp.length>14000||
          !m.desc.sdp.includes('m=application')||/m=(audio|video)/.test(m.desc.sdp))throw Error();
       return m;
    }catch{throw Error(type==='offer'?'Нужен полный текст приглашения, начиная с MC3.':'Нужен полный ответ гостя, начиная с MC3.')}
 }
 class Link{
   constructor(channel,pc,onReady,onMessage,onDrop){
     this.channel=channel;this.pc=pc;this.closed=false;this.buffer='';this.open=false;
     this.last=Date.now();this.rate=0;
     const on=(n,fn)=>pc?channel.addEventListener(n,fn):channel.on(n,fn);
     const opened=()=>{if(this.open||this.closed)return;this.open=true;onReady(this)};
     const closed=()=>{if(this.closed)return;this.closed=true;this.open=false;this.release();onDrop(this)};
     const read=s=>{
       if(this.closed)return;
       if(Date.now()>this.last+1000){this.last=Date.now();this.rate=0}
       if(++this.rate>100||typeof s!=='string'||s.length>6100||!['+','.'].includes(s[0]))return closed();
       this.buffer+=s.slice(1);
       if(this.buffer.length>100000)return closed();
       if(s[0]==='+')return;
       let msg;try{msg=JSON.parse(this.buffer)}catch{return closed()}
       this.buffer='';
       if(!isObj(msg)||typeof msg.op!=='string')return closed();
       onMessage(this,msg);
     };
     on('open',opened);on('close',closed);on('error',closed);
     if(pc)on('message',e=>read(e.data));else on('data',read);
     this.expire=setTimeout(()=>{if(!this.open)closed()},30000);
     const wire=pc||channel.peerConnection;
     if(wire)wire.addEventListener('connectionstatechange',()=>{
       if(['failed','closed'].includes(wire.connectionState))closed();
       if(wire.connectionState==='disconnected')setTimeout(()=>{if(wire.connectionState==='disconnected')closed()},6000)
     });
     this.drop=closed;
     if(pc?channel.readyState==='open':channel.open)queueMicrotask(opened);
   }
   send(message){
      if(this.closed||!this.open)return false;
      const s=JSON.stringify(message);
      if(s.length>100000)return false;
      try{
        for(let i=0;i<s.length;i+=6000)this.channel.send((i+6000>=s.length?'.':'+')+s.slice(i,i+6000));
        return true;
      }catch{this.drop();return false}
   }
   release(){
      clearTimeout(this.expire);
      try{this.channel.close()}catch{}
      try{this.pc?.close()}catch{}
   }
 }
 class Room{
   constructor(leader,name,hooks){
     this.leader=leader;this.name=nameOf(name);this.hooks=hooks;
     this.code=leader?random(8):'';this.local=leader?0:-1;this.players=[];
     this.keys=new Map();this.links=new Map();this.allLinks=new Set();
     this.opts={length:1,difficulty:1,coop:false};
     this.allow=255;this.online=false;this.running=false;this.world=null;
     this.closed=false;this.status='Готовим соединение…';this.peer=null;this.pending=null;
     this.processing=false;this.seq=0;
   }
   get me(){return this.players.find(p=>p.slot===this.local)}
   get connected(){return this.leader||!!this.upstream?.open&&this.local>=0}
   fire(event,...a){if(!this.closed)return this.hooks[event]?.(...a)}
   note(msg){if(this.closed)return;this.status=msg;this.fire('notice',msg)}
   available(side,slot){return validSide(side)&&((this.allow>>side)&1)&&!this.players.some(p=>p.slot!==slot&&p.side===side)}
   select(side){
      if(this.running||!this.available(side,this.local))return;
      if(this.leader){this.me.side=side;this.share()}
      else this.upstream?.send({op:'select',side});
   }
   setup(side,opts,allow=255,useCodes=true){
      this.allow=allow;this.opts={...opts};this.players=[{slot:0,side,name:this.name,online:true,ready:false}];
      this.directOnly=!useCodes;
      if(useCodes)this.broker();else this.note('По приглашениям');
   }
   async broker(){
     if(this.closed||this.directOnly)return;
     this.online=false;let seq=++this.seq;
     this.note('Подключение по коду…');
     const timeout=()=>{if(!this.closed&&seq===this.seq&&!this.online)this.note('Сервис кодов не ответил. Доступен прямой обмен.')};
     clearTimeout(this.brokerTimeout);this.brokerTimeout=setTimeout(timeout,12500);
     try{
       await loadPeer();if(this.closed||seq!==this.seq)return;
       if(this.peer?.disconnected&&!this.peer.destroyed){
         this.peer.reconnect();return;
       }
       if(this.peer){this.peer.destroy();this.peer=null}
       const peer=this.peer=new Peer(this.leader?prefix+this.code:'mc3-'+random(16),{secure:true,debug:0,config:ice});
       peer.on('open',()=>{
         if(this.closed||peer!==this.peer)return;
         clearTimeout(this.brokerTimeout);this.online=true;
         this.note(this.leader?'Комната открыта':'Устанавливаем связь с ведущим…');
         if(!this.leader&&!this.upstream?.open){
            const ch=peer.connect(prefix+this.code,{reliable:true,serialization:'json',metadata:{mc:version}});
            this.wire(ch,null);
         }
       });
       peer.on('connection',ch=>{
          if(this.closed||!this.leader||ch.metadata?.mc!==version||this.allLinks.size>8){ch.close();return}
          this.wire(ch,null);
       });
       peer.on('disconnected',()=>{
          if(this.closed||this.peer!==peer)return;
          this.online=false;
          if(this.leader||!this.connected)this.note('Связь с сервисом кодов потеряна. Каналы игроков работают отдельно.');
       });
       peer.on('error',e=>{
          if(this.closed||this.peer!==peer)return;
          clearTimeout(this.brokerTimeout);
          if(this.connected&&!this.leader)return;
          if(e.type==='peer-unavailable')this.note('Комната не найдена. Проверьте код и окно ведущего.');
          else if(e.type==='unavailable-id')this.note('Код уже занят. Создайте другую комнату.');
          else if(e.type==='webrtc')this.note('Браузерам не удалось связаться напрямую. Попробуйте другую сеть.');
          else {this.online=false;this.note('Сервис кодов недоступен. Используйте прямой обмен.')}
       });
     }catch{timeout()}
   }
   join(code){this.code=clean(code);if(!codeOK(this.code))throw Error('Введите код комнаты из восьми знаков');this.broker()}
   wire(channel,pc){
     const link=new Link(channel,pc,L=>{
       if(this.closed)return L.drop();
       if(this.pending?.pc===pc)this.pending=null;
       if(!this.leader){
          if(this.upstream?.open&&this.upstream!==L){L.drop();return}
          this.upstream=L;
          L.send({op:'hello',v:version,name:this.name,code:this.code,key:seat(this.code)});
       }
       L.timer=setTimeout(()=>{if(L.slot===undefined&&!this.closed)L.drop()},11000);
     },(L,m)=>this.receive(L,m),L=>this.lost(L));
     this.allLinks.add(link);
   }
   deny(L,message){L.send({op:'deny',message});setTimeout(()=>L.drop(),320)}
   accept(L,m){
      if(m.op!=='hello'||m.code!==this.code||m.v!==version||typeof m.name!=='string')return this.deny(L,'Неверная версия комнаты');
      let p=this.players.find(x=>x.slot>0&&!x.online&&this.keys.get(x.slot)===m.key);
      if(!p){
         if(this.running)return this.deny(L,'Партия уже началась. Для возврата используйте вкладку, в которой играли.');
         if(this.players.length>=4)return this.deny(L,'В комнате уже четыре игрока');
         const side=[0,1,2,3,4,5,6,7].find(v=>this.available(v,-1));
         if(side===undefined)return this.deny(L,'В этой кампании не осталось свободных держав');
         const slot=[1,2,3].find(v=>!this.players.some(x=>x.slot===v));
         p={slot,side,name:nameOf(m.name),ready:false,online:true};
         this.players.push(p);this.keys.set(slot,random(28));
      }
      p.online=true;
      L.slot=p.slot;this.links.set(p.slot,L);clearTimeout(L.timer);
      L.send({op:'welcome',slot:p.slot,key:this.keys.get(p.slot)});
      this.share();
      if(this.running)L.send({op:'world',state:this.world});
   }
   receive(L,m){
      if(this.closed||L.closed)return;
      if(this.leader){
         if(L.slot===undefined)return this.accept(L,m);
         if(this.links.get(L.slot)!==L)return;
         const p=this.players.find(p=>p.slot===L.slot);if(!p)return;
         if(m.op==='leave'){this.remove(p.slot);return}
         if(m.op==='select'&&!this.running&&this.available(m.side,p.slot)){p.side=m.side;this.share()}
         if(m.op==='orders'&&this.running&&!this.processing&&m.turn===this.world.turn&&Array.isArray(m.orders)&&m.orders.length<=12){
            if(!m.orders.every(o=>isObj(o)&&['k','a','b','n'].every(k=>Number.isInteger(o[k])&&o[k]>=0&&o[k]<=5000)))return L.send({op:'reject',message:'Проверьте приказы'});
            this.fire('submit',p.slot,m.orders.map(({k,a,b,n})=>({k,a,b,n})),m.turn);
         }
         if(m.op==='unready'&&this.running&&!this.processing&&m.turn===this.world.turn)this.fire('cancel',p.slot);
         if(m.op==='resync'&&this.running){L.send({op:'world',state:this.world});this.share()}
         return;
      }
      if(L!==this.upstream)return;
      if(m.op==='deny'||m.op==='reject'){
         if(m.op==='deny')L.denied=true;
         this.note(nameOfMessage(m.message));this.fire('rejected',nameOfMessage(m.message));return;
      }
      if(m.op==='welcome'&&isSlot(m.slot)&&m.slot!==0&&typeof m.key==='string'&&m.key.length===28){
          this.local=L.slot=m.slot;saveSeat(this.code,m.key);clearTimeout(L.timer);this.note('Соединение установлено');return;
      }
      if(L.slot===undefined)return;
      if(m.op==='room'&&Array.isArray(m.players)&&m.players.length<=4&&m.players.every(goodPlayer)&&m.players.some(p=>p.slot===this.local)&&isObj(m.opts)){
          this.players=m.players;this.allow=m.allow&255;this.directOnly=m.directOnly===true;
          this.opts={length:[0,1,2].includes(m.opts.length)?m.opts.length:1,difficulty:[0,1,2].includes(m.opts.difficulty)?m.opts.difficulty:1,coop:!!m.opts.coop};
          this.running=!!m.running;this.processing=!!m.processing;this.fire('change');
      }
      if(m.op==='world'&&this.running&&isObj(m.state)&&this.me){
          if(this.world&&m.state.turn<this.world.turn)return;
          this.world=m.state;this.fire('sync',m.state);
      }
      if(m.op==='end'){L.denied=true;this.fire('closed',nameOfMessage(m.message));this.close()}
   }
   lost(L){
      clearTimeout(L.timer);this.allLinks.delete(L);
      if(this.closed)return;
      if(this.leader){
         if(this.links.get(L.slot)!==L)return;
         this.links.delete(L.slot);
         const p=this.players.find(x=>x.slot===L.slot);if(!p)return;
         if(this.running)p.online=false;
         else{this.keys.delete(L.slot);this.players=this.players.filter(x=>x!==p)}
         this.share();
      }else if(!L.denied){
         if(this.upstream===L){
           this.upstream=null;this.note('Связь с ведущим прервалась');this.fire('closed',this.status);
         }else if(!this.upstream?.open)this.note('Прямое соединение не удалось. Проверьте сеть или обменяйтесь приглашениями.');
      }
   }
   share(){
      if(!this.leader||this.closed)return;
      this.broadcast({op:'room',players:this.players,opts:this.opts,allow:this.allow,running:this.running,processing:this.processing,directOnly:!!this.directOnly});
      this.fire('change');
   }
   publish(state){
      this.world=state;this.running=true;this.processing=false;
      for(const p of this.players)p.ready=false;
      this.share();this.broadcast({op:'world',state});
   }
   remove(slot){
      if(!this.leader||slot===0||this.processing)return;
      const link=this.links.get(slot);
      this.players=this.players.filter(p=>p.slot!==slot);
      this.keys.delete(slot);this.links.delete(slot);
      if(link){link.send({op:'end',message:'Ведущий освободил место в комнате'});setTimeout(()=>link.drop(),280)}
      this.fire('removed',slot);this.share();
   }
   broadcast(m){for(const L of this.links.values())L.send(m)}
   send(m){return this.upstream?.send(m)||false}
   clearManual(){
      const p=this.pending;this.pending=null;
      if(p){clearTimeout(p.timer);try{p.pc.close()}catch{}}
   }
   async manual(text=''){
      if(!window.RTCPeerConnection)throw Error('Браузер не поддерживает WebRTC');
      const incoming=this.leader?null:unpack(text,'offer');
      if(incoming)this.code=incoming.code;
      this.clearManual();
      const pc=new RTCPeerConnection(ice);
      const pending=this.pending={pc};
      if(this.leader)pending.channel=pc.createDataChannel('concordia',{ordered:true});
      else pc.ondatachannel=e=>{if(e.channel.label==='concordia')this.wire(e.channel,pc);else e.channel.close()};
      if(incoming)await pc.setRemoteDescription(incoming.desc);
      await pc.setLocalDescription(this.leader?await pc.createOffer():await pc.createAnswer());
      await describe(pc);
      if(this.closed||pending!==this.pending)throw Error('Обмен отменён');
      pending.timer=setTimeout(()=>{if(this.pending===pending){this.clearManual();this.note('Приглашение истекло. Создайте новое.')}},300000);
      if(!pc.localDescription.sdp.includes('a=candidate'))throw Error('Не получен сетевой адрес. Проверьте, разрешён ли WebRTC.');
      return pack({code:this.code,desc:pc.localDescription});
   }
   async finalize(text){
      const answer=unpack(text,'answer'),p=this.pending;
      if(!this.leader||!p||answer.code!==this.code)throw Error('Ответ относится к другой комнате');
      await p.pc.setRemoteDescription(answer.desc);this.wire(p.channel,p.pc);
   }
   close(){
      if(this.closed)return;
      this.closed=true;this.seq++;clearTimeout(this.brokerTimeout);
      if(this.leader)this.broadcast({op:'end',message:'Ведущий закрыл комнату'});
      else if(!this.running)this.send({op:'leave'});
      this.clearManual();
      for(const L of this.allLinks)L.drop();
      this.links.clear();try{this.peer?.destroy()}catch{}
   }
 }
 function nameOfMessage(s){return String(s||'Нет связи с комнатой').slice(0,160)}
 return {Room,codeOK,clean,nameOf,random};
})();
