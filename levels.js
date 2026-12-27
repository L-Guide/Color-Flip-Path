'use strict';
/* ============================================================
   Levels: deterministic set-piece generator (200 levels),
   Endless blocks, Daily seed, validation. Particles pool.
   ============================================================ */
const HAZ=['gate','bar','wall','laser','blade'];
const Levels={
  cache:{},_daily:null,_dailyDay:'',EBLOCKS:[14,26,40,55,70,85,100],ESPEED:250,
  minGap(speed,nc){return speed*(.7+.15*(nc-1))},
  get(n){n=cl(Math.floor(n)||1,1,MAXLV);return this.cache[n]||(this.cache[n]=this.build(n))},
  laserOn(o,i,t){return((t/o.p+i/3)%1)<.5},
  colorAt(g,i,t){const k=g.sh?Math.floor(t/g.sh)%3:0;return g.cols[(i+k)%3]},
  build(n,opt){
    opt=opt||{};
    const nn=Math.min(n,100),r=rng(opt.seed!=null?opt.seed:n*7919+13);
    const gaunt=!opt.noExtra&&n%20===0&&n<200;
    const nc=opt.nc||(nn<6?2:nn<16?3:4);
    const speed=opt.speed||Math.min(150+nn*1.7,320);
    const mg=this.minGap(speed,nc),base=speed*(1.9-nn*.006);
    const avail=Object.keys(PIECES).filter(k=>PIECES[k].u<=nn);
    const fresh=avail.find(k=>PIECES[k].u===n);
    const ng=avail.filter(k=>k!=='gate');
    const sig=fresh||(ng.length?ng[(n+(n>>2)+Math.floor(r()*2))%ng.length]:'gate');
    const mirror=!opt.noExtra&&n>=28&&n%7===0&&n<100;
    const target=Math.min(6+(nn>>2)+((n===100||n===200)?8:0)+(gaunt?6:0),opt.noExtra?24:40);
    const per=Math.max(1.1,2.8-nn*.017);
    const items=[];
    const cols=()=>{let c;do{c=[0,1,2].map(()=>Math.floor(r()*nc))}while(new Set(c).size<2);return c};
    const gate=(z,sh)=>({t:'gate',z,cols:cols(),sh});
    let z=Math.max(420,speed*2.4),k=0,obs=0;
    const push=o=>{items.push(o);if(HAZ.includes(o.t))obs++};
    const powKinds=POW_UNLOCK.filter(p=>p.u<=nn);
    while(obs<target){
      const kind=r()<.55?sig:avail[Math.floor(r()*avail.length)];
      let len=0;const step=mg*1.03;
      switch(kind){
        case'gate':push(gate(z,0));break;
        case'shift':push(gate(z,per));break;
        case'chain':for(let j=0;j<3;j++){push(gate(z+len,r()<.5?per:0));len+=step}len-=step;break;
        case'wall':push({t:'wall',z,open:Math.floor(r()*3)});break;
        case'zig':{let o0=Math.floor(r()*3);for(let j=0;j<4;j++){push({t:'wall',z:z+len,open:o0});o0=(o0+1+Math.floor(r()*2))%3;len+=step}len-=step;break}
        case'bar':push({t:'bar',z,w:70+(nn*.35|0),amp:70+nn*.4,sp:1.1+nn*.012,ph:r()*6.28});break;
        case'laser':push({t:'laser',z,p:Math.max(1.3,2.4-nn*.01)});break;
        case'blade':{const l=Math.floor(r()*3),sp=(1.6+nn*.012)*(r()<.5?1:-1);push({t:'blade',z,lane:l,len:52,sp,ph:r()*6.28});
          if(n>=40&&r()<.5)push({t:'blade',z,lane:l===0?2:0,len:52,sp:-sp,ph:r()*6.28});break}
        case'pad':{const l=Math.floor(r()*3),c=Math.floor(r()*nc),cs=cols();items.push({t:'pad',z,lane:l,c});
          cs[l]=r()<.5?c:(c+1)%nc;if(new Set(cs).size<2)cs[(l+1)%3]=(cs[l]+1)%nc;push({t:'gate',z:z+step,cols:cs,sh:0});len=step;break}
      }
      const last=z+len;let gap=base*(1+r()*.3);if(nn>=66&&k%5===4)gap*=1.4;k++;
      if(r()<.75)items.push({t:'coin',z:last+gap*.5,lane:Math.floor(r()*3)});
      if(nn>=3&&k%5===0)items.push({t:'star',z:last+gap*.5,lane:Math.floor(r()*3)});
      if(powKinds.length&&k%4===0&&r()<.6){const pk=powKinds[Math.floor(r()*powKinds.length)].k;items.push({t:'pow',kind:pk,z:last+gap*.74,lane:Math.floor(r()*3)})}
      z=last+gap;
    }
    if(n===1){const g0=items.find(o=>o.t==='gate');if(g0)g0.cols=[0,1,0]} // first gate always needs one tap
    const w=n>=MAXLV?9:Math.floor((n-1)/20),theme=n>=MAXLV?10:w;
    let title=n>=MAXLV?'FINAL CHALLENGE':gaunt?WORLDS[w].n+' Gauntlet':PIECES[sig].n;
    if(opt.daily)title='Daily Challenge';
    return{n,speed,nc,items,L:z+120,world:w,theme,mirror,tut:opt.noExtra?null:(TUT[n]||null),title,daily:!!opt.daily,endless:false}
  },
  validate(lv){
    const e=[],ob=lv.items.filter(o=>HAZ.includes(o.t)).sort((a,b)=>a.z-b.z),mg=this.minGap(lv.speed,lv.nc)-.01;
    if(ob.length<6)e.push('too few');
    if(!ob.length)return e;
    if(ob[0].z<lv.speed*2)e.push('start');
    ob.forEach((o,i)=>{
      if(i&&o.z>ob[i-1].z&&o.z-ob[i-1].z<mg)e.push('gap '+i);
      if(o.t==='gate'&&(o.cols.length!==3||o.cols.some(c=>c<0||c>=lv.nc)||new Set(o.cols).size<2))e.push('gate '+i);
      if(o.t==='wall'&&!(o.open>=0&&o.open<3))e.push('wall '+i);
      if(o.t==='bar'&&(o.w>110||o.amp>110||o.sp>2.4))e.push('bar '+i);
      if(o.t==='laser'&&o.p<1.2)e.push('laser '+i);
      if(o.t==='blade'&&(o.len>56||o.lane<0||o.lane>2))e.push('blade '+i);
      if(o.t==='pad'&&o.c>=lv.nc)e.push('pad '+i);
    });
    if(lv.items.some(o=>o.t==='pow'&&!POWERS[o.kind]))e.push('pow kind');
    if(lv.L-ob[ob.length-1].z<100)e.push('finish');
    return e
  },
  validateAll(){const out=[];for(let n=1;n<=MAXLV;n++){const e=this.validate(this.get(n));if(e.length)out.push({n,e})}return out},
  /* --- Endless: repeating cycle of blocks at fixed speed, endless extends itself --- */
  buildCycle(seedBase){
    let items=[],L=0,first=true;const speed=this.ESPEED,nc=4;
    for(let i=0;i<this.EBLOCKS.length;i++){
      const b=this.build(this.EBLOCKS[i],{seed:seedBase+i*101+7,speed,nc,noExtra:true});
      const off=first?0:L-120;
      for(const o of b.items){o.z+=off;items.push(o)}
      L=off+b.L;first=false;
    }
    return{items,L}
  },
  getEndless(){
    const seed=100000+Math.floor(Math.random()*900000000),c=this.buildCycle(seed);
    return{n:0,endless:true,es:seed,eb:0,speed:this.ESPEED,nc:4,items:c.items,L:c.L,world:0,theme:0,mirror:false,tut:null,title:'Endless Run',daily:false}
  },
  extendEndless(lv){
    lv.eb=(lv.eb||0)+1;
    const b=this.buildCycle(lv.es+lv.eb*7919),off=lv.L-120;
    for(const o of b.items){o.z+=off;o.done=false;o.lk=0;lv.items.push(o)}
    lv.L=off+b.L
  },
  /* --- Daily: same seeded course for everyone on a given UTC day --- */
  getDaily(){
    const day=todayStr();
    if(this._daily&&this._dailyDay===day)return this._daily;
    const dn=dayNum(day),n=30+(dn%51);
    const lv=this.build(n,{seed:(dn*2654435761)%2147483647});
    lv.title='Daily Challenge';lv.world=dn%10;lv.theme=lv.world;lv.tut=null;lv.mirror=false;lv.daily=true;
    this._daily=lv;this._dailyDay=day;return lv
  }
};

class Particles{
  constructor(){this.p=Array.from({length:180},()=>({a:0}))}
  emit(x,y,col,n,spd=140,g=0){for(const q of this.p){if(n<=0)break;if(q.a)continue;const a=Math.random()*6.28,s=spd*(.3+Math.random());
    q.a=1;q.x=x;q.y=y;q.vx=Math.cos(a)*s;q.vy=Math.sin(a)*s-(g?60:0);q.l=q.m=.6+Math.random()*.5;q.c=col;q.g=g;q.s=2+Math.random()*3;n--}}
  update(dt){for(const q of this.p){if(!q.a)continue;q.l-=dt;if(q.l<=0){q.a=0;continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.g*320*dt}}
  draw(c){for(const q of this.p){if(!q.a)continue;c.globalAlpha=Math.max(0,q.l/q.m);c.fillStyle=q.c;c.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s)}c.globalAlpha=1}
}
