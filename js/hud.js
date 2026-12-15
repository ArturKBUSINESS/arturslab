/* ================= HUD ================= */
let mmPath=null;
function buildHud(){
 const h=$('#hud');h.innerHTML='';
 views.forEach(v=>{const r=v.rect,d=document.createElement('div');d.className='hv';const s=clamp(Math.min(r.w/1150,r.h/640),.5,1.15);
  d.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;--s:${s}`;
  if(v.map){d.innerHTML='<div class="tag" style="background:var(--plate);color:#000">Race map</div><div class="board"></div>';h.appendChild(d);v.hud={d,board:d.querySelector('.board'),cache:''};return}
  const k=v.kart,fg=['#eeeeee','#f2b705','#14a3b8'].includes(k.color)?'#000':'#fff',multi=CLASSES[S.cls].eng.G.length>1;
  d.innerHTML=`<div class="tl"><div class="plate">P1<small>/${karts.length}</small></div><div class="lap"></div></div>
  <div class="tr"><div class="tm">0:00.000</div><div class="sub cur"></div><div class="sub bst"></div><div class="gap"></div></div>
  ${S.players>1?`<div class="tag" style="background:${k.color};color:${fg}">${k.name}, ${KEYS[k.pi].n}, drift ${KEYS[k.pi].drn}${pads[k.pi]?', or pad':''}</div>`:''}
  <div class="warn"></div>${S.items?`<div class="item"><div class="slot"></div><span>${KEYS[k.pi].itn}${S.players===1?' or pad X':''}</span></div>`:''}<div class="rain"></div><div class="boost"></div><div class="fx"></div><div class="dm"><span></span><i><u></u></i></div>
  <div class="lights"><div><i></i><i></i><i></i><i></i><i></i></div><p>Rev it. The clutch bites when the lights go out.</p></div><div class="msg"></div>
  <div class="draft">Slipstream<i><u></u></i></div>
  <canvas class="mm" width="300" height="300"></canvas>
  <div class="br"><canvas class="gm" width="160" height="160"></canvas>${multi?'<div class="gear">1</div>':''}<div class="spd"><b>0</b><span>km/h</span><div class="rpm"><u></u></div></div></div>`;
  h.appendChild(d);
  v.hud={d,plate:d.querySelector('.plate'),lap:d.querySelector('.lap'),tm:d.querySelector('.tm'),cur:d.querySelector('.cur'),bst:d.querySelector('.bst'),gap:d.querySelector('.gap'),lights:d.querySelector('.lights'),li:[...d.querySelectorAll('.lights i')],msg:d.querySelector('.msg'),item:d.querySelector('.item'),slot:d.querySelector('.slot'),rain:d.querySelector('.rain'),boost:d.querySelector('.boost'),dm:d.querySelector('.dm'),dmt:d.querySelector('.dm span'),dmu:d.querySelector('.dm u'),fxe:d.querySelector('.fx'),warn:d.querySelector('.warn'),draft:d.querySelector('.draft'),du:d.querySelector('.draft u'),mm:d.querySelector('.mm').getContext('2d'),gm:d.querySelector('.gm').getContext('2d'),spd:d.querySelector('.spd b'),rpm:d.querySelector('.rpm u'),gear:d.querySelector('.gear'),cache:{}};
 });
 const T=TR,b=T.bb,sc=260/b.size;mmPath=new Path2D();for(let i=0;i<=T.N;i+=3){const j=i%T.N,x=150+(T.px[j]-b.cx)*sc,y=150+(T.pz[j]-b.cz)*sc;i?mmPath.lineTo(x,y):mmPath.moveTo(x,y)}mmPath.closePath();
}
const setT=(v,key,el,txt)=>{if(el&&v.hud.cache[key]!==txt){v.hud.cache[key]=txt;el.textContent=txt}};
const setH=(v,key,el,html)=>{if(el&&v.hud.cache[key]!==html){v.hud.cache[key]=html;el.innerHTML=html}};
function say(k,a,b,dur,c){const v=k.view;if(!v||!v.hud)return;const m=v.hud.msg;m.textContent='';const t=document.createElement('span');t.textContent=a;if(c)t.style.color=c;m.appendChild(t);if(b){const s=document.createElement('small');s.textContent=b;m.appendChild(s)}m.style.opacity=1;k.msgT=dur}
function updateHud(order,dt){
 const T=TR,b=T.bb,sc=260/b.size,E=CLASSES[S.cls].eng;
 for(const v of views){
  if(v.map){let h='';order.forEach(k=>{const g=k===order[0]?'':k.finished?fmt(k.finishT):'+'+Math.max(0,(order[0].dist-k.dist)/Math.max(8,k.vL)).toFixed(1)+' s';h+=`<div><b>${k.place}</b><i style="background:${k.color}"></i>${k.name} <span style="opacity:.75">${g}</span></div>`});if(v.hud.cache!==h){v.hud.board.innerHTML=h;v.hud.cache=h}continue}
  const k=v.kart,H=v.hud;
  setH(v,'pos',H.plate,'P'+k.place+'<small>/'+karts.length+'</small>');
  setH(v,'lap',H.lap,k.finished?'Finished':'Lap '+clamp(k.lap,1,S.laps)+'/'+S.laps+(k.delta!=null&&!k.finished&&k.tbest?`<span style="color:${k.delta<=0?'#9dffb8':'#ffc2ba'}">${k.delta<=0?'−':'+'}${Math.abs(k.delta).toFixed(2)} s</span>`:''));
  const now=Math.max(0,race.t);setT(v,'tm',H.tm,fmt(k.finished?k.finishT:now));
  setT(v,'cur',H.cur,k.lap>=1&&!k.finished?'This lap '+fmt(now-k.lapStart):k.last?'Last '+fmt(k.last):'');
  setT(v,'bst',H.bst,'Best '+fmt(k.best));
  const ah=order[k.place-2],bh=order[k.place];let g='';
  const gs=(m,s)=>m>TR.len*.95?Math.floor(m/TR.len)+' lap'+(m>=2*TR.len?'s':''):(m/Math.max(6,s)).toFixed(2)+' s';
  if(ah&&!ah.finished)g+='Ahead '+gs(ah.dist-k.dist,k.vL);if(bh&&!k.finished)g+=(g?'   ':'')+'Behind '+gs(k.dist-bh.dist,bh.vL);
  if(race.t>.5)setT(v,'gap',H.gap,g);
  setT(v,'spd',H.spd,(Math.abs(k.vL)*3.6).toFixed(0));
  if(H.gear)setT(v,'gear',H.gear,k.shiftT>0?'·':String(k.gear+1));
  const rf=k.rpmD/(E.limit*1.02);H.rpm.style.width=(clamp(rf,0,1)*100).toFixed(1)+'%';H.rpm.style.background=k.rpmD>CLASSES[S.cls].shift*.97?'#7fb0ff':'#fff';
  H.draft.style.opacity=k.draft>.04?1:0;H.du.style.width=(k.draft/.42*100).toFixed(0)+'%';
  // warnings that teach the physics
  let w='',wc='';const fx=Math.sin(k.h),fz=Math.cos(k.h);
  if(race.t>1&&Math.abs(k.vL)>3&&fx*T.tx[k.idx]+fz*T.tz[k.idx]<-.3){w='Wrong way';wc='#d42a1e'}
  else if(k.kap>.2&&Math.abs(k.vL)>.5){w='Wheelspin';wc='#f2c81f'}
  else if(k.kap<-.2&&Math.abs(k.vL)>2){w='Rear brakes locked';wc='#f2c81f'}
  else if(k.push>.6){w='Marshal pushing you back';wc='#fff'}
  else if(k.tT<40&&race.t>0&&race.t<40){w='Cold tyres';wc='#9cc8ff'}
  if(H.cache.w!==w){H.cache.w=w;H.warn.textContent=w;H.warn.style.background=wc;H.warn.style.color=wc==='#d42a1e'?'#fff':'#000';H.warn.style.opacity=w?1:0}
  if(H.slot){let ic='',on=false;if(k.rollT>0){const ids=Object.keys(ITEMS);ic=ids[Math.floor(performance.now()/70)%ids.length];on=true}else if(k.item){ic=k.item;on=true}
   const key=ic+(k.rollT>0?'r':'')+(k.item==='nitro3'?k.itemN:'');if(H.cache.slot!==key){H.cache.slot=key;H.slot.innerHTML=ic?itemIcon(ic)+(k.item==='nitro3'&&k.rollT<=0?`<b>${k.itemN}</b>`:''):'';H.item.classList.toggle('on',on);H.item.classList.toggle('roll',k.rollT>0);H.item.title=ic?ITEMS[ic].name:''}}
  H.rain.style.opacity=k.wetT>0?Math.min(1,k.wetT):0;
  H.boost.style.opacity=(k.nitroT>0||k.mtT>0)?.85:0;
  {const st=k.dCharge>=2.6?3:k.dCharge>=1.6?2:k.dCharge>=.8?1:0,show=k.drifting||k.mtT>0,lbl=k.drifting?['Drift','Mini-turbo','Super turbo','Ultra turbo'][st]:k.mtT>0?['','Mini-turbo!','Super turbo!','Ultra turbo!'][k.mtStage]:'';
   H.dm.style.opacity=show?1:0;if(H.cache.dm!==lbl){H.cache.dm=lbl;H.dmt.textContent=lbl}
   const cc=['#ffffff','#4aa8ff','#ff9a2e','#c45bff'][k.drifting?st:k.mtStage];H.dmu.style.width=(k.drifting?Math.min(1,k.dCharge/2.6):k.mtT/1.7)*100+'%';H.dmu.style.background=cc;H.dmt.style.color=cc}
  const fxt=k.nitroT>0?'Nitro '+k.nitroT.toFixed(1)+' s':k.shieldT>0?'Shield '+k.shieldT.toFixed(1)+' s':'';if(H.cache.fx!==fxt){H.cache.fx=fxt;H.fxe.textContent=fxt;H.fxe.style.opacity=fxt?1:0;H.fxe.style.background=k.nitroT>0?'#7fc4ff':'#9cc8ff'}
  if(race.t<.9){H.lights.style.opacity=1;const on=clamp(Math.floor(race.t+6.2),0,5);H.li.forEach((e,i)=>e.classList.toggle('on',race.t<0&&i<on))}else H.lights.style.opacity=0;
  if(k.msgT>0){k.msgT-=dt;if(k.msgT<=0)H.msg.style.opacity=0}
  const c=H.mm;c.clearRect(0,0,300,300);c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=16;c.stroke(mmPath);c.strokeStyle='#fff';c.lineWidth=7;c.stroke(mmPath);
  c.fillStyle='#d42a1e';c.fillRect(150+(T.px[0]-b.cx)*sc-5,150+(T.pz[0]-b.cz)*sc-5,10,10);
  for(const o of karts){const x=150+(o.x-b.cx)*sc,y=150+(o.z-b.cz)*sc;c.beginPath();c.arc(x,y,o===k?11:o.human?9:7,0,7);c.fillStyle=o.color;c.fill();c.lineWidth=o===k?4:2;c.strokeStyle=o===k?'#f2c81f':'#000';c.stroke()}
  const gm=H.gm;gm.clearRect(0,0,160,160);gm.strokeStyle='rgba(255,255,255,.4)';gm.lineWidth=2;gm.beginPath();gm.arc(80,80,72,0,7);gm.stroke();gm.beginPath();gm.arc(80,80,36,0,7);gm.stroke();gm.beginPath();gm.moveTo(80,8);gm.lineTo(80,152);gm.moveTo(8,80);gm.lineTo(152,80);gm.stroke();
  const gx=80+clamp(k.gLat/2,-1,1)*72,gy=80-clamp(k.gLong/2,-1,1)*72;gm.fillStyle='#f2c81f';gm.beginPath();gm.arc(gx,gy,9,0,7);gm.fill();gm.font='800 24px "Big Shoulders Display", sans-serif';gm.fillStyle='#fff';gm.fillText(Math.hypot(k.gLat,k.gLong).toFixed(1)+' g',92,150);
 }
}
