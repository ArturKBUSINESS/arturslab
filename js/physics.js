/* ================= physics =================
 Engine:   T_e = throttle·T(rpm) − (1−throttle)·(f0 + f1·rpm)       torque curve per engine
 Clutch:   centrifugal, capacity rises from c0 to c1 rpm; slips until engine and axle speeds match
 Axle:     (I_axle + I_engine·G²)·dω/dt = T_e·G·η − F_x·r − T_brake    (G = gear × final drive × gearing)
 Tyre:     F_x = μ·F_z,rear·sin(1.65·atan(13·κ)),  κ = (ω·r − v)/max(|v|,|ω·r|,4)
 Load:     F_z,rear = 0.58·m·g + m·a·h/L      weight shifts back under power, forward under braking
 Chassis:  m_eff·dv/dt = F_x − F_front brake − ½ρC_dA(1−0.38·s)v² − C_rr·m·g − m·g·sinθ − F_corner
 Corners:  tyres turn the velocity with the kart (momentum is kept). The only cost is cornering
           drag F_corner = 0.035·m·a_lat (slip angle plus the solid rear axle scrubbing), and real
           scrub once you ask for more than μ·g. Locking or spinning the rear lets it slide.
 Steering: full lock is fed in up to the grip limit, δ_max = atan(1.12·μ·g·L / v²), like a driver would
 Drivetrain runs at 960 Hz, the rest of the kart at 120 Hz. */
