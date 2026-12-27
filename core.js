'use strict';
/* ============================================================
   COLOR FLIP PATH v3 — core: data, utils, YouTube adapter,
   save system, missions, achievements, audio engine
   ============================================================ */
const W=360,H=640,BY=470,LX=[60,180,300],VERSION='3.0.0',DEV=(function(){try{const y=window.ytgame;if(y&&y.IN_PLAYABLES_ENV===true)return false}catch(e){}return /[?&]dev=1/.test(location.search)})(),SAVE_KEY='cfp_save_v3',MAXLV=200,AD_CD=90000;
const COLORS=[{n:'Blue',c:'#3987FF',s:'●'},{n:'Pink',c:'#FF4FA3',s:'▲'},{n:'Yellow',c:'#FFC83D',s:'■'},{n:'Mint',c:'#37D6A3',s:'◆'}];
const SKINS=[
  {id:'classic',n:'Classic',p:0,rim:'#0F1B3D'},
  {id:'sunny',n:'Sunny',p:100,rim:'#FFC83D'},
  {id:'mint',n:'Minty',p:150,rim:'#37D6A3'},
  {id:'rose',n:'Rosy',p:200,rim:'#FF4FA3'},
  {id:'galaxy',n:'Galaxy',p:250,rim:'#9B6DFF',glow:20},
  {id:'ocean',n:'Ocean',p:300,rim:'#22D3EE',glow:18},
  {id:'lava',n:'Lava',p:400,rim:'#FF6B35',glow:20},
  {id:'rainbow',n:'Rainbow',p:500,rim:'rainbow',glow:18},
  {id:'neon',n:'Neon',p:650,rim:'#39FF14',glow:24},
  {id:'royal',n:'Royal',p:800,rim:'#FFD700',glow:24}];
const UPGRADES=[
  {k:'shield',n:'Start Shield',d:'Begin every run with 1 shield that blocks one hit',costs:[600],max:1},
  {k:'coin',n:'Coin Value',d:'+10% coins from every run',costs:[200,400,800,1500,3000],max:5},
  {k:'magnet',n:'Magnet Boost',d:'Magnet power-up lasts +3s per level',costs:[300,700],max:2}];
const POWERS={shield:{c:'#22D3EE',s:'🛡',n:'Shield'},slow:{c:'#9B6DFF',s:'⏳',n:'Slow-Mo'},magnet:{c:'#FF4FA3',s:'🧲',n:'Magnet'},x2:{c:'#FFC83D',s:'✨',n:'x2 Coins'}};
const POW_UNLOCK=[{k:'shield',u:7},{k:'slow',u:14},{k:'magnet',u:22},{k:'x2',u:32}];
const WORLDS=[
  {n:'Sunny Start',c:['#FFFFFF','#E3F1FF']},
  {n:'Mint Park',c:['#F6FFFB','#D9FBEF']},
  {n:'Berry Blast',c:['#FFF5FA','#FFE0F0']},
  {n:'Sunset Dunes',c:['#FFF8F0','#FFE4CC']},
  {n:'Aqua Cove',c:['#F2FEFF','#D2F6FB']},
  {n:'Lime Forest',c:['#F5FFF2','#DDF7CF']},
  {n:'Lilac Sky',c:['#F7F3FF','#E4DAFF']},
  {n:'Rose City',c:['#FFF2F5','#FFD9E1']},
  {n:'Solar Gold',c:['#FFFDF2','#FFF0CC']},
  {n:'Prism Core',c:['#F0F4FF','#D5DDFF']}];
