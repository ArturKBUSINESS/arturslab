/* ================= front end: loading, screens, race flow ================= */
let gTab=0,stageMode='track',preview=null,orbit=0,trackData=null;const statCache={};
let RUN={mode:null,flow:null},hist=[],cur='main';
const QR=Object.assign({laps:3,ai:5,skill:1,items:1},S.qr||{});S.qr=QR;
let REC={};try{REC=JSON.parse(localStorage.getItem('apexkart.records')||'{}')}catch(e){}
const saveRec=()=>{try{localStorage.setItem('apexkart.records',JSON.stringify(REC))}catch(e){}};
const FLOW={gp:['class','garage','cup','rules'],quick:['class','garage','track','rules'],vs:['players','class','garage','track','rules'],tt:['class','garage','track'],garage:['garage']};
const MODE_NAME={gp:'Grand Prix',quick:'Quick race',vs:'VS multiplayer',tt:'Time trial',garage:'Garage'};
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const gMax=()=>RUN.mode==='vs'?S.players:RUN.mode==='garage'?4:1;

/* ---------- 3D stage behind the menu ---------- */
function setStage(m){if(stageMode===m&&(m!=='garage'||preview))return;stageMode=m;if(m==='garage')buildPreview();else dropPreview();caption()}
function caption(){
 const n=$('#pvName'),b=$('#pvBlurb');
 if(stageMode==='garage'){const cfg=S.garage[gTab];n.textContent=gMax()>1?`P${gTab+1}’s kart`:'Your kart';b.textContent=`${BODIES[cfg.body].name} body on ${TYRES[cfg.tyre].name.toLowerCase()} tyres with ${GEARINGS[cfg.gear].name.toLowerCase()} gearing.`;return}
 if(cur==='main'||!trackData){n.textContent='Apex Kart';b.textContent='An Artur’s Lab game, made by Artur K.';return}
 if(cur==='cup'){const c=CUPS[RUN.cup||0];n.textContent=c.name;b.textContent=c.tracks.map(i=>TRACKS[i].name).join(', ')+'.';return}
 const T=trackData[S.track];n.textContent=TRACKS[S.track].name;b.textContent=`${TRACKS[S.track].blurb} ${Math.round(T.len).toLocaleString('en')} m with ${T.corners} corners, ${TRACKS[S.track].amb} °C on track.`;
}
function dropPreview(){if(preview){scene.remove(preview.g);disposeKart(preview);preview=null}}
function buildPreview(){dropPreview();if(!TR)return;const T=TR,i=(T.N-14)%T.N;preview=makeKart(S.garage[gTab],-1,null,[7,23,44,11][gTab]);preview.g.position.set(T.px[i],T.py[i],T.pz[i]);preview.g.rotation.y=T.hd[i];preview.center=new THREE.Vector3(T.px[i],T.py[i],T.pz[i]);preview.i=i;scene.add(preview.g)}
function useTrack(i){S.track=i;if(TH===TRACKS[i])return;buildWorld(i);fly.u=0;if(stageMode==='garage')buildPreview()}
function menuFrame(dt,t){
 menuPads(dt);
 const T=TR,c=menuView.cam;
 if(stageMode==='garage'&&preview){orbit+=dt*.32;const p=preview.center,a=orbit+T.hd[preview.i];c.position.set(p.x+Math.sin(a)*3.2,p.y+1.15,p.z+Math.cos(a)*3.2);c.lookAt(p.x,p.y+.42,p.z);
  updateArms({parts:preview,g:preview.g});aimSun(p.x,p.y,p.z);
  renderView(menuView,{blur:0,spd:0,yaw:0,dist:S.lens?.12:0,temp:0,ab:0,vig:.7});return}
 fly.u=(fly.u+dt*20/T.ds)%T.N;const i=Math.floor(fly.u),j=(i+30)%T.N,o=-T.outside*T.W*.25;
 const tx=T.px[i]+T.rx[i]*o,tz=T.pz[i]+T.rz[i]*o;c.position.lerp(new THREE.Vector3(tx,T.py[i]+T.bk[i]*o+2.2,tz),1-Math.exp(-3*dt));c.lookAt(T.px[j],T.py[j]+1,T.pz[j]);
 aimSun(T.px[(i+12)%T.N],T.py[i],T.pz[(i+12)%T.N]);itemsVisual(t,dt);
 renderView(menuView,{blur:S.blur?.6:0,spd:.7,yaw:0,dist:S.lens?.3:0,temp:S.blur?.15:0,ab:S.lens?.012:0,vig:.9});
}

