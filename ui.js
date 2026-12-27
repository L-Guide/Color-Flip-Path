'use strict';
/* ============================================================
   UI: screens, menus, shop, missions, trophies, overlays, boot
   ============================================================ */
const UI={
  screens:['loading','menu','levels','shop','missions','trophies','settings','pause','complete','over','tut'],
  _tq:[],_tbusy:false,
  show(id){
    for(const s of this.screens){const e=$(s);if(e)e.classList.toggle('hidden',s!==id)}
    const f=$('field');if(f)f.classList.toggle('tutmode',id==='tut');
    if(window.game)window.game.overlay=id;
    const noHud=id==='loading'||id==='menu'||id==='levels'||id==='shop'||id==='missions'||id==='trophies'||id==='settings';
    $('hud').classList.toggle('hidden',noHud);
    if(id==='menu'){const b=$('banner');if(b){b.style.animation='none';b.style.opacity=0}}
  },
  toast(msg){
    this._tq.push(msg);if(this._tq.length>4)this._tq.splice(0,this._tq.length-4);
    if(!this._tbusy)this._nextToast();
  },
  _nextToast(){
    const el=$('toast');if(!el){this._tbusy=false;return}
    if(!this._tq.length){this._tbusy=false;el.classList.remove('on');return}
    this._tbusy=true;el.textContent=this._tq.shift();el.classList.add('on');
    setTimeout(()=>{el.classList.remove('on');setTimeout(()=>this._nextToast(),300)},1500);
  },
  /* ---------- main menu ---------- */
  menu(){
    const P=Progress.d,t=todayStr();
    const hasGift=P.gift.day!==t;
    const gs=P.gift.day===yesterdayStr()?(P.gift.streak||0)+1:1;
    const gAmt=20+10*Math.min(7,gs);
    const bg=$('btnGift');
    if(bg){bg.textContent=hasGift?`🎁 Daily Gift +${gAmt}`:'🎁 Gift ✓ Tomorrow';bg.classList.toggle('good',hasGift);bg.classList.remove('hidden')}
    const mi=$('menuInfo');
    if(mi){
      const done=Object.keys(P.stars).length;
      let ready=0;try{for(const m of P.missions.list)if(!m.c&&m.p>=m.goal)ready++}catch(e){}
      mi.innerHTML=`🪙 <b>${P.coins}</b> coins · ⭐ <b>${totalStars(P)}</b>/${MAXLV*3} · ✅ ${done}/${MAXLV} levels<br>`+
        `🏆 Best score <b>${P.bestScore}</b> · ∞ Endless best <b>${P.endless.best}</b>${P.daily.streak>0?` · 🗓 Streak ${P.daily.streak} 🔥`:''}`+
        (ready?`<br><b>🎯 ${ready} mission reward${ready>1?'s':''} ready to claim!</b>`:'');
    }
  },
  /* ---------- level select ---------- */
  levels(){
    const P=Progress.d,w=window.game?cl(window.game.worldSel|0,0,9):0;
    const tabs=$('worldTabs');
    let th='';
    for(let i=0;i<10;i++){
      const open=P.unlocked>=i*20+1;
      th+=`<button class="wtab${i===w?' on':''}" data-act="world" data-v="${i}"${open?'':' disabled'} aria-label="World ${i+1}">${i+1}</button>`;
    }
    tabs.innerHTML=th;
    $('wTitle').textContent=`World ${w+1} · ${WORLDS[w].n}`;
    let g='';
    for(let i=1;i<=20;i++){
      const n=w*20+i,open=n<=P.unlocked,s=P.stars[n]||0;
      g+=`<button class="lv${s>0?' done':''}" data-act="lv" data-v="${n}"${open?'':' disabled'} aria-label="Level ${n}">${n===MAXLV?'👑':n}${s>0?`<small>${'★'.repeat(s)}</small>`:(open?'<small></small>':'<small>🔒</small>')}</button>`;
    }
    $('grid').innerHTML=g;
  },
  /* ---------- shop ---------- */
  shop(){
    const P=Progress.d;
    let h=`<p class="card">🪙 <b>${P.coins}</b> coins</p><div class="sec">Ball Skins</div><div class="grid2">`;
    for(const s of SKINS){
      const own=P.skins.includes(s.id),sel=P.skin===s.id;
      h+=`<button class="btn sm${sel?' good':''}" data-act="buySkin" data-v="${s.id}">${sel?'✓ ':''}${s.n}${own?'':` · ${s.p} 🪙`}</button>`;
    }
    h+='</div><div class="sec">Power Upgrades</div>';
    for(const u of UPGRADES){
      const lv=P.up[u.k]||0,max=lv>=u.max,cost=max?0:u.costs[lv];
      h+=`<button class="up" data-act="buyUp" data-v="${u.k}"${max?' disabled':''}><b>${u.n} · Lv ${lv}/${u.max}</b><span>${u.d}</span><small>${max?'MAXED ✓':`Upgrade: ${cost} 🪙`}</small></button>`;
    }
    const claimed=P.adFree.day===todayStr();
    h+=`<button class="btn ad" data-act="freeCoins"${claimed?' disabled':''}>${claimed?'✓ Free coins claimed today':'📺 Watch ad · +50 coins'}</button>`;
    $('shopBody').innerHTML=h;
  },
  /* ---------- daily missions ---------- */
  missions(){
    const P=Progress.d;Missions.ensure();
    let h='';
    P.missions.list.forEach((m,i)=>{
      const t=MISSION_POOL[m.k];if(!t)return;
      const pct=Math.min(100,Math.round(100*m.p/Math.max(1,m.goal)));
      h+=`<div class="mis"><b>${t.n}</b><span>${t.d(m.goal)}</span><div class="bar2"><i style="width:${pct}%"></i></div>`+
        `<div class="row"><span>${Math.min(m.p,m.goal)} / ${m.goal}</span>`+
        (m.c?`<button class="btn sm" disabled>✓ Claimed</button>`:m.p>=m.goal?`<button class="btn sm good" data-act="claimMission" data-v="${i}">Claim +${m.r} 🪙</button>`:`<button class="btn sm" disabled>+${m.r} 🪙</button>`)+
        `</div></div>`;
    });
    h+='<p class="card small">New missions arrive every day. Progress never resets when you claim.</p>';
    $('misBody').innerHTML=h;
  },
  /* ---------- trophies / achievements ---------- */
  trophies(){
    const P=Progress.d,got=ACH.filter(a=>P.ach[a.id]).length;
    $('troInfo').innerHTML=`🏆 <b>${got}/${ACH.length}</b> trophies · ⭐ <b>${totalStars(P)}</b>/${MAXLV*3} stars · ✅ <b>${P.stats.wins}</b> wins · 🎯 <b>${P.stats.gates}</b> gates`;
    let h='';
    for(const a of ACH){const on=!!P.ach[a.id];
      h+=`<div class="ach${on?' on':''}"><span class="ic">${on?'🏆':'🔒'}</span><div><b>${a.n}</b>${a.d} · +${a.r} 🪙</div></div>`}
    $('troBody').innerHTML=h;
  },
  /* ---------- settings ---------- */
  settings(){
    const P=Progress.d;
    $('setMusic').textContent=`🎵 Music: ${P.audio.music?'ON':'OFF'}`;
    $('setSfx').textContent=`🔊 Sound Effects: ${P.audio.sfx?'ON':'OFF'}`;
    $('verInfo').textContent=`Color Flip Path v${VERSION} · 200 levels · YouTube Playables edition`;
  },
  /* ---------- complete overlay ---------- */
  complete(g){
    const lv=g.lvl,P=Progress.d,fin=lv.n>=MAXLV;
    $('cTitle').textContent=g.mode==='campaign'?(fin?'🏆 ALL 200 LEVELS DONE!':'LEVEL COMPLETE!'):'DAILY COMPLETE!';
    $('stars').innerHTML=[0,1,2].map(i=>`<span class="${i<g.stars?'on':''}">★</span>`).join('');
    let h=`<b>Score ${g.score|0}</b> · 🪙 +${g.earned} coins<br>Pickups ${g.pk.got}/${g.pk.total} · Best combo ×${Math.min(5,1+Math.floor(g.maxStreak/5))}`;
    if(g.mode==='campaign'){
      if(fin)h+=`<br><b>🎉 You beat every level! Try Endless, Daily Challenge and 3-star runs.</b>`;
      else if(g.stars<3)h+=`<br>Collect 90%+ pickups for ⭐⭐⭐`;
    }else h+=`<br>🗓 Daily best ${P.daily.best} · Streak ${P.daily.streak} 🔥`;
    $('csum').innerHTML=h;
    const next=$('btnNext');
    if(next){next.style.display=g.mode==='campaign'&&!fin?'':'none';if(g.mode==='campaign'&&!fin)next.textContent=`Next: Level ${lv.n+1} ▶`}
    const dbl=$('btnDouble');
    if(dbl){const dis=g.doubled||!(g.earned>0);dbl.disabled=dis;dbl.textContent=g.doubled?'✓ Coins doubled':`📺 x2 Coins (+${g.earned})`}
  },
  /* ---------- game over overlay ---------- */
  over(g){
    const P=Progress.d;
    const t=g.mode==='endless'?'RUN OVER':g.mode==='daily'?'DAILY RUN OVER':'GAME OVER';
    $('oTitle').textContent=t;
    let h=`<b>${g.dead||'So close!'}</b><br>Score ${g.score|0} · 🪙 +${g.earned} coins<br>🏆 Best score ${P.bestScore}`;
    if(g.mode==='endless')h+=` · ∞ Best ${P.endless.best}`;
    if(g.mode==='daily')h+=`<br>🗓 Daily best ${P.daily.best} · Streak ${P.daily.streak} 🔥`;
    $('osum').innerHTML=h;
    const rv=$('btnRevive');
    if(rv){rv.style.display=g.revived?'none':'';rv.disabled=!!g.revived}
    const dbl=$('btnDouble2');
    if(dbl){const dis=g.doubled||!(g.earned>0);dbl.disabled=dis;dbl.textContent=g.doubled?'✓ Coins doubled':`📺 x2 Coins (+${g.earned})`}
    const rt=$('btnRetry');
    if(rt)rt.textContent=g.mode==='campaign'?'↻ Retry Level':g.mode==='endless'?'↻ New Run':'↻ Retry Daily';
  },
  updateDoubleBtns(g){if(!g)return;for(const id of ['btnDouble','btnDouble2']){const b=$(id);if(!b)continue;const dis=g.doubled||!(g.earned>0);b.disabled=dis;b.textContent=g.doubled?'✓ Coins doubled':`📺 x2 Coins (+${g.earned})`}}
};

