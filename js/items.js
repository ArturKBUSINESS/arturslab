/* ================= power-ups: cartoon look ================= */
// toon shading with three flat bands, plus an ink outline drawn from the back faces
const TOON_GRAD=(()=>{const d=new Uint8Array([70,70,70,255,160,160,160,255,255,255,255,255]);const t=new THREE.DataTexture(d,3,1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t})();
const toon=(c,o={})=>new THREE.MeshToonMaterial(Object.assign({color:col(c),gradientMap:TOON_GRAD},o));
const INK=new THREE.MeshBasicMaterial({color:0x0d0d10,side:THREE.BackSide});
function ink(mesh,s=1.08){const o=new THREE.Mesh(mesh.geometry,INK);o.scale.setScalar(s);mesh.add(o);return mesh}
function eyes(par,y,z,size,angry=true){const w=new THREE.SphereGeometry(size,16,12),p=new THREE.SphereGeometry(size*.48,12,10),wm=toon('#ffffff'),pm=new THREE.MeshBasicMaterial({color:0x111111});
 for(const s of[-1,1]){const e=ink(new THREE.Mesh(w,wm),1.12);e.position.set(s*size*1.15,y,z);e.scale.set(1,1.15,.6);par.add(e);const pp=new THREE.Mesh(p,pm);pp.position.set(s*size*1.05,y-size*.1,z+size*.48);par.add(pp);
  if(angry){const b=new THREE.Mesh(new THREE.BoxGeometry(size*1.7,size*.38,size*.3),pm);b.position.set(s*size*1.15,y+size*1.25,z+size*.2);b.rotation.z=-s*.42;par.add(b)}}}
let starTex=null;
function starTexture(){if(starTex)return starTex;starTex=ctex(64,64,(g)=>{g.clearRect(0,0,64,64);g.translate(32,32);g.beginPath();for(let i=0;i<10;i++){const r=i%2?11:28,a=i/10*Math.PI*2-Math.PI/2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fillStyle='#fff6a8';g.fill();g.lineWidth=4;g.strokeStyle='#111';g.stroke()});starTex.wrapS=starTex.wrapT=THREE.ClampToEdgeWrapping;return starTex}
function burstTexture(word,fill){return ctex(256,160,(g)=>{g.clearRect(0,0,256,160);g.translate(128,80);g.beginPath();for(let i=0;i<24;i++){const r=i%2?46:76,a=i/24*Math.PI*2;g.lineTo(Math.cos(a)*r*1.5,Math.sin(a)*r)}g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=7;g.strokeStyle='#111';g.stroke();
 g.font='900 54px "Big Shoulders Display", Archivo, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='#111';g.strokeText(word,0,4);g.fillStyle='#fff';g.fillText(word,0,4)})}
const BURSTS={};
function comic(x,y,z,word,fill){const key=word;if(!BURSTS[key]){BURSTS[key]=burstTexture(word,fill);BURSTS[key].wrapS=BURSTS[key].wrapT=THREE.ClampToEdgeWrapping}
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:BURSTS[key],depthTest:false,transparent:true}));sp.position.set(x,y+1.4,z);sp.renderOrder=10;root.add(sp);world.fx.push({m:sp,t:0,life:.9,kind:'burst'})}
function sparkleBurst(x,y,z,n=10){for(let i=0;i<n;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture(),transparent:true,depthWrite:false}));sp.position.set(x,y,z);const a=Math.random()*Math.PI*2,u=Math.random()*2+1.5;sp.scale.setScalar(.35);root.add(sp);world.fx.push({m:sp,t:0,life:.7,kind:'spark',vx:Math.cos(a)*u,vy:Math.random()*3+1.5,vz:Math.sin(a)*u})}}