/* ---------- garage ---------- */
function garageStats(){
 if(statCache[S.cls])return statCache[S.cls];
 const all=[];for(let b=0;b<4;b++)for(let t=0;t<4;t++)for(let g=0;g<3;g++){const cfg={body:b,tyre:t,gear:g},r=sim1D(cfg),B=BODIES[b],Ty=TYRES[t],m=CLASSES[S.cls].m+B.dm;all.push({key:b+'-'+t+'-'+g,acc:r.t50,spd:r.v250,hand:B.lat*Math.sqrt(B.resp),grip:Ty.mu,off:Ty.off*(Ty.wet/.7),life:1/(Ty.wear+.004),tough:B.tough*m/CLASSES[S.cls].m})}
 const rng=f=>{const v=all.map(f);return[Math.min(...v),Math.max(...v)]};
 return statCache[S.cls]={all,r:{acc:rng(a=>a.acc),spd:rng(a=>a.spd),hand:rng(a=>a.hand),grip:rng(a=>a.grip),off:rng(a=>a.off),life:rng(a=>a.life),tough:rng(a=>a.tough)}};
}
function bar(v,[lo,hi],inv){let f=hi>lo?(v-lo)/(hi-lo):.5;if(inv)f=1-f;const n=Math.round(1+f*4);return '<i>'+[0,1,2,3,4].map(i=>`<u class="${i<n?'f':''}"></u>`).join('')+'</i>'}
function keepFocus(fn){const a=document.activeElement,p=a&&a.parentElement,id=p&&p.id,idx=p?[...p.children].indexOf(a):-1;fn();if(id&&idx>=0){const q=document.getElementById(id);if(q&&q.children[idx])q.children[idx].focus()}}
function garageUI(){
 gTab=Math.min(gTab,gMax()-1);const cfg=S.garage[gTab];
 const tabs=$('#gTabs');tabs.innerHTML='';for(let i=0;i<gMax();i++){const b=document.createElement('button');b.textContent='P'+(i+1);b.setAttribute('aria-pressed',i===gTab);b.onclick=()=>{keepFocus(()=>{gTab=i;garageUI()});buildPreview()};tabs.appendChild(b)}
 tabs.style.display=gMax()>1?'':'none';
 const pick=(key,i)=>{cfg[key]=i;save();keepFocus(garageUI);buildPreview()};
 const sw=(id,key)=>{const el=$(id);el.innerHTML='';PALETTE.forEach((c,i)=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',(key==='livery'?'Kart colour ':'Suit colour ')+(i+1));b.setAttribute('aria-pressed',cfg[key]===i);b.onclick=()=>pick(key,i);el.appendChild(b)})};
 sw('#gLiv','livery');sw('#gSuit','suit');
 const sg=(id,list,key)=>{const el=$(id);el.innerHTML='';list.forEach((o,i)=>{const b=document.createElement('button');b.textContent=typeof o==='string'?o:o.name;b.setAttribute('aria-pressed',cfg[key]===i);b.onclick=()=>pick(key,i);el.appendChild(b)})};
 sg('#gHelm',HELMETS,'helmet');sg('#gBody',BODIES,'body');sg('#gTyre',TYRES,'tyre');sg('#gGear',GEARINGS,'gear');
 $('#gNote').textContent=`${BODIES[cfg.body].name}: ${BODIES[cfg.body].desc} ${TYRES[cfg.tyre].name} tyres: ${TYRES[cfg.tyre].desc} ${GEARINGS[cfg.gear].name} gearing: ${GEARINGS[cfg.gear].desc}`;
 const st=garageStats(),me=st.all.find(a=>a.key===cfg.body+'-'+cfg.tyre+'-'+cfg.gear),R=st.r;
 $('#gStats').innerHTML=`<div><b>Acceleration</b>${bar(me.acc,R.acc,1)}<span>0–50 in ${me.acc.toFixed(2)} s</span></div>
 <div><b>Speed</b>${bar(me.spd,R.spd)}<span>${me.spd.toFixed(0)} km/h at 250 m</span></div>
 <div><b>Handling</b>${bar(me.hand,R.hand)}<span>${Math.round(me.hand*100)}%</span></div>
 <div><b>Grip</b>${bar(me.grip,R.grip)}<span>μ ${(CLASSES[S.cls].mu*me.grip).toFixed(2)}</span></div>
 <div><b>Off-road</b>${bar(me.off,R.off)}<span>grass, rain, oil</span></div>
 <div><b>Tyre life</b>${bar(me.life,R.life)}<span>${(TYRES[cfg.tyre].wear*100).toFixed(1)}% per km</span></div>
 <div><b>Toughness</b>${bar(me.tough,R.tough)}<span>${CLASSES[S.cls].m+BODIES[cfg.body].dm} kg</span></div>
 <p>Acceleration and speed come from running this setup down a straight in the ${CLASSES[S.cls].name} class. In time trials every body, tyre and gearing choice averages within 1% of the others, so pick what suits how you drive.</p>`;
 caption();
}

/* ---------- screens ---------- */
function seg(id,opts,get,set){const el=$(id);el.innerHTML='';opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o;b.setAttribute('aria-pressed',get()===i);b.onclick=()=>{set(i);save();[...el.children].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));refresh()};el.appendChild(b)})}
function drawMap(cv,i,sel){const T=trackData[i],g=cv.getContext('2d'),W=cv.width,H=cv.height,sc=Math.min((W-30)/(T.bb.x1-T.bb.x0),(H-30)/(T.bb.z1-T.bb.z0));g.clearRect(0,0,W,H);g.lineJoin='round';g.beginPath();for(let j=0;j<=T.N;j+=3){const q=j%T.N,x=W/2+(T.px[q]-T.bb.cx)*sc,y=H/2+(T.pz[q]-T.bb.cz)*sc;j?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.strokeStyle=sel?'#f2c81f':'#000';g.lineWidth=7;g.stroke();const sx=W/2+(T.px[0]-T.bb.cx)*sc,sy=H/2+(T.pz[0]-T.bb.cz)*sc;g.save();g.translate(sx,sy);g.rotate(Math.atan2(T.tz[0],T.tx[0])+Math.PI/2);g.fillStyle='#d42a1e';g.fillRect(-11,-4,22,8);g.restore()}
const recKey=(c,t)=>c+'-'+t;
function show(id,push=true){
 if(push&&cur!==id)hist.push(cur);cur=id;
 document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id==='s-'+id));
 $('#uiBack').hidden=id==='main';
 const f=RUN.flow,step=f?f.indexOf(id):-1;$('#uiCrumb').textContent=id==='main'?'':step>=0&&f.length>1?`${MODE_NAME[RUN.mode]}, step ${step+1} of ${f.length}`:step>=0?MODE_NAME[RUN.mode]:'';
 prepare(id);setStage(id==='garage'?'garage':'track');caption();
 requestAnimationFrame(focusFirst);
}
function back(){if(cur==='main')return;const p=hist.pop()||'main';if(p==='main'){RUN={mode:null,flow:null};hist=[]}show(p,false)}
function startMode(m){RUN={mode:m,flow:FLOW[m]};if(m!=='vs')S.players=1;else S.players=Math.max(2,S.players);hist=['main'];show(RUN.flow[0],false)}
function nextStep(){const f=RUN.flow;if(!f){back();return}const i=f.indexOf(cur);if(i<f.length-1)show(f[i+1]);else if(RUN.mode==='garage'){RUN={mode:null,flow:null};hist=[];show('main',false)}else launch()}
function prepare(id){
 const nx=document.querySelector('#s-'+id+' [data-next]');
 if(nx){const f=RUN.flow||[],last=f.indexOf(id)===f.length-1;nx.textContent=!last?'Next':RUN.mode==='garage'?'Done':RUN.mode==='tt'?'Start time trial':RUN.mode==='gp'?'Start the cup':'Start race'}
 if(id==='players'){const pl=$('#sPlayers');pl.innerHTML='';for(let i=2;i<=4;i++){const b=document.createElement('button');b.textContent=i;b.setAttribute('aria-label',i+' drivers');b.setAttribute('aria-pressed',S.players===i);b.onclick=()=>{S.players=i;save();[...pl.children].forEach((c,j)=>c.setAttribute('aria-pressed',j===i-2));refresh()};pl.appendChild(b)}
  seg('#sSplit2',['Side by side','Top and bottom'],()=>S.split2,i=>{S.split2=i})}
 if(id==='class'){const cl=$('#sClass');cl.innerHTML='';CLASSES.forEach((C,i)=>{const b=document.createElement('button');b.setAttribute('aria-pressed',S.cls===i);b.innerHTML=`<b>${C.name}</b><em>${Math.round(C.top)} km/h</em><span>${C.hp} hp, ${C.m} kg, ${C.brakes.toLowerCase()} brakes. ${['Gentle and forgiving: the place to start.','Quick and twitchy: a proper race kart.','Six gears and brutal pace: for experts.'][i]}</span>`;b.onclick=()=>{S.cls=i;save();[...cl.children].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));refresh()};cl.appendChild(b)})}
 if(id==='garage')garageUI();
 if(id==='cup'){RUN.cup=RUN.cup||0;const el=$('#sCups');el.innerHTML='';CUPS.forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-pressed',RUN.cup===i);const best=REC['cup-'+S.cls+'-'+i];b.innerHTML=`<b>${c.name}</b><span>${c.tracks.map(t=>TRACKS[t].name).join(', ')}${best?`. Best finish: ${ord(best)}`:''}</span><div class="tr3">${c.tracks.map(()=>'<canvas width="200" height="120"></canvas>').join('')}</div>`;
  b.onclick=()=>{RUN.cup=i;[...el.children].forEach((x,j)=>{x.setAttribute('aria-pressed',j===i);[...x.querySelectorAll('canvas')].forEach((cv,q)=>drawMap(cv,CUPS[j].tracks[q],j===i))});useTrack(CUPS[i].tracks[0]);caption()};el.appendChild(b);[...b.querySelectorAll('canvas')].forEach((cv,j)=>drawMap(cv,c.tracks[j],RUN.cup===i))});useTrack(CUPS[RUN.cup].tracks[0])}
 if(id==='track'){const tr=$('#sTracks');tr.innerHTML='';TRACKS.forEach((d,i)=>{const b=document.createElement('button');b.setAttribute('aria-pressed',S.track===i);const c=document.createElement('canvas');c.width=240;c.height=140;b.appendChild(c);const n=document.createElement('b');n.textContent=d.name;const s=document.createElement('span');const r=REC[recKey(S.cls,i)];s.textContent=RUN.mode==='tt'?(r?'Record '+fmt(r):'No record yet'):Math.round(trackData[i].len).toLocaleString('en')+' m, '+trackData[i].corners+' corners';b.append(n,s);
  b.onclick=()=>{[...tr.children].forEach((x,j)=>{x.setAttribute('aria-pressed',j===i);drawMap(x.querySelector('canvas'),j,j===i)});useTrack(i);caption()};tr.appendChild(b);drawMap(c,i,S.track===i)})}
 if(id==='rules'){const gp=RUN.mode==='gp';$('#lapBox').style.visibility=gp?'hidden':'visible';
  seg('#sSkill',['Club','National','Works'],()=>QR.skill,i=>{QR.skill=i});seg('#sItems',['Off','On'],()=>QR.items,i=>{QR.items=i});refresh()}
 if(id==='settings')buildSettings();
 if(id==='howto')buildHowto();
}
function refresh(){
 const C=CLASSES[S.cls];
 if(cur==='class')$('#classNote').textContent=`${C.engine}. ${C.peakKW.toFixed(1)} kW peak. ${C.rearOnly?'Brakes on the rear axle only, so you can lock the rears.':'Brakes on all four wheels.'}`;
 if(cur==='players'){$('#plNote').textContent=S.players===2?`P1 on WASD and P2 on the arrow keys, ${S.split2?'split top and bottom':'side by side'}. Gamepads work too.`:`${['P1 on WASD','P2 on the arrow keys','P3 on IJKL','P4 on the numpad'].slice(0,S.players).join(', ')}, in four quarters${S.players===3?' with a live race map in the last one':''}. Gamepads are best: most keyboards drop keys when four people press at once.`;$('#split2').style.display=S.players===2?'':'none'}
 if(cur==='rules'){const gp=RUN.mode==='gp',max=8-S.players;QR.ai=clamp(QR.ai,0,max);$('#aiV').textContent=QR.ai;$('#lapV').textContent=gp?3:QR.laps;
  $('#rulesNote').textContent=gp?`Three races of three laps. Points for each place: ${POINTS.join(', ')}. Most points takes the cup.`:''}
 if(cur==='settings'){$('#qualNote').textContent=`${['Low runs smoothly on school Chromebooks: no shadows, lower resolution, fewer trees.','Medium: soft shadows and more scenery.','High: sharpest image, anti-aliasing and full scenery for gaming laptops and desktops.'][S.quality]} The game also lowers the resolution by itself if the frame rate drops.`}
 caption();
}
function applyQuality(){setPR();renderer.shadowMap.enabled=Q().shadow>0;const t=S.track;TH=null;buildWorld(t);sizeView(menuView,{x:0,y:0,w:innerWidth,h:innerHeight});if(stageMode==='garage')buildPreview()}
function buildSettings(){
 seg('#sQual',QUALITY.map(q=>q.name),()=>S.quality,i=>{S.quality=i;applyQuality()});
 seg('#sBlur',['Off','Action cam','Heavy'],()=>S.blur,i=>{S.blur=i});
 seg('#sLens',['Flat','Wide'],()=>S.lens,i=>{S.lens=i});
 seg('#sShake',['Stabilised','Natural'],()=>S.shake,i=>{S.shake=i});
 seg('#sFps',['Hidden','Shown'],()=>S.fps,i=>{S.fps=i;fpsEl.style.display=i?'':'none'});
 seg('#sDrift',['Off','On'],()=>S.drift,i=>{S.drift=i});
 seg('#sAids',['Off','On'],()=>S.aids,i=>{S.aids=i});
 seg('#sGear',['Automatic','Manual'],()=>S.gearbox,i=>{S.gearbox=i});
 seg('#sSplit2b',['Side by side','Top and bottom'],()=>S.split2,i=>{S.split2=i});
 const v=$('#sVol');v.value=S.vol;v.oninput=()=>{S.vol=+v.value;if(AU.out&&!AU.muted)AU.out.gain.value=.7*S.vol;save()};
 const r=$('#sReset');r.innerHTML='';const b=document.createElement('button');b.textContent='Clear lap records and cup results';b.onclick=()=>{REC={};saveRec();b.textContent='Cleared'};r.appendChild(b);
 refresh();
}
function buildHowto(){
 $('#itemList').innerHTML=Object.keys(ITEMS).map(id=>`<div>${itemIcon(id)}<p style="margin:0"><b>${ITEMS[id].name}</b><span>${ITEMS[id].tip}.</span></p></div>`).join('');
 const C=CLASSES[S.cls],E=C.eng;
 $('#eq').innerHTML=`<p>Every kart, yours and the rivals’, runs the same simulation. The drivetrain is solved 960 times a second. These are the ${C.name} numbers.</p>
 <p><b>Engine.</b> Torque comes from a measured-style curve, peaking at ${Math.max(...E.tq.map(p=>p[1])).toFixed(1)} Nm. ${E.gov?'A governor holds it at '+E.limit+' rpm.':'The limiter cuts at '+E.limit.toLocaleString('en')+' rpm.'}</p>
 <p><b>Clutch.</b> It is centrifugal: it bites from ${E.c0.toLocaleString('en')} rpm and holds fully by ${E.c1.toLocaleString('en')}. Rev on the grid and it grabs at the green.${E.cvt?' Behind it a torque converter runs from '+E.cvt[0]+':1 down to '+E.G[0]+':1.':''}</p>
 <p><b>Tyre.</b> <code>F<sub>x</sub> = μ·F<sub>z</sub>·sin(1.65·atan(13·κ))</code>. Grip peaks at about 11% slip. Spin the rear and you lose drive and side grip. Lock it and you stop at about two thirds of the best rate.</p>
 <p><b>Weight transfer.</b> <code>F<sub>z,rear</sub> = 0.58·m·g + m·a·h/L</code>. Power pushes weight onto the driven axle and braking takes it away.</p>
 <p><b>Slipstream.</b> A kart 1.5 m behind another cuts its drag by 16%, which is the tow you need to pass.</p>
 <p><b>Banking.</b> Banked corners add up to ${Math.round(Math.max(...TRACKS.map(t=>t.bank)))}° of tilt, which lets you carry more speed through them.</p>
 <p><b>Tyres.</b> They warm toward 55 to 75 °C for full grip and wear as you race. Watch the number on your wheel.</p>`;
}
function focusables(){const sc=state==='results'?'#results':state==='paused'?'#pause':`#s-${cur}`,ex=sc[1]==='s'?', #uiBack':'';return [...document.querySelectorAll(`${sc} button, ${sc} input, ${sc} summary${ex}`)].filter(e=>!e.hidden&&e.offsetParent!==null)}
function focusFirst(){if(state!=='menu')return;const els=focusables(),p=els.find(e=>e.getAttribute('aria-pressed')==='true'&&!e.closest('.seg'))||els.find(e=>e!==$('#uiBack'));if(p)p.focus({preventScroll:false})}
function navMove(dx,dy){
 const els=focusables();if(!els.length)return;const a=document.activeElement;if(!els.includes(a)){focusFirst();return}
 const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bd=1e9;
 for(const e of els){if(e===a)continue;const q=e.getBoundingClientRect(),ex=q.left+q.width/2,ey=q.top+q.height/2,ddx=ex-cx,ddy=ey-cy;
  if(dx&&(Math.sign(ddx)!==dx||Math.abs(ddx)<6))continue;if(dy&&(Math.sign(ddy)!==dy||Math.abs(ddy)<6))continue;
  const d=dx?Math.abs(ddx)+Math.abs(ddy)*3:Math.abs(ddy)+Math.abs(ddx)*.6;if(d<bd){bd=d;best=e}}
 if(best){best.focus();best.scrollIntoView({block:'nearest'})}
}
addEventListener('keydown',e=>{
 if(state==='boot'){if(bootReady)enterGame();return}
 if(state!=='menu'&&state!=='results'&&state!=='paused')return;
 const a=document.activeElement,range=a&&a.type==='range';
 const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 if(dirs[e.code]&&!(range&&dirs[e.code][0])){e.preventDefault();navMove(...dirs[e.code])}
 else if(state==='menu'&&(e.code==='Escape'||(e.code==='Backspace'&&!range))){e.preventDefault();back()}
});
let mpPrev=[],mpRep=0;
function menuPads(dt){
 mpRep-=dt;pads.forEach((p,i)=>{const ax=p.axes[0]||0,ay=p.axes[1]||0,b=[12,13,14,15,0,1,9].map(q=>bv(p,q)>.5),pr=mpPrev[i]||[];
  let dx=b[3]||ax>.6?1:b[2]||ax<-.6?-1:0,dy=b[1]||ay>.6?1:b[0]||ay<-.6?-1:0;
  if((dx||dy)&&mpRep<=0){navMove(dy?0:dx,dy);mpRep=.18}
  if(b[4]&&!pr[4]&&document.activeElement)document.activeElement.click();
  if(b[5]&&!pr[5]&&state==='menu')back();
  if(b[6]&&!pr[6]&&state==='menu'){const n=document.querySelector(`#s-${cur} [data-next]`);if(n)n.click()}
  mpPrev[i]=b});
}