/* ---------- boot: loading screen → cloud save → menu interactive → gameReady ---------- */
(function boot(){
  /* Register YouTube pause / resume / audio hooks FIRST, synchronously, before anything is awaited.
     Pause and mute therefore work from the very first moment, even while the cloud save is loading. */
  Adapter.hooks({pause:()=>Host.pause(),resume:()=>Host.resume(),audio:on=>Audio_.setYt(on)});
  UI.show('loading');
  requestAnimationFrame(()=>{try{Adapter.firstFrameReady()}catch(e){}});
  (async()=>{
    try{await Progress.load()}catch(e){if(!Progress.d)Progress.normalize(null)}
    if(!Progress.d)Progress.normalize(null);
    try{Missions.ensure()}catch(e){}
    const game=new Game();window.game=game;
    if(Progress.d.bestScore>0)Adapter.sendScore(Progress.d.bestScore);
    game.state='menu';game.mode='campaign';game.lvl=Levels.get(1);
    UI.menu();UI.show('menu');
    /* start the loop + audio only if the host has not paused us in the meantime (Host.sync checks) */
    game.ready=true;game.last=0;Host.sync();
    requestAnimationFrame(()=>{try{Adapter.gameReady()}catch(e){}});
    if(DEV){
      const bad=Levels.validateAll();
      console.log('[DEV] levels:',bad.length?JSON.stringify(bad):'all '+MAXLV+' levels OK');
    }
  })();
})();
