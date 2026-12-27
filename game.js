'use strict';
/* ============================================================
   Game: state machine, input, run logic, rewards, ads
   (rendering lives in render.js, screens in ui.js)
   ============================================================ */
class Game{
  constructor(){
    this.cv=$('cv');this.cx=this.cv.getContext('2d');this.pt=new Particles();
    this.state='menu';this.mode='campaign';this.last=0;this.dec=0;this.hostPaused=false;this.raf=0;this.busy=false;this.ready=false;this.cancelInput=()=>{};
    this.lvl=Levels.get(1);this.worldSel=0;
    this.dm={d:0,t:0};this.tr=new Array(10).fill(LX[1]);
    this.hc={};this.px=LX[1];this.lane=1;this.col=0;this.pulse=0;this.shake=0;this.ready=0;this.timer=0;this.d=0;this.t=0;this.tt=0;this.td=0;
    this.ng=null;this.need=false;
    this.score=0;this.coins=0;this.streak=0;this.maxStreak=0;this.grace=0;this.slow=0;this.magnet=0;this.x2t=0;
    this.pw={shield:0};this.revived=false;this.doubled=false;this.earned=0;this.paid=0;this.dead='';this.wonFlag=false;this.stars=0;
    this.pk={got:0,total:0};this.ft=[];this.ts=null;this.prev='ready';this.lastAdAt=0;
    this.frame=this.frame.bind(this);this.resize=this.resize.bind(this);
    addEventListener('resize',this.resize);addEventListener('orientationchange',this.resize);
    this.resize();this.bind();
  }
  /* ---------- layout: canvas fills viewport, 360x640 playfield centered ---------- */
  resize(){
    const st=$('stage'),f=$('field'),vw=st.clientWidth||360,vh=st.clientHeight||640;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    this.vw=vw;this.vh=vh;this.dpr=dpr;
    this.cv.width=Math.max(1,Math.round(vw*dpr));this.cv.height=Math.max(1,Math.round(vh*dpr));
    const s=Math.min(vw/W,vh/H);
    this.sc=s;this.ox=(vw-W*s)/2;this.oy=(vh-H*s)/2;
    f.style.left=this.ox+'px';f.style.top=this.oy+'px';f.style.width=(W*s)+'px';f.style.height=(H*s)+'px';f.style.setProperty('--u',s+'px');
  }
  bind(){
    let sx=0,down=false;const st=$('stage');
    /* Hard input lock: while the host has paused the game or an ad is on screen, swallow EVERY input event
       in the capture phase (before any button, canvas or keyboard handler can see it). Nothing responds. */
    const LOCK=['pointerdown','pointerup','pointermove','pointercancel','mousedown','mouseup','click','dblclick','auxclick','contextmenu','touchstart','touchend','touchmove','touchcancel','wheel','keydown','keypress','keyup'];
    for(const t of LOCK)addEventListener(t,e=>{
      if(!Host.frozen())return;
      try{e.stopImmediatePropagation()}catch(_){}
      try{if(e.cancelable)e.preventDefault()}catch(_){}
    },{capture:true,passive:false});
    this.cancelInput=()=>{down=false};
    st.addEventListener('pointerdown',e=>{
      if(Host.frozen()||e.target.closest('button,.scr'))return;
      Audio_.unlock();down=true;sx=e.clientX;try{e.preventDefault()}catch(_){}
    });
    addEventListener('pointerup',e=>{
      if(!down)return;down=false;if(Host.frozen())return;const dx=e.clientX-sx;
      if(Math.abs(dx)>30)this.move(dx>0?1:-1);else this.flip();
    });
    addEventListener('pointercancel',()=>{down=false});
    addEventListener('keydown',e=>{
      if(Host.frozen())return;
      const k=e.key;if(k==='Escape'){
        if(this.state==='paused'){this.resume()}
        else if(this.overlay&&this.overlay!=='tut'&&this.overlay!=='loading'){this.toMenu()}
        else if(this.state==='play'||this.state==='ready'){this.pause()}
        return;
      }
      Audio_.unlock();
      if(k===' '||k==='ArrowUp'||k==='Enter'){if(k!=='Enter')e.preventDefault();this.flip()}
      else if(k==='ArrowLeft')this.move(-1);
      else if(k==='ArrowRight')this.move(1);
      else if(k==='p'||k==='P'){this.state==='paused'?this.resume():this.pause()}
    });
    document.addEventListener('click',e=>{
      if(Host.frozen())return;
      const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
      Audio_.unlock();Audio_.sfx('click');
      try{this.act(b.dataset.act,b.dataset.v)}catch(err){Adapter.logError();if(DEV)console.error(err)}
    });
    window.addEventListener('error',()=>{Adapter.logError()});
    window.addEventListener('unhandledrejection',()=>{Adapter.logError()});
  }
  /* ---------- screens / actions ---------- */
  act(a,v){
    if(Host.frozen())return;
    const P=Progress.d;
    switch(a){
      case'play':this.start(P.unlocked,'campaign');break;
      case'endless':this.start(0,'endless');break;
      case'daily':this.start(0,'daily');break;
      case'levels':this.state='menu';this.dead='';this.wonFlag=false;this.worldSel=cl(Math.floor((P.unlocked-1)/20),0,9);Audio_.setPlaying(false);UI.levels();UI.show('levels');break;
      case'world':this.worldSel=cl(Math.floor(+v)||0,0,9);UI.levels();break;
      case'wprev':this.worldSel=cl(this.worldSel-1,0,9);UI.levels();break;
      case'wnext':this.worldSel=cl(this.worldSel+1,0,9);UI.levels();break;
      case'lv':{const n=cl(Math.floor(+v)||1,1,MAXLV);if(n<=P.unlocked)this.start(n,'campaign');break}
      case'shop':UI.shop();UI.show('shop');break;
      case'missions':Missions.ensure();UI.missions();UI.show('missions');break;
      case'trophies':UI.trophies();UI.show('trophies');break;
      case'settings':UI.settings();UI.show('settings');break;
      case'menu':this.toMenu();break;
      case'pause':this.pause();break;
      case'resume':this.resume();break;
      case'restart':case'retry':this.start(this.mode==='campaign'?this.lvl.n:0,this.mode);break;
      case'next':this.nextLevel();break;
      case'go':P.tut[this.ts.type]=1;Progress.save();this.resetPlayer();this.begin();break;
      case'revive':this.adRevive();break;
      case'adDouble':this.adDouble();break;
      case'buySkin':this.buySkin(v);break;
      case'buyUp':this.buyUp(v);break;
      case'claimMission':{const r=Missions.claim(+v);if(r>0){UI.toast(`🎯 Mission reward · +${r} 🪙`);Audio_.sfx('buy');UI.missions();this.checkAch()}break}
      case'gift':this.claimGift();break;
      case'freeCoins':this.freeCoins();break;
      case'music':P.audio.music=!P.audio.music;Progress.save();Audio_.sync();UI.settings();break;
      case'sfx':P.audio.sfx=!P.audio.sfx;Progress.save();if(P.audio.sfx)Audio_.sfx('click');UI.settings();break;
    }
  }
  toMenu(){this.state='menu';this.mode='campaign';this.lvl=Levels.get(1);this.dead='';this.wonFlag=false;this.timer=0;this.ft.length=0;Audio_.setPlaying(false);UI.menu();UI.show('menu')}
  /* ---------- rewarded ads (strictly opt-in buttons) ---------- */
  async adRevive(){
    if(this.busy||this.revived)return;this.busy=true;
    try{
      const ok=await Adapter.rewarded('revive');
      if(!ok){UI.toast('Ad not available right now');return}
      const P=Progress.d;this.revived=true;P.stats.adRevives++;
      for(const o of this.lvl.items){if(HAZ.includes(o.t)&&o.z>this.d-60&&o.z<this.d+130)o.done=true}
      this.dead='';this.wonFlag=false;this.grace=1.1;this.lane=1;this.streak=0;this.state='ready';this.ready=1.0;
      this.ft.length=0;this.pt.emit(this.px,BY,'#FF4FA3',30,220);UI.show(null);this.hud(true);Audio_.sfx('pow');Audio_.setPlaying(true);
      Progress.save();this.checkAch();
    }finally{this.busy=false}
  }
  async adDouble(){
    if(this.busy||this.doubled||!(this.earned>0))return;this.busy=true;
    try{
      const ok=await Adapter.rewarded('double-coins');
      if(!ok){UI.toast('Ad not available right now');return}
      this.doubled=true;const P=Progress.d;P.coins+=this.earned;P.stats.coins+=this.earned;Progress.save();
      Audio_.sfx('coin');UI.toast(`🪙 +${this.earned} bonus coins!`);
      if(this.wonFlag)UI.complete(this);else UI.over(this);
      this.checkAch();
    }finally{this.busy=false}
  }
  async freeCoins(){
    const P=Progress.d,t=todayStr();
    if(P.adFree.day===t){UI.toast('Already claimed today — come back tomorrow!');return}
    if(this.busy)return;this.busy=true;
    try{
      const ok=await Adapter.rewarded('free-coins');
      if(!ok){UI.toast('Ad not available right now');return}
      P.adFree.day=t;P.coins+=50;Progress.save();Audio_.sfx('buy');UI.toast('🪙 +50 coins!');UI.shop();this.checkAch();
    }finally{this.busy=false}
  }
  async nextLevel(){
    if(this.busy||Host.frozen())return;const n=this.lvl.n+1;if(n>MAXLV)return;
    const P=Progress.d,now=Date.now();
    const showAd=Adapter.inYT()&&n>3&&(P.winsSinceAd||0)>=2&&(now-(this.lastAdAt||0))>AD_CD;
    if(showAd){this.busy=true;this.lastAdAt=now;P.winsSinceAd=0;Progress.save();try{await Adapter.interstitial()}catch(e){}this.busy=false}
    this.start(n,'campaign');
  }
  claimGift(){
    const P=Progress.d,t=todayStr();
    if(P.gift.day===t){UI.toast('Come back tomorrow for more!');return}
    const streak=(P.gift.day===yesterdayStr())?(P.gift.streak||0)+1:1,amt=20+10*Math.min(7,streak);
    P.gift={day:t,streak};P.coins+=amt;Progress.save();Audio_.sfx('buy');UI.toast(`🎁 Daily gift · +${amt} 🪙`);UI.menu();this.checkAch();
  }
  buySkin(id){
    const P=Progress.d,s=SKINS.find(x=>x.id===id);if(!s)return;
    if(P.skins.includes(id)){P.skin=id;Audio_.sfx('click')}
    else if(P.coins>=s.p){P.coins-=s.p;P.skins.push(id);P.skin=id;Audio_.sfx('buy');UI.toast(`🎨 ${s.n} unlocked!`)}
    else{Audio_.sfx('deny');UI.toast('Not enough coins');return}
    Progress.save();UI.shop();this.checkAch();
  }
  buyUp(k){
    const P=Progress.d,u=UPGRADES.find(x=>x.k===k);if(!u)return;
    const lvl=P.up[k]||0;if(lvl>=u.max)return;
    const cost=u.costs[lvl];
    if(P.coins<cost){Audio_.sfx('deny');UI.toast('Not enough coins');return}
    P.coins-=cost;P.up[k]=lvl+1;Audio_.sfx('buy');UI.toast(`⬆ ${u.n} upgraded!`);Progress.save();UI.shop();
  }
  checkAch(){
    const P=Progress.d;let got=null;
    for(const a of ACH){if(!P.ach[a.id]&&a.f(P)){P.ach[a.id]=1;P.coins+=a.r;(got=got||[]).push(a)}}
    if(got){Progress.save();for(const a of got)UI.toast(`🏆 ${a.n} · +${a.r} 🪙`);Audio_.sfx('ach')}
  }
  credit(bonus){
    const P=Progress.d,total=Math.max(0,Math.floor(this.coins*(1+0.1*(P.up.coin||0)))+(bonus||0)),delta=total-(this.paid||0);
    if(delta>0){P.coins+=delta;P.stats.coins+=delta}
    this.paid=Math.max(this.paid||0,total);this.earned=total;return delta;
  }
  /* ---------- run lifecycle ---------- */
  start(n,mode){
    if(Host.frozen())return;
    this.mode=mode||'campaign';
    let lv;
    if(this.mode==='endless')lv=Levels.getEndless();
    else if(this.mode==='daily')lv=Levels.getDaily();
    else{n=cl(Math.floor(n)||1,1,MAXLV);lv=Levels.get(n)}
    this.lvl=lv;
    this.d=0;this.t=0;this.score=0;this.coins=0;this.streak=0;this.maxStreak=0;this.dead='';this.wonFlag=false;this.stars=0;
    this.revived=false;this.doubled=false;this.earned=0;this.paid=0;this.slow=0;this.magnet=0;this.x2t=0;this.grace=0;this.timer=0;this.ft.length=0;
    this.busy=false;this.pw={shield:Progress.d.up.shield>0?1:0};
    this.resetPlayer();
    lv.items.forEach(o=>{o.done=false;o.lk=0});
    this.pk={got:0,total:lv.items.filter(o=>o.t==='coin'||o.t==='star').length};
    this.shake=0;this.hc={};
    const P=Progress.d;
    if(this.mode==='daily'){const t=todayStr(),y=yesterdayStr();if(P.daily.day!==t){P.daily.streak=(P.daily.day===y?(P.daily.streak||0)+1:1);P.daily.day=t;P.daily.best=0}}
    if(this.mode!=='campaign'){P.stats.runs++;if(this.mode==='endless')P.endless.runs++;Missions.add('runs',1);Progress.save()}
    Audio_.unlock();Audio_.setTrack(this.mode==='endless'?0:lv.theme);
    if(lv.tut&&!P.tut[lv.tut])this.startTut(lv.tut);else this.begin();
  }
  startTut(type){this.ts=this.tutScene(type);this.state='tut';this.tt=0;this.resetTut();$('tt1').textContent=CAP[type][0];$('tt2').textContent=CAP[type][1];this.chip();UI.show('tut')}
  resetPlayer(){this.lane=1;this.px=LX[1];this.col=0;this.tr.fill(this.px);this.ng=null;this.need=false;this.pulse=0}
  begin(){
    const lv=this.lvl;this.state='ready';this.ready=this.mode==='campaign'?0.9:1.2;UI.show(null);
    $('hint').style.display=(this.mode==='campaign'&&lv.n<=3)?'block':'none';
    $('bar').style.visibility=this.mode==='endless'?'hidden':'';
    this.chip();this.hud(true);
    const b=$('banner'),small=this.mode==='campaign'?`World ${lv.world+1} · Level ${lv.n}`:this.mode==='endless'?'∞ Endless Mode':'🗓 Daily Challenge';
    b.innerHTML=`<small>${small}</small><b>${lv.title}</b>${lv.mirror?'<em>🪞 MIRROR MODE — swipe is reversed!</em>':''}`;
    b.style.animation='none';void b.offsetWidth;b.style.animation='';
    Audio_.setPlaying(true);
  }
  pause(){if(Host.frozen())return;if(this.state==='play'||this.state==='ready'){this.prev=this.state;this.state='paused';UI.show('pause');Audio_.setPlaying(false);Progress.flush()}}
  resume(){if(Host.frozen())return;if(this.state==='paused'){this.state=this.prev;UI.show(null);this.last=0;Audio_.setPlaying(true)}}
  hostPause(){Host.pause()}
  hostResume(){Host.resume()}
  flip(){if(Host.frozen())return;if(this.state!=='play'&&this.state!=='ready')return;this.col=(this.col+1)%this.lvl.nc;this.pulse=1;Audio_.sfx('switch',this.col);this.chip()}
  move(d){if(Host.frozen())return;if(this.state==='play'||this.state==='ready'){if(this.lvl.mirror)d=-d;this.lane=cl(this.lane+d,0,2);Audio_.sfx('click')}}
  setColor(c){this.col=c;this.pulse=1;this.chip()}
  chip(){const c=COLORS[this.col],e=$('chip');e.style.background=c.c;e.textContent=c.s+' '+c.n+(this.need?' → TAP!':'');e.classList.toggle('need',!!this.need)}
  hud(f){
    const h=this.hc,set=(id,v)=>{if(h[id]!==v){h[id]=v;$(id).textContent=v}};
    set('hl',this.mode==='campaign'?this.lvl.n:(this.mode==='endless'?'∞':'D'));
    set('hs',this.score|0);set('hc',Math.floor(this.coins));
    const pw=[];
    if(this.pw.shield>0)pw.push('🛡×'+this.pw.shield);
    if(this.slow>0)pw.push('⏳ '+Math.ceil(this.slow)+'s');
    if(this.magnet>0)pw.push('🧲 '+Math.ceil(this.magnet)+'s');
    if(this.x2t>0)pw.push('✨x2 '+Math.ceil(this.x2t)+'s');
    if(this.streak>=5)pw.push('🔥×'+Math.min(5,1+Math.floor(this.streak/5)));
    const pws=pw.join('   ');
    if(h.pws!==pws){h.pws=pws;$('pws').textContent=pws}
    const p=this.mode==='endless'?0:Math.min(1,this.d/this.lvl.L);
    if(f||h.p!==(p*200|0)){h.p=p*200|0;$('bf').style.width=(p*100)+'%'}
  }
  ftAdd(x,y,txt,c){if(this.ft.length>14)this.ft.shift();this.ft.push({x,y,txt,c,t:0})}
  updFt(dt){for(let i=this.ft.length-1;i>=0;i--){this.ft[i].t+=dt;if(this.ft[i].t>0.95)this.ft.splice(i,1)}}
  passed(o){
    o.done=true;this.streak++;if(this.streak>this.maxStreak)this.maxStreak=this.streak;
    if(this.maxStreak>Progress.d.stats.maxCombo)Progress.d.stats.maxCombo=this.maxStreak;
    const mult=Math.min(5,1+Math.floor(this.streak/5));this.score+=100*mult;
    Progress.d.stats.gates++;Missions.add('gates',1);
    this.pt.emit(this.px,BY-10,COLORS[this.col].c,10,110);
    const combo=this.streak%5===0;Audio_.sfx(combo?'combo':'pass');
    if(combo){this.ftAdd(this.px,BY-48,'COMBO ×'+Math.min(5,mult+1),'#FF4FA3');this.pt.emit(this.px,BY-20,'#FF4FA3',14,150)}
  }
  gainPow(kind){
    const P=Progress.d;
    if(kind==='shield'){this.pw.shield=Math.min(2,this.pw.shield+1);this.ftAdd(this.px,BY-40,'🛡 Shield!','#0E9BB8')}
    else if(kind==='slow'){this.slow=5;this.ftAdd(this.px,BY-40,'⏳ Slow-Mo!','#7C4DFF')}
    else if(kind==='magnet'){this.magnet=7+3*(P.up.magnet||0);this.ftAdd(this.px,BY-40,'🧲 Magnet!','#E0358A')}
    else if(kind==='x2'){this.x2t=12;this.ftAdd(this.px,BY-40,'✨ x2 Coins!','#B8860B')}
    Audio_.sfx('pow');this.pt.emit(this.px,BY,(POWERS[kind]||{}).c||'#fff',18,160);this.hud(true);
  }
  fail(msg,o){
    if(this.grace>0&&o){o.done=true;return false}
    if(this.pw.shield>0){
      this.pw.shield--;this.grace=0.9;if(o)o.done=true;this.shake=0.25;this.pt.emit(this.px,BY,'#22D3EE',26,200);
      Audio_.sfx('shield');this.ftAdd(this.px,BY-40,'🛡 Blocked!','#0E9BB8');this.hud(true);return false;
    }
    this.state='dying';this.dead=msg;this.timer=0.8;this.shake=0.3;this.ft.length=0;this.pt.emit(this.px,BY,COLORS[this.col].c,40,220);Audio_.sfx('fail');
    return true;
  }
  win(){
    this.state='won';this.wonFlag=true;this.timer=1;this.dead='';
    const tot=this.pk.total,r=tot?this.pk.got/tot:1;this.stars=1+(r>=0.5)+(r>=0.9);this.score+=200+(r===1&&tot?300:0);
    Audio_.sfx('win');
    for(let i=0;i<6;i++)this.pt.emit(60+i*48,180,COLORS[i%4].c,18,160,1);
  }
  finish(){
    const P=Progress.d;this.hud(true);
    if(this.wonFlag){
      const sc=this.score|0;
      if(this.mode==='campaign'){
        const n=this.lvl.n;
        P.best[n]=Math.max(P.best[n]||0,sc);P.stars[n]=Math.max(P.stars[n]||0,this.stars);
        if(n>=P.unlocked&&n<MAXLV)P.unlocked=n+1;
        P.stats.wins++;Missions.add('wins',1);Missions.add('stars',this.stars);
      }else if(this.mode==='daily'){P.daily.best=Math.max(P.daily.best||0,sc);P.stats.wins++}
      this.credit(10*this.stars);
      if(sc>P.bestScore){P.bestScore=sc;Adapter.sendScore(sc)}
      if(this.mode==='campaign')P.winsSinceAd=(P.winsSinceAd||0)+1;
      Missions.setMax('score',sc);this.checkAch();Progress.flush();
      UI.complete(this);UI.show('complete');
    }else{
      const sc=this.score|0;
      if(this.mode==='campaign')P.stats.fails++;
      if(this.mode==='endless')P.endless.best=Math.max(P.endless.best||0,sc);
      if(this.mode==='daily')P.daily.best=Math.max(P.daily.best||0,sc);
      this.credit(0);
      if(sc>P.bestScore){P.bestScore=sc;Adapter.sendScore(sc)}
      Missions.setMax('score',sc);this.checkAch();Progress.flush();
      UI.over(this);UI.show('over');
    }
  }
  gt(o,t){return o.lk?o.lt:t}
  calcNeed(g,t,dist){const n=!!g&&dist<300&&![0,1,2].some(i=>Levels.colorAt(g,i,this.gt(g,t))===this.col);if(n!==this.need){this.need=n;this.chip()}this.ng=g}
  trail(){this.tr.pop();this.tr.unshift(this.px)}
  /* ---------- per-frame logic ---------- */
  update(dt){
    this.dec+=dt;this.pt.update(dt);if(this.shake>0)this.shake-=dt;if(this.pulse>0)this.pulse=Math.max(0,this.pulse-dt*5);this.updFt(dt);
    const S=this.state,lv=this.lvl;
    if(S==='menu'){this.dm.d+=dt*120;this.dm.t+=dt;this.px+=(LX[1+Math.round(Math.sin(this.dm.t))]-this.px)*Math.min(1,6*dt);this.col=Math.floor(this.dm.t/1.2)%3;this.trail();return}
    if(S==='tut'){this.updTut(dt);return}
    if(S==='ready'){this.ready-=dt;this.px+=(LX[this.lane]-this.px)*Math.min(1,14*dt);this.trail();if(this.ready<=0)this.state='play';return}
    if(S==='dying'||S==='won'){this.timer-=dt;if(S==='won')this.d+=lv.speed*dt*0.4;if(this.timer<=0){this.state='end';this.finish()}return}
    if(S!=='play')return;
    if(this.slow>0)this.slow=Math.max(0,this.slow-dt);
    if(this.magnet>0)this.magnet=Math.max(0,this.magnet-dt);
    if(this.x2t>0)this.x2t=Math.max(0,this.x2t-dt);
    if(this.grace>0)this.grace=Math.max(0,this.grace-dt);
    const sdt=dt*(this.slow>0?0.55:1);
    this.t+=sdt;this.d+=lv.speed*sdt;this.score+=lv.speed*sdt*0.05;
    if(this.mode==='endless'&&this.d>lv.L-2500)Levels.extendEndless(lv);
    this.px+=(LX[this.lane]-this.px)*Math.min(1,14*sdt);this.trail();
    let ng=null;
    for(const o of lv.items){
      if(o.done)continue;
      const dz=this.d-o.z,seg=cl(Math.floor(this.px/120),0,2);
      if(o.t==='gate'){
        if(!ng&&dz<-19)ng=o;
        if(!o.lk&&dz>-lv.speed*0.6){o.lk=1;o.lt=this.t}
        if(Math.abs(dz)<19){const ci=Levels.colorAt(o,seg,this.gt(o,this.t));if(ci!==this.col){if(this.fail(`Ball was ${COLORS[this.col].n}, gate was ${COLORS[ci].n}`,o))return}}
        else if(dz>=19)this.passed(o);
      }
      else if(o.t==='bar'){
        const cx=180+Math.sin(this.t*o.sp+o.ph)*o.amp;
        if(Math.abs(dz)<18&&Math.abs(this.px-cx)<o.w/2+9){if(this.fail('Hit a barrier',o))return}
        else if(dz>=18)this.passed(o);
      }
      else if(o.t==='wall'){
        if(Math.abs(dz)<18){let hit=false;for(let i=0;i<3;i++)if(i!==o.open&&Math.abs(this.px-LX[i])<62){hit=true;break}
          if(hit){if(this.fail('Hit a wall — use the open lane',o))return}}
        else if(dz>=18)this.passed(o);
      }
      else if(o.t==='laser'){
        if(Math.abs(dz)<14){if(Levels.laserOn(o,seg,this.t)){if(this.fail('Zapped by a laser',o))return}}
        else if(dz>=14)this.passed(o);
      }
      else if(o.t==='blade'){
        const a=this.t*o.sp+o.ph,ux=Math.cos(a),uz=Math.sin(a),vx=this.px-LX[o.lane];
        if(Math.abs(dz)<70){const s=cl(vx*ux+dz*uz,-o.len,o.len);if(Math.hypot(vx-s*ux,dz-s*uz)<15){if(this.fail('Sliced by a blade',o))return}}
        if(dz>=60)this.passed(o);
      }
      else if(o.t==='pad'){
        if(Math.abs(dz)<16&&Math.abs(this.px-LX[o.lane])<30){o.done=true;this.setColor(o.c);this.pt.emit(this.px,BY,COLORS[o.c].c,14,130);Audio_.sfx('switch',o.c)}
        else if(dz>30)o.done=true;
      }
      else if(o.t==='pow'){
        const near=Math.abs(dz)<18&&(Math.abs(this.px-LX[o.lane])<26||(this.magnet>0&&Math.abs(dz)<70));
        if(near){o.done=true;this.gainPow(o.kind)}else if(dz>40)o.done=true;
      }
      else{
        const near=Math.abs(dz)<18&&(Math.abs(this.px-LX[o.lane])<24||(this.magnet>0&&Math.abs(dz)<70));
        if(near){
          o.done=true;this.pk.got++;const star=o.t==='star',x2=this.x2t>0?2:1;
          if(star){this.score+=75*x2;this.coins+=3*x2;Missions.add('coins',3)}else{this.score+=25*x2;this.coins+=x2;Missions.add('coins',1)}
          this.pt.emit(LX[o.lane],BY,star?'#FFC83D':'#FFB000',star?24:12,150);Audio_.sfx(star?'star':'coin');
          this.ftAdd(LX[o.lane],BY-24,star?('★ +'+(75*x2)):('+'+25*x2),star?'#B8860B':'#B45309');
        }else if(dz>40)o.done=true;
      }
    }
    this.calcNeed(ng,this.t,ng?ng.z-this.d:999);
    if(this.mode!=='endless'&&this.d>=lv.L)this.win();
    this.hud();
  }
  frame(ts){
    if(Host.frozen()){this.raf=0;return}
    this.raf=requestAnimationFrame(this.frame);
    const dt=Math.min((ts-(this.last||ts))/1000,0.05);this.last=ts;
    if(this.state!=='paused')this.update(dt);
    this.render();
  }
}