/* ================= item box ================= */
let boxTex=null;
function itemBoxTexture(){
 if(boxTex)return boxTex;
 boxTex=ctex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);['#ff4d6d','#ffb703','#fff35c','#3ddc97','#3aa0ff','#9b5de5','#ff4d6d'].forEach((c,i,a)=>gr.addColorStop(i/(a.length-1),c));g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<14;i++){g.beginPath();g.arc(Math.random()*w,Math.random()*h,3+Math.random()*5,0,7);g.fill()}
  g.lineWidth=14;g.strokeStyle='#fff';g.strokeRect(14,14,w-28,h-28);
  g.translate(w/2,h/2);g.beginPath();for(let i=0;i<10;i++){const r=i%2?30:72,a=i/10*Math.PI*2-Math.PI/2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=10;g.strokeStyle='#111';g.stroke()});
 return boxTex;
}
function setupBoxes(){
 const T=TR,geo=rbox(.95,.95,.95,.16),core=new THREE.IcosahedronGeometry(.22,1);
 world.boxes=[];world.hazards=[];world.pucks=[];world.fx=[];
 const tex=itemBoxTexture();
 [.2,.48,.76].forEach(f=>{const i=Math.floor(T.N*f);[-.33,-.11,.11,.33].forEach((o,j)=>{
  const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:.88,depthWrite:false});
  const m=new THREE.Mesh(geo,mat);const outl=new THREE.Mesh(geo,INK);outl.scale.setScalar(1.07);m.add(outl);
  const c=new THREE.Mesh(core,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));m.add(c);
  const stars=[0,1].map(()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture(),transparent:true,depthWrite:false}));sp.scale.setScalar(.26);root.add(sp);return sp});
  const d=o*T.W,x=T.px[i]+T.rx[i]*d,z=T.pz[i]+T.rz[i]*d,y=T.py[i]+T.bk[i]*d;m.position.set(x,y+1,z);root.add(m);
  world.boxes.push({m,mat,core:c,stars,x,y,z,idx:i,phase:j*.8+f*7,down:0})})});
 world.boxes.forEach(b=>{b.m.visible=!!S.items;b.stars.forEach(s=>s.visible=!!S.items)});
}
function clearItems(){
 if(!world.boxes)return;
 [...world.hazards,...world.pucks,...world.fx].forEach(h=>{root.remove(h.m);if(h.glow)root.remove(h.glow)});world.hazards=[];world.pucks=[];world.fx=[];
 world.boxes.forEach(b=>{b.down=0;b.m.visible=!!S.items;b.stars.forEach(s=>s.visible=!!S.items)});
}