const THEMES=[...WORLDS.map(w=>w.c),['#FFF1FA','#E9E2FF']];
const PIECES={gate:{u:1,n:'Color Rush'},wall:{u:3,n:'Wall Maze'},pad:{u:5,n:'Pad Party'},shift:{u:8,n:'Color Storm'},chain:{u:10,n:'Chain Reaction'},bar:{u:12,n:'Barrier Beach'},laser:{u:16,n:'Laser Alley'},blade:{u:22,n:'Blade Garden'},zig:{u:24,n:'Zigzag Run'}};
const TUT={1:'color',2:'lane',3:'wall',5:'pad',8:'shift',12:'bar',16:'laser',22:'blade',28:'mirror'};
const CAP={color:['TAP to change color','Match the gate color to pass through!'],lane:['SWIPE ◀ ▶ to change lane','Go to the segment that matches your color!'],
  wall:['Dark WALLS block you','Slip through the open lane!'],pad:['SWAP PADS','Touch one and your ball changes color by itself!'],
  shift:['Gates ROTATE colors','Watch the pattern, tap just in time!'],bar:['Sliding BARRIERS','Swipe away from the dark block!'],
  laser:['LASERS blink ⚡','Cross in a lane where the beam is OFF!'],blade:['Spinning BLADES','Change lane to dodge them!'],mirror:['MIRROR MODE 🪞','Swipe is REVERSED — right goes left!']};
const MISSION_POOL=[
  {t:'gates',n:'Gate Runner',d:g=>`Pass ${g} gates in any mode`,goals:[25,40,60],r:[30,45,65]},
  {t:'coins',n:'Coin Collector',d:g=>`Collect ${g} coins`,goals:[30,50,80],r:[30,45,65]},
  {t:'wins',n:'Level Up',d:g=>`Complete ${g} campaign levels`,goals:[2,3,5],r:[50,70,100]},
  {t:'runs',n:'Mode Explorer',d:g=>`Play ${g} Endless / Daily run${g>1?'s':''}`,goals:[1,2,3],r:[30,40,50]},
  {t:'score',n:'High Roller',d:g=>`Score ${g} in a single run`,goals:[600,1200,2000],r:[40,60,90]},
  {t:'stars',n:'Star Chaser',d:g=>`Earn ${g} stars in campaign levels`,goals:[3,6,9],r:[40,60,80]}];
const ACH=[
  {id:'first',n:'First Steps',d:'Complete your first level',r:50,f:P=>P.stats.wins>=1},
  {id:'lv10',n:'Getting Warm',d:'Reach level 10',r:50,f:P=>P.unlocked>=11},
  {id:'lv25',n:'Quarter Way',d:'Reach level 25',r:80,f:P=>P.unlocked>=26},
  {id:'lv50',n:'Halfway Hero',d:'Reach level 50',r:150,f:P=>P.unlocked>=51},
  {id:'lv100',n:'Century Club',d:'Reach level 100',r:300,f:P=>P.unlocked>=101},
  {id:'lv150',n:'Unstoppable',d:'Reach level 150',r:400,f:P=>P.unlocked>=151},
  {id:'lv200',n:'Path Master',d:'Complete all 200 levels',r:1000,f:P=>P.unlocked>=200&&(P.stars[200]||0)>0},
  {id:'stars30',n:'Star Collector',d:'Earn 30 stars',r:80,f:P=>totalStars(P)>=30},
  {id:'stars150',n:'Star Hoarder',d:'Earn 150 stars',r:200,f:P=>totalStars(P)>=150},
  {id:'stars450',n:'Constellation',d:'Earn 450 stars',r:600,f:P=>totalStars(P)>=450},
  {id:'e500',n:'Runner',d:'Score 500 in Endless',r:50,f:P=>P.endless.best>=500},
  {id:'e1500',n:'Marathon',d:'Score 1500 in Endless',r:120,f:P=>P.endless.best>=1500},
  {id:'e3000',n:'Untouchable',d:'Score 3000 in Endless',r:300,f:P=>P.endless.best>=3000},
  {id:'d3',n:'Daily Habit',d:'3-day Daily streak',r:100,f:P=>P.daily.streak>=3},
  {id:'d7',n:'Week Warrior',d:'7-day Daily streak',r:250,f:P=>P.daily.streak>=7},
  {id:'gates500',n:'Gate Crasher',d:'Pass 500 gates',r:120,f:P=>P.stats.gates>=500},
  {id:'gates2000',n:'Gate Legend',d:'Pass 2000 gates',r:400,f:P=>P.stats.gates>=2000},
  {id:'combo',n:'On Fire',d:'Reach a x5 combo streak (25 gates)',r:100,f:P=>P.stats.maxCombo>=25},
  {id:'coins1000',n:'Coin Saver',d:'Collect 1000 coins in total',r:150,f:P=>P.stats.coins>=1000},
  {id:'skins5',n:'Fashionista',d:'Own 5 ball skins',r:150,f:P=>P.skins.length>=5},
  {id:'skinsall',n:'Collector',d:'Own every ball skin',r:500,f:P=>P.skins.length>=SKINS.length},
  {id:'revive',n:'Second Wind',d:'Use your first Revive',r:60,f:P=>P.stats.adRevives>=1}];

