/* ================= input ================= */
const keys={},edge={};let pads=[];
addEventListener('keydown',e=>{if(!keys[e.code])edge[e.code]=true;keys[e.code]=true;if(state==='race'&&/Arrow|Space|Numpad|Shift|Control|Enter|Slash|Period|Semicolon|Tab/.test(e.code))e.preventDefault();if(e.code==='Escape')togglePause();if(e.code==='KeyM'&&state!=='menu'){AU.muted=!AU.muted;if(AU.out)AU.out.gain.value=AU.muted?0:.7*S.vol}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
const bv=(p,i)=>p&&p.buttons[i]?(typeof p.buttons[i]==='object'?p.buttons[i].value:p.buttons[i]):0;
let padPrev=[];
function pollPads(){try{const l=navigator.getGamepads?navigator.getGamepads():[];pads=[];let j=0;for(const p of l)if(p&&p.connected)pads[j++]=p}catch(e){pads=[]}
 pads.forEach((p,i)=>{const now=[9,13,12,2,3,4,5].map(b=>bv(p,b)>.5),pr=padPrev[i]||[];if(now[0]&&!pr[0]&&state!=='menu')togglePause();const k=karts.find(q=>q.human&&q.pi===i);if(k&&state==='race'){if(now[1]&&!pr[1])k.shiftReq=-1;if(now[2]&&!pr[2])k.shiftReq=1;if((now[3]&&!pr[3])||(now[4]&&!pr[4])||(now[5]&&!pr[5]))if(race.t>0&&!k.finished)useItem(k);if(now[6]&&!pr[6])k.drEdge=true;k.padDr=now[6]}padPrev[i]=now});
 for(const k of karts)if(k.human&&state==='race'){const m=KEYS[k.pi];if(edge[m.su])k.shiftReq=1;if(edge[m.sd])k.shiftReq=-1;if(edge[m.it]&&race.t>0&&!k.finished)useItem(k);if(edge[m.dr])k.drEdge=true}
 for(const c in edge)delete edge[c]}
function readInput(k,dt){
 const m=KEYS[k.pi],p=pads[k.pi];let st=(keys[m.r]?1:0)-(keys[m.l]?1:0),an=false;
 // keyboard pedals are ramped like a foot: throttle in ~0.12 s, brake pressure builds to 78% (close to the lock-up point)
 const kt=keys[m.u]?1:0,kb=keys[m.d]?1:0;
 k.kThr=clamp(k.kThr+(kt?8:-14)*dt,0,1);k.kBrk=clamp(k.kBrk+(kb?4.5:-12)*dt,0,.78);
 let th=k.kThr,br=k.kBrk;
 if(p){const ax=p.axes[0]||0;if(Math.abs(ax)>.1){st=Math.sign(ax)*Math.pow((Math.abs(ax)-.1)/.9,1.35);an=true}if(bv(p,14)>.5)st=-1;if(bv(p,15)>.5)st=1;th=Math.max(th,bv(p,7),bv(p,0)*.999);br=Math.max(br,bv(p,6),bv(p,1)*.78)}
 if(an)k.steer=lerp(k.steer,st,1-Math.exp(-18*dt));else{const back=Math.abs(st)<Math.abs(k.steer)||st*k.steer<0,rate=(back?6.5:2.9+Math.max(0,1-Math.abs(k.vL)/25)*1.5)*k.resp;k.steer+=clamp(st-k.steer,-rate*dt,rate*dt)}
 k.thr=th;k.brk=br;k.drIn=!!keys[m.dr]||!!k.padDr;
}

/* ================= state ================= */
let state='menu',karts=[],views=[],race={t:0},hudEls=[];
const menuView={cam:new THREE.PerspectiveCamera(60,1,.1,3000)};menuView.cam.layers.enableAll();
let fly={u:0};
function locate(k,full){
 const T=TR,N=T.N;let best=1e18,bi=k.idx|0;
 const sc=i=>{const dx=k.x-T.px[i],dz=k.z-T.pz[i],d=dx*dx+dz*dz;if(d<best){best=d;bi=i}};
 if(full)for(let i=0;i<N;i++)sc(i);else for(let o=-28;o<=28;o++)sc((k.idx+o+N)%N);
 k.idx=bi;const dx=k.x-T.px[bi],dz=k.z-T.pz[bi];k.d=dx*T.rx[bi]+dz*T.rz[bi];const a=dx*T.tx[bi]+dz*T.tz[bi];k.frac=a/T.ds;
 const j=(bi+(a>=0?1:-1)+N)%N;k.bank=T.bk[bi];k.y=lerp(T.py[bi],T.py[j],Math.min(1,Math.abs(a)/T.ds))+T.bk[bi]*clamp(k.d,-T.W/2-T.run,T.W/2+T.run);
}
function startRace(){
 audioInit();dropPreview();stageMode='track';setPR();perf.max=PR;
 if(!TR||TH!==TRACKS[S.track])buildWorld(S.track);
 endKarts();
 const n=S.players,total=Math.min(8,n+S.ai),C=CLASSES[S.cls],E=C.eng,skills=[.86,.93,.985][S.skill];
 const slots=new Array(total).fill(-1);for(let i=0;i<n;i++){let q=Math.max(0,total-1-i*2);while(slots[q]!==-1)q=(q+1)%total;slots[q]=i}
 let ai=0;const bins=Math.ceil(TR.len/5)+2;clearItems();
 const humanLiv=new Set(S.garage.slice(0,n).map(c=>c.livery));const freeLiv=PALETTE.map((_,i)=>i).filter(i=>!humanLiv.has(i));
 for(let g=0;g<total;g++){
  const pi=slots[g],human=pi>=0,name=human?'P'+(pi+1):AINAMES[ai%8];
  const cfg=human?S.garage[pi]:{livery:freeLiv[ai%freeLiv.length],suit:Math.floor(rnd()*PALETTE.length),helmet:Math.floor(rnd()*4),body:Math.floor(rnd()*4),tyre:[0,0,1,2][Math.floor(rnd()*4)],gear:0};
  const num=[7,23,44,11,5,88,31,16][(g+S.track)%8];
  const parts=makeKart(cfg,human?pi:-1,human&&n>1?name:null,num);scene.add(parts.g);
  const gs=gridSlot(g),T=TR,i=gs.i;
  const k=Object.assign(physState(cfg),{g:parts.g,parts,name,color:PALETTE[cfg.livery],num,human,pi:human?pi:-1,x:T.px[i]+T.rx[i]*gs.d,z:T.pz[i]+T.rz[i]*gs.d,y:T.py[i],h:T.hd[i],vx:0,vz:0,vL:0,idx:i,d:gs.d,frac:0,
   steer:0,kThr:0,kBrk:0,tT:TH.amb+8,rpmD:E.idle,push:0,lap:0,maxLap:0,lapStart:0,best:null,last:null,place:g+1,prevPlace:g+1,draft:0,gLong:0,gLat:0,slipLat:0,delta:null,yaw:0,surf:0,hit:0,spinF:0,spinR:0,
   skill:human?1:clamp(skills+(rnd()-.5)*.07,.8,1),aiOff:gs.d,wob:0,stuck:0,rev:0,msgT:0,fov:0,pitch:.23,t50:null,t100:null,vmax:0,spinT:0,lastMark:null,finOrd:0,finishT:null,
   item:null,itemN:0,rollT:0,pending:null,itemHold:0,itemCd:0,nitroT:0,shieldT:0,wetT:0,oilT:0,spinOutT:0,spinDir:1,
   sy:0,sv:0,hy:0,hv:0,hp:0,hpv:0,hr:0,hrv:0,bumpAcc:0,hitDone:0,look:0,
   tcur:new Float32Array(bins).fill(NaN),vcur:new Float32Array(bins).fill(NaN),tbest:null,vbest:null});
  k.human=human;
  if(!human)ai++;
  locate(k,true);karts.push(k);
 }
 const rects=layoutRects(n);views=[];
 karts.filter(k=>k.human).sort((a,b)=>a.pi-b.pi).forEach(k=>{const cam=new THREE.PerspectiveCamera(80,1,.03,2600);cam.rotation.order='YXZ';cam.layers.set(0);for(let j=0;j<4;j++)if(j!==k.pi)cam.layers.enable(1+j);k.g.add(cam);k.cam=cam;const v={cam,kart:k};sizeView(v,rects[k.pi]);views.push(v);k.view=v});
 if(n===3){const cam=new THREE.OrthographicCamera(-1,1,1,-1,1,1000);cam.layers.enableAll();const v={cam,map:true};sizeView(v,rects[3]);views.push(v)}
 buildHud();
 AU.eng.forEach(engineKill);AU.eng=karts.filter(k=>k.human).sort((a,b)=>a.pi-b.pi).map(()=>engineNew(.16/Math.sqrt(n)));
 race={t:-5.2,fin:0,lightsOn:0,doneT:null,started:false};
 state='race';$('#ui').classList.remove('on');$('#hud').style.display='block';$('#results').style.display='none';$('#pause').style.display='none';
}
function endKarts(){karts.forEach(k=>{scene.remove(k.g);disposeKart(k.parts)});clearItems();karts=[];views.forEach(v=>['rtS','rtA','rtB'].forEach(q=>v[q]&&v[q].dispose()));views=[];AU.eng.forEach(engineKill);AU.eng=[];if(world.skid){const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<1600;i++)world.skid.m.setMatrixAt(i,z);world.skid.m.instanceMatrix.needsUpdate=true}}
function toMenu(){endKarts();state='menu';$('#hud').style.display='none';$('#hud').innerHTML='';$('#pause').style.display='none';$('#results').style.display='none';if(TH!==TRACKS[S.track])buildWorld(S.track);sizeView(menuView,{x:0,y:0,w:innerWidth,h:innerHeight});RUN={mode:null,flow:null};hist=[];$('#ui').classList.add('on');show('main',false)}
function togglePause(){if(state==='race'){state='paused';$('#pause').style.display='grid';$('#pRes').focus();if(AU.ctx)AU.ctx.suspend()}else if(state==='paused'){state='race';$('#pause').style.display='none';if(AU.ctx)AU.ctx.resume()}}
function layoutRects(n){const W=innerWidth,H=innerHeight,hw=Math.floor(W/2),hh=Math.floor(H/2);if(n===1)return[{x:0,y:0,w:W,h:H}];if(n===2)return S.split2?[{x:0,y:0,w:W,h:hh},{x:0,y:hh,w:W,h:H-hh}]:[{x:0,y:0,w:hw,h:H},{x:hw,y:0,w:W-hw,h:H}];return[{x:0,y:0,w:hw,h:hh},{x:hw,y:0,w:W-hw,h:hh},{x:0,y:hh,w:hw,h:H-hh},{x:hw,y:hh,w:W-hw,h:H-hh}]}

/* ================= effects ================= */
const SPARK=[[1,1,1],[.3,.65,1],[1,.6,.15],[.8,.35,1]];
const k0y=(P,i)=>-1e3;
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
function effects(dt){
 const sk=world.skid,du=world.dust;if(!sk)return;let dirty=false;
 for(const k of karts){
  const sp=Math.abs(k.vL),marking=k.surf<2&&sp>2&&(Math.abs(k.kap)>.16||k.slipLat>2.4);
  const fx=Math.sin(k.h),fz=Math.cos(k.h),rx=-fz,rz=fx,cx=k.x-fx*.58,cz=k.z-fz*.58;
  if(marking){if(!k.lastMark||Math.hypot(cx-k.lastMark[0],cz-k.lastMark[1])>.45){if(k.lastMark){for(const s of[-.62,.62]){_p.set(cx+rx*s,k.y+.012,cz+rz*s);_e.set(0,k.h,0);_q.setFromEuler(_e);_m4.compose(_p,_q,_s);sk.m.setMatrixAt(sk.i,_m4);sk.i=(sk.i+1)%1600}dirty=true}k.lastMark=[cx,cz]}}else k.lastMark=null;
  if(k.surf===2&&sp>3&&TR.runType!=='concrete'){const P=du.p.geometry.attributes.position,L=du.p.geometry.attributes.life;for(let e=0;e<2;e++){const i=du.i;du.i=(du.i+1)%du.n;const s=e?.62:-.62;P.setXYZ(i,cx+rx*s,k.y+.12,cz+rz*s);L.setX(i,1);du.v[i*3]=-fx*sp*.25+(Math.random()-.5)*1.5;du.v[i*3+1]=1+Math.random()*1.6;du.v[i*3+2]=-fz*sp*.25+(Math.random()-.5)*1.5}}
 }
 if(dirty)sk.m.instanceMatrix.needsUpdate=true;
 const spk=world.sparks;if(spk){const P=spk.p.geometry.attributes.position,L=spk.p.geometry.attributes.life,Cc=spk.p.geometry.attributes.color;
  for(const k of karts){if(!k.drifting)continue;const st=k.dCharge>=2.6?3:k.dCharge>=1.6?2:k.dCharge>=.8?1:0,cc=SPARK[st],fx=Math.sin(k.h),fz=Math.cos(k.h),rx=-fz,rz=fx;
   for(const s2 of[-.62,.62]){if(Math.random()>(st?0.9:.4))continue;const i=spk.i;spk.i=(spk.i+1)%spk.n;P.setXYZ(i,k.x-fx*.66+rx*s2,k.y+.06,k.z-fz*.66+rz*s2);L.setX(i,1);Cc.setXYZ(i,cc[0],cc[1],cc[2]);spk.v[i*3]=-fx*3+(Math.random()-.5)*3+rx*s2*2;spk.v[i*3+1]=1.5+Math.random()*2.5;spk.v[i*3+2]=-fz*3+(Math.random()-.5)*3+rz*s2*2}}
  for(let i=0;i<spk.n;i++){const l=L.getX(i);if(l<=0)continue;L.setX(i,l-dt*2.6);spk.v[i*3+1]-=9*dt;P.setXYZ(i,P.getX(i)+spk.v[i*3]*dt,Math.max(k0y(P,i),P.getY(i)+spk.v[i*3+1]*dt),P.getZ(i)+spk.v[i*3+2]*dt)}
  P.needsUpdate=true;L.needsUpdate=true;Cc.needsUpdate=true}
 const P=du.p.geometry.attributes.position,L=du.p.geometry.attributes.life;
 for(let i=0;i<du.n;i++){const l=L.getX(i);if(l<=0)continue;L.setX(i,l-dt*.9);du.v[i*3+1]-=3*dt;P.setXYZ(i,P.getX(i)+du.v[i*3]*dt,P.getY(i)+du.v[i*3+1]*dt,P.getZ(i)+du.v[i*3+2]*dt)}
 P.needsUpdate=true;L.needsUpdate=true;
}

/* ================= per-frame visuals ================= */
// a damped spring: smooth, never jittery
function spring(x,v,target,hz,zeta,dt){const w=2*Math.PI*hz,a=w*w*(target-x)-2*zeta*w*v,nv=v+a*dt;return[x+nv*dt,nv]}
function syncKart(k,dt,t){
 const T=TR,i=k.idx,fx=Math.sin(k.h),fz=Math.cos(k.h),sl=T.sl[i]*(fx*T.tx[i]+fz*T.tz[i]),sp=Math.abs(k.vL);
 // suspension heave: kerbs and grass feed soft impulses into a damped spring
 const natural=S.shake===1;
 if(k.surf>0&&sp>2){k.bumpAcc+=dt*(k.surf===1?13:8);while(k.bumpAcc>1){k.bumpAcc-=1;k.sv+=(Math.random()*.6+.4)*(k.surf===1?.07:.12)*clamp(sp/14,0,1)*(Math.random()<.5?-1:1)}}
 if(k.hit>.25&&!k.hitDone){k.sv+=.22*k.hit;k.hitDone=1}else if(k.hit<.08)k.hitDone=0;
 const sdt=Math.min(dt,1/60);[k.sy,k.sv]=spring(k.sy,k.sv,0,6.5,.42,sdt);k.sy=clamp(k.sy,-.05,.05);
 const along=fx*T.tx[i]+fz*T.tz[i],roll=k.gLat*.022-Math.atan(k.bank||0)*along,pitch=-Math.atan(sl)-k.gLong*.012;
 const hop=k.hopT>0?Math.sin(Math.PI*(1-k.hopT/.28))*.13:0;
 k.g.position.set(k.x,k.y+k.sy+hop,k.z);k.g.rotation.set(pitch,k.h,roll+(k.drifting?-k.dDir*.05:0));
 const P0=k.parts;if(P0.torsoG){P0.torsoG.rotation.z=lerp(P0.torsoG.rotation.z,clamp(k.gLat*.09,-.16,.16),.2);P0.torsoG.rotation.x=-.14+clamp(-k.gLong*.04,-.06,.08);P0.headG.rotation.y=lerp(P0.headG.rotation.y,clamp(-k.steer*.35+(k.drifting?k.dDir*k.dAng*.8:0),-.7,.7),.15);P0.headG.rotation.z=-P0.torsoG.rotation.z*.8}
 k.spinR+=k.wa*dt;k.spinF+=k.vL/RF*dt;const P=k.parts;P.wheels[0].rotation.x=P.wheels[1].rotation.x=k.spinF;P.wheels[2].rotation.x=P.wheels[3].rotation.x=k.spinR;
 P.front.forEach(f=>f.rotation.y=-k.delta*1.15);P.swr.rotation.z=k.steer*1.6;
 updateArms(k);
 const cam=k.cam;if(!cam)return;
 if(P.dash&&t-P.dash.last>.045){P.dash.last=t;drawDash(k)}
 const C=CLASSES[S.cls],spn=clamp(sp/(C.top/3.6),0,1.15);
 // head rig: lags the kart a little, leans with g-forces and holds the horizon like a stabilised onboard camera
 [k.hy,k.hv]=spring(k.hy,k.hv,natural?-k.sy*.55:-k.sy*.9,3.2,.8,sdt);
 [k.hp,k.hpv]=spring(k.hp,k.hpv,clamp(k.gLong*.02,-.03,.03),2.2,.9,sdt);
 [k.hr,k.hrv]=spring(k.hr,k.hrv,-(k.gLat*.022)*(natural?.75:1)+Math.atan(k.bank||0)*along*.35+clamp(k.gLat*.012,-.02,.02),2.2,.9,sdt);
 k.look=lerp(k.look,-k.steer*.14*clamp(sp/12,0,1)-k.yaw*.04+(k.drifting?k.dDir*k.dAng*.75:0),1-Math.exp(-4*dt));
 cam.position.set(-k.gLat*.01,.98+k.hy+hop*.8,-.36-k.gLong*.012);
 cam.rotation.set(-k.pitch+k.hp,Math.PI+k.look,k.hr);
 const narrow=k.view.asp<1.2,hf=(S.lens?112:96)+8*spn*spn+(k.nitroT>0||k.mtT>0?7:0),vf=clamp(2*Math.atan(Math.tan(hf*Math.PI/360)/k.view.asp)*180/Math.PI,40,narrow?(S.lens?96:84):(S.lens?86:74));
 k.fovS=lerp(k.fovS||vf,vf,1-Math.exp(-4*dt));
 if(Math.abs(k.fovS-k.fov)>.05){k.fov=k.fovS;cam.fov=k.fov;cam.updateProjectionMatrix()}
 k.pitch=Math.max(.2,.663-.6*k.fov*Math.PI/360);
}

/* ================= loop ================= */
const STEP=1/120;let acc=0,last=performance.now();const perf={t:0,n:0,max:1.25};
function resizeViews(){renderer.setSize(innerWidth,innerHeight,false);const r=layoutRects(S.players);views.forEach(v=>{sizeView(v,v.map?r[3]:r[v.kart.pi]);if(v.kart)v.kart.fov=0})}
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-last)/1000,0,.05);last=now;const t=now/1000;
 pollPads();if(state==='results'||state==='paused')menuPads(dt);
 renderer.setRenderTarget(null);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.setClearColor(0x000000,1);renderer.clear();
 if(S.fps){perf.ft=lerp(perf.ft||16,dt*1000,.05);if((perf.fc=(perf.fc||0)+1)%15===0)fpsEl.textContent=Math.round(1000/perf.ft)+' fps'}
 if(state==='boot'||!TR)return;
 if(state==='menu'){if(!TR)return;menuFrame(dt,t);return}
 if(state==='race'){
  perf.t+=dt;perf.n++;if(perf.t>2){const avg=perf.t/perf.n;if(avg>.024&&PR>.6){PR=Math.max(.6,PR-.1);renderer.setPixelRatio(PR);resizeViews()}else if(avg<.013&&PR<perf.max){PR=Math.min(perf.max,PR+.05);renderer.setPixelRatio(PR);resizeViews()}perf.t=0;perf.n=0}
  acc+=dt;let n=0;while(acc>=STEP&&n<10){simStep(STEP);acc-=STEP;n++}if(n>=10)acc=0;
  const on=clamp(Math.floor(race.t+6.2),0,5);if(race.t<0&&on>race.lightsOn){race.lightsOn=on;beep(440,.12);world.lights.forEach((m,i)=>m.emissive.setRGB(i<on?6:0,0,0))}
  if(race.t>=0&&!race.started){race.started=true;beep(880,.35);world.lights.forEach(m=>m.emissive.setRGB(0,0,0))}
  if(karts.filter(k=>k.human).every(k=>k.finished)){if(race.doneT==null)race.doneT=race.t;if(race.t-race.doneT>3.5)showResults()}
  effects(dt);
 }
 const order=rank();
 for(const k of karts)syncKart(k,dt,t);
 itemsVisual(t,dt);
 karts.filter(k=>k.human).sort((a,b)=>a.pi-b.pi).forEach((k,i)=>engineSet(AU.eng[i],k));
 const C=CLASSES[S.cls];
 for(const v of views){
  if(v.map){renderView(v,{blur:0,spd:0,yaw:0,dist:0,temp:0,ab:0,vig:.3});continue}
  const k=v.kart,sp=clamp(Math.abs(k.vL)/(C.top/3.6),0,1.15),split=views.length>1?.6:1,bl=[0,1,1.7][S.blur]*split*(k.nitroT>0||k.mtT>0?1.4:1);
  aimSun(k.x,k.y,k.z);
  renderView(v,{blur:bl,spd:sp,yaw:k.yaw*sp,dist:S.lens?.32*split:0,temp:bl*clamp(sp,0,1)*.16*split,ab:S.lens?.014:.004,vig:S.lens?.9:.5,fl:k.hit*.06});
 }
 if(state!=='results')updateHud(order,dt);
}