/* ---------- starting a race and what happens after it ---------- */
function applyRun(){
 S.players=RUN.mode==='vs'?S.players:1;S.skill=QR.skill;
 if(RUN.mode==='tt'){S.ai=0;S.items=0;S.laps=3}
 else{S.ai=clamp(QR.ai,0,8-S.players);S.items=QR.items;S.laps=RUN.mode==='gp'?3:QR.laps}
}
function launch(){
 if(RUN.mode==='gp'){RUN.race=0;RUN.points={};useTrack(CUPS[RUN.cup].tracks[0])}
 applyRun();$('#ui').classList.remove('on');startRace();
}
function onRaceEnd(order,humans){
 const gp=RUN.mode==='gp',tt=RUN.mode==='tt';
 $('#rPtsH').style.display=gp?'':'none';
 if(gp)order.forEach(k=>{RUN.points[k.name]=(RUN.points[k.name]||0)+(POINTS[k.place-1]||0)});
 const me=new Set(humans);
 $('#rBody').innerHTML=order.map(k=>`<tr class="${me.has(k)?'me':''}"><td>${k.place}</td><td><i style="background:${k.color}"></i>${k.name}</td><td>${k.finished?fmt(k.finishT):'Still running'}</td><td>${fmt(k.best)}</td>${gp?`<td>+${POINTS[k.place-1]||0}</td>`:''}</tr>`).join('');
 $('#rGP').style.display=gp?'':'none';$('#rSub').textContent='';
 const again=$('#rAgain');
 if(gp){const cup=CUPS[RUN.cup],last=RUN.race>=cup.tracks.length-1,st=Object.entries(RUN.points).sort((a,b)=>b[1]-a[1]);
  $('#rGPh').textContent=last?`${cup.name} final standings`:`${cup.name} after race ${RUN.race+1} of ${cup.tracks.length}`;
  $('#rStand').innerHTML=st.map(([n,p],i)=>`<tr class="${humans.some(h=>h.name===n)?'me':''}"><td>${i+1}</td><td>${n}</td><td>${p}</td></tr>`).join('');
  if(last){const pos=st.findIndex(([n])=>humans.some(h=>h.name===n))+1,k='cup-'+S.cls+'-'+RUN.cup;if(!REC[k]||pos<REC[k]){REC[k]=pos;saveRec()}
   $('#rTitle').innerHTML=(pos<=3?trophy(pos):'')+(pos===1?`You won the ${cup.name}`:`${ord(pos)} in the ${cup.name}`);$('#rSub').textContent=pos<=3?'A trophy for the shelf.':'Points decide it. Have another go.';
   again.textContent='Race the cup again';again.onclick=()=>{$('#results').style.display='none';launch()}}
  else{$('#rSub').textContent=`Next: ${TRACKS[cup.tracks[RUN.race+1]].name}`;again.textContent='Next race';again.onclick=()=>{$('#results').style.display='none';RUN.race++;useTrack(cup.tracks[RUN.race]);applyRun();startRace()}}}
 else if(tt){const k=humans[0],key=recKey(S.cls,S.track),old=REC[key];
  if(k.best&&(!old||k.best<old)){REC[key]=k.best;saveRec();$('#rTitle').textContent='New record';$('#rSub').textContent=`${fmt(k.best)} on ${TRACKS[S.track].name}${old?`, ${(old-k.best).toFixed(3)} s quicker than before`:''}.`}
  else{$('#rTitle').textContent='Time trial';$('#rSub').textContent=old?`Best lap ${fmt(k.best)}. Record to beat: ${fmt(old)}.`:'Finish a flying lap to set a record.'}
  again.textContent='Try again';again.onclick=()=>{$('#results').style.display='none';startRace()}}
 else{again.textContent='Race again';again.onclick=()=>{$('#results').style.display='none';startRace()}}
 $('#rMenu').onclick=toMenu;
}
function trophy(p){const c=['#f2c81f','#c9d1d6','#cd7f4a'][p-1];return `<svg class="trophy" viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="${c}" stroke="#000" stroke-width="3"/><path d="M18 12H8c0 10 5 14 11 14M46 12h10c0 10-5 14-11 14" fill="none" stroke="#000" stroke-width="3"/><path d="M28 36h8v10h-8z" fill="${c}" stroke="#000" stroke-width="3"/><rect x="18" y="46" width="28" height="8" rx="2" fill="${c}" stroke="#000" stroke-width="3"/><text x="32" y="26" font-family="Big Shoulders Display, sans-serif" font-weight="900" font-size="14" text-anchor="middle">${p}</text></svg>`}

