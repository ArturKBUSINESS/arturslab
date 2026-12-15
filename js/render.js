/* ================= post-processing ================= */
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const blurMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tS:{value:null},tP:{value:null},uBlur:{value:0},uSpd:{value:0},uYaw:{value:0},uDist:{value:0},uAsp:{value:1},uTemp:{value:0},uAb:{value:0}},vertexShader:VS,
 fragmentShader:`uniform sampler2D tS,tP;uniform float uBlur,uSpd,uYaw,uDist,uAsp,uTemp,uAb;varying vec2 vUv;
 vec2 lens(vec2 uv){vec2 c=uv-.5;c.x*=uAsp;float m=max(uAsp,1.)*.5;vec2 q=c/m;float r2=dot(q,q);float e=min(uAsp,1./uAsp);float n=1.+uDist*(1.+e*e);c*=(1.+uDist*r2)/n;c.x/=uAsp;return c+.5;}
 void main(){vec2 uv=lens(vUv);vec2 c=uv-.5;float r=length(c*vec2(uAsp,1.))/(max(uAsp,1.)*.5);
  float amt=uBlur*uSpd*uSpd*.085*smoothstep(.12,1.25,r)*smoothstep(.02,.25,vUv.y);vec2 yw=vec2(uYaw*uBlur*.01,0.);
  vec3 acc=vec3(0.);float ws=0.;
  for(int i=0;i<10;i++){float t=float(i)/9.;vec2 p=.5+c*(1.-amt*t)-yw*(t-.5);float w=1.-t*.55;float ab=uAb*r*r;
   acc+=vec3(texture2D(tS,.5+(p-.5)*(1.+ab)).r,texture2D(tS,p).g,texture2D(tS,.5+(p-.5)*(1.-ab)).b)*w;ws+=w;}
  vec3 col=acc/ws;vec3 pv=texture2D(tP,vUv).rgb;
  // a single bad pixel would otherwise stick in the accumulation buffer forever
  if(!(col.r==col.r&&col.g==col.g&&col.b==col.b))col=vec3(0.);if(!(pv.r==pv.r&&pv.g==pv.g&&pv.b==pv.b))pv=col;
  col=min(col,vec3(60.));pv=min(pv,vec3(60.));col=mix(col,pv,uTemp);gl_FragColor=vec4(col,1.);}`});
const copyMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tS:{value:null}},vertexShader:VS,fragmentShader:'uniform sampler2D tS;varying vec2 vUv;void main(){vec3 c=texture2D(tS,vUv).rgb;if(!(c.r==c.r&&c.g==c.g&&c.b==c.b))c=vec3(0.);gl_FragColor=vec4(min(c,vec3(60.)),1.);}'});
const outMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tI:{value:null},uExp:{value:1},uT:{value:0},uVig:{value:.6},uFl:{value:0},uRes:{value:new THREE.Vector2(1,1)}},vertexShader:VS,
 fragmentShader:`uniform sampler2D tI;uniform float uExp,uT,uVig,uFl;uniform vec2 uRes;varying vec2 vUv;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec3 c=texture2D(tI,vUv).rgb*uExp;c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.1);
  vec2 q=vUv-.5;c*=1.-uVig*dot(q,q)*1.4;c+=(h(floor(vUv*uRes)+fract(uT)*91.)-.5)*.026;c=mix(c,vec3(1.),uFl);gl_FragColor=vec4(c,1.);}`});
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurMat);quad.frustumCulled=false;const qScene=new THREE.Scene();qScene.add(quad);const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const RT_TYPE=(()=>{const e=renderer.extensions;return renderer.capabilities.isWebGL2&&(e.has('EXT_color_buffer_float')||e.has('EXT_color_buffer_half_float'))||(!renderer.capabilities.isWebGL2&&e.has('OES_texture_half_float')&&e.has('EXT_color_buffer_half_float'))?THREE.HalfFloatType:THREE.UnsignedByteType})();
function mkRT(w,h,ms){const o={type:RT_TYPE,depthBuffer:!!ms,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};if(ms&&Q().ms&&renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget){const r=new THREE.WebGLMultisampleRenderTarget(w,h,o);r.samples=4;return r}return new THREE.WebGLRenderTarget(w,h,o)}
function sizeView(v,r){v.rect=r;const w=Math.max(2,Math.round(r.w*PR)),h=Math.max(2,Math.round(r.h*PR));['rtS','rtA','rtB'].forEach(k=>v[k]&&v[k].dispose());v.rtS=mkRT(w,h,true);v.rtA=mkRT(w,h);v.rtB=mkRT(w,h);v.asp=r.w/r.h;
 if(v.cam.isPerspectiveCamera){v.cam.aspect=v.asp;v.cam.updateProjectionMatrix()}else fitOrtho(v)}
function aimSun(x,y,z){const s=world.sun;if(!s)return;s.position.set(x,y,z).addScaledVector(world.sunDir,60);s.target.position.set(x,y,z);s.target.updateMatrixWorld();s.updateMatrixWorld()}
function renderView(v,fx){
 renderer.setRenderTarget(v.rtS);renderer.setClearColor(0x000000,1);renderer.clear();renderer.render(scene,v.cam);
 const u=blurMat.uniforms;u.tS.value=v.rtS.texture;u.tP.value=v.rtA.texture;u.uBlur.value=fx.blur;u.uSpd.value=fx.spd;u.uYaw.value=fx.yaw;u.uDist.value=fx.dist;u.uAsp.value=v.asp;u.uTemp.value=fx.temp;u.uAb.value=fx.ab;
 const cheap=Q().cheap&&fx.blur<.01&&fx.dist<.01;
 if(cheap){copyMat.uniforms.tS.value=v.rtS.texture;quad.material=copyMat}else quad.material=blurMat;renderer.setRenderTarget(v.rtB);renderer.render(qScene,qCam);
 const o=outMat.uniforms;o.tI.value=v.rtB.texture;o.uExp.value=TH.exp;o.uT.value=performance.now()/1000;o.uVig.value=fx.vig;o.uFl.value=fx.fl||0;o.uRes.value.set(v.rect.w,v.rect.h);
 quad.material=outMat;renderer.setRenderTarget(null);const r=v.rect,H=innerHeight;renderer.setViewport(r.x,H-r.y-r.h,r.w,r.h);renderer.setScissor(r.x,H-r.y-r.h,r.w,r.h);renderer.setScissorTest(true);renderer.render(qScene,qCam);renderer.setScissorTest(false);
 const t=v.rtA;v.rtA=v.rtB;v.rtB=t;
}
function fitOrtho(v){const b=TR.bb,s=b.size*.56,a=v.asp||1;v.cam.left=-s*a;v.cam.right=s*a;v.cam.top=s;v.cam.bottom=-s;v.cam.position.set(b.cx,400,b.cz);v.cam.up.set(0,0,-1);v.cam.lookAt(b.cx,0,b.cz);v.cam.updateProjectionMatrix()}
