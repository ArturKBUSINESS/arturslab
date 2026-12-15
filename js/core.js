const $=s=>document.querySelector(s);
const G=9.81,RHO=1.225,RR=.14,RF=.135,HCG=.28,WB=1.05,ETA=.92,RPMK=60/(2*Math.PI);
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const col=h=>new THREE.Color(h).convertSRGBToLinear();
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const hash=(x,z)=>{const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h)};
const vnoise=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);return lerp(lerp(hash(xi,zi),hash(xi+1,zi),u),lerp(hash(xi,zi+1),hash(xi+1,zi+1),u),v)};
const fbm=(x,z)=>{let s=0,a=.5,f=1;for(let i=0;i<4;i++){s+=a*vnoise(x*f,z*f);f*=2;a*=.5}return s};
const fmt=t=>{if(t==null||!isFinite(t))return '—';t=Math.max(0,t);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3)};
const curve=(tab,x)=>{if(x<=tab[0][0])return tab[0][1]*Math.max(0,x/tab[0][0]);for(let i=1;i<tab.length;i++)if(x<=tab[i][0]){const a=tab[i-1],b=tab[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return tab[tab.length-1][1]};

/* ================= karts: real engine data ================= */
const CLASSES=[
 {name:'Rental',engine:'Honda GX270 four-stroke with a torque converter',hp:9,m:180,CdA:.62,mu:1.0,rearOnly:true,brakes:'Rear only',
  eng:{tq:[[1300,13.5],[1800,16.6],[2200,18.2],[2600,19.1],[3000,18.8],[3400,17.9],[3800,16.6],[4000,15.8]],idle:1450,limit:3850,gov:true,c0:2000,c1:2900,cmax:45,Ie:.04,Ia:.13,f0:.8,f1:.0007,G:[3.2],cvt:[6.4,2600,3550]}},
 {name:'Sport',engine:'IAME X30 125cc two-stroke, centrifugal clutch, direct drive',hp:30,m:165,CdA:.55,mu:1.35,rearOnly:true,brakes:'Rear only',
  eng:{tq:[[2500,5],[4000,8],[6000,11.5],[8000,15.2],[9500,17.4],[11000,18.6],[12000,18.4],[13000,17.3],[14000,15.4],[15000,12.8],[16000,10]],idle:2600,limit:16000,c0:6000,c1:9000,cmax:60,Ie:.0045,Ia:.12,f0:.35,f1:.00009,G:[7.36]}},
 {name:'Pro shifter',engine:'KZ 125cc two-stroke, six-speed sequential',hp:48,m:175,CdA:.52,mu:1.6,rearOnly:false,brakes:'All four',
  eng:{tq:[[3000,6],[5000,10],[7000,15],[9000,20],[10500,23.4],[11800,25.3],[12800,25.6],[13600,24.5],[14300,22],[14800,19]],idle:3000,limit:14600,c0:7500,c1:11500,cmax:80,Ie:.005,Ia:.12,f0:.4,f1:.0001,G:[12.2,9.4,7.85,6.75,5.95,5.39],up:14150,down:9400}}];
CLASSES.forEach(C=>{const E=C.eng;C.TbMax=1.25*C.mu*C.m*G*.45*RR;C.top=E.limit/E.G[E.G.length-1]/RPMK*RR*3.6;C.peakKW=Math.max(...E.tq.map(([r,t])=>r*t/RPMK/1000));C.shift=E.up||E.limit});
const BRAND={studio:'Artur’s Lab',site:'arturslab.com',author:'Artur K.',year:2026};
// bank = most the road tilts into a corner, in degrees
const TRACKS=[
 {name:'Harbour Circuit',cup:0,blurb:'Seafront sweepers, a climb over the headland and a tight chicane by the docks.',W:10,run:7,runType:'grass',wall:'tyre',amb:24,bank:6,
  pts:[[0,0,1],[120,0,1],[185,18,3],[222,70,6],[215,135,8.5],[175,168,7.5],[120,158,5],[85,120,3],[45,118,3],[10,150,4.5],[-50,172,6.5],[-120,150,7],[-158,95,5],[-150,35,3],[-100,8,1.5]],
  sky:['#4f86c6','#d8e5ef'],grd:'#5a6b49',sun:[.45,.75,.35],sunC:'#fff3df',sunI:2.6,hemi:['#bcd4ec','#5c6a4c',.35],fog:['#cfdde8',.0017],exp:1.0,ground:'grass',
  gh:(x,z)=>fbm(x*.008,z*.008)*9-2-smooth(200,300,z)*14,sea:-3,scen:'harbour'},
 {name:'Red Mesa',cup:0,blurb:'Wide, banked and flat out under the mesas, with hot tarmac and loose sand off line.',W:12,run:8,runType:'sand',wall:'concrete',amb:34,bank:9,
  pts:[[0,0,0],[220,0,0],[300,30,3],[330,110,7],[290,190,9],[200,200,6],[150,160,4],[90,200,5],[10,250,8],[-110,235,10],[-190,160,6],[-185,70,2],[-120,25,0]],
  sky:['#5b93cf','#efd9b8'],grd:'#a4704a',sun:[.3,.85,-.3],sunC:'#fff0d6',sunI:2.9,hemi:['#cfe0f2','#9a6a44',.32],fog:['#e8d4b8',.0015],exp:1.0,ground:'sand',
  gh:(x,z)=>fbm(x*.005,z*.005+7)*16-3,scen:'mesa'},
 {name:'Coastal Cliffs',cup:0,blurb:'A clifftop road above the sea at sunset, with big drops and a lighthouse hairpin.',W:10,run:6,runType:'grass',wall:'tyre',amb:21,bank:8,
  pts:[[0,0,12],[150,0,14],[230,25,18],[260,90,22],[230,150,20],[160,170,15],[100,140,12],[60,180,10],[-20,200,8],[-110,180,10],[-170,120,14],[-180,50,16],[-120,10,13]],
  sky:['#2f6fb5','#f5d2a0'],grd:'#5b6a45',sun:[-.5,.3,.6],sunC:'#ffcf96',sunI:2.6,hemi:['#c3d2e6','#5b6a45',.33],fog:['#ecd9bf',.0015],exp:1.02,ground:'grass',
  gh:(x,z)=>13+fbm(x*.007,z*.007)*16-smooth(220,300,z)*36,sea:-4,scen:'cliffs'},
 {name:'Pine Valley',cup:1,blurb:'Steep climbs, blind crests and banked esses through the forest at golden hour.',W:9,run:6,runType:'grass',wall:'armco',amb:17,bank:10,
  pts:[[0,0,0],[140,0,2],[210,-25,5],[245,-85,10],[230,-150,14],[180,-185,16],[120,-165,13],[85,-205,10],[20,-235,7],[-60,-215,7],[-105,-160,10],[-95,-100,13],[-40,-80,11],[-30,-40,8],[-95,-20,5],[-110,25,2],[-60,30,0]],
  sky:['#3f659d','#f0c48c'],grd:'#3c4a2a',sun:[-.55,.3,.5],sunC:'#ffc58a',sunI:2.5,hemi:['#a4bad8','#3c4a2a',.3],fog:['#dcc6a6',.0021],exp:1.05,ground:'forest',
  gh:(x,z)=>fbm(x*.006+3,z*.006)*38-5,scen:'pine'},
 {name:'Alpine Pass',cup:1,blurb:'Switchbacks up a snowy mountain, steeply banked, with cold tyres on a 3 °C morning.',W:10,run:5,runType:'snow',wall:'armco',amb:3,bank:12,
  pts:[[0,0,0],[130,0,3],[190,-30,7],[200,-90,11],[150,-125,14],[80,-110,16],[40,-150,18],[70,-205,20],[150,-215,22],[230,-190,22],[270,-130,19],[290,-50,14],[270,30,8],[200,70,4],[100,60,2],[30,45,0],[-30,40,0],[-60,15,0],[-40,0,0]],
  sky:['#2f6fc4','#e2ecf6'],grd:'#c9d6e0',sun:[.4,.6,.45],sunC:'#fffaf0',sunI:2.6,hemi:['#d6e6f7','#a3b1be',.35],fog:['#e6eef5',.0015],exp:.9,ground:'snow',
  gh:(x,z)=>fbm(x*.004,z*.004)*60-6,scen:'alpine'},
 {name:'Downtown Night',cup:1,blurb:'A street circuit under sodium lamps, with walls a hand’s width away and square corners.',W:11,run:1.6,runType:'concrete',wall:'barrier',amb:14,bank:2,
  pts:[[0,0,0],[150,0,0],[170,8,0],[178,30,0],[178,110,0],[170,132,0],[150,140,0],[70,140,0],[52,148,0],[45,165,0],[45,215,0],[37,235,0],[17,242,0],[-90,242,0],[-110,234,0],[-118,214,0],[-118,25,0],[-110,7,0],[-90,0,0]],
  sky:['#04060c','#1c2438'],grd:'#14171d',sun:[.3,.6,.5],sunC:'#9db4e8',sunI:.5,hemi:['#3a4a6e','#151922',.35],fog:['#121827',.0032],exp:1.45,ground:'concrete',stars:1,
  gh:()=>0,scen:'city'}];
const CUPS=[{name:'Sunshine Cup',tracks:[0,1,2]},{name:'Twilight Cup',tracks:[3,4,5]}];
const POINTS=[15,12,10,8,6,4,2,1];
// graphics presets: Low is tuned for school Chromebooks
const QUALITY=[{name:'Low',pr:.62,ms:false,shadow:0,trees:.35,seg:90,cheap:true},{name:'Medium',pr:.85,ms:false,shadow:1024,trees:.65,seg:120,cheap:false},{name:'High',pr:1.25,ms:true,shadow:2048,trees:1,seg:150,cheap:false}];
function detectQuality(){try{const ua=navigator.userAgent||'',mem=navigator.deviceMemory||8,cores=navigator.hardwareConcurrency||4;
 let gpu='';const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');if(gl){const e=gl.getExtension('WEBGL_debug_renderer_info');if(e)gpu=String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)||'')}
 const weak=/Mali|PowerVR|Adreno|SwiftShader|llvmpipe|HD Graphics [2-6]|UHD Graphics 6|Celeron|Pentium/i.test(gpu);
 if(/CrOS/.test(ua)||weak||mem<=4||cores<=2)return 0;if(mem<=8&&cores<=4)return 1;return 2}catch(e){return 1}}
const KCOL=['#d7261e','#1f5fbf','#f2b705','#eeeeee','#ff6a13','#1d8f55','#6c3fb0','#2b2b2b'];
const AINAMES=['Moreau','Okafor','Lindqvist','Tanaka','Silva','Novak','Brennan','Haddad'];
const KEYS=[{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD',su:'KeyE',sd:'KeyQ',it:'Space',dr:'ShiftLeft',n:'WASD',itn:'Space',drn:'Left Shift'},{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight',su:'Slash',sd:'Period',it:'Enter',dr:'ControlRight',n:'arrows',itn:'Enter',drn:'Right Ctrl'},{u:'KeyI',d:'KeyK',l:'KeyJ',r:'KeyL',su:'KeyO',sd:'KeyU',it:'KeyH',dr:'Semicolon',n:'IJKL',itn:'H',drn:';'},{u:'Numpad8',d:'Numpad5',l:'Numpad4',r:'Numpad6',su:'Numpad9',sd:'Numpad7',it:'Numpad0',dr:'NumpadEnter',n:'numpad',itn:'Num 0',drn:'Num Enter'}];

/* ================= garage: parts that change the physics ================= */
const PALETTE=['#d7261e','#1f5fbf','#f2b705','#eeeeee','#ff6a13','#1d8f55','#6c3fb0','#2b2b2b','#14a3b8','#e84393'];
const HELMETS=['Solid','Stripe','Chequer','Split'];
// Every part trades one strength for a weakness. Lap times for all 48 setups were checked to land
// within about 1% of each other, so the choice is about how you like to drive, not a best kart.
const BODIES=[
 {name:'Touring',desc:'The reference: no strengths, no weaknesses.',dm:0,dCdA:0,lat:1,resp:1,tough:1},
 {name:'Sprint',desc:'Light, darts into corners and grips a little better, but punches a bigger hole in the air and gets knocked about.',dm:-10,dCdA:.05,lat:1.006,resp:1.2,tough:.75},
 {name:'Bullet',desc:'Slips through the air for top speed, but is heavier, slower to turn and has less cornering grip.',dm:6,dCdA:-.085,lat:.99,resp:.85,tough:1},
 {name:'Brawler',desc:'Heavy bumpers shove rivals aside and shrug off hits, but it is slow to accelerate and stop.',dm:15,dCdA:.01,lat:1.01,resp:.92,tough:1.6}];
const TYRES=[
 {name:'Medium',desc:'The reference compound. Warms in about a lap and lasts the race.',stripe:'#f2c81f',mu:1,heat:1,off:1,crrOff:1,hot:75,wear:.012,wet:.7},
 {name:'Soft',desc:'Most grip and quick to warm, but it fades past 68 °C and wears out over a long race.',stripe:'#d42a1e',mu:1.028,heat:1.5,off:.95,crrOff:1,hot:68,wear:.036,wet:.68},
 {name:'Hard',desc:'Less grip and slow to warm, but it never overheats and barely wears.',stripe:'#f4f4f4',mu:.996,heat:.7,off:1,crrOff:1,hot:95,wear:.002,wet:.7},
 {name:'Treaded',desc:'Less grip on tarmac, but far more on grass, sand and kerbs, and it shrugs off rain clouds and oil.',stripe:'#3aa0ff',mu:.98,heat:1,off:1.75,crrOff:.55,hot:75,wear:.008,wet:.88}];
const GEARINGS=[{name:'Standard',g:1,desc:'As the factory sets it.'},{name:'Short',g:1.03,desc:'Quicker out of corners, lower top speed.'},{name:'Long',g:.965,desc:'Higher top speed, lazier pull.'}];
const defCfg=i=>({livery:i,suit:[7,3,7,1][i],helmet:i%4,body:0,tyre:0,gear:0});

/* ================= power-ups ================= */
const ITEMS={
 nitro:{name:'Nitro',tip:'Extra torque and a shove for 2 s'},
 nitro3:{name:'Triple nitro',tip:'Three nitro shots'},
 oil:{name:'Oil slick',tip:'Dropped behind you. Spins whoever hits it'},
 cone:{name:'Angry cone',tip:'Dropped behind you. Bonks whoever hits it'},
 puck:{name:'Shock orb',tip:'Hunts down the kart ahead and zaps it'},
 shield:{name:'Bubble shield',tip:'Blocks the next hit for 8 s'},
 rain:{name:'Storm cloud',tip:'Rains on everyone ahead: less grip for 4.5 s'}};
const SVGDEF='<defs><radialGradient id="gl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
const can=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="-18" width="20" height="36" rx="8" fill="#e8372c" stroke="#111" stroke-width="3"/><rect x="-5" y="-25" width="10" height="8" rx="2" fill="#cfd6dc" stroke="#111" stroke-width="2.5"/><path d="M-6 -4h12M-6 4h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M-2 18l2 8 2-8" fill="#4fc3ff" stroke="#111" stroke-width="2"/><ellipse cx="-4" cy="-10" rx="3" ry="6" fill="#fff" opacity=".55"/></g>`;
const ITEM_SVG={
 nitro:can(32,30,1.2),
 nitro3:can(16,34,.85)+can(48,34,.85)+can(32,28,.95),
 oil:'<path d="M10 40c-4-10 6-14 12-12 2-8 14-10 18-4 8-4 18 2 14 10 6 4 2 14-8 13-6 6-18 6-22 0-8 2-16-1-14-7z" fill="#151320" stroke="#000" stroke-width="3"/><ellipse cx="26" cy="35" rx="7" ry="3" fill="#b9a8ff" opacity=".9"/><circle cx="42" cy="32" r="2.5" fill="#fff"/><circle cx="36" cy="22" r="4" fill="#151320" stroke="#000" stroke-width="2"/>',
 cone:'<path d="M32 5L47 52H17z" fill="#ff7a1a" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M23 33h18l2 7H21z" fill="#fff"/><rect x="10" y="50" width="44" height="9" rx="3" fill="#ff7a1a" stroke="#111" stroke-width="3"/><circle cx="27" cy="25" r="4.5" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="37" cy="25" r="4.5" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="28" cy="26" r="2" fill="#111"/><circle cx="36" cy="26" r="2" fill="#111"/><path d="M22 18l8 3M42 18l-8 3" stroke="#111" stroke-width="3" stroke-linecap="round"/>',
 puck:'<g stroke="#111" stroke-width="2.5" stroke-linejoin="round" fill="#ffd23a"><path d="M32 2l5 12-10 0z"/><path d="M62 32l-12 5 0-10z"/><path d="M32 62l-5-12 10 0z"/><path d="M2 32l12-5 0 10z"/><path d="M53 11l-5 12-7-7z"/><path d="M53 53l-12-5 7-7z"/><path d="M11 53l5-12 7 7z"/><path d="M11 11l12 5-7 7z"/></g><circle cx="32" cy="32" r="16" fill="#2a8cff" stroke="#111" stroke-width="3"/><circle cx="32" cy="32" r="16" fill="url(#gl)"/><path d="M24 28l6 2M40 28l-6 2" stroke="#111" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="33" r="2.6" fill="#fff"/><circle cx="37" cy="33" r="2.6" fill="#fff"/>',
 shield:'<circle cx="32" cy="32" r="25" fill="#7fd6ff" fill-opacity=".55" stroke="#111" stroke-width="3"/><circle cx="32" cy="32" r="25" fill="url(#gl)"/><path d="M32 18l3.5 7.5 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1z" fill="#fff36b" stroke="#111" stroke-width="2.2" stroke-linejoin="round"/>',
 rain:'<path d="M14 38a9 9 0 0 1 3-17 13 13 0 0 1 25-3 10 10 0 0 1 9 20z" fill="#5d6678" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M24 28l5 2M40 28l-5 2" stroke="#111" stroke-width="3" stroke-linecap="round"/><path d="M22 44l-3 8M33 44l-3 8M44 44l-3 8" stroke="#3aa0ff" stroke-width="4" stroke-linecap="round"/><path d="M34 38l-4 8h5l-3 8" fill="none" stroke="#ffe14a" stroke-width="3" stroke-linejoin="round"/>'};
const itemIcon=id=>`<svg viewBox="0 0 64 64" aria-hidden="true">${SVGDEF}${ITEM_SVG[id]}</svg>`;

const S={players:1,track:0,cls:1,laps:3,ai:5,skill:1,blur:1,lens:1,shake:1,quality:-1,vol:.8,fps:0,gearbox:0,aids:0,items:1,split2:0,drift:1,garage:[0,1,2,3].map(defCfg)};
try{Object.assign(S,JSON.parse(localStorage.getItem('apexkart.v4')||'{}'))}catch(e){}
if(S.quality<0||S.quality>2){S.quality=detectQuality();if(S.quality===0){S.blur=0;S.lens=0;S.ai=Math.min(S.ai,5)}}
if(!Array.isArray(S.garage)||S.garage.length<4)S.garage=[0,1,2,3].map(defCfg);
const save=()=>{try{localStorage.setItem('apexkart.v4',JSON.stringify(S))}catch(e){}};

/* ================= renderer ================= */
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.autoClear=false;renderer.outputEncoding=THREE.LinearEncoding;renderer.toneMapping=THREE.NoToneMapping;
renderer.shadowMap.enabled=QUALITY[S.quality].shadow>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
let PR=1;
const Q=()=>QUALITY[S.quality];
const setPR=()=>{PR=Math.min(devicePixelRatio||1,Q().pr);renderer.setPixelRatio(PR);renderer.setSize(innerWidth,innerHeight,false)};
setPR();
const MAXANI=renderer.capabilities.getMaxAnisotropy();
const scene=new THREE.Scene();
const pmrem=new THREE.PMREMGenerator(renderer);

/* ================= textures ================= */
function ctex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXANI;return t}
function noiseFill(g,w,h,b,vari,speck=0){const id=g.createImageData(w,h),d=id.data;for(let i=0;i<w*h;i++){const n=(Math.random()-.5)*vari+(Math.random()<speck?Math.random()*50-15:0)+(fbm((i%w)*.05,Math.floor(i/w)*.05)-.45)*vari*.8;d[i*4]=b[0]+n;d[i*4+1]=b[1]+n;d[i*4+2]=b[2]+n;d[i*4+3]=255}g.putImageData(id,0,0)}
const TEX={};
(function(){
 TEX.asphalt=ctex(512,512,(g,w,h)=>{noiseFill(g,w,h,[62,64,67],20,.06);g.fillStyle='rgba(20,20,22,.22)';g.fillRect(w*.3,0,w*.18,h);g.fillRect(w*.56,0,w*.1,h);for(let i=0;i<14;i++){g.fillStyle=`rgba(${Math.random()<.5?30:90},${Math.random()<.5?30:90},${Math.random()<.5?32:92},.12)`;g.fillRect(Math.random()*w,Math.random()*h,20+Math.random()*90,10+Math.random()*60)}g.fillStyle='#e8e8e4';g.fillRect(7,0,9,h);g.fillRect(w-16,0,9,h)});
 TEX.curb=ctex(32,256,(g,w,h)=>{g.fillStyle='#c4231b';g.fillRect(0,0,w,h/2);g.fillStyle='#ececec';g.fillRect(0,h/2,w,h/2);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h)});
 TEX.grass=ctex(256,256,(g,w,h)=>noiseFill(g,w,h,[76,104,50],34));
 TEX.forest=ctex(256,256,(g,w,h)=>noiseFill(g,w,h,[66,84,42],34));
 TEX.snow=ctex(256,256,(g,w,h)=>noiseFill(g,w,h,[226,234,242],16));
 TEX.sand=ctex(256,256,(g,w,h)=>noiseFill(g,w,h,[196,134,86],26,.03));
 TEX.concrete=ctex(256,256,(g,w,h)=>noiseFill(g,w,h,[84,86,90],20,.03));
 TEX.tyre=ctex(256,256,(g,w,h)=>{g.fillStyle='#121212';g.fillRect(0,0,w,h);for(let y=-40;y<h+40;y+=64)for(let x=0;x<3;x++){g.fillStyle='#232323';g.beginPath();g.arc(30+x*62,y+(x%2)*32,30,0,7);g.fill();g.fillStyle='#0b0b0b';g.beginPath();g.arc(30+x*62,y+(x%2)*32,13,0,7);g.fill()}for(let y=0;y<h;y+=128){g.fillStyle=(y/128)%2?'#d6261d':'#eeeeee';g.fillRect(188,y,68,128)}});
 TEX.armco=ctex(128,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#6d7377');gr.addColorStop(.45,'#b7bec2');gr.addColorStop(.55,'#7f868a');gr.addColorStop(1,'#c4cbcf');g.fillStyle='#3d4245';g.fillRect(0,0,w,h);g.fillStyle=gr;g.fillRect(70,0,58,h);for(let y=0;y<h;y+=128){g.fillStyle='#2c3033';g.fillRect(0,y,70,10)}});
 TEX.wallc=ctex(128,256,(g,w,h)=>{noiseFill(g,w,h,[150,150,146],18);for(let y=0;y<h;y+=64){g.fillStyle=(y/64)%2?'#cc2a20':'#f0f0f0';g.fillRect(100,y,28,64)}g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,w,3)});
 TEX.barrier=ctex(128,256,(g,w,h)=>{for(let y=0;y<h;y+=128){g.fillStyle=(y/128)%2?'#1f4fa8':'#e9ecef';g.fillRect(0,y,w,128);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,y,w,3)}g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,20,h)});
 TEX.crowd=ctex(512,128,(g,w,h)=>{g.fillStyle='#2a2d31';g.fillRect(0,0,w,h);const c=['#e8e1d4','#c63c2c','#2b5fa8','#f0c43a','#222','#6ba05a','#ffffff','#d27a3b'];for(let i=0;i<2600;i++){g.fillStyle=c[i%c.length];g.fillRect(Math.random()*w,Math.random()*h,3,4)}});
 TEX.checker=ctex(64,64,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle=(x+y)%2?'#111':'#f2f2f2';g.fillRect(x*8,y*8,8,8)}});
 TEX.radial=ctex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)},false);
 TEX.suede=ctex(128,128,(g,w,h)=>{noiseFill(g,w,h,[46,46,48],26);for(let y=0;y<h;y+=8){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y,w,2)}});
 TEX.brushed=ctex(256,64,(g,w,h)=>{g.fillStyle='#9aa1a6';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${Math.random()<.5?255:40},${Math.random()<.5?255:40},${Math.random()<.5?255:40},.06)`;g.fillRect(0,Math.random()*h,w,.7)}});
 TEX.leather=ctex(128,128,(g,w,h)=>{noiseFill(g,w,h,[30,30,32],18);g.strokeStyle='rgba(120,120,120,.35)';g.setLineDash([3,3]);g.lineWidth=1;g.beginPath();g.moveTo(0,40);g.lineTo(w,40);g.moveTo(0,96);g.lineTo(w,96);g.stroke()});
 let lit=[];
 TEX.win=ctex(128,256,(g,w,h)=>{g.fillStyle='#3a3f47';g.fillRect(0,0,w,h);for(let y=8;y<h;y+=16)for(let x=6;x<w;x+=14){const on=Math.random()<.35;lit.push(on);g.fillStyle=on?'#8a8670':'#1c2128';g.fillRect(x,y,9,10)}});
 let k=0;TEX.winE=ctex(128,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let y=8;y<h;y+=16)for(let x=6;x<w;x+=14){if(lit[k++]){g.fillStyle=Math.random()<.7?'#ffd79a':'#cfe6ff';g.fillRect(x,y,9,10)}}});
})();
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o));