const $=id=>document.getElementById(id),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function totalStars(P){let n=0;for(const k in P.stars)n+=P.stars[k]|0;return n}
function todayStr(){return new Date().toISOString().slice(0,10)}
function yesterdayStr(){return new Date(Date.now()-86400000).toISOString().slice(0,10)}
function dayNum(day){return parseInt(String(day).replace(/-/g,''),10)||20260101}
/* Host controller: the single source of truth for "is the game frozen right now?".
   - Host.paused : YouTube's system.onPause() is active (Test Suite Pause/Resume button, real player pause)
   - Host.ad     : a rewarded / interstitial ad request is on screen
   While frozen: the rAF loop is cancelled (no update, no render), the Web Audio context is suspended with
   all gains at 0 and the music timer stopped, the save is flushed, CSS animations are paused, and every
   pointer / mouse / touch / wheel / key event is swallowed in the capture phase before any game handler runs. */
const Host={
  paused:false,ad:0,_cls:'yt-frozen',
  frozen(){return !!(this.paused||this.ad>0)},
  _log(m){try{if(typeof console!=='undefined'&&console.info)console.info('[ColorFlipPath] '+m)}catch(e){}},
  _clsSet(on){try{if(typeof document!=='undefined'&&document.documentElement)document.documentElement.classList.toggle(this._cls,!!on)}catch(e){}},
  /* freeze or unfreeze the loop + audio according to the current state; never changes game progress */
  sync(){
    const g=(typeof window!=='undefined')?window.game:null,f=this.frozen();
    this._clsSet(f);
    if(f){
      if(g){g.hostPaused=true;try{if(g.cancelInput)g.cancelInput()}catch(e){}try{if(g.raf){cancelAnimationFrame(g.raf);g.raf=0}}catch(e){}}
      try{Audio_.pauseAll()}catch(e){}
    }else{
      if(g){g.hostPaused=false;g.last=0;try{if(g.ready&&!g.raf)g.raf=requestAnimationFrame(g.frame)}catch(e){}}
      try{Audio_.resumeAll()}catch(e){}
    }
  },
  /* ytgame.system.onPause */
  pause(){if(this.paused)return;this.paused=true;this.sync();try{if(Progress.loaded)Progress.flush()}catch(e){}this._log('host pause')},
  /* ytgame.system.onResume */
  resume(){if(!this.paused)return;this.paused=false;this.sync();this._log('host resume')},
  /* wrap every ad request: game audio is cut before the ad opens and restored when it closes */
  adBegin(){this.ad++;if(this.ad===1){this.sync();this._log('ad start -> frozen')}},
  adEnd(){if(this.ad>0)this.ad--;if(this.ad===0){this.sync();this._log('ad end -> unfrozen')}}
};

