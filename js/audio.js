/* ================= audio ================= */
const AU={ctx:null,out:null,noise:null,eng:[],muted:false};
function audioInit(){if(AU.ctx){AU.ctx.resume&&AU.ctx.resume();return}try{const C=window.AudioContext||window.webkitAudioContext;AU.ctx=new C();AU.out=AU.ctx.createGain();AU.out.gain.value=.7*S.vol;AU.out.connect(AU.ctx.destination);const n=AU.ctx.sampleRate*2,b=AU.ctx.createBuffer(1,n,AU.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AU.noise=b}catch(e){AU.ctx=null}}
function engineNew(vol){const c=AU.ctx;if(!c)return null;
 const o1=c.createOscillator(),o2=c.createOscillator(),o3=c.createOscillator(),ws=c.createWaveShaper(),f=c.createBiquadFilter(),g=c.createGain(),g3=c.createGain();
 const cv=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cv[i]=Math.tanh(x*2.6)}ws.curve=cv;
 o1.type='sawtooth';o2.type='square';o3.type='triangle';f.type='lowpass';f.Q.value=4;g.gain.value=0;g3.gain.value=S.cls===0?.9:.25;
 o1.connect(ws);o2.connect(ws);o3.connect(g3);g3.connect(f);ws.connect(f);f.connect(g);g.connect(AU.out);
 const ns=c.createBufferSource();ns.buffer=AU.noise;ns.loop=true;
 const wf=c.createBiquadFilter();wf.type='bandpass';wf.frequency.value=500;wf.Q.value=.6;const wg=c.createGain();wg.gain.value=0;ns.connect(wf);wf.connect(wg);wg.connect(AU.out);
 const sf=c.createBiquadFilter();sf.type='bandpass';sf.frequency.value=1650;sf.Q.value=10;const sg=c.createGain();sg.gain.value=0;ns.connect(sf);sf.connect(sg);sg.connect(AU.out);
 const pf=c.createBiquadFilter();pf.type='bandpass';pf.frequency.value=900;pf.Q.value=1.5;const pg=c.createGain();pg.gain.value=0;ns.connect(pf);pf.connect(pg);pg.connect(AU.out);
 o1.start();o2.start();o3.start();ns.start();return{o1,o2,o3,f,g,wg,sg,pg,ns,vol}}
function engineKill(e){if(!e)return;try{e.o1.stop();e.o2.stop();e.o3.stop();e.ns.stop()}catch(x){}}
function engineSet(e,k){if(!e||!AU.ctx)return;const C=CLASSES[S.cls],E=C.eng,t=AU.ctx.currentTime,rpm=k.rpmD,fq=rpm/60,load=k.thrE;
 e.o1.frequency.setTargetAtTime(fq,t,.012);e.o2.frequency.setTargetAtTime(fq*(S.cls===0?1:2),t,.012);e.o3.frequency.setTargetAtTime(fq*.5,t,.012);
 e.f.frequency.setTargetAtTime(300+fq*(S.cls===0?9:5)*(.45+.55*load),t,.03);
 const lim=rpm>E.limit*.995?.55+.45*Math.sin(t*90):1,cut=k.shiftT>0?.35:1;
 e.g.gain.setTargetAtTime(e.vol*(.22+.55*load)*lim*cut,t,.02);
 const sp=Math.abs(k.vL);e.wg.gain.setTargetAtTime(e.vol*1.1*clamp(sp/40,0,1)**2,t,.1);
 const sq=clamp((Math.abs(k.kap)-.1)*3,0,1)*clamp(sp/6,0,1)+clamp((k.slipLat-1)*.3,0,.6);e.sg.gain.setTargetAtTime(e.vol*.9*sq,t,.03);
 if(k.shiftSnd){k.shiftSnd=0;e.pg.gain.setValueAtTime(e.vol*1.4,t);e.pg.gain.setTargetAtTime(0,t+.02,.03)}}
function beep(f,d){const c=AU.ctx;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type='square';g.gain.value=.12;g.gain.setTargetAtTime(0,c.currentTime+d,.03);o.connect(g);g.connect(AU.out);o.start();o.stop(c.currentTime+d+.2)}

/* ================= cartoon sound effects (synthesised, no files) ================= */
function sweep(f0,f1,d,type='square',vol=.12){const c=AU.ctx;if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AU.out);o.start(t);o.stop(t+d+.05)}
function noiseHit(d,f,q=1,vol=.25){const c=AU.ctx;if(!c||!AU.noise)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;s.buffer=AU.noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(g);g.connect(AU.out);s.start(t,Math.random());s.stop(t+d+.05)}
function sfxHop(k){if(k.human){sweep(260,520,.12,'triangle',.1)}}
function sfxTurbo(k,st){if(k.human){sweep([0,500,650,800][st],1600,.25,'sawtooth',.08);noiseHit(.5,1800,.8,.2)}}
function sfxPop(k){if(k.human)sweep(700,1400,.09,'square',.08)}
function sfxBonk(k){if(k.human){sweep(320,80,.22,'triangle',.25);noiseHit(.18,500,1.2,.3)}}
function sfxWhoosh(k){if(k.human)noiseHit(.7,900,.5,.3)}
