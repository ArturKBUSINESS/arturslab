/* ================= cockpit: wheel, dash and gloved hands ================= */
const RW=.15,GRIP=.0175;
let CG=null;
function buildCockpitGeos(){
 const out={};
 // rim core: anodised aluminium ring, visible at the top and bottom between the grips
 out.metal=[new THREE.TorusGeometry(RW,.0092,12,96)];
 // spokes: three-spoke plate with lightening holes
 const holes=(s,list)=>{list.forEach(([x,y,r])=>{const h=new THREE.Path();h.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(h)});return s};
 const ex=s=>{const g=new THREE.ExtrudeGeometry(s,{depth:.005,bevelEnabled:true,bevelThickness:.0012,bevelSize:.0012,bevelSegments:2,curveSegments:16});g.translate(0,0,-.0025);return g};
 const plate=[ex(rrShape(-.066,-.046,.132,.092,.02)),ex(holes(rrShape(.048,-.021,.106,.042,.014),[[.108,0,.011]])),ex(holes(rrShape(-.154,-.021,.106,.042,.014),[[-.108,0,.011]]))];
 const bs=new THREE.Shape();bs.moveTo(-.032,-.04);bs.lineTo(.032,-.04);bs.quadraticCurveTo(.024,-.1,.022,-.152);bs.lineTo(-.022,-.152);bs.quadraticCurveTo(-.024,-.1,-.032,-.04);holes(bs,[[0,-.098,.011]]);plate.push(ex(bs));
 out.plate=plate;
 // bolts and the quick-release boss
 const bolts=[];[[.074,.012],[.074,-.012],[-.074,.012],[-.074,-.012],[.012,-.062],[-.012,-.062],[.14,0],[-.14,0]].forEach(([x,y])=>{const b=new THREE.CylinderGeometry(.0042,.0042,.004,6);b.rotateX(Math.PI/2);b.translate(x,y,-.0052);bolts.push(b)});
 const boss=new THREE.CylinderGeometry(.024,.026,.045,24);boss.rotateX(Math.PI/2);boss.translate(0,0,.028);bolts.push(boss);
 out.bolts=bolts;
 // suede grips with finger ridges, slightly fatter on the driver side
 const gripArc=(c0,c1)=>{const pts=[];for(let i=0;i<=30;i++){const a=c0+(c1-c0)*i/30;pts.push(new THREE.Vector3(Math.cos(a)*RW,Math.sin(a)*RW,0))}const cv=new THREE.CatmullRomCurve3(pts);return shapeTube(cv,120,GRIP,16,u=>(.62+.38*smooth(0,.07,u)*smooth(1,.93,u))*(1+.06*Math.sin(u*Math.PI*26)*smooth(.1,.2,u)*smooth(.9,.8,u)))};
 out.grip=[gripArc(-1.05,1.05),gripArc(Math.PI-1.05,Math.PI+1.05)];
 // yellow 12 o'clock marker band
 const mk=[];for(let i=0;i<=8;i++){const a=Math.PI/2-.07+.14*i/8;mk.push(new THREE.Vector3(Math.cos(a)*RW,Math.sin(a)*RW,0))}out.mark=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mk),12,.0108,12,false);
 // dash unit body and its two buttons
 out.dash=mergeGeos([(()=>{const g=rbox(.138,.08,.026,.009);g.translate(0,.006,-.019);return g})(),...[-.028,.028].map(x=>{const b=new THREE.CylinderGeometry(.006,.006,.006,16);b.rotateX(Math.PI/2);b.translate(x,-.027,-.033);return b})]);
 // column
 const colg=new THREE.CylinderGeometry(.0125,.0125,.46,12);colg.rotateX(Math.PI/2);colg.translate(0,0,.28);out.column=colg;
 // gloves: built around the rim so the fingers wrap it like a real grip
 out.glove=[];out.acc=[];out.wrist=[];
 for(const sx of[1,-1]){
  const P=new THREE.Vector3(sx*RW,0,0),er=new THREE.Vector3(sx,0,0),ez=new THREE.Vector3(0,0,1),ey=new THREE.Vector3(0,1,0);
  const at=(deg,rho,y)=>{const p=deg*Math.PI/180;return P.clone().addScaledVector(er,Math.cos(p)*rho).addScaledVector(ez,Math.sin(p)*rho).addScaledVector(ey,y)};
  const F=[[.027,.0094,232],[.0085,.0101,240],[-.0095,.0095,234],[-.026,.0084,222]];
  F.forEach(([y,r,end],fi)=>{
   const pts=[at(-18,GRIP+r+.006,y*.9)];for(let t=0;t<=10;t++){const u=t/10;pts.push(at(8+(end-8)*u,GRIP+r*1.02-u*.0016,y-u*.0018))}
   const cv=new THREE.CatmullRomCurve3(pts);
   out.glove.push(shapeTube(cv,48,r,12,u=>(1-.16*u)*(1+.14*bump(u,.3,.05)+.11*bump(u,.62,.05))*(.85+.15*smooth(0,.06,u))));
   const tip=new THREE.SphereGeometry(r*.84,14,10),e=cv.getPointAt(1);tip.translate(e.x,e.y,e.z);out.glove.push(tip);
   const kn=new THREE.SphereGeometry(r*1.06,14,10),kp=at(4,GRIP+r+.002,y);kn.translate(kp.x,kp.y,kp.z);out.glove.push(kn);
  });
  // back of the hand: an ellipsoid lying on the outer, driver side of the rim
  const phi=-40*Math.PI/180,n=er.clone().multiplyScalar(Math.cos(phi)).addScaledVector(ez,Math.sin(phi)).normalize(),t=er.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(ez,Math.cos(phi)).normalize();
  const basis=new THREE.Matrix4().makeBasis(n,ey,t);
  const c=at(-40,GRIP+.019,.001).addScaledVector(t,-.014);
  const palm=new THREE.SphereGeometry(1,32,22);palm.scale(.02,.046,.052);palm.applyMatrix4(basis);palm.translate(c.x,c.y,c.z);out.glove.push(palm);
  const guard=rbox(.07,.05,.012,.005);guard.rotateY(Math.PI/2);guard.applyMatrix4(basis);const gp=c.clone().addScaledVector(n,.016).addScaledVector(t,.012);guard.translate(gp.x,gp.y,gp.z);out.acc.push(guard);
  // thumb hooks over the inner side onto the spoke, like a real 9-and-3 grip
  const th=new THREE.CatmullRomCurve3([at(-75,GRIP+.021,-.028),at(-110,GRIP+.016,-.02),at(-148,GRIP+.012,-.006),at(-182,GRIP+.012,.006),at(-200,GRIP+.013,.01)]);
  out.glove.push(shapeTube(th,36,.0108,12,u=>(1-.18*u)*(1+.12*bump(u,.45,.08))));const te=th.getPointAt(1),tt=new THREE.SphereGeometry(.009,12,10);tt.translate(te.x,te.y,te.z);out.glove.push(tt);
  // gauntlet cuff with a velcro strap in the kart colour
  const w0=c.clone().addScaledVector(t,-.05).addScaledVector(n,.002),dir=t.clone().multiplyScalar(-.85).addScaledVector(n,.32).addScaledVector(ey,-.18).normalize();
  const cuff=new THREE.CylinderGeometry(.036,.031,.075,20,1,true);cuff.translate(0,.0375,0);out.glove.push(orient(cuff,dir,w0));
  const strap=new THREE.CylinderGeometry(.0375,.0375,.018,20,1,true);strap.translate(0,.028,0);out.acc.push(orient(strap,dir,w0));
  const wrist=new THREE.SphereGeometry(.031,16,12);wrist.translate(w0.x,w0.y,w0.z);out.glove.push(wrist);
  out.wrist.push(w0.clone().addScaledVector(dir,.072));
 }
 out.glove=mergeGeos(out.glove);out.acc=mergeGeos(out.acc);out.metal=mergeGeos(out.metal);out.plate=mergeGeos(out.plate);out.bolts=mergeGeos(out.bolts);out.grip=mergeGeos(out.grip);
 // tyres and rims
 out.tyreF=tyreGeo(RF,.13,.064);out.tyreR=tyreGeo(RR,.2,.064);out.rimF=rimGeo(.064,.13);out.rimR=rimGeo(.064,.2);
 // limb segments, unit length along +y
 out.upper=new THREE.CylinderGeometry(.04,.05,1,18,1,true).translate(0,.5,0);
 out.fore=new THREE.CylinderGeometry(.031,.04,1,18,1,true).translate(0,.5,0);
 out.joint=new THREE.SphereGeometry(.041,16,12);
 out.band=new THREE.CylinderGeometry(.0335,.0345,.06,18,1,true).translate(0,.88,0);
 return out;
}
function plateTex(num,cls){const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d');g.fillStyle=cls===2?'#f2c81f':'#ffffff';g.beginPath();g.moveTo(24,8);g.lineTo(232,8);g.quadraticCurveTo(248,8,248,24);g.lineTo(248,168);g.quadraticCurveTo(248,184,232,184);g.lineTo(24,184);g.quadraticCurveTo(8,184,8,168);g.lineTo(8,24);g.quadraticCurveTo(8,8,24,8);g.fill();g.fillStyle='#000';g.font='900 150px "Big Shoulders Display", Archivo, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(num,128,104);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXANI;return t}
const tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3(),YUP=new THREE.Vector3(0,1,0);
function helmetTex(cfg){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),a=PALETTE[cfg.livery],b=cfg.livery===3?'#1f5fbf':'#f4f4f4';g.fillStyle=a;g.fillRect(0,0,256,128);
 if(cfg.helmet===1){g.fillStyle=b;g.fillRect(56,0,16,128);g.fillRect(184,0,16,128)}
 if(cfg.helmet===2){for(let y=0;y<4;y++)for(let x=0;x<16;x++)if((x+y)%2){g.fillStyle=b;g.fillRect(x*16,y*13,16,13)}}
 if(cfg.helmet===3){g.fillStyle=b;g.fillRect(64,0,128,128);g.fillStyle=a;g.fillRect(64,70,128,10)}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function treadGeo(R,w,rim){const g=tyreGeo(R,w,rim),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(y,z);if(r>R-.012&&Math.abs(x)<w/2-.01){const a=Math.atan2(y,z),q=Math.sin(a*22)>0?1:0,s=(r+.007*q)/r;p.setY(i,y*s);p.setZ(i,z*s)}}g.computeVertexNormals();return g}