/* ================= hazards and projectiles ================= */
function oilMesh(){
 const g=new THREE.Group(),sh=new THREE.Shape();for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,r=1.15+Math.sin(a*3)*.18+Math.sin(a*5+1)*.1;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
 const geo=new THREE.ShapeGeometry(sh,4);geo.rotateX(-Math.PI/2);
 const rim=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x0d0d10,polygonOffset:true,polygonOffsetFactor:-2}));rim.scale.setScalar(1.08);g.add(rim);
 const top=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({color:col('#17142a'),specular:col('#b9a8ff'),shininess:120,polygonOffset:true,polygonOffsetFactor:-3}));top.position.y=.006;g.add(top);
 const shine=new THREE.Mesh(new THREE.CircleGeometry(.22,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc9bcff,transparent:true,opacity:.85,polygonOffset:true,polygonOffsetFactor:-4}));shine.scale.set(1.8,1,.7);shine.position.set(-.3,.012,-.25);g.add(shine);
 const dot=new THREE.Mesh(new THREE.CircleGeometry(.08,14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-4}));dot.position.set(.35,.012,.2);g.add(dot);
 g.userData.bubbles=[0,1,2].map(i=>{const b=ink(new THREE.Mesh(new THREE.SphereGeometry(.09+i*.03,14,10),new THREE.MeshPhongMaterial({color:col('#17142a'),specular:0xffffff,shininess:90})),1.12);b.position.set(Math.cos(i*2.1)*.5,.05,Math.sin(i*2.1)*.5);g.add(b);return b});
 return g;
}
function coneMesh(){
 const g=new THREE.Group(),o=toon('#ff7a1a'),wh=toon('#ffffff');
 const c=ink(new THREE.Mesh(new THREE.ConeGeometry(.27,.78,28),o),1.07);c.position.y=.45;g.add(c);
 const band=new THREE.Mesh(new THREE.CylinderGeometry(.165,.205,.13,28,1,true),wh);band.position.y=.38;g.add(band);
 const base=ink(new THREE.Mesh(rbox(.6,.07,.6,.025),o),1.06);base.position.y=.035;g.add(base);
 eyes(g,.58,.13,.055);
 return g;
}
function orbMesh(){
 const g=new THREE.Group(),core=ink(new THREE.Mesh(new THREE.SphereGeometry(.26,24,16),toon('#2a8cff')),1.08);g.add(core);
 const sp=new THREE.ConeGeometry(.07,.2,10);sp.translate(0,.3,0);const spO=sp.clone().translate(0,-.3,0).scale(1.3,1.18,1.3).translate(0,.29,0);const sm=toon('#ffd23a');
 const ico=new THREE.IcosahedronGeometry(1,0).attributes.position,seen=new Set();
 for(let i=0;i<ico.count;i++){const v=new THREE.Vector3().fromBufferAttribute(ico,i).normalize(),key=v.toArray().map(x=>x.toFixed(2)).join();if(seen.has(key))continue;seen.add(key);const m=new THREE.Mesh(sp,sm);m.add(new THREE.Mesh(spO,INK));m.quaternion.setFromUnitVectors(YUP,v);core.add(m)}
 eyes(g,.05,.22,.06);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.radial,color:col('#4aa8ff'),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));glow.scale.set(1.9,1.9,1);g.add(glow);
 const arcs=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3)),new THREE.LineBasicMaterial({color:0xfff36b}));g.add(arcs);
 g.userData={core,arcs};return g;
}
function cloudMesh(){
 const g=new THREE.Group(),m=toon('#3f4656');
 [[0,0,0,.5],[.45,-.05,0,.38],[-.45,-.05,0,.38],[.2,.25,0,.36],[-.22,.22,0,.34]].forEach(([x,y,z,r])=>{const s=ink(new THREE.Mesh(new THREE.SphereGeometry(r,18,14),m),1.07);s.position.set(x,y,z);s.scale.z=.75;g.add(s)});
 eyes(g,.02,.36,.07);
 const n=40,pos=new Float32Array(n*6);for(let i=0;i<n;i++){const x=(Math.random()-.5)*1.3,z=(Math.random()-.5)*.7,y=-Math.random()*1.6;pos.set([x,y,z,x,y-.18,z],i*6)}
 const rain=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pos,3)),new THREE.LineBasicMaterial({color:0x7fc4ff,transparent:true,opacity:.85}));rain.position.y=-.3;g.add(rain);
 const bolt=new THREE.Mesh(new THREE.PlaneGeometry(.28,.7),new THREE.MeshBasicMaterial({map:ctex(64,128,(q)=>{q.clearRect(0,0,64,128);q.beginPath();q.moveTo(40,0);q.lineTo(14,64);q.lineTo(32,64);q.lineTo(20,128);q.lineTo(52,52);q.lineTo(34,52);q.lineTo(50,0);q.closePath();q.fillStyle='#ffe14a';q.fill();q.lineWidth=4;q.strokeStyle='#111';q.stroke()}),transparent:true,side:THREE.DoubleSide,depthWrite:false}));bolt.position.y=-.65;bolt.visible=false;g.add(bolt);
 g.userData={rain,bolt,mat:m};g.visible=false;return g;
}
function bubbleMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0}},
 vertexShader:'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform float t;varying vec3 vN,vV;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}void main(){float r=pow(1.-abs(dot(vN,vV)),2.2);vec3 c=mix(vec3(.5,.85,1.),hue(fract(t*.25+vN.y*.5)),.6);gl_FragColor=vec4(c*(r*1.4+.06),1.);}'})}