/* ---------- YouTube Playables adapter (SDK no-ops outside Playables) ---------- */
const Adapter={
  _yt(){try{return(typeof window!=='undefined'&&window.ytgame)?window.ytgame:null}catch(e){return null}},
  inYT(){try{const y=this._yt();return !!(y&&y.IN_PLAYABLES_ENV===true)}catch(e){return false}},
  firstFrameReady(){try{const y=this._yt();if(y&&y.game&&y.game.firstFrameReady)y.game.firstFrameReady()}catch(e){}},
  gameReady(){try{const y=this._yt();if(y&&y.game&&y.game.gameReady)y.game.gameReady()}catch(e){}},
  async loadRaw(){
    if(this.inYT()){try{const y=this._yt();const d=await y.game.loadData();return typeof d==='string'?d:(d&&typeof d==='object'?JSON.stringify(d):null)}catch(e){return null}}
    try{return localStorage.getItem(SAVE_KEY)}catch(e){return null}},
  saveRaw(s){
    if(!this.inYT()){try{localStorage.setItem(SAVE_KEY,s)}catch(e){}return}
    try{const y=this._yt();const p=y.game.saveData(s);if(p&&p.catch)p.catch(()=>{})}catch(e){}},
  sendScore(v){
    v=Math.max(0,Math.floor(+v)||0);if(!this.inYT())return;
    try{const y=this._yt();if(y.engagement&&y.engagement.sendScore){const p=y.engagement.sendScore({value:v});if(p&&p.catch)p.catch(()=>{})}}catch(e){}},
  async rewarded(id){
    if(!this.inYT())return true;
    const y=this._yt();if(!(y&&y.ads&&y.ads.requestRewardedAd))return false;
    Host.adBegin();
    try{const ok=await y.ads.requestRewardedAd(id);return ok===true}catch(e){return false}finally{Host.adEnd()}},
  async interstitial(){
    if(!this.inYT())return false;
    const y=this._yt();if(!(y&&y.ads&&y.ads.requestInterstitialAd))return false;
    Host.adBegin();
    try{await y.ads.requestInterstitialAd();return true}catch(e){return false}finally{Host.adEnd()}},
  /* register the YouTube lifecycle + audio hooks. Called synchronously at script load (before firstFrameReady,
     before loadData) so pause/mute work even if the cloud save is slow or never resolves. */
  _hooked:false,_hookTry:0,
  hooks(h){
    try{
      const y=this._yt();
      if(!y){h.audio(true);return}                       /* no SDK script: plain web / local dev */
      if(!y.system){                                     /* SDK object exists but not ready yet: retry briefly */
        if(this._hookTry++<100)setTimeout(()=>this.hooks(h),50);return}
      if(this._hooked){h.audio(Audio_.ytOn);return}
      this._hooked=true;
      const s=y.system;
      if(typeof s.onPause==='function')s.onPause(h.pause);
      if(typeof s.onResume==='function')s.onResume(h.resume);
      if(typeof s.onAudioEnabledChange==='function')s.onAudioEnabledChange(h.audio);
      let on=true;if(typeof s.isAudioEnabled==='function'){try{on=s.isAudioEnabled()!==false}catch(e){on=true}}
      h.audio(on);
      Host._log('hooks ready (paused='+Host.paused+', audio='+on+')');
    }catch(e){Host._log('hooks error: '+(e&&e.message||e))}},
  logError(){try{const y=this._yt();if(this.inYT()&&y.health&&y.health.logError)y.health.logError()}catch(e){}}
};