function tyreGrip(T,hot=75){return T<55?.84+.16*smooth(18,55,T):T<hot?1:1-.09*smooth(hot,hot+25,T)}
function engineTorque(E,rpm,thr,cut,boost=1){
 const fr=E.f0+E.f1*rpm,lim=E.limit*(boost>1?1.04:1);let T=cut?-fr:thr*curve(E.tq,rpm)*boost-(1-thr)*fr;
 if(rpm>lim)T=E.gov?lerp(T,-fr,clamp((rpm-lim)/90,0,1)):-fr;
 if(rpm<E.idle)T=Math.max(T,Math.min(6,(E.idle-rpm)*.02));
 return T;
}
function applyTorque(w,T,Tb,I,h){if(Tb<=0)return w+T/I*h;if(Math.abs(w)<.4){if(Math.abs(T)<=Tb)return 0;return w+(T-Math.sign(T)*Tb)/I*h}const nw=w+(T-Math.sign(w)*Tb)/I*h;return Math.sign(nw)!==Math.sign(w)&&Math.abs(T)<Tb?0:nw}
function physState(cfg){
 const C=CLASSES[S.cls],E=C.eng,B=BODIES[cfg.body],Ty=TYRES[cfg.tyre],m=C.m+B.dm;
 return{cfg,m,CdA:C.CdA+B.dCdA,steerMul:1,lat:B.lat,resp:B.resp,tough:B.tough,wear:0,drifting:false,drIn:false,drEdge:false,hopT:0,dDir:1,dAng:0,dCharge:0,pathH:0,mtT:0,mtStage:0,tyreP:Ty,gMul:GEARINGS[cfg.gear].g,TbMax:1.25*C.mu*m*G*.45*RR,
  thrE:0,we:E.idle/RPMK,wa:0,gear:0,nextGear:0,locked:false,shiftT:0,shiftReq:0,shiftSnd:0,kap:0,FxR:0,aLong:0,tc:1,abs:1,nitroT:0,brk:0,thr:0,human:false,finished:false,ratio:E.G[0]};
}
function drivetrain(k,h,v,mu,FzR,thr,brk,held){
 const C=CLASSES[S.cls],E=C.eng,boost=k.nitroT>0?1.35:1;
 k.thrE+=(thr-k.thrE)*(1-Math.exp(-h/.05));
 if(k.shiftT>0){k.shiftT-=h;if(k.shiftT<=0){k.gear=k.nextGear;if(k.locked)k.we=k.wa*E.G[k.gear]*k.gMul}}
 const Gr=(E.cvt?clamp(lerp(E.cvt[1],E.cvt[2],k.thrE)/RPMK/Math.max(k.wa,.01)/k.gMul,E.G[0],E.cvt[0]):E.G[k.gear])*k.gMul,rpm=k.we*RPMK,Te=engineTorque(E,rpm,k.thrE,k.shiftT>0,boost);k.ratio=Gr;
 const capF=smooth(E.c0,E.c1,rpm),cap=E.cmax*capF*boost;
 if(held){k.wa=0;k.locked=false;const Tc=cap*Math.tanh(k.we/20);k.we=Math.max(0,k.we+(Te-Tc)/E.Ie*h);k.kap=0;k.FxR=0;return 0}
 const u=k.wa*RR,den=Math.max(Math.abs(v),Math.abs(u),4),kap=(u-v)/den,Fx=mu*FzR*Math.sin(1.65*Math.atan(13*kap));
 k.kap=kap;k.FxR=Fx;
 const Tb=brk*k.TbMax*(C.rearOnly?1:.55);
 if(k.locked&&rpm<E.c0*.98)k.locked=false;
 if(k.locked){const I=E.Ia+E.Ie*Gr*Gr;k.wa=applyTorque(k.wa,Te*Gr*ETA-Fx*RR,Tb,I,h);k.we=Math.max(0,k.wa*Gr)}
 else{const dw=k.we-Gr*k.wa,Tc=cap*Math.tanh(dw/20);k.we=Math.max(0,k.we+(Te-Tc)/E.Ie*h);k.wa=applyTorque(k.wa,Tc*Gr*ETA-Fx*RR,Tb,E.Ia,h);
  if(cap>Math.abs(Te)*1.3+1&&Math.abs(k.we-Gr*k.wa)<6){const I1=E.Ie*Gr*Gr,w=(E.Ie*Gr*k.we+E.Ia*k.wa)/(I1+E.Ia);k.wa=w;k.we=w*Gr;k.locked=true}}
 return Fx;
}
function gearbox(k){
 const E=CLASSES[S.cls].eng;if(E.G.length<2){k.shiftReq=0;return}
 if(k.shiftT>0)return;
 const last=E.G.length-1,gm=k.gMul,rpmAx=Math.abs(k.wa)*E.G[k.gear]*gm*RPMK,rpm=k.we*RPMK;
 const go=to=>{if(to<0||to>last)return;if(to<k.gear&&Math.abs(k.wa)*E.G[to]*gm*RPMK>E.limit*1.01)return;k.nextGear=to;k.shiftT=to>k.gear?.045:.07;if(k.human)k.shiftSnd=1};
 const manual=k.human&&!k.finished&&S.gearbox===1;
 if(manual){if(k.shiftReq)go(k.gear+k.shiftReq);k.shiftReq=0;return}
 k.shiftReq=0;
 if(k.locked&&rpm>E.up&&k.thrE>.3&&k.gear<last)go(k.gear+1);
 else if(k.gear>0&&Math.abs(k.wa)*E.G[k.gear-1]*gm*RPMK<E.limit*.93&&(rpmAx<E.down||(k.brk>.2&&rpmAx<E.up-2200)))go(k.gear-1);
}
// a straight-line run with the same drivetrain, used for the garage numbers
function sim1D(cfg){
 const C=CLASSES[S.cls],k=physState(cfg),mu=C.mu*k.tyreP.mu,m=k.m,meff=m+2.2,h=1/480;let v=0,x=0,t=0,t50=null;
 while(x<250&&t<40){gearbox(k);k.tc=clamp(k.tc+(k.kap>.11?-9:3.5)*h,.25,1);
  const FzR=m*G*.58+clamp(m*k.aLong*HCG/WB,-m*G*.45,m*G*.35),Fx=drivetrain(k,h,v,mu,FzR,k.tc,0,false);
  const nv=v+(Fx-.5*RHO*k.CdA*v*v-.016*m*G)/meff*h;k.aLong=lerp(k.aLong,(nv-v)/h,.02);v=nv;x+=v*h;t+=h;if(t50==null&&v*3.6>=50)t50=t}
 return{t50:t50||t,v250:v*3.6};
}
function physics(k,dt,go){
 const C=CLASSES[S.cls],T=TR,m=k.m,meff=m+2.2,Ty=k.tyreP;
 const fx=Math.sin(k.h),fz=Math.cos(k.h),rx=-fz,rz=fx;
 const vL=k.vx*fx+k.vz*fz,vT=k.vx*rx+k.vz*rz;
 const ad=Math.abs(k.d),hw=T.W/2,surf=ad<=hw?0:ad<=hw+1?1:2;k.surf=surf;
 const rt=T.runType,off=rt==='concrete'?.95:Math.min(1,(rt==='sand'?.5:.6)*Ty.off);
 const SM=[1,.92,off][surf],CRR=[.016,.03,rt==='sand'?.16*Ty.crrOff:rt==='concrete'?.02:.09*Ty.crrOff][surf],KG=[14,11,rt==='concrete'?12:5*Ty.off][surf];
 const mu=C.mu*Ty.mu*SM*tyreGrip(k.tT,Ty.hot)*(1-.15*k.draft)*(1-k.wear)*(k.wetT>0?Ty.wet:1)*(k.oilT>0?(Ty.wet>.8?.5:.3):1);
 let thr=k.thr,brk=go?k.brk:0;
 const spinning=k.spinOutT>0;if(spinning){thr=0;brk=.3}
 if(!k.human||S.aids){k.tc=clamp(k.tc+(k.kap>.11?-9:3.5)*dt,.25,1);k.abs=clamp(k.abs+(k.kap<-.11?-10:4)*dt,.3,1);thr*=k.tc;brk*=k.abs}
 gearbox(k);
 const tr=clamp(m*k.aLong*HCG/WB,-m*G*.45,m*G*.35),FzR=m*G*.58+tr,FzF=m*G*.42-tr;
 const use=clamp(Math.abs(k.FxR)/(mu*FzR+1),0,1),lockLoss=1-.55*clamp((-k.kap-.12)*3,0,1),spinLoss=1-.4*clamp((k.kap-.15)*3,0,1);
 const bankAid=G*.85*Math.max(0,-(k.bank||0)*Math.sign(k.steer)*(fx*T.tx[k.idx]+fz*T.tz[k.idx]));
 const aMax=(mu*G*k.lat+bankAid)*Math.sqrt(Math.max(.15,1-.75*use*use))*lockLoss*spinLoss;
 // Mario Kart style drift: tap to hop, hold with steering to slide, release for a mini-turbo
 const av0=Math.abs(vL);
 if(S.drift&&go){
  if(k.drEdge&&k.hopT<=0&&av0>4&&!spinning){k.hopT=.28;if(k.human)sfxHop(k)}
  if(k.hopT>0){k.hopT-=dt;if(k.hopT<=0&&k.drIn&&Math.abs(k.steer)>.25&&av0>7&&!k.drifting&&k.surf<2){k.drifting=true;k.dDir=Math.sign(k.steer);k.dCharge=0;k.dAng=0;k.pathH=Math.atan2(k.vx,k.vz)}}
  if(k.drifting&&(!k.drIn||av0<5||spinning||(k.surf===2&&rt!=='concrete')))endDrift(k,!k.drIn);
 }else if(k.drifting)endDrift(k,false);
 k.drEdge=false;
 // steering: the wheel is fed up to the grip limit, so full lock at speed is the fastest line, not a scrub
 const av=Math.abs(vL),dGrip=av>1.5?Math.atan(1.12*mu*G*WB/(av*av)):.45,dmax=Math.min(.42*Math.min(k.steerMul,1.1),Math.max(.025,dGrip)),delta=k.steer*dmax;
 let w=vL*Math.tan(delta)/WB;const aReq=vL*w;let scrub=0;
 if(Math.abs(aReq)>aMax){w*=aMax/Math.abs(aReq);scrub=Math.abs(aReq)-aMax}
 let aLatD=0;
 if(k.drifting){const sd=clamp(k.steer*k.dDir,-1,1),spd=Math.max(Math.hypot(k.vx,k.vz),1);aLatD=mu*G*k.lat*lerp(.55,1.12,(sd+1)/2);w=k.dDir*aLatD/spd;scrub=0;
  k.dAng=lerp(k.dAng,.4+.12*sd,1-Math.exp(-6*dt));k.dCharge+=dt*(.75+.55*Math.max(0,sd))}
 if(spinning)w=k.spinDir*6.5*clamp(k.spinOutT/.5,.3,1);
 const aLat=spinning?0:k.drifting?(k.dDir*aLatD):vL*w;
 // marshal push-back when stopped and holding the brake (karts have no reverse)
 if(go&&k.human&&Math.abs(vL)<.4&&k.brk>.5&&k.thr===0)k.push+=dt;else if(k.thr>0||k.brk<.1)k.push=0;
 const n=8,h=dt/n,i=k.idx,sl=T.sl[i]*(fx*T.tx[i]+fz*T.tz[i]),cornerDrag=(k.drifting?.05:.035)*m*Math.abs(aLat)+scrub*m*.22;let v=k.drifting?Math.hypot(k.vx,k.vz):vL;
 for(let s=0;s<n;s++){
  if(!go){drivetrain(k,h,0,mu,FzR,thr,0,true);v=0;continue}
  if(k.push>.6){k.locked=false;k.wa=v/RR;k.we=Math.max(0,k.we+engineTorque(C.eng,k.we*RPMK,k.thrE,false)/C.eng.Ie*h);v+=((v>-2.2?-420:0)-CRR*m*G*Math.sign(v))/meff*h;continue}
  const Fx=drivetrain(k,h,v,mu,FzR,thr,brk,false);
  const sg=Math.abs(v)>.03?Math.sign(v):0;let F=Fx;
  if(!C.rearOnly&&brk>0&&sg)F-=sg*Math.min(brk*1.05,1)*mu*FzF*.95;
  if(k.nitroT>0&&thr>.2&&sg>=0)F+=m*1.3;
  if(k.mtT>0&&sg>=0)F+=m*[0,1.6,2.2,2.9][k.mtStage];
  F-=.5*RHO*k.CdA*(1-.38*k.draft)*v*Math.abs(v)+CRR*m*G*sg+cornerDrag*sg+m*G*sl/Math.sqrt(1+sl*sl);
  const nv=v+F/meff*h;
  v=(sg!==0&&Math.sign(nv)!==sg&&Fx*sg<=0)?0:nv;
  if(sg===0&&brk>.2&&Fx<=0)v=0;
 }
 k.aLong=lerp(k.aLong,(v-vL)/dt,.25);
 k.gLong=lerp(k.gLong,k.aLong/G,.08);k.gLat=lerp(k.gLat,aLat/G,.08);
 const dth=-w*dt;k.yaw=w;k.delta=delta;
 if(k.drifting){k.pathH+=dth;k.h=k.pathH-k.dDir*k.dAng;k.vx=Math.sin(k.pathH)*v;k.vz=Math.cos(k.pathH)*v;k.vL=v*Math.cos(k.dAng);k.slipLat=0;k.x+=k.vx*dt;k.z+=k.vz*dt;
  k.wear=Math.min(.2,k.wear+Math.abs(v)*dt/1000*Ty.wear*1.6);k.tT+=(.35*m*aLatD*Math.abs(v)*Math.sin(k.dAng)*.15*Ty.heat-(k.tT-TH.amb)*(10+2.2*Math.abs(v)))/2500*dt;k.rpmD=lerp(k.rpmD,k.we*RPMK,.35);return}
 k.h+=dth;
 // the tyres carry the velocity round with the kart; a locked, spinning or spun rear lets it slide instead
 const follow=spinning?0:clamp(lockLoss*spinLoss,0,1);
 let wx=fx*v+rx*vT,wz=fz*v+rz*vT;const mag=Math.hypot(wx,wz);
 if(mag>1e-4){const ang=Math.atan2(wx,wz)+dth*follow;wx=Math.sin(ang)*mag;wz=Math.cos(ang)*mag}
 const nfx=Math.sin(k.h),nfz=Math.cos(k.h),nrx=-nfz,nrz=nfx;
 const vL2=wx*nfx+wz*nfz;let vT2=wx*nrx+wz*nrz;vT2*=Math.exp(-KG*lockLoss*(spinning?.25:1)*dt);
 k.vx=nfx*vL2+nrx*vT2;k.vz=nfz*vL2+nrz*vT2;k.vL=vL2;k.slipLat=Math.abs(vT2)*3+scrub*.6;
 k.x+=k.vx*dt;k.z+=k.vz*dt;
 // tyre temperature: heat from slip and flexing, cooled by airflow
 const slipP=Math.abs(k.FxR)*Math.abs(k.wa*RR-v)+.35*m*Math.abs(aLat)*Math.abs(vT2)+scrub*m*Math.abs(v)*.08+.015*Math.abs(v)*m*G;
 k.tT+=(slipP*Ty.heat-(k.tT-TH.amb)*(10+2.2*Math.abs(v)))/2500*dt;
 k.wear=Math.min(.2,k.wear+Math.abs(v)*dt/1000*Ty.wear*(1+Math.min(2,slipP/4000)));
 k.rpmD=lerp(k.rpmD,k.we*RPMK,.35);
 const kmh=Math.abs(v)*3.6;if(go){if(k.t50==null&&kmh>=50)k.t50=race.t;if(k.t100==null&&kmh>=100)k.t100=race.t;k.vmax=Math.max(k.vmax,kmh);if(race.t<3&&k.kap>.2)k.spinT+=dt}
}
function endDrift(k,reward){
 const st=k.dCharge>=2.6?3:k.dCharge>=1.6?2:k.dCharge>=.8?1:0;
 // straighten: the kart keeps its speed and points it where the nose is
 const sp=Math.hypot(k.vx,k.vz);k.vx=Math.sin(k.h)*sp;k.vz=Math.cos(k.h)*sp;k.vL=sp;
 k.drifting=false;k.dAng=0;k.dCharge=0;
 if(reward&&st>0){k.mtStage=st;k.mtT=[0,.7,1.15,1.7][st];if(k.human)sfxTurbo(k,st)}
}
function walls(k){
 locate(k);const T=TR,lim=T.W/2+T.run-.72;
 if(Math.abs(k.d)>lim){const s=Math.sign(k.d),ex=Math.abs(k.d)-lim,nx=-s*T.rx[k.idx],nz=-s*T.rz[k.idx];k.x+=nx*ex;k.z+=nz*ex;k.d=s*lim;
  const vn=k.vx*nx+k.vz*nz;if(vn<0){k.vx-=1.3*vn*nx;k.vz-=1.3*vn*nz;k.vx*=.96;k.vz*=.96;k.hit=Math.max(k.hit,Math.min(1,-vn/5))}
  k.vx*=.997;k.vz*=.997;const fx=Math.sin(k.h),fz=Math.cos(k.h);k.wa=Math.min(k.wa,Math.max(0,(k.vx*fx+k.vz*fz))/RR+5)}
}
function kartHit(a,b){
 const dx0=b.x-a.x,dz0=b.z-a.z;if(dx0*dx0+dz0*dz0>9)return;
 let best=0,nx=0,nz=0;
 for(const sa of[-.48,.48])for(const sb of[-.48,.48]){const ax=a.x+Math.sin(a.h)*sa,az=a.z+Math.cos(a.h)*sa,bx=b.x+Math.sin(b.h)*sb,bz=b.z+Math.cos(b.h)*sb,dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),o=1.2-d;if(o>best&&d>1e-4){best=o;nx=dx/d;nz=dz/d}}
 if(best<=0)return;
 const ia=1/a.m,ib=1/b.m,sum=ia+ib;
 a.x-=nx*best*ia/sum;a.z-=nz*best*ia/sum;b.x+=nx*best*ib/sum;b.z+=nz*best*ib/sum;
 const vr=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;
 if(vr<0){const j=-1.35*vr/sum;a.vx-=j*ia*nx;a.vz-=j*ia*nz;b.vx+=j*ib*nx;b.vz+=j*ib*nz;const hh=Math.min(1,-vr/4);a.hit=Math.max(a.hit,hh*ia/sum*2);b.hit=Math.max(b.hit,hh*ib/sum*2);
  const ca=Math.sin(a.h)*nz-Math.cos(a.h)*nx,cb=Math.sin(b.h)*nz-Math.cos(b.h)*nx;a.h+=clamp(ca*j*ia*.04,-.05,.05);b.h-=clamp(cb*j*ib*.04,-.05,.05)}
}
function drafting(dt){
 for(const a of karts){let dr=0;const fx=Math.sin(a.h),fz=Math.cos(a.h);
  for(const b of karts){if(a===b)continue;const dx=b.x-a.x,dz=b.z-a.z,al=dx*fx+dz*fz;if(al<.8||al>28)continue;const lat=Math.abs(fx*dz-fz*dx);if(lat>1.7)continue;dr=Math.max(dr,.42*Math.exp(-(al-1.5)/10)*(1-lat/1.7))}
  dr*=clamp((a.vL-6)/10,0,1);a.draft=lerp(a.draft,clamp(dr,0,.42),1-Math.exp(-6*dt))}
}
function aiDrive(k,dt){
 const T=TR,N=T.N,v=Math.max(0,k.drifting?Math.hypot(k.vx,k.vz):k.vL),C=CLASSES[S.cls],E=C.eng,gT=tyreGrip(k.tT,k.tyreP.hot),mu=C.mu*k.tyreP.mu*k.lat*(1-k.wear)*k.skill*gT*(k.wetT>0?k.tyreP.wet:1);
 if(race.t<0){const target=E.G.length>1?E.c1+1500:E.c1+400;k.thr=k.rpmD<target?1:0;k.brk=0;k.steer=0;return}
 if(k.rev>0){k.rev-=dt;k.thr=0;k.brk=1;k.push=.7;k.steer=-k.revSteer;return}
 if(race.t>2&&v<1.2&&k.spinOutT<=0){k.stuck+=dt;if(k.stuck>1.6){k.rev=1.1;k.stuck=0;k.revSteer=clamp(-wrapA(T.hd[k.idx]-k.h)*2,-1,1)}}else{k.stuck=0;k.push=0}
 k.wob+=((rnd()-.5)*.6-k.wob*.4)*dt;
 let off=T.off[(k.idx+6)%N]*(.7+.3*k.skill)+k.wob;
 for(const o of karts){if(o===k)continue;const da=(o.idx-k.idx+N)%N;if(da<1||da>16)continue;if(Math.abs(o.d-off)<1.75&&o.vL<k.vL+1.2){const left=o.d-2.3,right=o.d+2.3,lim=T.W/2-.9;off=Math.abs(left-off)<Math.abs(right-off)?(left>-lim?left:right):(right<lim?right:left)}}
 for(const hz of world.hazards||[]){const da=(hz.idx-k.idx+N)%N;if(da<2||da>22)continue;if(Math.abs(hz.d-off)<1.9)off=hz.d+(hz.d>0?-2.4:2.4)}
 off=clamp(off,-T.W/2+.9,T.W/2-.9);k.aiOff=lerp(k.aiOff,off,1-Math.exp(-2.2*dt));
 const la=Math.round(5+v*.42),j=(k.idx+la)%N,tx=T.px[j]+T.rx[j]*k.aiOff,tz=T.pz[j]+T.rz[j]*k.aiOff;
 const err=wrapA(Math.atan2(tx-k.x,tz-k.z)-(k.drifting?k.pathH:k.h));k.steer=clamp(-err*2.6,-1,1);
 if(S.drift){let ks=0,kmin=1;for(let s=4;s<30;s++){const q=T.k[(k.idx+s)%N];ks+=q;kmin=Math.min(kmin,Math.abs(q))}ks/=26;
  if(!k.drifting&&k.hopT<=0){if(Math.abs(ks)>1/34&&kmin>1/120&&v>11&&k.skill>.88){k.drIn=true;k.drEdge=true}else k.drIn=false}
  else if(k.drifting)k.drIn=Math.abs(ks)>1/70&&Math.sign(ks)===k.dDir}
 const aBr=(C.rearOnly?mu*G*.58/(1+mu*HCG/WB):mu*G*.9)*.9;let allow=1e9;const M=Math.min(240,Math.ceil(v*v/(2*aBr)/T.ds)+14);
 for(let s=0;s<M;s++){const i=(k.idx+s)%N,kap=Math.max(Math.abs(T.k[i]),1e-4),vm=Math.sqrt((mu*G*1.08+G*.85*Math.abs(T.bk[i]))/kap),va=Math.sqrt(vm*vm+2*aBr*s*T.ds);if(va<allow)allow=va}
 if(v<allow-.4){k.thr=lerp(.84,1,clamp((k.skill-.84)/.15,0,1));k.brk=0}else if(v>allow+.5){k.thr=0;k.brk=clamp((v-allow)/3,.35,.8)}else{k.thr=.5;k.brk=0}
 aiItem(k,dt);
}
function lapLogic(k,prev){
 const N=TR.N;
 if(prev>N*.75&&k.idx<N*.25){k.lap++;
  if(k.lap>k.maxLap){k.maxLap=k.lap;
   if(k.lap>=2){const lt=race.t-k.lapStart,pb=!k.best||lt<k.best;k.last=lt;if(pb){k.best=lt;k.tbest=k.tcur.slice();k.vbest=k.vcur.slice()}k.lapStart=race.t;
    if(k.human&&k.lap<=S.laps)say(k,(pb?'Best lap ':'Lap ')+fmt(lt),k.lap===S.laps&&S.laps>1?'Final lap':'',2.4)}
   k.tcur.fill(NaN);k.vcur.fill(NaN);
   if(k.lap>S.laps&&!k.finished){k.finished=true;k.finishT=race.t;k.finOrd=++race.fin;if(k.human)say(k,'Finished P'+k.finOrd,'Race time '+fmt(k.finishT),99)}}
 }else if(prev<N*.25&&k.idx>N*.75)k.lap--;
 if(k.lap>=1&&!k.finished){const b=Math.floor(((k.idx+k.frac+N)%N)*TR.ds/5);if(isNaN(k.tcur[b])){k.tcur[b]=race.t-k.lapStart;k.vcur[b]=Math.abs(k.vL)*3.6}if(k.tbest&&!isNaN(k.tbest[b]))k.delta=k.tcur[b]-k.tbest[b]}
}
function simStep(dt){
 race.t+=dt;const go=race.t>=0;
 for(const k of karts){if(k.human&&!k.finished)readInput(k,dt);else aiDrive(k,dt)}
 drafting(dt);
 for(const k of karts)physics(k,dt,go);
 for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++)kartHit(karts[i],karts[j]);
 for(const k of karts){const p=k.idx;walls(k);lapLogic(k,p);k.hit*=Math.exp(-5*dt)}
 itemsStep(dt);
}
function rank(){
 const N=TR.N,key=k=>k.finished?1e9-k.finOrd:(k.lap*N+k.idx+k.frac);
 const s=[...karts].sort((a,b)=>key(b)-key(a));s.forEach((k,i)=>{k.prevPlace=k.place;k.place=i+1});
 for(const k of karts){k.dist=(k.lap*N+k.idx+k.frac)*TR.ds;if(k.human&&!k.finished&&race.t>2&&k.place!==k.prevPlace&&k.msgT<.5){if(k.place<k.prevPlace)say(k,'Overtake','Up to P'+k.place,1.3,'#9dffb8');else say(k,'Passed','Down to P'+k.place,1.1,'#ffc2ba')}}
 return s;
}