/* ================= game logic ================= */
function pickItem(k){
 const n=karts.length,f=(k.place-1)/Math.max(1,n-1);
 const tab=f<.25?{cone:35,oil:30,shield:20,nitro:15}:f<.6?{nitro:30,puck:22,oil:15,cone:12,shield:11,nitro3:10}:{nitro3:28,puck:25,rain:k.place>2?18:0,nitro:22,shield:7};
 let tot=0;for(const q in tab)tot+=tab[q];let r=Math.random()*tot;for(const q in tab){r-=tab[q];if(r<=0)return q}return 'nitro';
}
function spinOut(k,dur,keep){if(k.drifting)endDrift(k,false);const t=k.tough||1;k.spinOutT=dur/t;k.spinDir=Math.random()<.5?-1:1;const kk=1-(1-keep)/t;k.vx*=kk;k.vz*=kk;k.wa*=kk;k.hit=Math.max(k.hit,.7)}
function struck(k,kind){
 if(k.shieldT>0){k.shieldT=0;comic(k.x,k.y,k.z,'BLOCK','#7fd6ff');if(k.human)say(k,'Shield took the hit','',1.2,'#9cc8ff');sfxPop(k);return}
 if(kind==='oil'){spinOut(k,1.1,.8);k.oilT=1;comic(k.x,k.y,k.z,'SPLAT','#b9a8ff');if(k.human)say(k,'Oil','You spun',1.2,'#ffc2ba')}
 if(kind==='cone'){const kk=1-.38/(k.tough||1);k.vx*=kk;k.vz*=kk;k.wa*=kk;k.hit=1;comic(k.x,k.y,k.z,'BONK','#ffb703');if(k.human)say(k,'Bonk','Hit a cone',1.1,'#ffc2ba')}
 if(kind==='puck'){spinOut(k,1.3,.45);comic(k.x,k.y,k.z,'ZAP','#ffe14a');if(k.human)say(k,'Zapped','Shock orb hit you',1.3,'#ffc2ba')}
 sfxBonk(k);
}
function spawnHazard(kind,k,back){
 const fx=Math.sin(k.h),fz=Math.cos(k.h),x=k.x-fx*back,z=k.z-fz*back,m=kind==='oil'?oilMesh():coneMesh();
 const hz={kind,m,x,z,owner:k,age:0,r:kind==='oil'?1.2:.5,fly:null};
 const tmp={x,z,idx:k.idx};locate(tmp);hz.idx=tmp.idx;hz.d=tmp.d;hz.y=tmp.y;m.position.set(x,tmp.y+.015,z);m.rotation.y=k.h+Math.PI;
 m.scale.setScalar(.2);hz.pop=0;root.add(m);world.hazards.push(hz);
}
function spawnPuck(k){
 const target=karts.find(o=>o.place===k.place-1&&!o.finished)||null,m=orbMesh();root.add(m);
 world.pucks.push({m,owner:k,target,s:k.idx+k.frac+2,d:k.d,life:9,age:0,x:k.x,y:k.y,z:k.z});
}
function useItem(k){
 const id=k.item;if(!id||k.rollT>0)return;
 if(id==='nitro'||id==='nitro3'){k.nitroT=2;sfxWhoosh(k);if(id==='nitro3'){k.itemN--;if(k.itemN<=0)k.item=null}else k.item=null;return}
 k.item=null;
 if(id==='oil')spawnHazard('oil',k,2.6);
 else if(id==='cone')spawnHazard('cone',k,2.1);
 else if(id==='puck')spawnPuck(k);
 else if(id==='shield')k.shieldT=8;
 else if(id==='rain')karts.forEach(o=>{if(o!==k&&o.place<k.place){if(o.shieldT>0){o.shieldT=0}else{o.wetT=4.5;if(o.human)say(o,'Storm cloud','Less grip for a few seconds',1.6,'#9cc8ff')}}});
 sfxPop(k);
}
function aiItem(k,dt){
 if(!k.item||k.rollT>0)return;
 k.itemHold+=dt;if(k.itemCd>0){k.itemCd-=dt;return}
 const N=TR.N,ahead=karts.find(o=>o.place===k.place-1),behind=karts.find(o=>o.place===k.place+1);
 const gA=ahead?ahead.dist-k.dist:1e9,gB=behind?k.dist-behind.dist:1e9;let go=false;
 if(k.item==='nitro'||k.item==='nitro3'){let mk=0;for(let s=0;s<60;s++)mk=Math.max(mk,Math.abs(TR.k[(k.idx+s)%N]));go=mk<1/90&&k.vL>8&&!k.drifting}
 else if(k.item==='oil'||k.item==='cone')go=gB<14||k.itemHold>9;
 else if(k.item==='puck')go=gA<70;
 else if(k.item==='shield')go=k.itemHold>4||world.pucks.some(p=>p.target===k);
 else go=true;
 if(go){useItem(k);k.itemCd=.6+Math.random()*1.2;k.itemHold=0}
}
function itemsStep(dt){
 for(const k of karts){
  k.nitroT=Math.max(0,k.nitroT-dt);k.shieldT=Math.max(0,k.shieldT-dt);k.wetT=Math.max(0,k.wetT-dt);k.oilT=Math.max(0,k.oilT-dt);k.spinOutT=Math.max(0,k.spinOutT-dt);k.mtT=Math.max(0,k.mtT-dt);
  if(k.rollT>0){k.rollT-=dt;k.rollTick=(k.rollTick||0)+dt;if(k.rollTick>.08){k.rollTick=0;if(k.human)beep(1200+Math.random()*400,.02)}if(k.rollT<=0){k.item=k.pending;k.itemN=k.item==='nitro3'?3:1;k.itemHold=0;sfxPop(k)}}
 }
 if(!S.items||!world.boxes)return;
 const T=TR,N=T.N;
 for(const b of world.boxes){
  if(b.down>0){b.down-=dt;if(b.down<=0){b.m.visible=true;b.stars.forEach(s=>s.visible=true);b.m.scale.setScalar(.1)}continue}
  for(const k of karts){const dx=k.x-b.x,dz=k.z-b.z;if(dx*dx+dz*dz<1.4){b.down=3.5;b.m.visible=false;b.stars.forEach(s=>s.visible=false);sparkleBurst(b.x,b.y+1,b.z,9);if(!k.item&&k.rollT<=0){k.pending=pickItem(k);k.rollT=1.3}if(k.human)beep(1500,.05);break}}
 }
 for(let i=world.hazards.length-1;i>=0;i--){const hz=world.hazards[i];hz.age+=dt;
  if(hz.fly){hz.fly.t-=dt;hz.m.position.x+=hz.fly.vx*dt;hz.m.position.z+=hz.fly.vz*dt;hz.fly.vy-=G*dt;hz.m.position.y+=hz.fly.vy*dt;hz.m.rotation.x+=9*dt;hz.m.rotation.z+=6*dt;if(hz.fly.t<=0){root.remove(hz.m);world.hazards.splice(i,1)}continue}
  if(hz.age>40){root.remove(hz.m);world.hazards.splice(i,1);continue}
  for(const k of karts){if(k===hz.owner&&hz.age<.8)continue;const dx=k.x-hz.x,dz=k.z-hz.z,rr=hz.r+.55;if(dx*dx+dz*dz<rr*rr){struck(k,hz.kind);
   if(hz.kind==='cone'){const s=Math.max(4,Math.abs(k.vL));hz.fly={t:.9,vx:Math.sin(k.h)*s*.7,vz:Math.cos(k.h)*s*.7,vy:4};hz.idx=-999}else{root.remove(hz.m);world.hazards.splice(i,1)}break}}
 }
 for(let i=world.pucks.length-1;i>=0;i--){const p=world.pucks[i];p.age+=dt;p.life-=dt;
  p.s+=48*dt/T.ds;if(p.target)p.d=lerp(p.d,p.target.d,1-Math.exp(-4*dt));
  const s=((p.s%N)+N)%N,i0=Math.floor(s),i1=(i0+1)%N,f=s-i0;
  p.x=lerp(T.px[i0],T.px[i1],f)+T.rx[i0]*p.d;p.z=lerp(T.pz[i0],T.pz[i1],f)+T.rz[i0]*p.d;p.y=lerp(T.py[i0],T.py[i1],f)+T.bk[i0]*p.d+.42;p.h=T.hd[i0];
  let hitK=null;
  for(const k of karts){if(k===p.owner&&p.age<1)continue;if(p.target&&k!==p.target&&p.age<.5)continue;const dx=k.x-p.x,dz=k.z-p.z;if(dx*dx+dz*dz<1.6){hitK=k;break}}
  if(hitK){struck(hitK,'puck');sparkleBurst(p.x,p.y,p.z,8);p.life=0}
  if(p.life<=0){root.remove(p.m);world.pucks.splice(i,1)}
 }
}
function itemsVisual(t,dt=.016){
 if(world.boxes)for(const b of world.boxes){if(!b.m.visible)continue;const sc=Math.min(1,b.m.scale.x+dt*3);b.m.scale.setScalar(sc);b.m.position.y=b.y+1+Math.sin(t*2+b.phase)*.1;b.m.rotation.y=t*.9+b.phase;b.m.rotation.x=Math.sin(t*.7+b.phase)*.35;
  b.mat.map.offset.set((t*.12)%1,(t*.08)%1);b.core.material.color.setHSL((t*.3+b.phase*.1)%1,1,.65);
  b.stars.forEach((s,i)=>{const a=t*2.2+b.phase+i*Math.PI;s.position.set(b.x+Math.cos(a)*.75,b.m.position.y+Math.sin(t*3+i)*.25,b.z+Math.sin(a)*.75);s.material.rotation=t*3})}
 if(world.pucks)for(const p of world.pucks){p.m.position.set(p.x,p.y+Math.sin(t*10)*.05,p.z);p.m.rotation.y=p.h;const u=p.m.userData;u.core.rotation.x=t*8;u.core.rotation.z=t*5;
  const a=u.arcs.geometry.attributes.position;for(let i=0;i<6;i++){const th=Math.random()*Math.PI*2,ph=Math.random()*Math.PI,r=.3+Math.random()*.25;a.setXYZ(i*2,Math.sin(ph)*Math.cos(th)*.28,Math.cos(ph)*.28,Math.sin(ph)*Math.sin(th)*.28);a.setXYZ(i*2+1,Math.sin(ph)*Math.cos(th)*r*1.8,Math.cos(ph)*r*1.8,Math.sin(ph)*Math.sin(th)*r*1.8)}a.needsUpdate=true}
 if(world.hazards)for(const hz of world.hazards){if(hz.fly)continue;hz.pop=Math.min(1,hz.pop+dt*5);const e=hz.pop<1?1+Math.sin(hz.pop*Math.PI)*.35:1;hz.m.scale.setScalar(Math.max(.2,hz.pop)*e);
  if(hz.kind==='cone')hz.m.rotation.z=Math.sin(t*4+hz.x)*.06;else hz.m.userData.bubbles.forEach((b,i)=>{const q=(t*.8+i*.33)%1;b.position.y=.03+q*.18;b.scale.setScalar(q<.85?1:1-(q-.85)*6)})}
 if(world.fx)for(let i=world.fx.length-1;i>=0;i--){const f=world.fx[i];f.t+=dt;const u=f.t/f.life;
  if(f.kind==='burst'){const s=u<.15?u/.15*1.25:1.25-(u-.15)*.25;f.m.scale.set(1.6*s,1*s,1);f.m.position.y+=dt*.6;f.m.material.opacity=u>.7?1-(u-.7)/.3:1}
  else{f.vy-=6*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;f.m.material.rotation+=dt*6;f.m.material.opacity=1-u}
  if(u>=1){root.remove(f.m);f.m.material.dispose();world.fx.splice(i,1)}}
 for(const k of karts){const P=k.parts;
  if(P.flame){const on=k.nitroT>0||k.mtT>0;P.flame.visible=on;if(on){const c=k.nitroT>0?'#7fc4ff':['#fff','#4aa8ff','#ff9a2e','#c45bff'][k.mtStage];P.flame.material.color.set(c);const f=.85+Math.random()*.5;P.flame.scale.set(1.4,f*1.5,1.4)}}
  if(P.bubble){P.bubble.visible=k.shieldT>0;P.bubble.material.uniforms.t.value=t;P.bstars.forEach((s,i)=>{s.visible=k.shieldT>0;const a=t*2.5+i*2.1;s.position.set(Math.cos(a)*1.1,.6+Math.sin(t*3+i)*.3,Math.sin(a)*1.4)})}
  if(P.cloud){const on=k.wetT>0;P.cloud.visible=on;if(on){const u=P.cloud.userData,r=u.rain.geometry.attributes.position;for(let i=0;i<r.count;i+=2){let y=r.getY(i)-dt*9;if(y<-1.6)y+=1.6;r.setY(i,y);r.setY(i+1,y-.18)}r.needsUpdate=true;const fl=Math.sin(t*1.7)>.93;u.bolt.visible=fl;u.mat.emissive=u.mat.emissive||new THREE.Color();u.mat.emissive.setRGB(fl?.4:0,fl?.4:0,fl?.2:0);P.cloud.position.y=2.15+Math.sin(t*2)*.05}}
 }
}