let DG=null;
function lathe(pts,seg=28){return new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg)}
function driverGeos(){
 if(DG)return DG;DG={};
 DG.torso=lathe([[0,-.02],[.13,0],[.15,.06],[.152,.16],[.165,.28],[.192,.4],[.2,.45],[.18,.5],[.12,.54],[.06,.556],[0,.56]],32);DG.torso.scale(1,1,.68);
 DG.vest=lathe([[.158,.04],[.166,.1],[.172,.2],[.18,.3],[.176,.34]],32);DG.vest.scale(1.05,1,.74);
 DG.neck=new THREE.CylinderGeometry(.052,.058,.1,16);
 DG.collar=new THREE.TorusGeometry(.075,.022,10,24);DG.collar.rotateX(Math.PI/2);
 DG.delt=new THREE.SphereGeometry(.068,18,14);
 DG.shell=new THREE.SphereGeometry(.158,32,24);DG.shell.scale(1,1.05,1.12);
 DG.chin=new THREE.SphereGeometry(.12,24,16);DG.chin.scale(1.08,.62,.95);
 DG.visor=new THREE.SphereGeometry(.164,32,12,Math.PI/2-.95,1.9,1.2,.5);DG.visor.scale(1,1.05,1.12);
 DG.spoiler=rbox(.17,.028,.085,.012);
 DG.thigh=new THREE.CylinderGeometry(.062,.078,1,16,1,true).translate(0,.5,0);
 DG.shin=new THREE.CylinderGeometry(.044,.06,1,16,1,true).translate(0,.5,0);
 DG.knee=new THREE.SphereGeometry(.064,16,12);
 DG.boot=rbox(.11,.12,.24,.045);DG.sole=rbox(.115,.025,.25,.01);
 return DG;
}
function suitTex(cfg,num){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),base=PALETTE[cfg.suit],acc=PALETTE[cfg.livery];
 g.fillStyle=base;g.fillRect(0,0,512,256);
 g.fillStyle=acc;g.fillRect(116,0,22,256);g.fillRect(374,0,22,256);g.fillRect(0,96,512,10);
 g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,6,256);g.fillRect(506,0,6,256);
 g.fillStyle='#f4f4f4';g.beginPath();g.arc(256,60,44,0,7);g.fill();g.fillStyle='#111';g.font='900 56px "Big Shoulders Display", Archivo, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(num,256,64);
 g.fillStyle='rgba(255,255,255,.85)';g.fillRect(28,40,44,22);g.fillRect(440,40,44,22);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXANI;return t}