/* ---------- loading screen ---------- */
let bootReady=false;const fpsEl=document.createElement('div');fpsEl.className='fps';fpsEl.style.display=S.fps?'':'none';document.body.appendChild(fpsEl);
const tick=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
async function boot(){
 state='boot';
 const steps=[
  ['Loading fonts',async()=>{try{await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))])}catch(e){}}],
  ['Surveying six circuits',()=>{trackData=TRACKS.map(buildTrackData)}],
  ['Building '+TRACKS[clamp(S.track|0,0,TRACKS.length-1)].name,()=>{S.track=clamp(S.track|0,0,TRACKS.length-1);buildWorld(S.track)}],
  ['Assembling karts and drivers',()=>{if(!CG)CG=buildCockpitGeos();driverGeos();const k=makeKart(S.garage[0],-1,null,7);disposeKart(k)}],
  ['Warming up the engines',()=>{sizeView(menuView,{x:0,y:0,w:innerWidth,h:innerHeight});const T=TR;menuView.cam.position.set(T.px[0],T.py[0]+2.2,T.pz[0]);menuView.cam.lookAt(T.px[30],T.py[30]+1,T.pz[30]);try{renderer.compile(scene,menuView.cam)}catch(e){}}],
  ['Painting the menus',()=>{wire()}]];
 for(let i=0;i<steps.length;i++){$('#bootMsg').textContent=steps[i][0];await tick();await steps[i][1]();const p=Math.round((i+1)/steps.length*100);$('#bootBar').style.width=p+'%';document.querySelector('#boot .bar').setAttribute('aria-valuenow',p)}
 $('#bootMsg').textContent='Ready. Best with a keyboard or gamepad.';const go=$('#bootGo');go.hidden=false;go.focus();bootReady=true;state='boot';
 go.onclick=enterGame;$('#boot').addEventListener('pointerdown',()=>{if(bootReady)enterGame()});
 (function padWait(){if(!bootReady)return;try{const l=navigator.getGamepads?navigator.getGamepads():[];for(const p of l)if(p&&p.buttons.some(b=>b.pressed)){enterGame();return}}catch(e){}requestAnimationFrame(padWait)})();
}
function enterGame(){if(!bootReady)return;bootReady=false;audioInit();if(AU.out)AU.out.gain.value=.7*S.vol;$('#boot').classList.add('out');setTimeout(()=>$('#boot').style.display='none',480);state='menu';$('#ui').classList.add('on');hist=[];show('main',false);beep(660,.06)}
function wire(){
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const g=b.dataset.go;if(FLOW[g])startMode(g);else{RUN={mode:null,flow:null};show(g)}});
 document.querySelectorAll('[data-next]').forEach(b=>b.onclick=nextStep);
 $('#uiBack').onclick=back;
 $('#lapM').onclick=()=>{QR.laps=clamp(QR.laps-1,1,10);save();refresh()};$('#lapP').onclick=()=>{QR.laps=clamp(QR.laps+1,1,10);save();refresh()};
 $('#aiM').onclick=()=>{QR.ai=clamp(QR.ai-1,0,7);save();refresh()};$('#aiP').onclick=()=>{QR.ai=clamp(QR.ai+1,0,8-S.players);save();refresh()};
 $('#pRes').onclick=togglePause;$('#pRst').onclick=()=>{if(AU.ctx)AU.ctx.resume();$('#pause').style.display='none';startRace()};$('#pMenu').onclick=()=>{if(AU.ctx)AU.ctx.resume();toMenu()};
 $('#rMenu').onclick=toMenu;
}
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight,false);if(state==='menu'||state==='boot')sizeView(menuView,{x:0,y:0,w:innerWidth,h:innerHeight});else{const r=layoutRects(S.players);views.forEach(v=>{sizeView(v,v.map?r[3]:r[v.kart.pi]);if(v.kart)v.kart.fov=0});buildHud()}});
// offline play once loaded on the real site (needs HTTPS; ignored elsewhere)
if('serviceWorker' in navigator&&location.protocol==='https:'&&!/claude\.ai|claudeusercontent/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});

S.cls=clamp(S.cls|0,0,2);if(location.protocol==='file:'||/claude\.ai|claudeusercontent/.test(location.hostname)){const o=$('#offlineLink');if(o)o.hidden=true}
window.__apex={get TR(){return TR},THREE,INK,spawn:(kind,k)=>spawnHazard(kind,k,0),orb:k=>spawnPuck(k),showResults,scene,renderer,get world(){return world},get state(){return state},get karts(){return karts},get race(){return race},startRace,simStep,S,CLASSES,physics,makeKart,show,startMode,launch,get RUN(){return RUN},QR,enterGame};
if(!window.__noGL){boot();requestAnimationFrame(frame)}