/* ---------- Save data (cloud via SDK inside Playables, storage elsewhere) ---------- */
const Progress={
  d:null,loaded:false,_t:0,
  defaults(){return{v:3,unlocked:1,best:{},stars:{},tut:{},coins:0,skins:['classic'],skin:'classic',
    up:{shield:0,coin:0,magnet:0},bestScore:0,endless:{best:0,runs:0},daily:{day:'',streak:0,best:0},
    gift:{day:'',streak:0},adFree:{day:''},winsSinceAd:0,
    stats:{wins:0,fails:0,gates:0,coins:0,runs:0,maxCombo:0,adRevives:0},
    ach:{},missions:{day:'',list:[]},audio:{music:true,sfx:true}}},
  async load(){let raw=null;try{raw=await Adapter.loadRaw()}catch(e){raw=null}this.d=this.normalize(raw);this.loaded=true},
  normalize(raw){
    const d=this.defaults();let j=null;
    try{if(raw&&typeof raw==='string')j=JSON.parse(raw)}catch(e){j=null}
    if(!j||typeof j!=='object'||Array.isArray(j))j={};
    const I=(v,def,min,max)=>{const n=Math.floor(+v);if(!isFinite(n))return def;return Math.max(min,Math.min(max,n))};
    d.unlocked=I(j.unlocked,1,1,MAXLV);d.coins=I(j.coins,0,0,1e9);
    for(const k of ['best','stars']){const src=(j[k]&&typeof j[k]==='object'&&!Array.isArray(j[k]))?j[k]:{};
      for(const key in src){if(!Object.prototype.hasOwnProperty.call(src,key))continue;const kn=+key;if(!isFinite(kn)||kn<1||kn>MAXLV)continue;d[k][String(Math.floor(kn))]=Math.max(0,Math.floor(+src[key]||0))}}
    const flags=(j.tut&&typeof j.tut==='object')?j.tut:(j.seen&&typeof j.seen==='object')?j.seen:{};
    for(const key in flags){if(Object.prototype.hasOwnProperty.call(flags,key)&&flags[key])d.tut[String(key)]=1}
    const ach=(j.ach&&typeof j.ach==='object')?j.ach:{};
    for(const key in ach){if(Object.prototype.hasOwnProperty.call(ach,key)&&ach[key])d.ach[String(key)]=1}
    const sk=Array.isArray(j.skins)?j.skins.filter(id=>SKINS.some(s=>s.id===id)):[];
    if(!sk.includes('classic'))sk.unshift('classic');
    d.skins=[...new Set(sk)];
    d.skin=(typeof j.skin==='string'&&d.skins.includes(j.skin))?j.skin:'classic';
    const up=(j.up&&typeof j.up==='object'&&!Array.isArray(j.up))?j.up:{};
    for(const u of UPGRADES)d.up[u.k]=I(up[u.k],0,0,u.max);
    let bs=I(j.bestScore,0,0,2e9);
    if(!j.bestScore){for(const k in d.best)bs=Math.max(bs,d.best[k]|0)}
    d.bestScore=bs;
    const en=(j.endless&&typeof j.endless==='object')?j.endless:{};
    d.endless={best:I(en.best,0,0,2e9),runs:I(en.runs,0,0,1e7)};
    const dl=(j.daily&&typeof j.daily==='object')?j.daily:{};
    d.daily={day:typeof dl.day==='string'?dl.day:'',streak:I(dl.streak,0,0,1e5),best:I(dl.best,0,0,2e9)};
    const gf=(j.gift&&typeof j.gift==='object')?j.gift:{};
    d.gift={day:typeof gf.day==='string'?gf.day:'',streak:I(gf.streak,0,0,1e5)};
    const af=(j.adFree&&typeof j.adFree==='object')?j.adFree:{};
    d.adFree={day:typeof af.day==='string'?af.day:''};
    d.winsSinceAd=I(j.winsSinceAd,0,0,1000);
    const st=(j.stats&&typeof j.stats==='object')?j.stats:{};
    for(const k in d.stats)d.stats[k]=I(st[k],0,0,1e9);
    const ms=(j.missions&&typeof j.missions==='object')?j.missions:null;
    if(ms&&ms.day===todayStr()&&Array.isArray(ms.list)){
      const list=[];
      for(const m of ms.list){if(!m||typeof m!=='object')continue;const t=MISSION_POOL[+m.k];if(!t)continue;
        const goal=I(m.goal,t.goals[1],1,100);list.push({k:+m.k,goal,r:I(m.r,t.r[1],0,1000),p:I(m.p,0,0,goal),c:m.c?1:0})}
      if(list.length)d.missions={day:ms.day,list};
    }
    const au=(j.audio&&typeof j.audio==='object')?j.audio:null;
    if(au)d.audio={music:au.music!==false,sfx:au.sfx!==false};
    else if(j.sound===false)d.audio={music:false,sfx:false};
    if(DEV)d.unlocked=MAXLV;
    this.d=d;return d},
  save(){if(!this.loaded)return;clearTimeout(this._t);this._t=setTimeout(()=>{this._t=0;this.flush()},250)},
  flush(){if(!this.loaded)return;if(this._t){clearTimeout(this._t);this._t=0}try{Adapter.saveRaw(JSON.stringify(this.d))}catch(e){}}
};