function makeKart(cfg,pi,label,num){
 if(!CG)CG=buildCockpitGeos();
 const color=PALETTE[cfg.livery],suitC=PALETTE[cfg.suit],body=cfg.body,Ty=TYRES[cfg.tyre];
 const g=new THREE.Group();g.rotation.order='YXZ';
 const paint=std({color:col(color),roughness:.22,metalness:.05}),frame=std({color:col('#3b3f43'),roughness:.32,metalness:.75}),steel=std({color:col('#c4cace'),roughness:.22,metalness:.95}),
  tyre=std({color:col('#171717'),roughness:.86,envMapIntensity:.4}),suit=std({color:col(suitC),roughness:.82,envMapIntensity:.5}),dark=std({color:col('#1d1f21'),roughness:.5,metalness:.1}),
  anod=std({color:col('#2b2e31'),roughness:.3,metalness:.85}),brushed=std({map:TEX.brushed,color:col('#d6dade'),roughness:.32,metalness:.9}),suede=std({map:TEX.suede,roughness:1,envMapIntensity:.25}),
  leather=std({map:TEX.leather,color:col('#5a5a60'),roughness:.5,envMapIntensity:.8}),mark=std({color:col('#f2c81f'),roughness:.5}),stripe=std({color:col(Ty.stripe),roughness:.6});
 const head=[];
 const add=(geo,mat,x=0,y=0,z=0,par=g)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);par.add(m);return m};
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.4),new THREE.MeshBasicMaterial({map:TEX.radial,color:0x000000,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
 // chassis
 add(rbox(.86,.03,1.5,.012),dark,0,.065,0);
 for(const s of[-1,1]){const t=add(new THREE.CylinderGeometry(.016,.016,1.7,10),frame,s*.42,.08,0);t.rotation.x=Math.PI/2;add(rbox(.04,.03,.5,.012),frame,s*.5,.09,-.06)}
 const fax=add(new THREE.CylinderGeometry(.018,.018,1.0,10),frame,0,.13,.52);fax.rotation.z=Math.PI/2;
 const rax=add(new THREE.CylinderGeometry(.025,.025,1.16,12),steel,0,RR,-.58);rax.rotation.z=Math.PI/2;
 // bodywork by body type
 if(body===1){for(const s of[-1,1])add(rbox(.2,.12,.7,.04),paint,s*.62,.15,-.04);add(rbox(.9,.14,.28,.05),paint,0,.14,.92);const d=add(rbox(.6,.05,.36,.02),paint,0,.24,.75);d.rotation.x=-.2;add(rbox(1.12,.07,.07,.03),steel,0,.17,-.98)}
 else if(body===2){for(const s of[-1,1]){add(rbox(.28,.16,1.02,.06),paint,s*.64,.16,-.08);const fin=add(rbox(.03,.12,.32,.012),paint,s*.72,.27,-.42);fin.rotation.x=.2}
  add(rbox(1.08,.18,.46,.07),paint,0,.15,1.0);add(rbox(1.14,.03,.12,.012),dark,0,.075,1.21);const d=add(rbox(.82,.05,.5,.02),paint,0,.26,.74);d.rotation.x=-.18;add(rbox(1.38,.22,.18,.05),paint,0,.2,-1.02)}
 else if(body===3){for(const s of[-1,1]){add(rbox(.34,.2,.9,.05),paint,s*.66,.17,-.06);const nb=add(new THREE.CylinderGeometry(.03,.03,.9,12),steel,s*.88,.2,-.02);nb.rotation.x=Math.PI/2}
  add(rbox(1.04,.17,.34,.06),paint,0,.15,.94);const fb=add(new THREE.CylinderGeometry(.036,.036,1.28,14),steel,0,.19,1.14);fb.rotation.z=Math.PI/2;const d=add(rbox(.78,.05,.42,.02),paint,0,.25,.76);d.rotation.x=-.2;add(rbox(1.34,.14,.14,.04),steel,0,.18,-1.0)}
 else{for(const s of[-1,1])add(rbox(.27,.15,.84,.05),paint,s*.64,.16,-.06);add(rbox(1.04,.17,.34,.06),paint,0,.15,.94);const d=add(rbox(.78,.05,.42,.02),paint,0,.25,.76);d.rotation.x=-.2;add(rbox(1.2,.08,.08,.03),steel,0,.17,-.98)}
 const fp=add(rbox(.4,.25,.03,.012),paint,0,.36,.6);fp.rotation.x=-.45;
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(.22,.165),new THREE.MeshStandardMaterial({map:plateTex(num,S.cls),roughness:.5}));pl.position.set(0,.005,.0165);fp.add(pl);
 add(rbox(.44,.08,.42,.03),dark,0,.15,-.28);
 const back=add(rbox(.44,.48,.06,.03),dark,0,.38,-.5);back.rotation.x=-.25;
 add(rbox(.24,.28,.3,.04),steel,-.4,.27,-.5);const ex=add(new THREE.CylinderGeometry(.045,.05,.42,12),steel,-.4,.44,-.7);ex.rotation.x=1.2;
 add(rbox(.12,.04,.1,.01),steel,0,.11,.58);
 // nitro flame out of the exhaust, shield bubble round the kart
 const fg=new THREE.ConeGeometry(.07,.55,14,1,true);fg.translate(0,.275,0);fg.rotateX(-Math.PI/2-.37);
 const flame=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:new THREE.Color('#7fc4ff'),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));flame.position.set(-.4,.52,-.9);flame.visible=false;g.add(flame);
 const inner=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:col('#ffb35a'),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));inner.scale.set(.55,.6,.55);flame.add(inner);
 const bubble=new THREE.Mesh(new THREE.SphereGeometry(1,32,22),bubbleMat());bubble.scale.set(1.05,.78,1.5);bubble.position.y=.55;bubble.visible=false;g.add(bubble);head.push(bubble);
 // wheels, with a coloured compound stripe on the sidewall
 const wheels=[],front=[];if(!CG.treadR){CG.treadR=treadGeo(RR,.2,.064);CG.treadF=treadGeo(RF,.13,.064)}
 const wheel=(x,z,isF)=>{const r=isF?RF:RR,w=isF?.13:.2,piv=new THREE.Group();piv.position.set(x,r,z);g.add(piv);const spin=new THREE.Group();piv.add(spin);
  spin.add(new THREE.Mesh(cfg.tyre===3?(isF?CG.treadF:CG.treadR):(isF?CG.tyreF:CG.tyreR),tyre));const rim=new THREE.Mesh(isF?CG.rimF:CG.rimR,steel);rim.scale.x=Math.sign(x);spin.add(rim);
  const st=new THREE.Mesh(new THREE.TorusGeometry(r*.78,.0055,6,40),stripe);st.rotation.y=Math.PI/2;st.position.x=Math.sign(x)*(w/2+.001);spin.add(st);
  (isF?front:wheels).push(isF?piv:spin);if(isF)wheels.push(spin)};
 wheel(.57,.55,1);wheel(-.57,.55,1);wheel(.62,-.58,0);wheel(-.62,-.58,0);
 // driver legs and boots
 const DGs=driverGeos(),leg=(a,b,geo)=>{const d=tmpV.subVectors(b,a),m=new THREE.Mesh(geo,suit);m.position.copy(a);m.scale.y=d.length();m.quaternion.setFromUnitVectors(YUP,d.clone().normalize());g.add(m)};
 for(const s of[-1,1]){const hip=new THREE.Vector3(s*.11,.24,-.26),knee=new THREE.Vector3(s*.17,.41,.2),ank=new THREE.Vector3(s*.13,.2,.58);leg(hip,knee,DGs.thigh);leg(knee,ank,DGs.shin);add(DGs.knee,suit,knee.x,knee.y,knee.z);
  const boot=add(DGs.boot,dark,ank.x,ank.y+.02,ank.z+.07);boot.rotation.x=-.55;const sole=add(DGs.sole,std({color:col('#d8dde0'),roughness:.7}),0,-.065,0,boot)}
 // steering wheel assembly
 const sw=new THREE.Group();sw.position.set(0,.6,.12);sw.rotation.x=.6;g.add(sw);
 const swr=new THREE.Group();sw.add(swr);
 add(CG.column,frame,0,0,0,sw);
 add(CG.metal,anod,0,0,0,swr);add(CG.plate,brushed,0,0,0,swr);add(CG.bolts,frame,0,0,0,swr);add(CG.grip,suede,0,0,0,swr);add(CG.mark,mark,0,0,0,swr);add(CG.dash,dark,0,0,0,swr);
 let dash=null;
 if(pi>=0){const c=document.createElement('canvas');c.width=320;c.height=160;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXANI;dash={c,ctx:c.getContext('2d'),tex:t,last:0};
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(.116,.058),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));scr.rotation.y=Math.PI;scr.position.set(0,.008,-.0325);swr.add(scr)}
 else{const scr=new THREE.Mesh(new THREE.PlaneGeometry(.116,.058),new THREE.MeshBasicMaterial({color:0x06090a}));scr.rotation.y=Math.PI;scr.position.set(0,.008,-.0325);swr.add(scr)}
 add(CG.glove,leather,0,0,0,swr);add(CG.acc,paint,0,0,0,swr);
 const anchors=CG.wrist.map(p=>{const o=new THREE.Object3D();o.position.copy(p);swr.add(o);return o});
 const arms={anchors,sAnch:null,shoulder:[new THREE.Vector3(.25,.84,-.42),new THREE.Vector3(-.25,.84,-.42)],hint:[new THREE.Vector3(1,-.3,-.25),new THREE.Vector3(-1,-.3,-.25)],upper:[],fore:[],elbow:[]};
 const sleeve=std({color:col(suitC).multiplyScalar(.75),roughness:.8,envMapIntensity:.5});for(let s=0;s<2;s++){arms.upper.push(add(CG.upper,sleeve));const f=add(CG.fore,sleeve);const band=new THREE.Mesh(CG.band,paint);f.add(band);arms.fore.push(f);arms.elbow.push(add(CG.joint,sleeve))}
 // the driver: shaped torso, rib protector, neck brace collar and a full-face helmet. Hidden from their own camera.
 const D=driverGeos(),body2=std({map:suitTex(cfg,num),roughness:.8,envMapIntensity:.5}),carbon=std({color:col('#202326'),roughness:.35,metalness:.4});
 const torsoG=new THREE.Group();torsoG.position.set(0,.24,-.4);torsoG.rotation.x=-.14;g.add(torsoG);
 const torso=add(D.torso,body2,0,0,0,torsoG);head.push(torso);
 const vest=add(D.vest,carbon,0,0,0,torsoG);head.push(vest);
 for(const s2 of[-1,1]){const dl=add(D.delt,suit,s2*.19,.47,0,torsoG);dl.scale.set(1,.9,.95);head.push(dl)}
 const neck=add(D.neck,suit,0,.58,0,torsoG);head.push(neck);const collar=add(D.collar,carbon,0,.56,0,torsoG);head.push(collar);
 const headG=new THREE.Group();headG.position.set(0,.72,.02);torsoG.add(headG);
 const helmMat=std({map:helmetTex(cfg),roughness:.15,metalness:.05});
 head.push(add(D.shell,helmMat,0,0,0,headG),add(D.chin,helmMat,0,-.085,.07,headG));
 const visor=add(D.visor,std({color:col('#16222e'),roughness:.04,metalness:.95}),0,0,0,headG);head.push(visor);
 const spo=add(D.spoiler,helmMat,0,.11,-.13,headG);spo.rotation.x=.5;head.push(spo);
 const sAnch=[.2,-.2].map(x=>{const o=new THREE.Object3D();o.position.set(x,.46,.02);torsoG.add(o);return o});
 if(label){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(14,8,100,48);x.fillStyle=['#eeeeee','#f2b705','#14a3b8'].includes(color)?'#000':'#fff';x.font='900 40px "Big Shoulders Display", sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(label,64,34);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false}));sp.scale.set(.9,.45,1);sp.position.set(0,1.55,-.42);g.add(sp);head.push(sp)}
 g.traverse(o=>{if(o.isMesh&&o!==sh&&o!==bubble&&o!==flame&&o!==inner&&o.material!==INK&&!o.material.isMeshToonMaterial&&!o.isLineSegments){o.castShadow=true;o.receiveShadow=true}});
 if(pi>=0)head.forEach(h=>h.traverse(o=>o.layers.set(1+pi)));
 arms.sAnch=sAnch;
 const bstars=[0,1,2].map(()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture(),transparent:true,depthWrite:false}));sp.scale.setScalar(.3);sp.visible=false;g.add(sp);return sp});
 const cloud=cloudMesh();cloud.position.set(0,2.15,.5);g.add(cloud);
 return{g,wheels,front,sw,swr,arms,dash,flame,bubble,bstars,cloud,color,torsoG,headG};
}
function disposeKart(P){P.g.traverse(o=>{if(o.material&&!o.isSprite){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map&&m.map!==TEX.radial&&m.map!==TEX.brushed&&m.map!==TEX.suede&&m.map!==TEX.leather)m.map.dispose();m.dispose()})}if(o.geometry&&!Object.values(CG).includes(o.geometry))o.geometry.dispose()});if(P.dash)P.dash.tex.dispose()}
function ik(s,w,L1,L2,hint,out){const d=tmpV2.subVectors(w,s);const D=Math.min(d.length(),L1+L2-.002);d.normalize();const a=(L1*L1-L2*L2+D*D)/(2*D),hh=Math.sqrt(Math.max(0,L1*L1-a*a));const p=hint.clone().addScaledVector(d,-hint.dot(d)).normalize();return out.copy(s).addScaledVector(d,a).addScaledVector(p,hh)}
function place(m,a,b){const d=tmpV2.subVectors(b,a),l=d.length();m.position.copy(a);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(YUP,d.multiplyScalar(1/l))}
function updateArms(k){const A=k.parts.arms,g=k.g;g.updateMatrixWorld(true);const el=new THREE.Vector3();for(let s=0;s<2;s++){if(A.sAnch){A.sAnch[s].getWorldPosition(A.shoulder[s]);g.worldToLocal(A.shoulder[s])}const w=A.anchors[s].getWorldPosition(new THREE.Vector3());g.worldToLocal(w);ik(A.shoulder[s],w,.31,.3,A.hint[s],el);place(A.upper[s],A.shoulder[s],el);place(A.fore[s],el,w);A.elbow[s].position.copy(el)}}