/* ================= geometry helpers ================= */
function mergeGeos(list){let n=0;const gs=list.map(g=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();n+=g.attributes.position.count;return g});const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0,ou=0;gs.forEach(g=>{pos.set(g.attributes.position.array,o);nor.set(g.attributes.normal.array,o);if(g.attributes.uv)uv.set(g.attributes.uv.array,ou);o+=g.attributes.position.array.length;ou+=g.attributes.position.count*2});const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(pos,3));r.setAttribute('normal',new THREE.BufferAttribute(nor,3));r.setAttribute('uv',new THREE.BufferAttribute(uv,2));return r}
function lumpy(g,amt,f){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+(vnoise(x*f+y*.7,z*f-y*.5)-.5)*amt;p.setXYZ(i,x*n,y*(1+(n-1)*.5),z*n)}g.computeVertexNormals();return g}
function rrShape(x,y,w,h,r){const s=new THREE.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
function rbox(w,h,d,r){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const g=new THREE.ExtrudeGeometry(rrShape(-w/2+r,-h/2+r,w-2*r,h-2*r,r*.6),{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:6});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return g}
function shapeTube(curve,segs,rad,radial,fn){const g=new THREE.TubeGeometry(curve,segs,rad,radial,false),p=g.attributes.position,c=new THREE.Vector3(),v=new THREE.Vector3();for(let i=0;i<=segs;i++){curve.getPointAt(i/segs,c);const s=fn(i/segs);for(let j=0;j<=radial;j++){const k=i*(radial+1)+j;v.fromBufferAttribute(p,k).sub(c).multiplyScalar(s).add(c);p.setXYZ(k,v.x,v.y,v.z)}}g.computeVertexNormals();return g}
const bump=(u,c,w)=>{const q=(u-c)/w;return Math.exp(-q*q)};
function orient(g,dir,pos){const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));g.translate(pos.x,pos.y,pos.z);return g}
function tyreGeo(R,w,rim){const c=.035,pts=[];pts.push(new THREE.Vector2(rim,-w/2));for(let i=0;i<=6;i++){const a=-Math.PI/2+i/6*Math.PI/2;pts.push(new THREE.Vector2(R-c+Math.cos(a)*c,-w/2+c+Math.sin(a)*c))}for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;pts.push(new THREE.Vector2(R-c+Math.cos(a)*c,w/2-c+Math.sin(a)*c))}pts.push(new THREE.Vector2(rim,w/2));const g=new THREE.LatheGeometry(pts,32);g.rotateZ(Math.PI/2);return g}
function rimGeo(rim,w){const parts=[new THREE.CylinderGeometry(rim,rim,w*.92,24,1,true)];const d=new THREE.CylinderGeometry(rim*.94,rim*.94,.006,24);d.translate(0,w*.22,0);parts.push(d);for(let i=0;i<5;i++){const s=new THREE.BoxGeometry(.016,.008,rim*.9);s.translate(0,w*.25,rim*.45);s.rotateY(i/5*Math.PI*2);parts.push(s)}const hb=new THREE.CylinderGeometry(.022,.022,w*.6,12);parts.push(hb);const g=mergeGeos(parts);g.rotateZ(Math.PI/2);return g}