/* ---------- Daily missions ---------- */
const Missions={
  ensure(){const P=Progress.d,day=todayStr();
    if(P.missions&&P.missions.day===day&&Array.isArray(P.missions.list)&&P.missions.list.length)return;
    const dn=dayNum(day),r=rng(dn*131+7),pool=MISSION_POOL.map((_,i)=>i),picks=[];
    while(picks.length<3&&pool.length)picks.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
    const tier=dn%3;
    P.missions={day,list:picks.map(k=>{const t=MISSION_POOL[k];return{k,goal:t.goals[tier],r:t.r[tier],p:0,c:0}})}},
  add(type,n){const P=Progress.d;if(!P||!P.missions)return;Missions.ensure();let ch=false;
    for(const m of P.missions.list){const t=MISSION_POOL[m.k];if(t.t===type&&m.p<m.goal){m.p=Math.min(m.goal,m.p+n);ch=true}}
    if(ch)Progress.save()},
  setMax(type,val){const P=Progress.d;if(!P||!P.missions)return;Missions.ensure();let ch=false;
    for(const m of P.missions.list){const t=MISSION_POOL[m.k];if(t.t===type&&val>m.p&&m.p<m.goal){m.p=Math.min(m.goal,Math.floor(val));ch=true}}
    if(ch)Progress.save()},
  claim(i){const P=Progress.d;Missions.ensure();const m=P.missions.list[i];if(!m||m.c||m.p<m.goal)return 0;m.c=1;P.coins+=m.r;Progress.save();return m.r}
};

/* ---------- Audio: synthesized SFX + procedural background music ---------- */
const TRACKS=Array.from({length:10},(_,i)=>{
  const r=rng(9001+i*77),root=[130.81,146.83,164.81,174.61,196,220,123.47,155.56,185,138.59][i];
  const scale=[0,2,4,7,9,12,14,16],minor=[0,3,5,7,10,12,15,17],arr=i%2?scale:minor,lead=[];
  for(let s=0;s<16;s++)lead.push(r()<0.28?-1:arr[Math.floor(r()*arr.length)]);
  const bass=[0,i%2?7:5,i%3?0:8,i%2?5:7];
  return{root,lead,bass}});
