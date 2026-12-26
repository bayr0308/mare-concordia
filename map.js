'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const NORTH=Math.sin(55*Math.PI/180),UP=Math.cos(55*Math.PI/180);
const project=s=>({x:(s.x-17)*.8,z:s.y-37});
const seaNames=[
 [-3.6,45.55,'А К В И Т А Н С К И Й   З А Л И В',.03,4.6],
 [6.8,40.5,'Б А Л Е А Р С К О Е   М О Р Е',-.16,3.8],
 [11.92,39.82,'Т И Р Р Е Н С К О Е   М О Р Е',.52,2.7],
 [16.18,42.66,'А Д Р И А Т И К А',.59,2.3],
 [18.4,36.98,'И О Н И Ч Е С К О Е   М О Р Е',-.58,3.2],
 [33.78,43.46,'Ч Ё Р Н О Е   М О Р Е',-.1,4.3],
 [26.1,38.94,'Э Г Е Й С К О Е   М О Р Е',-1.21,2.9],
 [20.4,34.38,'С Р Е Д И З Е М Н О Е   М О Р Е',-.065,8.2],
 [30.18,33.23,'М О Р Е   Л Е В А Н Т А',-.25,3.2]
];
class Chart {
 constructor(el,pick,model){
   this.el=el;this.pick=pick;this.model=model;
   this.events=new AbortController();this.signal=this.events.signal;
   this.x=0;this.z=0;this.scale=5.1;this.mode=0;this.places=[];this.frame=0;this.motion=0;
   this.el.innerHTML='<canvas id="ways"></canvas><div id="towns"></div>';
   this.paths=document.querySelector('#ways');this.ctx=this.paths.getContext('2d');
   this.mini=document.querySelector('#mini');this.mc=this.mini.getContext('2d');
   this.towns=document.querySelector('#towns');
   this.places=book.sites.map((s,i)=>{
      const tag=document.createElement('button');
      tag.className='town';tag.dataset.id=i;tag.setAttribute('aria-label',s.n);
      this.towns.appendChild(tag);
      return {id:i,...project(s),y:Engine.boot.heights[i],tag};
   });
   this.atlas=new Image();this.atlas.onload=()=>this.drawMini();
   this.atlas.src=gameAsset('art-coast.png');
   this.bind();this.resize();
 }
 on(el,ev,fn,opts={}){el.addEventListener(ev,fn,{...opts,signal:this.signal})}
 results(before,state,side){
   if(prefs.still)return;
   for(const p of this.places){
      const a=before.towns[p.id].owner,b=state.towns[p.id].owner;
      if(a===b||a!==side&&b!==side)continue;
      const flag=document.createElement('span');
      flag.className='capture '+(b===side?'claim':'retreat');
      flag.innerHTML=ic('flag',17)+'<b>'+(b===side?'Захват':'Утрата')+'</b>';
      p.tag.appendChild(flag);setTimeout(()=>flag.remove(),2400);
   }
 }
 dispose(){this.events.abort();cancelAnimationFrame(this.frame);cancelAnimationFrame(this.motion)}
 resize(){
    this.width=innerWidth;this.height=innerHeight;this.dpr=Math.min(devicePixelRatio||1,prefs.quality===0?1:1.55);
    this.paths.width=this.width*this.dpr;this.paths.height=this.height*this.dpr;
    this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    this.max=Math.min(12.04,24.62*this.height/this.width);this.min=Math.min(1.86,this.max*.6);
    this.update();
 }
 update(){
    if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()});
 }
 fit(x,z,scale){
    const sc=clamp(scale,this.min,this.max);
    const w=24.76-sc*this.width/this.height,h=14.75-sc/NORTH;
    return {x:clamp(x,-w,w),z:clamp(z,-h,h),scale:sc};
 }
 pan(x,z,scale=this.scale,animate=false){
    cancelAnimationFrame(this.motion);
    const q=this.fit(x,z,scale);
    if(!animate||prefs.still){Object.assign(this,q);this.update();return}
    const from={x:this.x,z:this.z,scale:this.scale},begin=performance.now();
    const tick=now=>{
      const t=clamp((now-begin)/365,0,1),v=1-(1-t)**3;
      for(const k of ['x','z','scale'])this[k]=from[k]+(q[k]-from[k])*v;
      this.update();if(t<1)this.motion=requestAnimationFrame(tick);
    };
    this.motion=requestAnimationFrame(tick);
 }
 focus(i,close=false,snap=false){
    const p=this.places[i];if(!p)return;
    const selection=this.model();
    const narrow=(this.width<760||this.width/this.height<.94)&&!(this.height<=520&&this.width>this.height);
    const panel=selection.drawer?document.getElementById('drawer'):null;
    const width=!narrow&&panel?panel.offsetWidth+20:0;
    const size=close?Math.min(this.max,clamp(this.height/(narrow?119:158),3.12,5.75)):this.scale;
    const px=this.height/(2*size);
    const d=narrow&&panel?Math.min(panel.offsetHeight+14+(this.width<=560?45:0),this.height*.54):0;
    this.pan(p.x+width/(2*px),p.z-d/(2*px*NORTH)+p.y*UP/NORTH,size,!snap);
 }
 zoom(factor,x=this.width*.5,y=this.height*.5){
    const s=clamp(this.scale*factor,this.min,this.max);
    const step=(this.scale-s)*2/this.height;
    this.pan(this.x+(x-this.width/2)*step,this.z+(this.height/2-y)*step/NORTH,s);
 }
 bind(){
    const pointers=new Map();
    let drag=false,lastDist=0,original,miniDown=false;
    const dist=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
    this.on(window,'resize',()=>this.resize());
    this.on(this.el,'contextmenu',e=>e.preventDefault());
    this.on(this.el,'wheel',e=>{
       e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY*.0017,-.34,.34)),e.clientX,e.clientY)
    },{passive:false});
    this.on(this.el,'pointerdown',e=>{
       cancelAnimationFrame(this.motion);
       if(pointers.size===0){
          drag=false;original={x:e.clientX,y:e.clientY,id:e.target.closest('.town')?.dataset.id};
       }
       this.el.setPointerCapture(e.pointerId);
       pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
       if(pointers.size===2){lastDist=dist();drag=true}
    });
    this.on(this.el,'pointermove',e=>{
       const old=pointers.get(e.pointerId);if(!old)return;
       const dx=e.clientX-old.x,dy=e.clientY-old.y;
       if(Math.hypot(original.x-e.clientX,original.y-e.clientY)>5)drag=true;
       if(!drag)return;
       pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
       if(pointers.size===2){
         const now=dist();
         if(lastDist>0&&now>0)this.zoom(lastDist/now);
         lastDist=now;
       }
       const unit=2*this.scale/this.height/(pointers.size||1);
       this.pan(this.x-dx*unit,this.z+dy*unit/NORTH);
       this.el.classList.add('panning');
    });
    this.on(this.el,'pointercancel',e=>{pointers.delete(e.pointerId);drag=true;this.el.classList.remove('panning')});
    this.on(this.el,'pointerup',async e=>{
       pointers.delete(e.pointerId);
       if(pointers.size===0)this.el.classList.remove('panning');
       if(drag||!original||pointers.size)return;
       const m=this.model();
       if(original.id!=null)return this.pick(+original.id,e.button===2);
       let near=24,hit=-1;
       for(const p of this.places){
         const d=Math.hypot(e.clientX-p.sx,e.clientY-p.sy);
         if(d<near){hit=p.id;near=d}
       }
       if(hit<0)try{
         hit=(await Engine.ask('pick',{x:this.x+(e.clientX-this.width/2)/this.px,z:this.z+(this.height/2-e.clientY)/(NORTH*this.px)})).value;
       }catch{return}
       if(!this.signal.aborted)this.pick(hit,e.button===2);
    });
    this.on(this.el,'click',e=>{if(e.detail===0&&e.target.closest('.town'))this.pick(+e.target.closest('.town').dataset.id,false)});
    const moveMini=e=>{
       const r=this.mini.getBoundingClientRect();if(!r.width)return;
       this.pan(((e.clientX-r.left)/r.width-.5)*49.6,(.5-(e.clientY-r.top)/r.height)*30);
    };
    this.on(this.mini,'pointerdown',e=>{this.mini.setPointerCapture(e.pointerId);miniDown=true;moveMini(e)});
    this.on(this.mini,'pointermove',e=>{if(miniDown)moveMini(e)});
    this.on(this.mini,'pointerup',()=>miniDown=false);
    this.on(this.mini,'pointercancel',()=>miniDown=false);
 }
 refresh(){
   const {state,vm,side,selected,aim,target,orders}=this.model();
   for(const p of this.places){
      const i=p.id,s=book.sites[i],t=vm.towns[i],o=t.owner,fac=book.realms[o];
      const adj=linked(selected,i);
      const mark=orders.some(x=>x.k<=5&&x.a===i);
      p.weight=(i===selected?9000:i===target?8000:adj&&aim?7000:s.cap&&side===o?6000:s.cap?4500:side===o?4000:adj?3800:o<8?2000:1000)-i;
      p.tag.className='town'+(i===selected?' selected':'')+(i===target?' target':'')+(s.cap?' capital':'')+(o===side?' yours':'')+(o===8?' free':'')+(aim&&adj?' eligible':'')+(mark?' marked':'');
      p.tag.style.setProperty('--flag',fac.color);p.tag.style.zIndex=Math.round(p.weight/100)+'';
      p.tag.title=s.n+' · '+fac.name+' · гарнизон '+t.army+' · защита '+vm.guard[i];
      const visual=o+'|'+t.army+'|'+mark;
      if(p.visual!==visual)p.tag.innerHTML='<span class="anchor"></span><span class="tagbody">'+(s.cap?ic('crown',14):'<b class="seed"></b>')+
       '<span class="tagname">'+s.n+'</span><span class="force">'+t.army+'</span>'+(mark?'<span class="seal"></span>':'')+'</span>';
      p.visual=visual;p.ordered=orders.some(o=>o.k===5&&(o.a===i||o.b===i));
      p.tw=42+s.n.length*7+(s.cap?8:0);
   }
   this.sorted=[...this.places].sort((a,b)=>b.weight-a.weight);
   this.update();
 }
 draw(){
   if(!this.sorted||this.signal.aborted)return;
   Object.assign(this,this.fit(this.x,this.z,this.scale));
   const m=this.model(),w=this.width,h=this.height;
   this.px=h/(this.scale*2);
   Engine.look({x:this.x,z:this.z,scale:this.scale,mode:this.mode,selected:m.selected,quality:prefs.quality,still:prefs.still});
   for(const p of this.places){
     p.sx=(p.x-this.x)*this.px+w/2;
     p.sy=h/2-((p.z-this.z)*NORTH+p.y*UP)*this.px;
   }
   this.drawPaths(m);this.drawMini();
   const placed=[];
   for(const p of this.sorted){
     const x=p.sx,y=p.sy;
     if(x< -100||x>w+100||y< -65||y>h+50){p.tag.hidden=true;continue}
     p.tag.hidden=false;
     const s=book.sites[p.id],proximity=m.aim&&linked(m.selected,p.id);
     const important=p.id===m.selected||p.id===m.target||proximity;
     const done=p.ordered;
     let level=2;
     if(!important){
        if(prefs.names===0)level=0;
        else if(prefs.names===1&&!s.cap&&this.px<43)level=1;
        if(!s.cap&&this.px<29&&prefs.names<2)level=0;
        if(done)level=Math.max(level,1);
     }
     let dy=clamp(this.px*(s.cap?.32:.17),9,42)+10;
     let ty=y+dy,tw=p.tw;
     if(level){
       const clash=(yy,ww)=>placed.some(r=>Math.abs(x-r[0])<(ww+r[2])*.5+3&&Math.abs(yy-r[1])<25);
       if(level===2&&clash(ty,tw)){
          if(!clash(y-dy,tw))ty=y-dy;
          else if(!important)level=1;
       }
       if(level===1){
         tw=39;
         if(clash(ty,tw)){
           if(!clash(y-dy,tw))ty=y-dy;
           else level=0;
         }
       }
       if(level&&!important&&(x-tw/2<1||x+tw/2>w-1||ty<2||ty>h-2))level=0;
       if(level)placed.push([x,ty,tw]);
     }
     if(p.lastLabel!==level){p.tag.dataset.label=level;p.lastLabel=level}
     p.tag.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
     const shift=Math.round(ty-y),diam=Math.round(clamp(this.px*(s.cap?.85:.57),18,162));
     if(shift!==p.shift){p.tag.style.setProperty('--dy',shift+'px');p.shift=shift}
     if(diam!==p.diam){p.tag.style.setProperty('--diam',diam+'px');p.diam=diam}
   }
 }
 drawPaths(m){
   const c=this.ctx;c.clearRect(0,0,this.width,this.height);c.lineCap='round';
   if(this.px>38){
     for(const [lon,lat,text,angle,space] of seaNames){
       const x=((lon-17)*.8-this.x)*this.px+this.width/2;
       const y=this.height/2-((lat-37)-this.z)*NORTH*this.px;
       if(x<-260||y<-100||x>this.width+260||y>this.height+100)continue;
       c.save();c.translate(x,y);c.rotate(angle);
       c.font='italic '+clamp(this.px*space/text.length*1.52,10,19)+'px Georgia, serif';
       c.fillStyle='rgba(193,225,222,.53)';c.textAlign='center';c.fillText(text,0,0,this.px*space);c.restore();
     }
   }
   const stroke=(a,b,sea,active,ordered)=>{
     const p=this.places[a],q=this.places[b];if(!p||!q)return;
     let x=p.sx,y=p.sy,u=q.sx,v=q.sy;
     if(Math.min(x,u)>this.width+50||Math.max(x,u)<-50||Math.min(y,v)>this.height+50||Math.max(y,v)<-50)return;
     const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
     let bend=sea?Math.min(48,len*.14)*(a<b?1:-1):0;
     let cx=(x+u)*.5-dy*bend/len,cy=(y+v)*.5+dx*bend/len;
     // Clip paths at each model's footprint, even on a curved maritime route.
     if(len<2)return;
     const trim=i=>Math.min(.33,clamp(this.px*(book.sites[i].cap?.43:.29),8,84)/len);
     const t0=trim(a),t1=1-trim(b);
     const point=(start,ctrl,end,t)=>start*(1-t)*(1-t)+2*t*(1-t)*ctrl+end*t*t;
     const sx=point(x,cx,u,t0),sy=point(y,cy,v,t0);
     const midx=sx+(t1-t0)*((1-t0)*(cx-x)+t0*(u-cx));
     const midy=sy+(t1-t0)*((1-t0)*(cy-y)+t0*(v-cy));
     c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(midx,midy,point(x,cx,u,t1),point(y,cy,v,t1));
     c.setLineDash(ordered?[]:sea?[5,6]:active?[3,4]:[2,4]);
     c.lineWidth=ordered?5:active?3.5:2.1;
     c.strokeStyle=ordered?'#52331e':active?'rgba(33,24,15,.72)':sea?'rgba(12,40,52,.35)':'rgba(59,42,18,.38)';c.stroke();
     c.lineWidth=ordered?2.8:active?1.95:1;
     c.strokeStyle=ordered?'#ffc250':active?'#ffe9a7':sea?'rgba(222,239,231,.48)':'rgba(255,235,180,.55)';c.stroke();
     if(ordered||active&&m.aim){
       c.save();c.setLineDash([]);c.translate(.25*(x+u)+.5*cx,.25*(y+v)+.5*cy);c.rotate(Math.atan2(dy,dx));
       c.beginPath();c.moveTo(-5,-5);c.lineTo(7,0);c.lineTo(-5,5);c.closePath();c.lineWidth=2;c.strokeStyle='#49341d';c.stroke();c.fillStyle=ordered?'#ffcd56':'#fff1c8';c.fill();c.restore();
     }
   };
   const front=[];
   for(const r of book.links){
      if(r.a===m.selected||r.b===m.selected)front.push(r);
      else if(prefs.routes&&!m.aim&&this.px>=43)stroke(r.a,r.b,r.sea,false,false);
   }
   for(const r of front)stroke(m.selected,r.a===m.selected?r.b:r.a,r.sea,true,false);
   for(const o of m.orders)if(o.k===5)stroke(o.a,o.b,linked(o.a,o.b)?.sea,true,true);
 }
 drawMini(){
    if(!this.sorted||this.signal.aborted||!this.mini.offsetWidth)return;
    const c=this.mc,w=this.mini.width,h=this.mini.height,m=this.model();
    c.clearRect(0,0,w,h);
    if(this.atlas.naturalWidth)c.drawImage(this.atlas,0,0,w,h);
    for(const p of this.places){
      const t=m.state.towns[p.id];if(t.owner===8)continue;
      c.beginPath();c.arc((p.x/49.6+.5)*w,(.5-p.z/30)*h,book.sites[p.id].cap?4:2.5,0,2*Math.PI);
      c.fillStyle=book.realms[t.owner].color;c.fill();if(t.owner===m.side){c.lineWidth=1;c.strokeStyle='#fff0c8';c.stroke()}
    }
    const sw=this.scale*this.width/this.height*2*w/49.6,sh=this.scale*2*h/(NORTH*30);
    const left=(this.x/49.6+.5)*w-sw/2,top=(.5-this.z/30)*h-sh/2;
    c.lineWidth=3;c.strokeStyle='#182421';c.strokeRect(left,top,sw,sh);
    c.lineWidth=2;c.strokeStyle='#f9e3a8';c.strokeRect(left,top,sw,sh);
 }
}