/* ================= the wheel's dash (MyChron-style) ================= */
function drawDash(k){
 const D=k.parts.dash,x=D.ctx,C=CLASSES[S.cls],E=C.eng,W=320,H=160,rpm=k.rpmD;
 x.fillStyle='#050708';x.fillRect(0,0,W,H);
 const frac=rpm/C.shift,blink=frac>.985&&(performance.now()/90|0)%2;
 for(let i=0;i<10;i++){const on=frac>.7+i*.03,cc=i<4?'#29e04a':i<7?'#ff3424':'#3b7bff';x.fillStyle=blink?'#3b7bff':on?cc:'#15191b';x.beginPath();x.arc(34+i*28,16,9,0,7);x.fill()}
 x.fillStyle='#16201c';x.fillRect(10,32,W-20,4);x.fillStyle=frac>.97?'#ff3424':'#f2f4f5';x.fillRect(10,32,(W-20)*clamp(rpm/(E.limit*1.02),0,1),4);
 x.fillStyle='#f2f4f5';x.textBaseline='alphabetic';
 const big=E.G.length>1?String(k.gear+1):String(Math.round(Math.abs(k.vL)*3.6));
 x.font='900 86px "Big Shoulders Display", Archivo, sans-serif';x.textAlign='center';x.fillText(big,W/2,122);
 x.font='800 30px "Big Shoulders Display", Archivo, sans-serif';x.textAlign='left';
 if(E.G.length>1){x.fillText(Math.round(Math.abs(k.vL)*3.6),14,82);x.font='600 14px Archivo, sans-serif';x.fillText('km/h',14,98)}else{x.font='600 14px Archivo, sans-serif';x.fillText('km/h',14,82)}
 x.font='800 30px "Big Shoulders Display", Archivo, sans-serif';x.textAlign='right';x.fillText(Math.round(rpm/10)*10,W-14,82);x.font='600 14px Archivo, sans-serif';x.fillText('rpm',W-14,98);
 const dl=k.delta;x.textAlign='left';x.font='800 28px "Big Shoulders Display", Archivo, sans-serif';
 if(dl!=null&&isFinite(dl)){x.fillStyle=dl<=0?'#29e04a':'#ff4a3a';x.fillText((dl<=0?'−':'+')+Math.abs(dl).toFixed(2),14,148)}else{x.fillStyle='#8c969c';x.fillText(k.lap>=1?'Lap '+Math.min(k.lap,S.laps):'Grid',14,148)}
 const tt=k.tT;x.textAlign='right';x.fillStyle=tt<45?'#7fb8ff':tt>80?'#ff4a3a':'#29e04a';x.fillText(Math.round(tt)+'°',W-14,148);x.font='600 12px Archivo, sans-serif';x.fillStyle='#8c969c';x.fillText('tyres',W-58,146);
 D.tex.needsUpdate=true;
}