const Audio_={
  ctx:null,master:null,mg:null,sg:null,ytOn:true,unlocked:false,playing:false,timer:0,step:0,track:0,
  /* audio is allowed to produce ANY sound only when: unlocked by a user gesture, YouTube audio is on,
     the host has not paused the game, and no ad is on screen */
  runOK(){return !!(this.unlocked&&this.ctx&&this.ytOn&&!Host.paused&&!Host.ad)},
  unlock(){
    if(this.unlocked){this.sync();return}
    try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      this.ctx=new AC();
      this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);
      this.mg=this.ctx.createGain();this.mg.gain.value=0;this.mg.connect(this.master);
      this.sg=this.ctx.createGain();this.sg.gain.value=0;this.sg.connect(this.master);
      this.unlocked=true;
      this.sync();
    }catch(e){this.ctx=null}},
  musicAllowed(){return !!(this.runOK()&&Progress.d&&Progress.d.audio.music&&this.playing)},
  sfxAllowed(){return !!(this.runOK()&&Progress.d&&Progress.d.audio.sfx)},
  applyVol(){
    if(!this.ctx)return;
    try{const t=this.ctx.currentTime,on=this.runOK(),m=this.musicAllowed(),s=this.sfxAllowed();
      const M=this.master.gain,G=this.mg.gain,S=this.sg.gain;
      M.cancelScheduledValues(t);M.value=on?1:0;M.setValueAtTime(on?1:0,t);
      G.cancelScheduledValues(t);if(m)G.setTargetAtTime(0.55,t,0.03);else{G.value=0;G.setTargetAtTime(0,t,0.004)}
      S.cancelScheduledValues(t);if(s)S.setTargetAtTime(0.9,t,0.01);else{S.value=0;S.setTargetAtTime(0,t,0.004)}
    }catch(e){}},
  sync(){
    const on=this.runOK();
    if(this.ctx){
      try{if(!on&&this.ctx.state==='running')this.ctx.suspend().catch(()=>{})}catch(e){}
    }
    this.applyVol();
    if(this.ctx&&on){try{if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')this.ctx.resume().catch(()=>{})}catch(e){}}
    const want=this.musicAllowed();
    if(want&&!this.timer){this.step=0;this.timer=setInterval(()=>this.tick(),150)}
    else if(!want&&this.timer){clearInterval(this.timer);this.timer=0}},
  pauseAll(){this.sync()},
  resumeAll(){this.sync()},
  setPlaying(b){this.playing=!!b;this.sync()},
  setTrack(i){this.track=((i|0)%TRACKS.length+TRACKS.length)%TRACKS.length},
  setYt(on){on=!!on;if(this.ytOn!==on)Host._log('audio enabled='+on);this.ytOn=on;this.sync()},
  note(dest,f,d,type,v,f2,delay){
    const c=this.ctx,t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);
    if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(0.0002,v),t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+0.04)},
  tone(f,d,type,v,f2,delay){if(!this.sfxAllowed()||this.ctx.state!=='running')return;try{this.note(this.sg,f,d||0.1,type||'sine',v||0.07,f2,delay||0)}catch(e){}},
  sfx(n,x){const T=(...a)=>this.tone(...a);try{switch(n){
    case'switch':T(480+x*90,.08,'triangle',.08);break;
    case'pass':T(660,.08,'sine',.07);T(880,.1,'sine',.07,0,.07);break;
    case'combo':[523,659,784,1047].forEach((f,i)=>T(f,.1,'sine',.07,0,i*.05));break;
    case'coin':T(988,.07,'square',.045);T(1319,.12,'square',.045,0,.06);break;
    case'star':[784,988,1319,1568].forEach((f,i)=>T(f,.12,'triangle',.08,0,i*.06));break;
    case'pow':[523,784,1047].forEach((f,i)=>T(f,.14,'triangle',.08,0,i*.07));break;
    case'shield':T(300,.25,'sine',.1,900);break;
    case'fail':T(240,.4,'sawtooth',.07,70);break;
    case'win':[523,659,784,1047,1319].forEach((f,i)=>T(f,.2,'triangle',.08,0,i*.1));break;
    case'ach':[659,784,988,1319,1568].forEach((f,i)=>T(f,.16,'triangle',.08,0,i*.09));break;
    case'buy':T(700,.08,'triangle',.07);T(1050,.12,'triangle',.07,0,.07);break;
    case'deny':T(200,.12,'square',.05);break;
    case'click':T(440,.05,'sine',.05);break}}catch(e){}},
  tick(){try{if(!this.ctx||!this.musicAllowed()||this.ctx.state!=='running')return;const c=this.ctx,s=this.step%16,tr=TRACKS[this.track%TRACKS.length];
    if(s%4===0)this.note(this.mg,tr.root*Math.pow(2,tr.bass[s>>2]/12),.34,'triangle',.085,0,0.03);
    const deg=tr.lead[s];
    if(deg>=0){const f=tr.root*2*Math.pow(2,deg/12);this.note(this.mg,f,.13,'sine',.05,0,0.03);if(s%2===0)this.note(this.mg,f*2,.06,'triangle',.018,0,0.03)}
    if(s%2===1)this.note(this.mg,1400,.02,'square',.012,0,0.03);
    this.step++}catch(e){}}
};