/* ================= results ================= */
function showResults(){
 state='results';const order=rank(),humans=karts.filter(k=>k.human).sort((a,b)=>a.place-b.place),me=new Set(humans),best=humans[0];
 $('#rTitle').textContent=S.players===1?(best.place===1?'You won':'You finished P'+best.place):best.place===1?best.name+' wins':best.name+' is first of you, in P'+best.place;
 $('#rBody').innerHTML=order.map(k=>`<tr class="${me.has(k)?'me':''}"><td>${k.place}</td><td><i style="background:${k.color}"></i>${k.name}</td><td>${k.finished?fmt(k.finishT):'Still running'}</td><td>${fmt(k.best)}</td></tr>`).join('');
 const has100=CLASSES[S.cls].top>100;$('#r100h').style.display=has100?'':'none';
 $('#rAcc').innerHTML=humans.map(k=>`<tr class="me"><td><i style="background:${k.color}"></i></td><td>${k.name}</td><td>${k.t50!=null?k.t50.toFixed(2)+' s':'—'}</td>${has100?`<td>${k.t100!=null?k.t100.toFixed(2)+' s':'—'}</td>`:''}<td>${k.vmax.toFixed(1)} km/h</td><td>${k.spinT.toFixed(2)} s</td></tr>`).join('');
 drawChart(humans);
 onRaceEnd(order,humans);
 $('#results').style.display='grid';$('#hud').style.display='none';$('#rAgain').focus();
}
function drawChart(hs){
 const c=$('#chart'),x=c.getContext('2d'),W=c.width,H=c.height,L=70,R=20,Tp=20,B=50;x.fillStyle='#fff';x.fillRect(0,0,W,H);
 const vmax=Math.ceil(CLASSES[S.cls].top/20)*20,len=TR.len;
 x.strokeStyle='rgba(0,0,0,.15)';x.lineWidth=1;x.fillStyle='#000';x.font='600 20px Archivo, sans-serif';
 for(let v=0;v<=vmax;v+=20){const y=Tp+(H-Tp-B)*(1-v/vmax);x.beginPath();x.moveTo(L,y);x.lineTo(W-R,y);x.stroke();x.textAlign='right';x.fillText(v,L-10,y+7)}
 for(let d=0;d<=len-60;d+=200){const px=L+(W-L-R)*d/len;x.textAlign='center';x.fillText(d+' m',px,H-B+30)}
 x.save();x.translate(20,H/2);x.rotate(-Math.PI/2);x.textAlign='center';x.fillText('km/h',0,0);x.restore();
 let any=false;
 hs.forEach(k=>{const tr=k.vbest||k.vcur;if(!tr)return;x.strokeStyle=k.color==='#eeeeee'?'#888':k.color;x.lineWidth=4;x.beginPath();let st=false;for(let i=0;i<tr.length;i++){if(isNaN(tr[i])){st=false;continue}const px=L+(W-L-R)*(i*5)/len,py=Tp+(H-Tp-B)*(1-tr[i]/vmax);st?x.lineTo(px,py):x.moveTo(px,py);st=true;any=true}x.stroke()});
 if(!any){x.textAlign='center';x.fillText('Complete a full flying lap to see your speed trace.',W/2,H/2)}
}
