/* ================= track ================= */
let TR=null,TH=null,root=null,world={};
function buildTrackData(def){
 const pts=def.pts.map(p=>new THREE.Vector3(p[0],p[2]||0,p[1]));
 const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');
 const len=curve.getLength(),N=Math.round(len),ds=len/N,A=()=>new Float32Array(N);
 const T={N,ds,len,W:def.W,run:def.run,runType:def.runType,px:A(),py:A(),pz:A(),tx:A(),tz:A(),rx:A(),rz:A(),hd:A(),k:A(),sl:A(),off:A(),bk:A()};
 const sp=curve.getSpacedPoints(N);
 for(let i=0;i<N;i++){T.px[i]=sp[i].x;T.py[i]=sp[i].y;T.pz[i]=sp[i].z}
 for(let i=0;i<N;i++){const a=(i-1+N)%N,b=(i+1)%N,dx=T.px[b]-T.px[a],dz=T.pz[b]-T.pz[a],dy=T.py[b]-T.py[a],hl=Math.hypot(dx,dz);T.tx[i]=dx/hl;T.tz[i]=dz/hl;T.rx[i]=-T.tz[i];T.rz[i]=T.tx[i];T.hd[i]=Math.atan2(T.tx[i],T.tz[i]);T.sl[i]=dy/hl}
 const k0=A();for(let i=0;i<N;i++){const a=(i-4+N)%N,b=(i+4)%N;k0[i]=-wrapA(T.hd[b]-T.hd[a])/(8*ds)}
 for(let i=0;i<N;i++){let s=0;for(let j=-3;j<=3;j++)s+=k0[(i+j+N)%N];T.k[i]=s/7}
 let tot=0;for(let i=0;i<N;i++)tot+=T.k[i]*ds;T.outside=tot>0?-1:1;
 const kav=A();for(let i=0;i<N;i++){let s=0;for(let j=-10;j<=10;j++)s+=T.k[(i+j+N)%N];kav[i]=s/21}
 const lim=T.W*.34;
 for(let i=0;i<N;i++){const c=Math.tanh(kav[i]*45),n=Math.tanh(kav[(i+24)%N]*45);T.off[i]=lim*clamp(c-.75*n*(1-Math.abs(c)),-1,1)}
 for(let p=0;p<6;p++){const o=Float32Array.from(T.off);for(let i=0;i<N;i++)T.off[i]=(o[(i-3+N)%N]+o[i]*2+o[(i+3)%N])/4}
 // banking: the outside of each corner is raised, up to def.bank degrees
 const bmax=Math.tan((def.bank||0)*Math.PI/180);for(let i=0;i<N;i++)T.bk[i]=-bmax*Math.tanh(kav[i]*40);
 for(let p=0;p<8;p++){const o=Float32Array.from(T.bk);for(let i=0;i<N;i++)T.bk[i]=(o[(i-4+N)%N]+o[i]*2+o[(i+4)%N])/4}
 for(let i=0;i<N;i++){const e=Math.min(i,N-i);if(e<45)T.bk[i]*=smooth(15,45,e)}
 let corners=0,inC=false;for(let i=0;i<N;i++){const c=Math.abs(kav[i])>1/70;if(c&&!inC)corners++;inC=c}if(inC&&Math.abs(kav[0])>1/70)corners--;T.corners=Math.max(1,corners);
 const cell=20,grid=new Map(),key=(a,b)=>(a+2000)*8192+(b+2000);
 for(let i=0;i<N;i++){const kk=key(Math.floor(T.px[i]/cell),Math.floor(T.pz[i]/cell));if(!grid.has(kk))grid.set(kk,[]);grid.get(kk).push(i)}
 T.near=(x,z)=>{const cx=Math.floor(x/cell),cz=Math.floor(z/cell);let best=1e12,bi=-1;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=grid.get(key(cx+a,cz+b));if(l)for(const i of l){const dx=x-T.px[i],dz=z-T.pz[i],d=dx*dx+dz*dz;if(d<best){best=d;bi=i}}}return[Math.sqrt(best),bi]};
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<N;i++){x0=Math.min(x0,T.px[i]);x1=Math.max(x1,T.px[i]);z0=Math.min(z0,T.pz[i]);z1=Math.max(z1,T.pz[i])}
 T.bb={x0,x1,z0,z1,cx:(x0+x1)/2,cz:(z0+z1)/2,size:Math.max(x1-x0,z1-z0)};
 return T;
}
function groundH(x,z){const [d,i]=TR.near(x,z),base=TH.gh(x,z);if(i<0)return base;const T=TR,e=T.W/2+T.run,sd=(x-T.px[i])*T.rx[i]+(z-T.pz[i])*T.rz[i];return lerp(T.py[i]+T.bk[i]*clamp(sd,-e,e)-.15,base,smooth(e+1,e+50,d))}
function ribbon(o1,o2,y1,y2,vlen,mat,u1=0,u2=1){
 const T=TR,N=T.N,pos=new Float32Array((N+1)*6),uv=new Float32Array((N+1)*4),idx=[];
 for(let j=0;j<=N;j++){const i=j%N,s=j*T.ds;pos.set([T.px[i]+T.rx[i]*o1,T.py[i]+y1+T.bk[i]*o1,T.pz[i]+T.rz[i]*o1,T.px[i]+T.rx[i]*o2,T.py[i]+y2+T.bk[i]*o2,T.pz[i]+T.rz[i]*o2],j*6);uv.set([u1,s/vlen,u2,s/vlen],j*4);if(j<N){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;root.add(m);return m;
}
function instanced(geo,mat,list,tint){
 if(!list.length)return;
 const im=new THREE.InstancedMesh(geo,mat,list.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
 list.forEach((a,i)=>{p.set(a[0],a[1],a[2]);e.set(0,a[4]||0,0);q.setFromEuler(e);s.set(a[3],a[5]||a[3],a[3]);m.compose(p,q,s);im.setMatrixAt(i,m);if(tint){c.copy(tint).multiplyScalar(.75+rnd()*.5);im.setColorAt(i,c)}});
 im.instanceMatrix.needsUpdate=true;root.add(im);return im;
}
function disposeRoot(){if(!root)return;root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});scene.remove(root);root=null;if(world.env)world.env.dispose()}
function skyMaterial(side){return new THREE.ShaderMaterial({side,depthWrite:false,depthTest:false,fog:false,
  uniforms:{top:{value:col(TH.sky[0])},hor:{value:col(TH.sky[1])},grd:{value:col(TH.grd)},sunDir:{value:new THREE.Vector3(...TH.sun).normalize()},sunCol:{value:col(TH.sunC)},stars:{value:TH.stars||0},fogc:{value:col(TH.fog[0])}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,grd,sunDir,sunCol,fogc;uniform float stars;varying vec3 vD;
  void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.5));c=mix(c,fogc,(1.-smoothstep(0.,.12,y))*.85);
  c=mix(c,grd,smoothstep(0.,-.08,y));
  float s=max(dot(d,normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*14.+pow(s,12.)*.18);
  if(stars>0.){vec3 p=floor(d*420.);float h=fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5);c+=vec3(stars*step(.9982,h)*smoothstep(.05,.4,y)*1.4);}
  gl_FragColor=vec4(c,1.);
  #include <encodings_fragment>
  }`})}
function buildWorld(ti){
 disposeRoot();seed=11+ti*101;
 TH=TRACKS[ti];TR=buildTrackData(TH);
 root=new THREE.Group();scene.add(root);world={};
 const T=TR,hw=T.W/2,edge=hw+T.run;
 const sd=new THREE.Vector3(...TH.sun).normalize();
 // image-based light from the sky, so metal and paint reflect the place
 const es=new THREE.Scene(),em=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMaterial(THREE.BackSide));es.add(em);
 world.env=pmrem.fromScene(es,.03).texture;scene.environment=world.env;em.geometry.dispose();em.material.dispose();
 root.add(new THREE.HemisphereLight(col(TH.hemi[0]),col(TH.hemi[1]),TH.hemi[2]));
 const sun=new THREE.DirectionalLight(col(TH.sunC),TH.sunI);const sms=Q().shadow;sun.castShadow=sms>0;sun.shadow.mapSize.set(sms||512,sms||512);
 const sc=sun.shadow.camera;sc.left=-9;sc.right=9;sc.top=9;sc.bottom=-9;sc.near=1;sc.far=120;sun.shadow.bias=-.0004;sun.shadow.normalBias=.015;
 root.add(sun);root.add(sun.target);world.sun=sun;world.sunDir=sd;
 scene.fog=new THREE.FogExp2(col(TH.fog[0]),TH.fog[1]);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1200,32,16),skyMaterial(THREE.BackSide));sky.frustumCulled=false;sky.renderOrder=-1000;
 sky.onBeforeRender=(r,s,cam)=>{sky.position.setFromMatrixPosition(cam.matrixWorld);sky.updateMatrixWorld()};root.add(sky);
 // terrain
 const size=T.bb.size+900,seg=Q().seg;
 const tg=new THREE.PlaneGeometry(size,size,seg,seg);tg.rotateX(-Math.PI/2);tg.translate(T.bb.cx,0,T.bb.cz);
 const tp=tg.attributes.position,cols=new Float32Array(tp.count*3);
 for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i);tp.setY(i,groundH(x,z));const v=.82+fbm(x*.02,z*.02)*.4;cols[i*3]=cols[i*3+1]=cols[i*3+2]=v}
 tg.setAttribute('color',new THREE.BufferAttribute(cols,3));tg.computeVertexNormals();
 const gt=TEX[TH.ground].clone();gt.needsUpdate=true;gt.repeat.set(size/7,size/7);
 const terr=new THREE.Mesh(tg,std({map:gt,vertexColors:true,roughness:1,envMapIntensity:.5}));terr.receiveShadow=true;root.add(terr);
 if(TH.sea!=null){const sea=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),std({color:col('#24536d'),roughness:.12,metalness:.3}));sea.rotation.x=-Math.PI/2;sea.position.y=TH.sea;root.add(sea)}
 const at=TEX.asphalt.clone();at.needsUpdate=true;
 ribbon(-hw,hw,0,0,9,std({map:at,roughness:.9,envMapIntensity:.6}));
 const ct=TEX.curb.clone();ct.needsUpdate=true;const cm=std({map:ct,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1});
 ribbon(-hw-1,-hw,.06,.008,4,cm);ribbon(hw,hw+1,.008,.06,4,cm);
 const rt=TEX[T.runType==='concrete'?'concrete':T.runType==='sand'?'sand':T.runType==='snow'?'snow':TH.ground==='forest'?'forest':'grass'].clone();rt.needsUpdate=true;
 const rm=std({map:rt,roughness:1,envMapIntensity:.5});
 ribbon(-edge-.2,-hw-1,-.02,0,6,rm,0,T.run/6);ribbon(hw+1,edge+.2,0,-.02,6,rm,0,T.run/6);
 const wt=TEX[{tyre:'tyre',armco:'armco',concrete:'wallc',barrier:'barrier'}[TH.wall]].clone();wt.needsUpdate=true;
 const wm=std({map:wt,roughness:.75,side:THREE.DoubleSide});const wh=TH.wall==='armco'?.75:1;
 ribbon(-edge,-edge,-.3,wh,TH.wall==='tyre'?2.4:5,wm);ribbon(edge,edge,-.3,wh,TH.wall==='tyre'?2.4:5,wm);
 const lt=TEX.checker.clone();lt.needsUpdate=true;lt.repeat.set(T.W/1.4*2,2);
 const line=new THREE.Mesh(new THREE.PlaneGeometry(T.W,1.4),std({map:lt,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));
 line.geometry.rotateX(-Math.PI/2);line.position.set(T.px[0],T.py[0]+.005,T.pz[0]);line.rotation.y=T.hd[0];line.receiveShadow=true;root.add(line);
 const wmat=std({color:col('#e8e8e4'),roughness:.8,polygonOffset:true,polygonOffsetFactor:-2});
 for(let g=0;g<8;g++){const gi=gridSlot(g),i=(gi.i+1)%T.N,m=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.14),wmat);m.geometry.rotateX(-Math.PI/2);m.position.set(T.px[i]+T.rx[i]*gi.d,T.py[i]+.006,T.pz[i]+T.rz[i]*gi.d);m.rotation.y=T.hd[i];root.add(m)}
 const gm=std({color:col('#2d3236'),roughness:.4,metalness:.7});
 for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.4,6.4,.4),gm);p.position.set(T.px[0]+T.rx[0]*s*(edge+.6),T.py[0]+3.1,T.pz[0]+T.rz[0]*s*(edge+.6));root.add(p)}
 const beam=new THREE.Mesh(new THREE.BoxGeometry(2*edge+1.6,.9,.5),gm);beam.position.set(T.px[0],T.py[0]+5.9,T.pz[0]);beam.rotation.y=T.hd[0];root.add(beam);
 world.lights=[];
 for(let j=0;j<5;j++){const m=std({color:col('#1a0505'),emissive:new THREE.Color(0,0,0),roughness:.3});const b=new THREE.Mesh(new THREE.SphereGeometry(.28,16,10),m);const o=(j-2)*.8;b.position.set(T.px[0]+T.rx[0]*o-T.tx[0]*.3,T.py[0]+5.9,T.pz[0]+T.rz[0]*o-T.tz[0]*.3);root.add(b);world.lights.push(m)}
 {const i0=30,os=T.outside,g=new THREE.Group();g.position.set(T.px[i0]+T.rx[i0]*os*(edge+9),T.py[i0],T.pz[i0]+T.rz[i0]*os*(edge+9));g.rotation.y=T.hd[i0];
  const cr=TEX.crowd.clone();cr.needsUpdate=true;cr.repeat.set(1,5);const g5=std({color:col('#555')});
  const st=new THREE.Mesh(new THREE.BoxGeometry(11,.4,56),[g5,g5,std({map:cr}),g5,g5,g5]);st.position.y=3.2;st.rotation.z=-os*.42;g.add(st);
  const base=new THREE.Mesh(new THREE.BoxGeometry(10,2.6,56),std({color:col('#6f7377')}));base.position.y=1.3;g.add(base);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(13,.3,58),std({color:col('#d9dcdf'),roughness:.4,metalness:.5}));roof.position.set(os*1.2,9,0);g.add(roof);
  for(const z of[-27,0,27]){const p=new THREE.Mesh(new THREE.BoxGeometry(.3,9,.3),gm);p.position.set(os*5.5,4.5,z);g.add(p)}
  root.add(g)}
 scenery(edge);
 // skid marks and dust
 const sk=new THREE.InstancedMesh(new THREE.PlaneGeometry(.16,.55).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),1600);
 const zero=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<1600;i++)sk.setMatrixAt(i,zero);sk.frustumCulled=false;root.add(sk);world.skid={m:sk,i:0};
 const NP=500,pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));pg.setAttribute('life',new THREE.BufferAttribute(new Float32Array(NP),1));
 const pc=col(T.runType==='sand'?'#c99766':T.runType==='concrete'?'#8a8a88':T.runType==='snow'?'#f4f8fb':'#6f6a48');
 const pts=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:pc}},
  vertexShader:'attribute float life;varying float l;void main(){l=life;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(1.6-life)*260./-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 c;varying float l;void main(){float d=length(gl_PointCoord-.5);if(l<=0.||d>.5)discard;gl_FragColor=vec4(c,l*.55*(1.-d*2.));}'}));
 pts.frustumCulled=false;root.add(pts);world.dust={p:pts,v:new Float32Array(NP*3),i:0,n:NP};
 const NS=600,sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*3),3));sg.setAttribute('life',new THREE.BufferAttribute(new Float32Array(NS),1));sg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(NS*3),3));
 const spts=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'attribute float life;attribute vec3 color;varying float l;varying vec3 c;void main(){l=life;c=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=(.3+life)*90./-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying float l;varying vec3 c;void main(){float d=length(gl_PointCoord-.5);if(l<=0.||d>.5)discard;gl_FragColor=vec4(c*(1.6-d*2.),l*(1.-d*2.));}'}));
 spts.frustumCulled=false;root.add(spts);world.sparks={p:spts,v:new Float32Array(NS*3),i:0,n:NS};
 setupBoxes();
}
function gridSlot(g){const T=TR;return{i:(T.N-6-g*5)%T.N,d:(g%2?1:-1)*T.W*.22}}
function scatterNear(n,minOff,maxOff,cb){const T=TR,e=T.W/2+T.run;let c=0,t=0;while(c<n&&t<n*20){t++;const i=Math.floor(rnd()*T.N),s=rnd()<.5?-1:1,o=e+minOff+rnd()*(maxOff-minOff),x=T.px[i]+T.rx[i]*s*o,z=T.pz[i]+T.rz[i]*s*o;if(T.near(x,z)[0]<e+minOff*.8)continue;cb(x,groundH(x,z),z,i,s);c++}}
function scatterFar(n,minD,cb){const T=TR,b=T.bb;let c=0,t=0;while(c<n&&t<n*20){t++;const x=b.cx+(rnd()-.5)*(b.size+700),z=b.cz+(rnd()-.5)*(b.size+700);if(T.near(x,z)[0]<minD)continue;cb(x,groundH(x,z),z);c++}}
function leafGeo(){const parts=[[0,5.4,0,2.9],[1.5,4.5,.7,2.1],[-1.3,4.7,-.8,2.2],[.4,6.9,-.4,1.9],[-.6,4.2,1.3,1.8]];return mergeGeos(parts.map(([x,y,z,r])=>{const g=lumpy(new THREE.IcosahedronGeometry(r,2),.35,1.3);g.translate(x,y,z);return g}))}
function pineGeo(){const t=[[2.5,3.6,3.2],[2.0,3.2,5.0],[1.45,2.8,6.6],[.85,2.2,8.0]];return mergeGeos(t.map(([r,h,y])=>{const g=lumpy(new THREE.ConeGeometry(r,h,11,2,true),.25,2.2);g.translate(0,y,0);return g}))}
function scenery(edge){
 const sc=TH.scen,T=TR,hiq=S.quality>0,TQ=Q().trees,trunkM=std({color:col('#4a3626')});
 if(sc==='pine'||sc==='harbour'||sc==='alpine'||sc==='cliffs'){
  const L=[],pine=sc==='pine'||sc==='alpine';const add=(x,y,z)=>{const s=pine?.8+rnd()*.9:.7+rnd()*.7;L.push([x,y,z,s,rnd()*6,s*(pine?1+rnd()*.5:1)])};
  scatterNear(Math.round((pine?700:160)*TQ),4,70,add);scatterFar(Math.round((pine?900:200)*TQ),40,add);
  instanced(pine?pineGeo():leafGeo(),std({color:col('#ffffff'),roughness:.95,envMapIntensity:.4}),L,col(sc==='alpine'?'#4d6b5c':pine?'#2c4628':'#4a6a33'));
  if(sc==='alpine'){const sn=pineGeo();sn.scale(1.04,.55,1.04);sn.translate(0,4.2,0);instanced(sn,std({color:col('#ffffff'),roughness:.8}),L.map(a=>a.slice()),col('#f2f6fa'))}
  const tr=new THREE.CylinderGeometry(.25,.35,3.5,6);tr.translate(0,1.7,0);instanced(tr,trunkM,L);
  const R=[];scatterNear(60,3,40,(x,y,z)=>R.push([x,y,z,.6+rnd()*1.4,rnd()*6,.5+rnd()*.6]));instanced(new THREE.DodecahedronGeometry(1,1),std({color:col('#ffffff')}),R,col('#7d7a72'));
 }
 if(sc==='alpine'){const M=[];for(let i=0;i<22;i++){const a=i/22*Math.PI*2+rnd()*.2,r=T.bb.size*.5+260+rnd()*320,h=90+rnd()*160;M.push([T.bb.cx+Math.cos(a)*r,-10+h/2,T.bb.cz+Math.sin(a)*r,60+rnd()*90,rnd()*6,h])}
  instanced(new THREE.ConeGeometry(1,1,7),std({color:col('#ffffff'),flatShading:true,roughness:.9}),M,col('#e9eff5'));
  const R=[];scatterNear(Math.round(90*TQ),3,40,(x,y,z)=>R.push([x,y,z,.6+rnd()*1.5,rnd()*6,.5+rnd()*.6]));instanced(lumpy(new THREE.DodecahedronGeometry(1,1),.4,1.5),std({color:col('#ffffff')}),R,col('#7d858c'))}
 if(sc==='cliffs'){
  const H=[],Rf=[];for(let i=0;i<30;i++){const x=T.bb.cx+(rnd()-.5)*(T.bb.size+400),z=T.bb.z0-60-rnd()*240;if(T.near(x,z)[0]<edge+12)continue;const y=groundH(x,z),s=6+rnd()*6,r=rnd()*6;H.push([x,y+2.5,z,s,r,5]);Rf.push([x,y+5+s*.35,z,s*.75,r+Math.PI/4,s*.45])}
  instanced(new THREE.BoxGeometry(1,1,1),std({color:col('#ffffff')}),H,col('#f1e7d6'));instanced(new THREE.ConeGeometry(1,1,4),std({color:col('#ffffff'),flatShading:true}),Rf,col('#3f6fa5'));
  const lh=new THREE.Group(),i0=Math.floor(T.N*.62),o0=-T.outside*(edge+14);lh.position.set(T.px[i0]+T.rx[i0]*o0,groundH(T.px[i0]+T.rx[i0]*o0,T.pz[i0]+T.rz[i0]*o0),T.pz[i0]+T.rz[i0]*o0);
  for(let j=0;j<6;j++){const c=new THREE.Mesh(new THREE.CylinderGeometry(2.4-j*.18,2.6-j*.18,3,20),std({color:col(j%2?'#d42a1e':'#f4f4f4'),roughness:.6}));c.position.y=1.5+j*3;c.castShadow=true;lh.add(c)}
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,2.2,16),new THREE.MeshBasicMaterial({color:col('#fff2b0')}));lamp.position.y=19.2;lh.add(lamp);const cap=new THREE.Mesh(new THREE.ConeGeometry(1.8,1.6,16),std({color:col('#2b2e31')}));cap.position.y=21.1;lh.add(cap);root.add(lh);
  const Rk=[];for(let i=0;i<70;i++){const x=T.bb.cx+(rnd()-.5)*(T.bb.size+500),z=T.bb.z1+40+rnd()*90;Rk.push([x,TH.sea+rnd()*3,z,2+rnd()*5,rnd()*6,1+rnd()*2])}instanced(lumpy(new THREE.DodecahedronGeometry(1,1),.4,1.2),std({color:col('#ffffff')}),Rk,col('#6e6558'))}
 if(sc==='harbour'){
  const H=[],Rf=[];for(let i=0;i<40;i++){const x=T.bb.cx+(rnd()-.5)*(T.bb.size+400),z=T.bb.z0-60-rnd()*220;if(T.near(x,z)[0]<edge+12)continue;const y=groundH(x,z),s=6+rnd()*6,r=rnd()*6;H.push([x,y+2.5,z,s,r,5]);Rf.push([x,y+5+s*.35,z,s*.75,r+Math.PI/4,s*.45])}
  instanced(new THREE.BoxGeometry(1,1,1),std({color:col('#ffffff')}),H,col('#ece6da'));instanced(new THREE.ConeGeometry(1,1,4),std({color:col('#ffffff'),flatShading:true}),Rf,col('#a54834'));
  const cm=std({color:col('#c5482d'),roughness:.6,metalness:.4});for(let i=0;i<3;i++){const g=new THREE.Group();g.position.set(T.bb.x0+80+i*130,TH.sea,T.bb.z1+70+i*12);const t=new THREE.Mesh(new THREE.BoxGeometry(2,34,2),cm);t.position.y=17;g.add(t);const a=new THREE.Mesh(new THREE.BoxGeometry(2,2,40),cm);a.position.set(0,33,8);g.add(a);root.add(g)}
  const B=[];for(let i=0;i<14;i++)B.push([T.bb.cx+(rnd()-.5)*700,TH.sea+.4,T.bb.z1+90+rnd()*300,1,rnd()*6,1]);instanced(new THREE.BoxGeometry(3,1.2,9),std({color:col('#ffffff'),roughness:.4}),B,col('#f4f4f4'));
 }
 if(sc==='mesa'){
  const R=[];scatterNear(hiq?220:110,3,80,(x,y,z)=>R.push([x,y,z,.5+rnd()*2,rnd()*6,.4+rnd()*.8]));scatterFar(hiq?160:80,40,(x,y,z)=>R.push([x,y,z,1+rnd()*3,rnd()*6,.6+rnd()]));
  instanced(lumpy(new THREE.DodecahedronGeometry(1,1),.4,1.5),std({color:col('#ffffff')}),R,col('#a8613c'));
  const Sh=[];scatterNear(hiq?240:120,2,60,(x,y,z)=>Sh.push([x,y+.3,z,.4+rnd()*.6,rnd()*6,.5]));instanced(lumpy(new THREE.IcosahedronGeometry(1,1),.5,2),std({color:col('#ffffff')}),Sh,col('#6c6a3a'));
  const M=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2+rnd()*.3,r=T.bb.size*.5+180+rnd()*260,x=T.bb.cx+Math.cos(a)*r,z=T.bb.cz+Math.sin(a)*r,h=30+rnd()*70;M.push([x,-5+h/2,z,30+rnd()*50,rnd()*6,h])}
  instanced(new THREE.CylinderGeometry(.8,1,1,9),std({color:col('#ffffff'),flatShading:true}),M,col('#b4623a'));
 }
 if(sc==='city'){
  const wm=std({map:TEX.win,emissiveMap:TEX.winE,emissive:new THREE.Color(1.6,1.4,1.1),roughness:.8,envMapIntensity:.3}),B=[];
  for(let i=0;i<T.N;i+=18)for(const s of[-1,1]){if(rnd()<.2)continue;const w=14+rnd()*20,h=14+rnd()*60,o=edge+5+w/2+rnd()*10,x=T.px[i]+T.rx[i]*s*o,z=T.pz[i]+T.rz[i]*s*o;if(T.near(x,z)[0]<edge+3+w*.5)continue;B.push([x,h/2,z,w,T.hd[i],h])}
  scatterFar(90,90,(x,y,z)=>{const h=30+rnd()*120;B.push([x,h/2,z,20+rnd()*25,rnd()*6,h])});
  instanced(new THREE.BoxGeometry(1,1,1),wm,B);
  const pm=std({color:col('#30353a'),roughness:.4,metalness:.7}),hm=new THREE.MeshBasicMaterial({color:col('#ffe2b0')});
  const pool=new THREE.MeshBasicMaterial({map:TEX.radial,color:col('#ffb46a'),transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
  let s=1;for(let i=0;i<T.N;i+=32){s=-s;const o=s*(edge+.5),x=T.px[i]+T.rx[i]*o,z=T.pz[i]+T.rz[i]*o,y=T.py[i]+T.bk[i]*o;
   const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,8,6),pm);p.position.set(x,y+4,z);root.add(p);
   const a=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,3),pm);a.position.set(x-T.rx[i]*s*1.4,y+8,z-T.rz[i]*s*1.4);a.rotation.y=T.hd[i]+Math.PI/2;root.add(a);
   const hd=new THREE.Mesh(new THREE.BoxGeometry(.5,.15,.9),hm);hd.position.set(x-T.rx[i]*s*2.8,y+7.9,z-T.rz[i]*s*2.8);hd.rotation.y=T.hd[i];root.add(hd);
   const pl=new THREE.Mesh(new THREE.PlaneGeometry(17,17),pool);pl.rotation.x=-Math.PI/2;pl.position.set(x-T.rx[i]*s*4.5,y+.03,z-T.rz[i]*s*4.5);root.add(pl)}
 }
}
