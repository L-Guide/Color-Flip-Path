'use strict';
/* ============================================================
   Rendering + tutorial scenes (methods mixed into Game)
   ============================================================ */
function drawDecor(c,w,h,widx,dec){
  const n=Math.max(7,Math.ceil(w*h/(W*H)*7));
  for(let i=0;i<n;i++){
    c.globalAlpha=.09;c.fillStyle=COLORS[i%4].c;
    const x=(i*97+30)%w,y=((i*131-dec*(12+(i%7)*3))%h+h)%h,r=10+(i%5)*3;
    c.beginPath();
    if(widx%3===0)c.arc(x,y,r,0,6.28);
    else if(widx%3===1)c.rect(x-r,y-r,r*2,r*2);
    else{c.moveTo(x,y-r);c.lineTo(x+r,y+r);c.lineTo(x-r,y+r);c.closePath()}
    c.fill();
  }
  c.globalAlpha=1;
}
Object.assign(Game.prototype,{
  sy(z,d){return BY-(z-d)},
  tutScene(type){
    const X=2.2,g=(cols,sh)=>({t:'gate',z:330,cols,sh:sh||0});
    let items,acts=[],col0=0,T=3.6;
    switch(type){
      case'color':items=[g([1,1,1])];acts=[{t:.8,a:'flip',c:1,g:'tap'}];break;
      case'lane':items=[g([0,1,0])];acts=[{t:.8,a:'lane',l:0,g:'L'}];break;
      case'wall':items=[{t:'wall',z:330,open:2}];acts=[{t:.8,a:'lane',l:2,g:'R'}];break;
      case'mirror':items=[{t:'wall',z:330,open:0}];acts=[{t:.8,a:'lane',l:0,g:'R'}];break;
      case'pad':items=[{t:'pad',z:200,lane:1,c:1},g([1,1,1])];items[1].z=360;T=4;break;
      case'shift':{const o=g([0,1,2],1.2);items=[o];acts=[{t:1.45,a:'flip',c:Levels.colorAt(o,1,1.45),g:'tap'}];break}
      case'bar':items=[{t:'bar',z:330,w:90,amp:100,sp:2,ph:-.5236-X*2}];acts=[{t:1,a:'lane',l:2,g:'R'}];break;
      case'laser':{const o={t:'laser',z:330,p:2.2};items=[o];const i=[0,2].find(i=>!Levels.laserOn(o,i,X));acts=i===undefined?[]:[{t:1,a:'lane',l:i,g:i?'R':'L'}];break}
      case'blade':items=[{t:'blade',z:330,lane:1,len:52,sp:3,ph:0}];acts=[{t:1,a:'lane',l:0,g:'L'}];break;
      case'pow':items=[{t:'pow',z:300,kind:'shield',lane:1},g([0,0,0])];items[1].z=380;acts=[];col0=1;T=4;break;
    }
    return{type,items,acts,col0,T}
  },
  resetTut(){const s=this.ts;this.col=s.col0;this.lane=1;this.px=LX[1];this.tr.fill(this.px);this.tt=0;this.td=0;s.items.forEach(o=>{o.b=0;o.lk=0});s.acts.forEach(a=>a.f=0)},
  updTut(dt){
    const s=this.ts;this.tt+=dt;if(this.tt>=s.T)this.resetTut();
    const tt=this.tt;this.td=tt*150;
    for(const o of s.items)if(o.t==='gate'&&!o.lk&&this.td>o.z-82){o.lk=1;o.lt=tt}
    for(const a of s.acts)if(!a.f&&tt>=a.t){a.f=1;if(a.a==='flip'){this.col=a.c;Audio_.sfx('switch',a.c)}else this.lane=a.l;this.pulse=1}
    for(const o of s.items){
      if(o.t==='pad'){if(!o.b&&this.td>=o.z-4){o.b=1;this.col=o.c;this.pulse=1;Audio_.sfx('switch',o.c)}}
      else if(!o.b&&this.td>=o.z+10){o.b=1;this.pt.emit(this.px,BY-10,'#37D6A3',14,120);Audio_.sfx('pass')}
    }
    this.px+=(LX[this.lane]-this.px)*Math.min(1,14*dt);this.trail();
    const ng=s.items.find(o=>o.t==='gate'&&!o.b);
    this.calcNeed(ng,tt,ng?ng.z-this.td:999);
  },
  finger(c){
    const a=this.ts.acts[0];if(!a)return;const e=this.tt-a.t;let x=180,y=BY+100,al=.45,rip=-1;
    if(e>-.7&&e<.8){al=1;if(a.g==='tap'){if(e>=0){y-=Math.sin(Math.min(1,e/.2)*3.14)*14;rip=e}}else x+=(a.g==='R'?1:-1)*(cl(e/.35,0,1)*80-40)}
    c.globalAlpha=al;c.font='44px system-ui';c.textAlign='center';c.fillText('👆',x,y);c.globalAlpha=1;
    if(rip>=0&&rip<.5){c.strokeStyle=COLORS[a.c||0].c;c.lineWidth=4;c.beginPath();c.arc(x,y-14,rip*100,0,6.28);c.stroke()}
    if(a.g!=='tap'){c.fillStyle='#0F1B3D';c.font='800 26px system-ui';c.fillText(a.g==='R'?'➜':'⬅',180,y-52)}
  },
  demoItems(d){const o=[],b=Math.floor(d/260),P=[[0,1,2],[1,2,0],[2,0,1]];for(let i=b-1;i<b+4;i++){if(i<0)continue;o.push({t:'gate',z:i*260+300,cols:P[i%3],sh:2})}return o},
  drawFt(c){
    if(!this.ft.length)return;c.textAlign='center';c.font='800 16px system-ui';
    for(const f of this.ft){const k=f.t/0.95;c.globalAlpha=Math.max(0,1-k);c.fillStyle=f.c;c.fillText(f.txt,f.x,f.y-k*44)}
    c.globalAlpha=1;
  },
  render(){
    const c=this.cx,vw=this.vw,vh=this.vh,s=this.sc,ox=this.ox,oy=this.oy,dpr=this.dpr;
    const S=this.state,lv=this.lvl,menu=S==='menu',tut=S==='tut',demo=menu||tut;
    const attract=menu&&(!this.overlay||this.overlay==='menu'||this.overlay==='loading');
    const d=menu?this.dm.d:tut?this.td:this.d,t=menu?this.dm.t:tut?this.tt:this.t;
    const w=demo?0:(this.mode==='endless'?0:(lv.theme!=null?lv.theme:0));
    const th=THEMES[w]||THEMES[0];
    c.setTransform(dpr,0,0,dpr,0,0);
    const g=c.createLinearGradient(0,0,0,vh);g.addColorStop(0,th[0]);g.addColorStop(1,th[1]);c.fillStyle=g;c.fillRect(0,0,vw,vh);
    drawDecor(c,vw,vh,w,this.dec);
    c.save();c.beginPath();c.rect(ox,oy,W*s,H*s);c.clip();c.translate(ox,oy);c.scale(s,s);
    if(this.shake>0)c.translate((Math.random()-.5)*8*this.shake/.3,(Math.random()-.5)*8*this.shake/.3);
    drawDecor(c,W,H,w,this.dec);
    if(!menu||attract){c.strokeStyle='#3987FF22';c.setLineDash([8,10]);c.lineWidth=2;c.beginPath();c.moveTo(120,0);c.lineTo(120,H);c.moveTo(240,0);c.lineTo(240,H);c.stroke();c.setLineDash([])}
    const items=attract?this.demoItems(d):tut?this.ts.items:menu?[]:lv.items;
    for(const o of items){
      const y=this.sy(o.z,d);if(y<-70||y>H+70)continue;
      if(o.t==='gate')this.gate(o,y,t,menu);
      else if(o.t==='bar')this.barr(o,y,t);
      else if(o.t==='wall')this.wall(o,y);
      else if(o.t==='laser')this.laser(o,y,t);
      else if(o.t==='blade')this.blade(o,y,t);
      else if(o.t==='pad')this.padd(o,y);
      else if(o.t==='pow'){if(!o.done)this.powDraw(o,y)}
      else if(!o.done)this.pick(o,y);
    }
    if(!demo&&this.mode!=='endless'){
      const y=this.sy(lv.L,d);
      if(y>-80&&y<H+80){
        for(let i=0;i<4;i++){c.strokeStyle=COLORS[i].c;c.lineWidth=8;c.beginPath();c.arc(180,y,70-i*14,this.dec*(i%2?-1:1)+i,this.dec*(i%2?-1:1)+i+4.2);c.stroke()}
        c.fillStyle='#0F1B3D';c.font='800 14px system-ui';c.textAlign='center';c.fillText('FINISH',180,y+4);
      }
    }
    if(!menu||attract)this.ball(c);this.pt.draw(c);
    if(tut)this.finger(c);
    if(S==='ready'){c.strokeStyle=COLORS[this.col].c;c.lineWidth=3;c.beginPath();c.arc(this.px,BY,14+this.ready*50,0,6.28);c.stroke()}
    this.drawFt(c);
    c.restore();
  },
  gate(o,y,t,menu){
    const c=this.cx,warn=o.sh&&!o.lk&&(t%o.sh)>o.sh*.75,need=!menu&&this.need&&o===this.ng;
    for(let i=0;i<3;i++){
      const ci=Levels.colorAt(o,i,this.gt(o,t)),col=COLORS[ci],x=i*120+4,ok=!menu&&ci===this.col;
      c.fillStyle=col.c;c.beginPath();c.roundRect(x,y-11,112,22,9);c.fill();c.save();c.clip();
      if(!menu&&!ok&&!need){c.strokeStyle='#0F1B3D55';c.lineWidth=3;for(let k=-2;k<12;k++){c.beginPath();c.moveTo(x+k*12,y+11);c.lineTo(x+k*12+22,y-11);c.stroke()}}
      c.restore();
      if(ok||warn){c.lineWidth=3;c.strokeStyle=ok?'#0F1B3D':'#fff';c.setLineDash(warn&&!ok?[5,4]:[]);c.stroke();c.setLineDash([])}
      c.fillStyle='#0F1B3D';c.font='800 15px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(col.s,x+56,y+1);
    }
    c.textBaseline='alphabetic';
    if(o.sh&&o.lk&&!need&&!menu){c.fillStyle='#0F1B3D';c.font='800 13px system-ui';c.textAlign='center';c.fillText('🔒 locked',180,y-18)}
    if(need){c.fillStyle='#FF4FA3';c.font='800 18px system-ui';c.textAlign='center';c.fillText('TAP! ↓',180,y-20-Math.abs(Math.sin(this.dec*8))*6)}
  },
  barr(o,y,t){
    const c=this.cx,cx=180+Math.sin(t*o.sp+o.ph)*o.amp;
    c.fillStyle='#0F1B3D';c.beginPath();c.roundRect(cx-o.w/2,y-11,o.w,22,8);c.fill();
    c.fillStyle='#FF4FA3';c.font='800 14px system-ui';c.textAlign='center';c.fillText('✕ ✕ ✕',cx,y+5);
    if(DEV){c.strokeStyle='red';c.strokeRect(cx-o.w/2-9,y-18,o.w+18,36)}
  },
  wall(o,y){
    const c=this.cx;
    for(let i=0;i<3;i++){
      const x=i*120+4;
      if(i===o.open){c.fillStyle='#0E9BB8';c.font='800 13px system-ui';c.textAlign='center';c.fillText('OPEN ↓',x+56,y+5)}
      else{c.fillStyle='#0F1B3D';c.beginPath();c.roundRect(x,y-14,112,28,8);c.fill();c.fillStyle='#FF4FA3';c.font='800 15px system-ui';c.textAlign='center';c.fillText('✕',x+56,y+5)}
    }
  },
  laser(o,y,t){
    const c=this.cx;
    for(let i=0;i<3;i++){
      const x=i*120+4,on=Levels.laserOn(o,i,t);
      if(on){c.shadowColor='#FF3B5C';c.shadowBlur=10;c.fillStyle='#FF3B5C';c.fillRect(x,y-6,112,12);c.shadowBlur=0;c.fillStyle='#fff';c.font='800 13px system-ui';c.textAlign='center';c.fillText('⚡ ON',x+56,y+4)}
      else{c.strokeStyle='#0F1B3D66';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.moveTo(x,y);c.lineTo(x+112,y);c.stroke();c.setLineDash([]);c.fillStyle='#0E9BB8';c.font='800 11px system-ui';c.textAlign='center';c.fillText('off',x+56,y-6)}
    }
  },
  blade(o,y,t){
    const c=this.cx,a=t*o.sp+o.ph,cx=LX[o.lane],dx=Math.cos(a)*o.len,dy=Math.sin(a)*o.len;
    c.lineCap='round';c.strokeStyle='#0F1B3D';c.lineWidth=11;c.beginPath();c.moveTo(cx-dx,y+dy);c.lineTo(cx+dx,y-dy);c.stroke();
    c.fillStyle='#FF4FA3';c.beginPath();c.arc(cx,y,8,0,6.28);c.fill();c.lineCap='butt';
  },
  padd(o,y){
    if(o.done)return;const c=this.cx,x=LX[o.lane],col=COLORS[o.c],r=16+Math.sin(this.dec*6)*2;
    c.fillStyle=col.c;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,6.28);c.fill();c.stroke();
    c.fillStyle='#0F1B3D';c.font='800 14px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('⇄'+col.s,x,y+1);c.textBaseline='alphabetic';
  },
  powDraw(o,y){
    const c=this.cx,x=LX[o.lane],p=POWERS[o.kind]||POWERS.shield,r=15+Math.sin(this.dec*6+o.z)*2;
    c.shadowColor=p.c;c.shadowBlur=12;c.fillStyle=p.c;c.beginPath();c.arc(x,y,r,0,6.28);c.fill();c.shadowBlur=0;c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
    c.fillStyle='#fff';c.font='800 15px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(p.s,x,y+1);c.textBaseline='alphabetic';
  },
  pick(o,y){
    const c=this.cx,x=LX[o.lane];
    if(o.t==='coin'){c.fillStyle='#FFC83D';c.beginPath();c.arc(x,y,9,0,6.28);c.fill();c.strokeStyle='#E0A000';c.lineWidth=2;c.stroke()}
    else{c.fillStyle='#FFC83D';c.font='28px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('★',x,y);c.textBaseline='alphabetic'}
  },
  ball(c){
    const col=COLORS[this.col],sk=SKINS.find(s=>s.id===Progress.d.skin)||SKINS[0],y=BY,r=12*(1+this.pulse*.25);
    if(this.state==='dying'||(this.state==='end'&&this.dead))return;
    for(let i=9;i>0;i--){c.globalAlpha=.3*(1-i/10);c.fillStyle=col.c;c.beginPath();c.arc(this.tr[i],y+i*9,r*(1-i/14),0,6.28);c.fill()}c.globalAlpha=1;
    c.shadowColor=col.c;c.shadowBlur=sk.glow||14;c.fillStyle=col.c;c.beginPath();c.arc(this.px,y,r,0,6.28);c.fill();c.shadowBlur=0;
    c.lineWidth=3;c.strokeStyle=sk.rim==='rainbow'?`hsl(${this.dec*200%360},90%,55%)`:sk.rim;c.stroke();
    c.fillStyle='#fff';c.font='800 13px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(col.s,this.px,y+1);c.textBaseline='alphabetic';
    if(this.pw.shield>0){c.strokeStyle='#22D3EE';c.lineWidth=3;c.beginPath();c.arc(this.px,y,19+Math.sin(this.dec*5)*1.5,0,6.28);c.stroke();if(this.pw.shield>1){c.globalAlpha=.5;c.beginPath();c.arc(this.px,y,24,0,6.28);c.stroke();c.globalAlpha=1}}
    if(DEV){c.strokeStyle='red';c.beginPath();c.arc(this.px,y,9,0,6.28);c.stroke()}
  }
});
