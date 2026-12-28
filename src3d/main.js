// Table en 3D: cartes, jetons et décor en volume; personnages dessinés à plat, comme un théâtre de papier.
// Cette vue suit l'état du jeu (BJ.S) sans jamais le modifier. Éteinte, elle laisse toute la place à la version 2D.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import{raster,tex,canvas,maskTex,cardTex,backTex,dealerTex,chipTex,VB}from'./art3d.js';
import{makeTable}from'./table.js';
import{makeDecor,weather}from'./decors.js';
import{makeSalon,EDGE,edgeShape}from'./salon.js';
import{makeHands}from'./hands.js';
const $=i=>document.getElementById(i),MAIN=document.querySelector('body>main'),NM=document.querySelector('#game main'),fmt=n=>n.toLocaleString('fr-CA',{maximumFractionDigits:1}),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,cfg={q:'haute',lv:'haute',get cam(){return BJ.S?.cam!==false&&!calm()}};

/* chaque bruit vient de l'endroit où il se passe; to: il se déplace; n: nombre de jetons */
const snd=(k,x=0,{to,n=1,g=1}={})=>{SFX.where={x:Math.max(-.85,Math.min(.85,x/3.4)),to:to===undefined?undefined:Math.max(-.85,Math.min(.85,to/3.4)),rate:1.12-Math.min(.3,n*.025),g:g*Math.min(1.15,.7+n*.05)};SFX[k]();SFX.where=null};

/* temps: tout avance avec l'horloge de l'image */
let now=0;const jobs=new Set();
let boost=0;const run=(dur,f,ease=t=>t)=>new Promise(r=>{const j={t0:now,dur:Math.max(.001,dur*(calm()?.15:BJ.pace())),f:t=>f(ease(t)),r};jobs.add(j)});
const tick=()=>{for(const j of jobs){const t=Math.min(1,(now-j.t0)/j.dur);if(t<0)continue;j.f(t);if(t>=1){jobs.delete(j);j.r()}}};
const wait=s=>run(s,()=>{}),out=t=>1-(1-t)**3,io=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;

const cv=document.createElement('canvas');cv.id='gl3';cv.setAttribute('aria-hidden','true');document.body.append(cv);
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;gl.setClearColor('#0d0812');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,80);
scene.add(new THREE.AmbientLight('#fff2ff',PI*.72));const sun=new THREE.DirectionalLight('#fff4e6',PI*.42);sun.position.set(-3.2,9,-1.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:18});sun.shadow.bias=-.0015;sun.shadow.radius=4.5;sun.target.position.set(0,0,-.3);scene.add(sun,sun.target);
const lampA=new THREE.PointLight('#c8ff2e',26,9,1.8),lampB=new THREE.PointLight('#ff3d8b',34,9,1.8);lampA.position.set(-2.7,2.4,-3.5);lampB.position.set(2.7,2.4,-3.5);scene.add(lampA,lampB);

const table=makeTable(1536);scene.add(table.m,table.shade);let mr={left:0,top:0};
const basic=(o)=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(g,m,x=0,y=0,z=0)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);return e};
// bord de table, aux couleurs de la salle
const rails=[],snowM=new THREE.MeshLambertMaterial({color:'#fff4fb'}),snowCap=mesh(new THREE.BoxGeometry(30,.1,.36),snowM,0,.16,-4.06);snowCap.visible=false;scene.add(snowCap);
{const L=(w,h,d,y,z)=>{const e=mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({shininess:80,specular:'#8a6a60'}),0,y,z);e.castShadow=e.receiveShadow=true;scene.add(e);rails.push(e)};L(30,.2,.34,.06,-4.05);L(30,.5,.2,-.2,-4.2)}

/* fièvre: des flammes de néon montent du bord de la table */
const flame=mesh(new THREE.PlaneGeometry(13,2.3),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},k:{value:0},a:{value:new THREE.Color('#ff3d8b')},b:{value:new THREE.Color('#c8ff2e')}},
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform float t,k;uniform vec3 a,b;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=vec2(u.x*30.,u.y*2.1-t*1.5);float f=n(p)*.6+n(p*2.1+7.)*.3+n(p*4.3)*.1;float top=(.28+.5*k)*(.55+.75*n(vec2(u.x*9.,t*.6)));float d=top*(.45+f)-u.y;float s=smoothstep(0.,.05,d),c=smoothstep(.16,.21,d);
  gl_FragColor=vec4(mix(a,mix(b,vec3(1.,.96,.88),smoothstep(.36,.4,d)),c),s*smoothstep(0.,.12,k)*.92);}`}),0,1.2,-3.86);flame.visible=false;flame.renderOrder=3;scene.add(flame);let fever=0;
const burn=dt=>{const u=flame.material.uniforms,to=mo==='solo'?fever/3:0;u.k.value=lerp(u.k.value,to,1-Math.exp(-dt*2));u.t.value+=dt*(1+u.k.value);flame.visible=u.k.value>.01};

/* ---- décor ---- */
const U=1/48,fx={hype:0},live=[],sky=weather();scene.add(sky.g);let room=null,roomK=-1,snowT=0; // 48 unités de dessin pour une unité de scène
const free=o=>o.traverse(e=>{e.geometry?.dispose();for(const m of[e.material].flat())if(m){m.map?.dispose();m.dispose()}});
// Arrière-plan un peu flou: on lit une version plus petite des images du décor. Presque gratuit.
const soft={value:0},haze=r=>r.traverse(o=>{for(const m of[o.material].flat())if(m?.map&&m.isMaterial&&!m.isSpriteMaterial&&!m.userData.hz){m.userData.hz=1;const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old?.call(m,s);s.uniforms.uSoft=soft;s.fragmentShader='uniform float uSoft;\n'+s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
vec4 sampledDiffuseColor=texture2D(map,vMapUv,uSoft);diffuseColor*=sampledDiffuseColor;
#endif`)};m.customProgramCacheKey=()=>'flou'+(m.userData.ck||'')}});
async function decor(k){if(k===roomK)return;roomK=k;const n=await makeDecor(k,fx);if(k!==roomK)return free(n.root);if(room){scene.remove(room.root);free(room.root)}room=n;haze(n.root);scene.add(n.root);salonDrop();
  const T=BJ.TABLES[k],css=getComputedStyle(document.documentElement);rails[0].material.color.set(T[2]);rails[1].material.color.set(T[3]);const a=new THREE.Color(css.getPropertyValue('--lampA').trim()),b=new THREE.Color(css.getPropertyValue('--lampB').trim());table.u.la_.value.copy(a);table.u.lb_.value.copy(b);lampA.color.copy(a);lampB.color.copy(b);snowT=0;salonFit();particles();gather()}
/* grand écran: une table arrondie dans une salle meublée. Sur téléphone, rien de tout ça n'est construit. */
let comp=null;
// Halo des néons, seulement avec la salle. Les néons sont dessinés trois fois trop clairs: on isole ce qui dépasse, on l'étale, puis on ramène tout à sa couleur.
// L'image intermédiaire garde l'espace de couleur de l'écran: le reste de la scène ne change donc pas d'un ton.
const halfT=(o={})=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,...o});return t},quadS=new THREE.Scene(),quadC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quadM=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quadM.frustumCulled=false;quadS.add(quadM);
const pass=f=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},px:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a,b;uniform vec2 px;float top(vec3 c){return max(c.r,max(c.g,c.b));}\n'+f});
const post=on=>{if(on&&!comp){const src=halfT({samples:4});src.isXRRenderTarget=true;src.texture.colorSpace=THREE.SRGBColorSpace;const hot=halfT({generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,depthBuffer:false});
    comp={src,hot,cut:pass('void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 c=texture2D(a,u+(vec2(float(i%2),float(i/2))-.5)*px).rgb;float t=top(c);if(!(t<50.))continue;s+=c/max(t,.001)*smoothstep(1.05,2.6,t);}gl_FragColor=vec4(s*.25,1.);}'),
      mix:pass('vec3 g(float l){vec2 o=px*exp2(l);vec3 s=textureLod(b,u,l).rgb*4.;s+=(textureLod(b,u+vec2(o.x,0.),l).rgb+textureLod(b,u-vec2(o.x,0.),l).rgb+textureLod(b,u+vec2(0.,o.y),l).rgb+textureLod(b,u-vec2(0.,o.y),l).rgb)*2.;s+=textureLod(b,u+o,l).rgb+textureLod(b,u-o,l).rgb+textureLod(b,u+vec2(o.x,-o.y),l).rgb+textureLod(b,u+vec2(-o.x,o.y),l).rgb;return s/16.;}void main(){vec3 c=texture2D(a,u).rgb;c/=max(1.,top(c));float d=smoothstep(.2,.62,length((u-vec2(.5,.52))*vec2(1.,.75)));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.-.3*d)*(1.-.34*d);vec3 h=g(2.)*.22+g(3.)*.26+g(4.)*.26+g(5.)*.2;gl_FragColor=vec4(1.-(1.-c)*(1.-min(h*(.6-.2*d),.6)),1.);}')}}
  else if(!on&&comp){for(const k in comp)comp[k].dispose();comp=null}
  if(comp){const p=gl.getPixelRatio(),w=W*p|0,h=H*p|0;comp.src.setSize(w,h);comp.hot.setSize(w>>1,h>>1);comp.cut.uniforms.px.value.set(1/w,1/h);comp.mix.uniforms.px.value.set(2/w,2/h)}
  const c=sun.shadow.camera,r=on?15:5,z=on&&cfg.lv!=='moyenne'?4096:0;if(c.right!==r){Object.assign(c,{left:-r,right:r,top:on?10:5,bottom:on?-10:-5,far:on?24:18});c.updateProjectionMatrix();sun.shadow.bias=on?-.0025:-.0015}if(z&&sun.shadow.mapSize.x!==z){sun.shadow.mapSize.set(z,z);sun.shadow.map?.dispose();sun.shadow.map=null}};
const shine3=()=>{const q=(m,t)=>{quadM.material=m;gl.setRenderTarget(t);gl.render(quadS,quadC)},{src,hot,cut,mix}=comp;gl.setRenderTarget(src);gl.render(scene,cam);cut.uniforms.a.value=mix.uniforms.a.value=src.texture;mix.uniforms.b.value=hot.texture;q(cut,hot);q(mix,null)};
let salon=null,wide=false;const planG=table.m.geometry,edgeG=edgeShape();
const salonDrop=()=>{if(salon){scene.remove(salon.root);free(salon.root);salon=null}};
const salonFit=()=>{const w=cam.aspect>1.25&&H>=560&&cfg.q==='haute'&&roomK>=0;if(w!==wide){wide=w;table.m.geometry=table.shade.geometry=w?edgeG:planG;for(const r of[...rails,snowCap])r.scale.x=w?(EDGE.A*2+.4)/30:1;w?cam.layers.enable(1):cam.layers.disable(1)}
  post(w&&!phone);if(!w)return salonDrop();if(salon)return;const T=BJ.TABLES[roomK],css=getComputedStyle(document.documentElement),c=['#c4175c','#ffb35c','#5fb8ff','#c8ff2e','#a06bff','#fff4e6'];c.frame=[T[3],T[2],css.getPropertyValue('--lampA').trim(),css.getPropertyValue('--lampB').trim()];salon=makeSalon(roomK,c);scene.add(salon.root)};
const particles=()=>{const hi=cfg.q==='haute'&&!calm();sky.rain.visible=!!room?.rain&&hi;sky.snow.visible=!!room?.snow&&hi;table.u.rain.value=room?.rain&&hi?1:0;snowCap.visible=!!room?.snow};
const felt=()=>{const F=BJ.FELTS[BJ.S.felt],u=table.u;u.cloth.value=BJ.S.felt===5?0:1;u.c1.value.set(F[2]);u.c2.value.set(F[3]);u.c3.value.set(F[4])};
// Texte imprimé sur le tapis, en arc
const print=mesh(new THREE.PlaneGeometry(5,1.25),basic({transparent:true,depthWrite:false,opacity:.55}),0,.004,.62);print.rotation.x=-PI/2;scene.add(print);
const imprint=()=>{const lac=BJ.S.felt===5,t=T(BJ.pays()),c=canvas(1280,320,x=>{x.font=`${lac?52:60}px ${lac?'"Dela Gothic One"':'"Yeseva One"'}`;x.fillStyle=lac?'#c39be6':getComputedStyle(document.documentElement).getPropertyValue('--soft')||'#ffc9c4';x.textAlign='center';x.textBaseline='middle';const R_=900,w=[...t].map(l=>x.measureText(l).width+4),tot=w.reduce((a,b)=>a+b,0);let a=tot/2/R_;x.translate(640,-690);for(const[i,l]of[...t].entries()){const h=w[i]/2/R_;a-=h;x.save();x.rotate(a);x.fillText(l,0,R_);x.restore();a-=h}});print.material.map?.dispose();print.material.map=tex(c);print.material.needsUpdate=true};

/* ---- croupier ---- */
const D={decks:[]};
const DK=1.12*U,DW=VB[2]*DK,DH=VB[3]*DK,pan=(map,px,py,x,y,z)=>{ // pivot donné dans le repère du dessin
    const g=new THREE.Group(),e=mesh(new THREE.PlaneGeometry(DW,DH),basic({map,transparent:true,depthWrite:false,alphaTest:.02}));e.position.set((VB[0]+VB[2]/2-px)*DK,-(VB[1]+VB[3]/2-py)*DK,0);g.add(e);g.position.set(x+(px-130)*DK,y+(160-py)*DK,z);g.userData={e,x:g.position.x,y:g.position.y};return g};
const wipe=t=>[t.body,t.armL,t.armR,...Object.values(t.head),...t.extra].forEach(x=>x.dispose());
async function dealer(k){const t=await dealerTex(k),old=D.t;if(old)setTimeout(()=>wipe(old),500);D.k=k;for(const g of D.x||[])g.parent.remove(g);D.x=[];const more=()=>{const P={8:[['tailL',70,170],['tailR',190,170]],7:[['leaf',195*.64+5.25,134*.64-68.5]]}[k]||[];P.forEach(([n,px,py],i)=>{const g=pan(t.extra[i],px,py,0,0,k===7?.02:-.1);g.children[0].renderOrder=k===7?1:-1;if(k===7){g.position.sub(new THREE.Vector3(D.head.userData.x,D.head.userData.y,0));D.head.add(g)}else D.root.add(g);D[n]=g;D.x.push(g)});for(const g of D.decks)g.visible=k>5};if(D.root){D.t=t;for(const n of['body','armL','armR'])D[n].userData.e.material.map=t[n];more();D.set('calm');return}
  const r=D.root=new THREE.Group();r.position.set(0,0,-4.75);r.rotation.x=-.3;D.body=pan(t.body,130,176,0,0,0);D.head=pan(t.head.calm,130,95,0,0,.12);D.armL=pan(t.armL,78,126,0,0,.62);D.armR=pan(t.armR,182,126,0,0,.62);[D.body,D.head,D.armL,D.armR].forEach((g,i)=>{g.children[0].renderOrder=i>1?3+i:i;r.add(g)});for(const g of[D.armL,D.armR]){g.position.y+=.33;g.userData.y+=.33}scene.add(r);D.t=t;D.mood='calm';more();
  const face=m=>D.head.userData.e.material.map=D.t.head[m];D.set=(m,ms=0)=>{D.mood=m;face(m);clearTimeout(D.mt);if(ms)D.mt=setTimeout(()=>D.set('calm'),ms)};(function blink(){setTimeout(()=>{if(D.mood==='calm'){face('blink');setTimeout(()=>D.mood==='calm'&&face('calm'),120)}blink()},rnd(2200,5200))})();
  live.push(t=>{const b=Math.sin(t*1.5)*.018;D.body.position.y=D.body.userData.y+b;D.head.position.y=D.head.userData.y+b*1.4+(D.nod||0);D.head.rotation.z=Math.sin(t*.8)*.012+(D.roll||0);if(D.k===8){D.tailL.rotation.z=Math.sin(t*1.25)*-.06+(D.whip||0);D.tailR.rotation.z=Math.sin(t*1.25+1.4)*.06-(D.whip||0)}D.root.position.y=(D.k===9?Math.sin(t*1.1)*.05:0)+(D.rise||0)});
  // platines en volume, avec un sillon qui tourne
  for(const[x,c]of[[-1.3,'#c8ff2e'],[1.35,'#ff3d8b']]){const g=new THREE.Group();g.position.set(x,.05,-3.42);const v=tex(canvas(256,256,x=>{x.translate(128,128);x.fillStyle='#0b0610';x.beginPath();x.arc(0,0,128,0,7);x.fill();x.strokeStyle='#4a3163';for(let r=118;r>52;r-=6){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}x.fillStyle='#fff4e6';x.globalAlpha=.18;for(const a of[.3,3.44]){x.beginPath();x.moveTo(0,0);x.arc(0,0,122,a,a+.5);x.fill()}x.globalAlpha=1;x.fillStyle=c;x.beginPath();x.arc(0,0,44,0,7);x.fill();x.fillStyle='#0d0812';x.beginPath();x.arc(20,0,7,0,7);x.arc(0,0,5,0,7);x.fill()}));
    const top=new THREE.MeshLambertMaterial({map:v}),sd=new THREE.MeshLambertMaterial({color:'#0b0610'}),e=mesh(new THREE.CylinderGeometry(.72,.75,.1,48),[sd,top,sd]);e.castShadow=true;g.add(e);g.visible=k>5;D.decks.push(g);scene.add(g);live.push((t,dt)=>e.rotation.y-=dt*(D.scratch?Math.sin(t*16)*9:1.9))}}
// Mains en volume: à la table seulement. Au menu, en qualité basse ou sans animation, les bras dessinés restent.
const HD=makeHands(scene);HD.show(false);const handsOn=()=>cfg.q==='haute'&&!calm()&&(mo==='solo'||mo==='net');
const manos=dt=>{const on=handsOn();HD.show(on);if(D.armL)D.armL.visible=D.armR.visible=!on;if(!on||!D.root)return;if(HD.k!==D.k){HD.k=D.k;HD.dress(ART.DEALERS[D.k])}D.root.rotation.x=-.3+HD.lean*.12;D.root.position.z=-4.75+HD.lean*.3;HD.step(dt,now,D.root.position.y)};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const toss=()=>handsOn()?0:run(.4,t=>{D.armR.rotation.z=Math.sin(t*PI)*.16;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.12});
const nod=()=>run(.45,t=>D.nod=-Math.sin(t*PI)*.09);
const cheer=async()=>{D.set('joy',3000);if(handsOn()){const c=D.k<6||D.k===7;for(const H of[HD.L,HD.R])H.go(c?V(H.s*.16,.72,-3.25):V(H.s*1.25,1.55,-3.6),{curl:c?.05:.9,pitch:c?-.3:-1.05,roll:c?-H.s*1.1:0,hold:1.35,rate:12});run(1.3,t=>{const e=c?Math.abs(Math.sin(t*PI*4))*.16:Math.sin(t*PI*5)*.1;HD.L.off=e;HD.R.off=c?e:-e}).then(()=>HD.L.off=HD.R.off=0)}if(D.k===6){D.scratch=true;await run(1.5,t=>{D.armL.rotation.z=Math.sin(t*PI*8)*.05;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.3;D.roll=Math.sin(t*PI*6)*.06});D.scratch=false;D.roll=0}
  else if(D.k===7)await run(1.4,t=>{const e=Math.sin(t*PI);D.armL.rotation.z=e*(.2+.1*Math.sin(t*PI*8));D.armR.rotation.z=-e*(.2-.1*Math.sin(t*PI*8));D.body.scale.set(1+.02*Math.sin(t*PI*8)*e,1-.015*Math.sin(t*PI*8)*e,1)});
  else if(D.k===8)await run(1.5,t=>{D.whip=Math.sin(t*PI*6)*.22*(1-t);D.roll=Math.sin(t*PI*4)*.05}).then(()=>D.whip=D.roll=0);
  else if(D.k===9)await run(1.8,t=>D.rise=Math.sin(t*PI)*.45);
  else await run(.8,t=>{const e=Math.sin(t*PI)*(.75+.25*Math.sin(t*PI*6));D.armL.rotation.z=e*.24;D.armR.rotation.z=-e*.24})};
const ghost=()=>run(2.2,t=>{const o=1-.86*Math.sin(Math.min(1,Math.max(0,t*1.15))*PI);for(const m of Object.values(HD.mats)){m.transparent=o<.995;m.opacity=o}for(const n of['body','head','armL','armR'])D[n].userData.e.material.opacity=o}),leafFly=()=>run(1,t=>{D.leaf.rotation.z=t*PI*4;D.leaf.position.y=D.leaf.userData.y-D.head.userData.y+Math.sin(t*PI)*1.1}),puff=()=>run(1,t=>{const k=1+.22*Math.sin(t*PI);D.tailL.scale.setScalar(k);D.tailR.scale.setScalar(k)});

/* ---- cartes ---- */
const CW=1,CH=1.4,R=.09,TH=.018;let backT;const faceG=new THREE.PlaneGeometry(CW,CH,14,8),sideG=(()=>{const P=[];for(const[cx,cy,a]of[[CW/2-R,CH/2-R,0],[-CW/2+R,CH/2-R,PI/2],[-CW/2+R,-CH/2+R,PI],[CW/2-R,-CH/2+R,1.5*PI]])for(let i=0;i<=6;i++)P.push([cx+Math.cos(a+i*PI/12)*R,cy+Math.sin(a+i*PI/12)*R]);
  const Q=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.1));for(let k=0;k<n;k++)Q.push([lerp(p[0],q[0],k/n),lerp(p[1],q[1],k/n)])});const v=[],ix=[];Q.forEach(([x,y],i)=>{v.push(x,y,TH/2,x,y,-TH/2);const a=i*2,b=((i+1)%Q.length)*2;ix.push(a,a+1,b,b,a+1,b+1)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g})();
const sheen={value:0},kind={value:0},lampV={value:new THREE.Vector3()},gloss={value:1},LAMP=new THREE.Vector3(1.9,5.2,-2.4);
// La lumière reçue ne dépasse jamais le blanc: seuls les néons ont droit au halo.
THREE.ShaderChunk.opaque_fragment='#if defined(LAMBERT)||defined(PHONG)||defined(TOON)\noutgoingLight=min(outgoingLight,vec3(1.));\n#endif\n'+THREE.ShaderChunk.opaque_fragment;
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3();
class Card{ // groupe posé sur la table: face vers le haut quand turn=0, vers le bas quand turn=1
  constructor(n){this.n=n;this.idle=Promise.resolve();this.bend={value:0};const b=this.bend,mat=o=>{const{face,...oo}=o,m=new THREE.MeshLambertMaterial(oo);m.onBeforeCompile=s=>{s.uniforms.uBend=b;s.uniforms.uSh=sheen;s.uniforms.uKind=kind;s.uniforms.uLamp=lampV;s.uniforms.uGl=gloss;if(o.face)s.fragmentShader='uniform float uSh,uKind,uGl;uniform vec3 uLamp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 V=normalize(vViewPosition),H=normalize(normalize(uLamp+vViewPosition)+V);float s=max(dot(normalize(normal),H),0.);outgoingLight+=vec3(1.,.93,.84)*(pow(s,240.)*.16+pow(s,30.)*.022)*uGl;vec2 e=abs(vMapUv-.5)*2.;float w=fract(sin(dot(floor(vMapUv*vec2(70.,98.)),vec2(12.98,78.23)))*43758.5);float b=max(smoothstep(.93,1.,e.x),smoothstep(.95,1.,e.y));outgoingLight*=1.-uGl*b*(.10+.22*w*step(.72,w));}\nif(uKind>.5){float q=fract(vMapUv.x*.75+vMapUv.y*.45+uSh);float w=smoothstep(.36,.5,q)*smoothstep(.64,.5,q);vec3 c=uKind>1.5?.5+.5*cos(6.283*(q*1.6+vec3(0.,.33,.67))):vec3(1.,.93,.6);outgoingLight+=c*(uKind>1.5?.16+.5*w:.6*w);}\n#include <opaque_fragment>`);s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+vec3(-8.*uBend*position.x*sign(objectNormal.z+.0001),0.,0.));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=uBend*(4.*position.x*position.x-1.);')};m.customProgramCacheKey=()=>'carte'+(o.face?1:0);return m};
    this.g=new THREE.Group();this.in=new THREE.Group();this.in.rotation.order='YXZ';this.in.rotation.x=-PI/2;this.g.add(this.in);const f=this.f=mesh(faceG,mat({color:'#fff',alphaTest:.5,face:1}),0,0,TH/2),k=mesh(faceG,mat({map:backT,alphaTest:.5}),0,0,-TH/2);k.rotation.y=PI;k.material.onBeforeCompile=s=>{s.uniforms.uBend=b;s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z-=uBend*(4.*position.x*position.x-1.);')};k.material.customProgramCacheKey=()=>'dos';
    const e=mesh(sideG,mat({color:'#e9dcc8',side:THREE.DoubleSide}));f.castShadow=k.castShadow=true;f.receiveShadow=k.receiveShadow=true;this.in.add(f,k,e);this.turn=1;this.lift=0;this.pose();this.ready=n<0?Promise.resolve():this.face(n)}
  face(n){this.n=n;return this.ready=cardTex(n,BJ.S.card).then(t=>{this.f.material.map=t;this.f.material.needsUpdate=true})}
  pose(){this.in.rotation.y=0;this.in.quaternion.setFromEuler(new THREE.Euler(-PI/2,0,0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),this.turn*PI));this.in.position.y=this.lift}
  async slide(to,rot,scale,dur=.55){const p=this.g.position,a=p.clone(),r0=this.g.rotation.y,s0=this.g.scale.x;await run(dur,t=>{const k=out(t);p.lerpVectors(a,to,k);p.y=lerp(a.y,to.y,k)+Math.sin(Math.min(1,t*1.4)*PI)*.32;this.g.rotation.y=lerp(r0,rot,k);this.g.scale.setScalar(lerp(s0,scale,k));this.bend.value=Math.sin(t*PI)*-.05})}
  // La main tire la carte du sabot, la retourne en chemin et la lâche; elle finit en glissant sur le tapis.
  async deal(to,rot,scale,up){const p=this.g.position,a=p.clone(),r0=this.g.rotation.y,s0=this.g.scale.x,H=HD.R,far=to.z>-1.4;let free=false;const rel=H.with(()=>free?null:_a.set(p.x-.02,p.y+.09+this.lift*.7,p.z+.16),{curl:.72,pitch:.5});let fl=false;
    await run(far?.56:.5,t=>{const k=t<.5?2*t*t*.9:1-(1-.45)*Math.pow((1-t)/.5,2.1);p.lerpVectors(a,to,Math.min(1,k));p.y=lerp(a.y,to.y,Math.min(1,k*2.2))+Math.sin(Math.min(1,t*2)*PI)*.2;this.g.rotation.y=lerp(r0,rot,k);this.g.scale.setScalar(lerp(s0,scale,k));
      if(up){const u=io(Math.max(0,Math.min(1,(t-.1)/.42)));if(u>.3&&!fl){fl=true;snd('flip',p.x)}this.turn=1-u;this.lift=Math.sin(u*PI)*.4}this.bend.value=Math.sin(Math.min(1,t*1.5)*PI)*-.07;this.pose();if(!free&&(far?p.z>-1.5||t>.62:t>.9)){free=true;H.home(.05)}});
    if(!free)rel();this.lift=0;this.bend.value=0;if(up)this.turn=0;this.pose()}
  async flip(dur=.42,from=this.turn,to=1-Math.round(this.turn)){await run(dur,t=>{const k=io(t);this.turn=lerp(from,to,k);const s=Math.sin(PI*Math.min(1,Math.abs(this.turn-Math.round(from))));this.lift=s*.62;this.bend.value=s*.15*(from>to?1:-1);this.pose()});this.lift=0;this.bend.value=0;this.pose()}
  // le croupier décolle le coin, hésite, puis retourne
  async peel(){await run(.9,t=>{this.turn=1-.2*io(t);this.lift=.36*io(t);this.bend.value=.2*io(t);this.pose()});await run(.55,t=>{this.turn=.8+Math.sin(t*PI*2)*.018;this.pose()});const l=this.lift,b=this.bend.value;await run(.5,t=>{const k=io(t);this.turn=lerp(.8,0,k);this.lift=lerp(l,0,k)+Math.sin(k*PI)*.45;this.bend.value=lerp(b,0,k);this.pose()});this.lift=0;this.bend.value=0;this.pose()}}
const SHOE=new THREE.Vector3(3.3,.3,-3.3),RACK=new THREE.Vector3(-3.6,.1,-3.4),GRAB=new THREE.Vector3(3.05,.4,-3.1);
/* ---- jetons: vraie physique ---- */
const CR=.36,HH=.052,chipG=new THREE.CylinderGeometry(CR,CR,HH*2,36),gemG=new THREE.CylinderGeometry(CR*1.04,CR*1.04,HH*2.1,8),chipM={};let world,chips=[],hitT=0;const walls=[];
const chipMesh=(v,k=1)=>{const T=chipM[BJ.S.chips+'/'+v]??=(t=>[new THREE.MeshPhongMaterial({map:t.side,bumpMap:t.bs,bumpScale:2.2,shininess:46,specular:'#5a5a66'}),...[0,1].map(()=>new THREE.MeshPhongMaterial({map:t.top,bumpMap:t.bt,bumpScale:2.6,shininess:46,specular:'#5a5a66'}))])(chipTex(BJ.cc(v),String(BJ.lab(v)),BJ.S.chips,BJ.CHIPS[BJ.S.chips][3])),m=new THREE.Mesh(BJ.S.chips===4?gemG:chipG,T);m.castShadow=m.receiveShadow=true;m.scale.setScalar(k);return m};
const spawn=(v,x,y,z,vel=[0,0,0],spin=[0,0,0],rot,k=1)=>{const m=chipMesh(v,k);scene.add(m);
  const q=new THREE.Quaternion().setFromEuler(rot||new THREE.Euler(0,Math.random()*6,0)),b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(q).setLinvel(...vel).setAngvel({x:spin[0],y:spin[1],z:spin[2]}).setCcdEnabled(true).setAngularDamping(.6));world.createCollider(RAPIER.ColliderDesc.cylinder(HH*k,CR*k).setRestitution(.22).setFriction(.55).setDensity(2),b);const c={m,b,v,k,vy:0};m.position.set(x,y,z);m.quaternion.copy(q);chips.push(c);return c};
const kill=c=>{scene.remove(c.m);if(c.b)world.removeRigidBody(c.b);c.b=null;chips=chips.filter(x=>x!==c)};
// En ligne, une grosse mise se voit: jamais un seul jeton, et le plus gros au sommet.
const CUT={25000:[10000,10000,5000],10000:[5000,5000],5000:[1000,1000,1000,1000,1000],1000:[500,500]};const rich=L=>{L=[...L];while(L.length<4&&CUT[L[0]])L.splice(0,1,...CUT[L[0]]);return L.sort((a,b)=>a-b)};
const split=v=>{const o=[];for(const x of[25000,10000,5000,1000,500,100,50,25,5])while(v>=x&&o.length<12){o.push(x);v-=x}return o};
// Mise perdue: la main se pose derrière les jetons et les ramène au bac.
const rake=async L=>{L=L.filter(c=>chips.includes(c));if(!L.length)return;const c0=L[0].m.position.clone(),H=c0.x>.25?HD.R:HD.L;let done=false;H.go(HD.reach(_c.set(c0.x,.22,c0.z+.3)),{curl:.6,pitch:.55,hold:.6,rate:20});await wait(.2);
  const A0=L.map(c=>{if(c.b){world.removeRigidBody(c.b);c.b=null}return c.m.position.clone()}),q0=L.map(c=>c.m.quaternion.clone()),f=new THREE.Quaternion(),rel=H.with(()=>done?null:HD.reach(_b.set(L[0].m.position.x,.2,L[0].m.position.z+.3)),{curl:.62,pitch:.55});
  await run(.55,t=>{const k=io(t);L.forEach((c,i)=>{c.m.position.lerpVectors(A0[i],TRAY,k);c.m.position.y=lerp(A0[i].y,HH*c.k*(1+i%5*2),k);c.m.position.x+=((i%3)-1)*.16*k;c.m.quaternion.slerpQuaternions(q0[i],f,Math.min(1,k*2))})});done=true;H.home(.05);await run(.12,t=>L.forEach(c=>c.m.scale.setScalar(c.k*(1-t))));L.forEach(kill)};
const BET=[0,-.3];
/* ---- porte-jetons: les piles posées devant chaque joueur suivent ce qu'il possède. Sans physique, donc presque gratuites. ---- */
const SMALL={500:[100,100,100,100,100],100:[50,50],50:[25,25],25:[5,5,5,5,5]},hoards=new Map();
const wealth=(v,min,max,h)=>{const n=new Map(),add=(x,k)=>n.set(x,(n.get(x)||0)+k);let r=Math.floor(v/5)*5,t=0;for(const x of[25000,10000,5000,1000,500,100,50,25,5]){const k=Math.floor(r/x);if(k){add(x,k);t+=k;r-=k*x}}
  // Peu de gros jetons: on fait de la monnaie, pour que les piles se voient.
  for(let g=0;g<30&&t<min;g++){const x=[...n.keys()].filter(x=>x>5&&(n.get(x)>1||n.size<2)).sort((a,b)=>b-a)[0];if(!x)break;const L=CUT[x]||SMALL[x];add(x,-1);if(!n.get(x))n.delete(x);L.forEach(y=>add(y,1));t+=L.length-1}
  const c=[];for(const[x,k]of[...n].sort((a,b)=>b[0]-a[0]))for(let q=k;q>0&&c.length<max;q-=h)c.push([x,Math.min(h,q)]);return c};
const hoard=(id,amount,x,z,k,o={})=>{let H=hoards.get(id);if(!H){H={g:new THREE.Group(),a:-1};scene.add(H.g);hoards.set(id,H)}H.g.position.set(x,0,z);const sk=BJ.S.chips+'/'+k;amount=Math.max(0,Math.floor(amount/5)*5);H.later=null;if(o.wait&&H.a>=0&&amount>H.a){H.later=()=>hoard(id,amount,x,z,k,{...o,wait:0});return}if(H.a===amount&&H.sk===sk)return;
  const up=H.a>=0&&amount>H.a,first=H.a<0;H.a=amount;H.sk=sk;H.g.clear();const L=wealth(amount,Math.round(Math.max(3,(Math.log10(amount||1)-1)*8)*(o.f||1)),o.cols||5,o.h||9),w=CR*2.12*k,per=o.per||3,E=[];
  L.forEach(([v,n],i)=>{const r=i/per|0,c=i%per;for(let j=0;j<n;j++){const e=chipMesh(v,k);e.userData.v=v;e.position.set((c+(r%2?.5:0))*w*(o.dir||1),HH*k*(2*j+1),r*w*.88);e.rotation.y=(i*7+j*2.3)%6;H.g.add(e);E.push(e)}});
  if((up||first)&&!calm()){const id_=H.run=(H.run||0)+1;E.forEach((e,i)=>{const y=e.position.y;e.position.y=y+.5+.1*i/E.length;e.scale.setScalar(.001);wait(Math.min(.5,i*.012)).then(()=>H.run===id_&&run(.22,t=>{e.position.y=lerp(y+.5,y,t*t);e.scale.setScalar(k*Math.min(1,t*3))}))});if(up)SFX.chip()}else H.run=(H.run||0)+1;gatherSoon()};
let gT=0;const gatherSoon=()=>{if(gT)return;gT=setTimeout(()=>{gT=0;dimK+=.003},60)};
const unhoard=k=>{const H=hoards.get(k);if(H){scene.remove(H.g);hoards.delete(k)}},noHoards=()=>{for(const k of[...hoards.keys()])unhoard(k)};
const stack=async(v,x,z,from)=>{const L=split(v),r=[];for(let i=0;i<L.length;i++){r.push(spawn(L[i],x+rnd(-.02,.02),HH+i*HH*2+.55,z+rnd(-.02,.02),[0,-1,0]));if(i%2===0)SFX.chip();await wait(.075)}return r};
const collect=async(L,to,arc=.6)=>{if(!L.length)return;snd('chip',L[0].m.position.x,{to:to.x,n:L.length});if(to===BANKER&&handsOn())return rake(L);await Promise.all(L.map(async(c,i)=>{if(!chips.includes(c))return;await wait(i*.03);if(c.b){world.removeRigidBody(c.b);c.b=null}const a=c.m.position.clone(),q=c.m.quaternion.clone(),f=new THREE.Quaternion();await run(.5,t=>{const k=io(t);c.m.position.lerpVectors(a,to,k);c.m.position.y+=Math.sin(k*PI)*arc;c.m.quaternion.slerpQuaternions(q,f,k)});kill(c)}))};
const rain=async n=>{const V=BJ.rule().chips,L=[];for(let i=0;i<n;i++){L.push(spawn(V[i%5],rnd(-2,2),rnd(4,6),rnd(-1.6,2.6),[rnd(-1,1),rnd(-3,0),rnd(-1,1)],[rnd(-9,9),rnd(-4,4),rnd(-9,9)],new THREE.Euler(rnd(0,6),rnd(0,6),0)));if(i%2)await wait(.035)}return L};
const knock=(p)=>{for(const c of chips)if(c.b){const t=c.b.translation(),dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);if(d<1.2){c.b.wakeUp();c.b.applyImpulse({x:(dx||rnd(-.2,.2))*.12+rnd(-.05,.05),y:.05+t.y*.06,z:(dz||.1)*.12+rnd(.02,.1)},true);c.b.applyTorqueImpulse({x:rnd(-.01,.01),y:0,z:rnd(-.01,.01)},true)}}SFX.chip()};
const physics=()=>{let hard=false;for(const c of chips)if(c.b)c.vy=c.b.linvel().y;world.step();for(const c of chips)if(c.b){const p=c.b.translation();if(p.y<-3){kill(c);continue}if(c.vy<-1.6&&c.b.linvel().y>c.vy+1.4)hard=true}if(hard&&now-hitT>.11){hitT=now;SFX.chip()}};

/* ---- caméra ---- */
// Chaque plan: point visé, inclinaison, rotation, largeur et hauteur à montrer.
const SHOT={base:[[0,.35,-1.85],50,0,4.9,8.8],deal:[[0,.3,-1.8],53,0,4.9,8.7],toi:[[0,.3,-1.65],52,0,4.5,8.4],sus:[[0,1.6,-3.5],33,-13,3.6,5.7],bj:[[0,.2,1.2],42,15,3.4,4.6],win:[[0,.8,-2.2],38,0,5.6,9.4],mise:[[0,.35,-2.1],47,-5,4.6,8.5],coupe:[[0,.5,-1.9],46,0,4.9,8.4],quatre:[[0,.3,-1.5],54,0,4.9,9.6],
  nbase:[[0,.2,-.95],58,0,4.9,9.1],nmise:[[0,.3,-1.45],53,0,4.9,9],ntoi:[[0,.2,-.7],59,0,4.7,8.7],nlui:[[0,.2,-.85],57,0,4.3,8.4],home:[[0,2,-3.9],19,0,4.8,5.5]};
// Hauteur prise en bas par les boutons et les messages: la table se cadre au-dessus.
let botTo=200;const under=()=>{if(mo==='home'&&!$('net').hidden){top=20;return H-document.querySelector('.lb').getBoundingClientRect().top-10}if(mo==='home'){top=60;const h=$('home').querySelector('h1').getBoundingClientRect(),n=$('home').querySelector('nav').getBoundingClientRect();if(h.top<H*.25){top=h.bottom-20;return H-n.top+10}return H-h.top}if(mo==='net'){const t=(H<480?[$('n-foot')]:[$('n-foot'),$('n-mid'),$('n-say')]).map(e=>e?.getBoundingClientRect()).filter(r=>r&&r.height>4).map(r=>r.top);return Math.min(H*.62,Math.max(H<480?60:90,H-Math.min(H,...t)+(H<480?4:20)))}const f=$('foot').getBoundingClientRect(),m=$('mid').getBoundingClientRect();return Math.min(H*.62,Math.max(90,H-Math.min(f.top,m.height>4?m.top:H))+(H<480?26:wide?64:48))};
let shot='base',over='',sus=false,st=null,cur=null,W=1,H=1,top=60,bot=200,quake=0,gx=0,gy=0,px=0,py=0,ox=0,oy=0;const T3=new THREE.Vector3();
const aim=()=>{ // le plan dépend de l'état de la partie
  if(mo==='home')return'home';if(mo==='net')return netAim();if(!cfg.cam)return'base';if(over)return over;const p=st?.ph;if(st?.hands.length>2&&!sus)return'quatre';return p==='bet'?'mise':p==='cut'?'coupe':p==='dealer'?sus?'sus':'deal':p==='done'?'base':'toi'};
const goal=()=>{shot=aim();let[t,p,a,w,h]=SHOT[shot],x=t[0];const k=2*Math.tan(cam.fov*PI/360);if(mo==='net'){if(shot!=='sus'&&low()){w=10;h=5.7;t=[0,.2,-1.1];p=52;a=0;x=0}else if(cam.aspect>.85&&w>4)w=WIDE;if(low()){}else if(shot==='nlui')x=seat(st.cur.p).x*.55;else if(shot==='ntoi')x=NL(st.ps[st.me].hands.length,st.cur.h).x*.25}if(mo==='home')a=Math.sin(now*.22)*7;if(shot==='toi'&&st.hands?.length>1)x=lay(st.hands.length,st.cur).x*.3;return[x,t[1],t[2],p,a+(shot==='bj'?Math.sin(now*.6)*9:0),Math.max(w/(k*cam.aspect),h/(k*Math.max(.4,(H-top-bot)/H)))]};
const camera=dt=>{if(Math.abs(bot-botTo)>.3){bot=lerp(bot,botTo,1-Math.exp(-dt*4));cam.setViewOffset(W,H,0,(bot-top)/2,W,H)}const g=goal(),e=1-Math.exp(-dt*(shot==='sus'?2.1:2.9));cur=cur?cur.map((v,i)=>lerp(v,g[i],e)):g;px=lerp(px,gx,1-Math.exp(-dt*6));py=lerp(py,gy,1-Math.exp(-dt*6));const el=(Math.max(16,Math.min(84,cur[3]+(py+oy)*9)))*PI/180,az=(cur[4]+(px+ox)*11)*PI/180,d=cur[5];T3.set(cur[0],cur[1],cur[2]);cam.position.set(T3.x+Math.sin(az)*Math.cos(el)*d,T3.y+Math.sin(el)*d,T3.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(T3);if(quake>0){cam.position.x+=Math.sin(now*70)*quake*.06;quake=Math.max(0,quake-dt*3)}};
let gb=null,bb=0;addEventListener('deviceorientation',e=>{if(e.gamma===null)return;if(gb===null){gb=e.gamma;bb=e.beta||0}gb+=(e.gamma-gb)*.006;bb+=((e.beta||0)-bb)*.006;gx=Math.max(-1,Math.min(1,(gb-e.gamma)/18));gy=Math.max(-1,Math.min(1,((e.beta||0)-bb)/18))});
const ray=new THREE.Raycaster();let drag=null;
for(const m of[MAIN,NM])m.addEventListener('pointerdown',e=>{if(!live_()||grip||e.target.closest('button,input')||!canTurn(e))return;drag={x:e.clientX,y:e.clientY,ox,oy,m:0}});
addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse'){gx=.5-e.clientX/W;gy=(e.clientY/H-.5)*.6}return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>8){ox=Math.max(-3,Math.min(3,drag.ox-dx/W*4));oy=Math.max(-2.6,Math.min(3,drag.oy+dy/H*6))}});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(d.m<9&&e.type==='pointerup'){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(chips.map(c=>c.m))[0];if(h&&st?.ph!=='play'&&mo!=='home')knock(h.point)}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
// netteté de l'image, taille des reflets, taille des ombres
// Téléphone: image un peu moins dense, reflets et ombres refaits une image sur deux, reflet moins flouté.
const phone=matchMedia('(pointer:coarse)').matches,LIGHT={moyenne:[1.25,512,512],haute:[1.6,768,1024]};let dens=1,seen=0,sumT=0;
// En qualité automatique, si l’appareil descend sous 50 images par seconde, on baisse la densité par paliers.
const adapt=ms=>{if(BJ.S.gq&&BJ.S.gq!=='auto'||BJ.S.fps&&BJ.S.fps<60||ms>200||mo==='home')return;sumT+=ms;if(++seen<120)return;const a=sumT/seen;seen=sumT=0;if(a>20&&dens>.62){dens*=.86;resize()}};
const LEVEL={basse:[1,16,512],moyenne:[1.4,768,512],haute:[2,1536,1024],ultra:[3,2048,2048]};
const resize=()=>{W=innerWidth;H=innerHeight;top=mo!=='home'&&H<480?8:60;for(const[i,b]of walls.entries())b.setTranslation({x:(i?1:-1)*(mo==='net'&&H<480?5.6:3.4),y:2,z:0});const hi=cfg.q==='haute';const[pr,rf,sh]=phone&&LIGHT[cfg.lv]||LEVEL[cfg.lv]||LEVEL.haute;gl.setPixelRatio(Math.min(devicePixelRatio,pr)*dens);table.u.few.value=phone&&cfg.lv!=='ultra'?1:0;gl.shadowMap.autoUpdate=!(phone&&cfg.lv!=='ultra');gl.shadowMap.needsUpdate=true;table.m.getRenderTarget().setSize(rf,rf);if(sun.shadow.mapSize.x!==sh){sun.shadow.mapSize.set(sh,sh);sun.shadow.map?.dispose();sun.shadow.map=null}gl.setSize(W,H,false);cam.aspect=W/H;botTo=under();bot=botTo;mr=host_().getBoundingClientRect();cam.setViewOffset(W,H,0,(bot-top)/2,W,H);cam.updateProjectionMatrix();table.u.refl.value=hi?1:0;gl.shadowMap.enabled=hi;sun.castShadow=hi;
  if(ready){const o=salon;salonFit();if(o!==salon)gather()}if(hi)table.m.onBeforeRender=table.obr;else table.m.onBeforeRender=()=>{}};{const f=table.m.onBeforeRender;let n=0;table.obr=function(...a){if(phone&&cfg.lv!=='ultra'&&n++%2)return;f.apply(this,a)}}


/* ---- lumière: la salle s'éteint, seules les cartes restent ---- */
let dimK=1,dimTo=1;const mats=[];const gather=()=>{mats.length=0;const seen=new Set();for(const r of[scene])r.traverse(o=>{for(const m of[o.material].flat())if((m?.isMeshBasicMaterial||m?.userData.dim&&m.color&&!m.isSpriteMaterial)&&!seen.has(m)){seen.add(m);m.userData.c??=m.color.clone();mats.push(m)}else if(m?.isSpriteMaterial){m.userData.c??=m.color.clone();mats.push(m)}})};
const dimming=dt=>{if(Math.abs(dimK-dimTo)<.002)return;dimK=lerp(dimK,dimTo,1-Math.exp(-dt*7));mats.forEach(m=>m.color.copy(m.userData.c).multiplyScalar(dimK));table.u.dim.value=.25+.75*dimK;salon?.root.userData.dim?.(dimK)};

/* ---- la table suit la partie ---- */
let ready=false,fail=false,running=false;const ents=new Map(),leaving=new Set(),piles=new Map();let payId=0,insState='';
// Trois écrans en 3D: le menu, la table du solo et la table en ligne. Un seul à la fois.
const on=()=>ready&&!fail&&BJ.S?.view!=='2d',mode=()=>!$('home').hidden?'home':$('net').hidden?'solo':$('game').hidden?'home':'net',live_=m=>on()&&(m?mode()===m:!!mode()),host_=()=>mo==='net'?NM:MAIN;
let mo='',net=null;const STS={home:{ph:'home',d:[],hands:[]}};
const canTurn=e=>st?.ph!=='play'||mo==='net'&&st.cur?.p!==st.me||!BJ.S.gest||e.clientY<H*.42;
const V3=new THREE.Vector3();
// Place de chaque main: une au centre, deux côte à côte, trois ou quatre sur deux rangs.
const lay=(n,i)=>n<2?{x:0,z:2.05,s:1.42,w:3.4,dx:.62,bx:0,bz:BET[1],off:0}:n===2?{x:i?1.22:-1.22,z:2,s:1.12,w:2.1,dx:.56,bx:i?1.22:-1.22,bz:-.2,off:0}:{x:i%2?1.42:-.92,z:i<2?.6:2.32,s:.88,w:1.5,dx:.5,bx:(i%2?1.42:-.92)-1.02,bz:i<2?.75:2.47,off:0};
const spot=(who,h,i,n,H_)=>{if(who==='d'){const s=1.08,dx=Math.min(.74*s,3.2/Math.max(1,n));return{x:(i-(n-1)/2)*dx,z:-2.05,s,r:(i-(n-1)/2)*-.05,y:.012+i*.022}}const L=lay(H_,h),dx=Math.min(L.dx*L.s,L.w/Math.max(1,n));return{x:L.x+(i-(n-1)/2)*dx,z:L.z,s:L.s,r:(i-(n-1)/2)*-.05,y:.012+i*.022}};
const lift_=(c,f)=>{if(c.side!=='d'||!handsOn())return f();const s=c.g.scale.x,r=HD.L.with(()=>c.gone?null:_b.set(c.g.position.x-.5*s*Math.cos(c.turn*PI*.9),c.g.position.y+.08+c.lift*.95,c.g.position.z+.42*s),{curl:.62,pitch:.42,rate:20});return f().then(r,r)};
const chain=(c,f)=>c.idle=c.idle.then(f).catch(()=>{});
const enter=(c,p,up,delay)=>chain(c,async()=>{await c.ready;if(delay)await wait(delay/Math.max(.01,1));if(c.gone)return;c.g.position.copy(SHOE);c.g.rotation.y=.9;c.g.scale.setScalar(.8);const q=c.to;if(handsOn()){const H=HD.R;if(H.p.distanceTo(GRAB)>.6){H.go(GRAB,{curl:.8,pitch:.5,hold:.6,rate:24});await wait(.14)}if(c.gone)return;scene.add(c.g);snd('card',2.6,{to:q.x});return c.deal(new THREE.Vector3(q.x,q.y,q.z),q.r,q.s,c.up)}
  scene.add(c.g);toss();snd('card',2.6,{to:q.x});await c.slide(new THREE.Vector3(q.x,q.y,q.z),q.r,q.s,.5);if(c.up&&!c.gone){snd('flip',q.x);await c.flip(.32,1,0)}});
const shiftCard=(c,p)=>{const far=Math.hypot(c.to.x-p.x,c.to.z-p.z)>.02||c.to.s!==p.s;c.to=p;if(!far)return;chain(c,async()=>{const a=c.g.position.clone(),r=c.g.rotation.y,s=c.g.scale.x,q=c.to,b=new THREE.Vector3(q.x,q.y,q.z),lift=a.distanceTo(b)>.9?.4:.03;await run(.34,t=>{const k=out(t);c.g.position.lerpVectors(a,b,k);c.g.position.y+=Math.sin(t*PI)*lift;c.g.rotation.y=lerp(r,q.r,k);c.g.scale.setScalar(lerp(s,q.s,k))})})};
const drop=c=>{scene.remove(c.g);c.in.children.forEach(m=>m.material.dispose());leaving.delete(c)};
const leave=(c,i=0)=>{c.gone=true;leaving.add(c);chain(c,async()=>{await wait(i*.04);if(c.turn<.5)await c.flip(.18,0,1);await c.slide(RACK,-1.2,.7,.38);drop(c)})};
const sweepAll=()=>{const L=[...ents.values()];ents.clear();if(!L.length)return;snd('card',0,{to:-3});L.forEach(leave);if(handsOn()){HD.L.go(HD.reach(_c.set(-.3,.12,-1.7)),{curl:.15,hold:.28,rate:16});wait(.34).then(()=>handsOn()&&HD.L.go(V(-2.7,.14,-3),{curl:.2,hold:.3,rate:11}))}};

/* piles de mise */
const byTop=L=>[...L].filter(c=>chips.includes(c)).sort((a,b)=>b.m.position.y-a.m.position.y);
const pileTop=P=>P.list.reduce((y,c)=>chips.includes(c)&&Math.hypot(c.m.position.x-P.x,c.m.position.z-P.z)<CR?Math.max(y,c.m.position.y+HH*c.k):y,0);
const loose=new Set(),stackY=(P,i)=>HH*P.k*(2*i+1)+.003;
// from: d'où viennent les jetons. push: le croupier pousse la pile entière; sinon ils arrivent un à un.
const pour=(P,L,x=P.x,z=P.z,{from,push}={})=>{P.q=(P.q||Promise.resolve()).then(async()=>{if(P.dead||!L.length)return;if(!from||calm()){let n=0;for(const v of L){if(P.dead)return;P.list.push(spawn(v,x+rnd(-.02,.02)*P.k,(x===P.x?pileTop(P):n*HH*2*P.k)+HH*P.k+.5*P.k,z+rnd(-.02,.02)*P.k,[0,-1.2,0],[0,0,0],undefined,P.k));if(n++%2===0)snd('chip',x);await wait(.07)}return}
  const base=x===P.x&&z===P.z?pileTop(P):0,G=L.map((v,i)=>{const e=chipMesh(v,P.k);e.position.copy(from);e.rotation.y=rnd(0,6);e.visible=!!push||!i;scene.add(e);loose.add(e);return e}),jx=L.map(()=>rnd(-.018,.018)*P.k),jz=L.map(()=>rnd(-.018,.018)*P.k),Y=i=>base+stackY(P,i);
  if(push){const H=x<-.2?HD.L:HD.R,on=handsOn(),d=.34+Math.min(.4,from.distanceTo(_a.set(x,0,z))*.11);let done=false;if(on){H.go(_c.set(from.x,.2,from.z-.12),{curl:.5,hold:.4,rate:22});await wait(.12)}const top=HH*P.k*2*L.length,rel=on?H.with(()=>done?null:HD.reach(_b.set(G[0].position.x,Math.min(.5,top*.55+.07),G[0].position.z-.34)),{curl:.45,pitch:.3}):0;snd('chip',from.x,{to:x,n:L.length});
    await run(d,t=>{const k=io(t);G.forEach((e,i)=>e.position.set(lerp(from.x,x,k)+jx[i],lerp(stackY(P,i),Y(i),k)+(base?Math.sin(k*PI)*.2:0),lerp(from.z,z,k)+jz[i]))});done=true;if(on)H.home(.08)}
  else await Promise.all(G.map(async(e,i)=>{await wait(i*.055);e.visible=true;await run(.27,t=>{const k=out(t);e.position.set(lerp(from.x,x+jx[i],k),lerp(from.y,Y(i),k)+Math.sin(t*PI)*.42,lerp(from.z,z+jz[i],k));e.rotation.x=Math.sin(t*PI)*.5});e.rotation.x=0;if(i%2===0)snd('chip',x,{n:i+1})}));
  for(const e of G){scene.remove(e);loose.delete(e)}if(P.dead||!world)return;L.forEach((v,i)=>P.list.push(spawn(v,x+jx[i],Y(i),z+jz[i],[0,0,0],[0,0,0],undefined,P.k)))})};
const PLAYER=new THREE.Vector3(-.4,.3,5.9),TRAY=new THREE.Vector3(.1,.05,-3.3),BANKER=new THREE.Vector3(0,.4,-4.5);
const hoardPos=id=>{const H=hoards.get(id);return H&&H.a>0?new THREE.Vector3(H.g.position.x+.22,.3,H.g.position.z+.15):null},meHome=()=>hoardPos(mo==='net'?'p'+st?.me:'moi')||PLAYER;
const takePile=(P,to)=>{P.dead=true;return collect([...P.list],to)};
const setPile=(k,amount,x,z,bet,o={})=>{let P=piles.get(k);if(!amount){if(P){piles.delete(k);takePile(P,P.home)}return}
  if(!P){P={list:[],amount:0,x,z,k:1,home:meHome(),...o};piles.set(k,P)}else if(Math.hypot(P.x-x,P.z-z)>.05){const dx=x-P.x,dz=z-P.z;P.x=x;P.z=z;const L=P.list.filter(c=>c.b).map(c=>({c,p:{...c.b.translation()}}));run(.35,t=>{const e=io(t);for(const{c,p}of L)if(c.b){c.b.setTranslation({x:p.x+dx*e,y:p.y+Math.sin(t*PI)*.25,z:p.z+dz*e},true);c.b.setLinvel({x:0,y:0,z:0},true)}})}
  const d=amount-P.amount;if(!d)return;P.amount=amount;if(d>0){const L=o.net?rich(split(d)):split(d);if(bet&&P.list.length+L.length>14){piles.delete(k);takePile(P,P.home);return setPile(k,amount,x,z,bet,o)}
    !bet&&P.list.length&&(o.side??st.hands.length<2)?pour(P,L,x+.8,z,{from:P.home}):pour(P,L,P.x,P.z,{from:dropAt||P.home});dropAt=null}
  else{let r=-d;const got=[];for(const c of byTop(P.list))if(c.v<=r){r-=c.v;got.push(c);if(!r)break}if(r){piles.delete(k);takePile(P,P.home);return setPile(k,amount,x,z,bet,o)}P.list=P.list.filter(c=>!got.includes(c));collect(got,P.home)}};
let dropAt=null;const clearPiles=()=>{for(const P of piles.values())takePile(P,P.home);piles.clear()};

function place(want){const keep=new Set(want.map(w=>w.k_??w.n));let g=0;for(const[k,c]of ents)if(!keep.has(k)){ents.delete(k);leave(c,g++)}
  for(const w of want){const id=w.k_??w.n;let c=ents.get(id);if(!c){c=new Card(w.n);c.to=w.p;c.up=w.up;c.side=w.k===undefined?'d':'p';ents.set(id,c);enter(c,w.p,w.up,w.t);continue}c.side=w.k===undefined?'d':'p';shiftCard(c,w.p);if(w.up&&!c.up){c.up=true;chain(c,async()=>{await c.ready;if(c.turn>.5&&!c.gone)await lift_(c,()=>w.slow?c.peel():c.flip(.4,1,0))})}}}
const P2=new Set();function sync(v){STS.solo=v;if(!live_('solo')||mo!=='solo')return;st=v;const n=v.hands.length,want=[];veilMine(v,v.hands,v.dealt);
  v.d.forEach((c,i)=>want.push({n:c,p:spot('d',0,i,v.d.length,1),up:!(v.hide&&i===1||c===v.hold),t:v.dealt?.25+i*.5:0}));
  if(v.bank!==undefined){const L=v.hands.length>2;hoard('moi',v.bank,L?-2.05:-1.98,L?-1.2:.98,L?.46:.58,{per:2,cols:8,h:8,wait:v.ph==='done'})}
  v.hands.forEach((h,k)=>h.c.forEach((c,i)=>want.push({n:c,p:spot('p',k,i,h.c.length,n),up:c!==v.hold&&!secret.has(c),t:v.dealt?i*.5:0,k})));
  place(want);
  if(v.ph==='bet'){setPile('h0',v.bet,...BET,true);over=''}else if(v.ph!=='done'&&v.ph!=='cut')v.hands.forEach((h,i)=>{const L=lay(n,i);setPile('h'+i,h.bet,L.bx,L.bz)});
  if(v.ins&&!insState){insState='posée';setPile('ins',v.ins,1.55,-.85);if(v.ph==='play')wait(1.1).then(()=>{const P=piles.get('ins');if(P&&insState==='posée'){piles.delete('ins');insState='perdue';takePile(P,BANKER)}})}if(!v.ins)insState='';
  for(const[k,x]of[['p',-1.5],['t',1.5]]){const b=v.side,n='s'+k,r=b?.['r'+k];if(b?.[k]&&!P2.has(n)){setPile(n,b[k],x,.12,false,{k:.7,side:false});if(v.ph!=='bet'&&r&&!b.wait){P2.add(n);const P=piles.get(n);piles.delete(n);if(P)(async()=>{await P.q;if(r<0)return takePile(P,BANKER);pour(P,split(b[k]*5),P.x,P.z,{from:TRAY,push:1});await P.q;await wait(.6);takePile(P,PLAYER)})()}}else if(!b?.[k]&&piles.has(n))setPile(n,0)}if(v.ph==='bet')P2.clear();
  if(v.ph!=='done')over=over==='win'?'':over;if(v.ph!=='bet'&&n>1)MAIN.classList.add('many3');else MAIN.classList.remove('many3');resizeSoon();pins()}

/* gains: vers le croupier, ou payés puis ramenés au joueur */
const pay=(hands,done)=>settle(hands.map((h,i)=>({...h,k:'h'+i,dx:hands.length<2?-.85:0})),[['ins',st.ins]],done);
async function settle(L,I,done){const id=++payId,jobs=[];await wait(.4);if(id!==payId)return;
  for(const[k,v]of I){const ins=piles.get(k);if(!ins)continue;piles.delete(k);jobs.push((async()=>{if(!bj(st.d))return takePile(ins,BANKER);pour(ins,split(v*2),ins.x,ins.z-.75*ins.k,{from:TRAY,push:1});await wait(1);return takePile(ins,ins.home)})())}
  for(const h of L){const P=piles.get(h.k);if(!P)continue;jobs.push((async()=>{await P.q;if(id!==payId)return;if(h.res==='lose'){piles.delete(h.k);return takePile(P,BANKER)}
    if(h.res==='win'){pour(P,split(h.pay-h.bet),P.x+(h.dx||(P.k<1?-.5:-.85))*P.k,P.z,{from:TRAY,push:1});await P.q;await wait(.65)}if(id!==payId)return;piles.delete(h.k);await takePile(P,P.home)})())}await Promise.all(jobs);if(id===payId){for(const H of hoards.values())H.later?.();done?.()}}

/* mélange, étalement et coupe */
const SPREAD=1.98,N=40;let deck=null,cut3=null,marker=null,ribbon=0;
const mat4=new THREE.Matrix4(),qx=new THREE.Quaternion(),eu=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
const POSE={half:i=>[i%2?.78:-.78,.02+(i>>1)*.019,.35,i%2?-.12:.12,.95],pile:i=>[0,.02+i*.012,-.1,0,.95],fan:i=>{const u=i/(N-1)*2-1;return[u*SPREAD,.02+i*.0016,-.1+u*u*.3,-u*.2,.95]},shoe:i=>[SHOE.x,.3+i*.006,SHOE.z,.9,.7]};
const setDeck=f=>{for(let i=0;i<N;i++){const[x,y,z,r,s]=f(i);eu.set(-PI/2,0,r,'YXZ');qx.setFromEuler(new THREE.Euler(0,r,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,0)));mat4.compose(ps.set(x,y,z),qx,sc.setScalar(s));deck.setMatrixAt(i,mat4)}deck.instanceMatrix.needsUpdate=true};
const morph=(a,b,dur,lag=0,arc=0)=>run(dur,t=>{if(handsOn()){const k=io(t),p=[a,b].map(f=>[f(0),f(1),f(N-2),f(N-1)]),q=(s,i,j)=>lerp(p[0][i][j],p[1][i][j],k);HD.L.go(_b.set(Math.min(q(0,0,0),q(0,2,0))-.32,.16,Math.min(-.75,q(0,0,2)-.35)),{curl:.45+.3*Math.sin(t*22),hold:.25,rate:20});HD.R.go(_c.set(Math.max(q(0,1,0),q(0,3,0))+.32,.16,Math.min(-.75,q(0,1,2)-.35)),{curl:.45-.3*Math.sin(t*22),hold:.25,rate:20})}setDeck(i=>{const k=io(Math.max(0,Math.min(1,t*(1+lag)-lag*(i/N)))),A=a(i),B=b(i);return A.map((v,j)=>lerp(v,B[j],k)+(j===1?Math.sin(k*PI)*arc:0))})});
async function shuffle(C,short){C.say('Je mélange');SFX.shuffle();clearPiles();sweepAll();deck?.removeFromParent();deck=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1.4),new THREE.MeshLambertMaterial({map:backT,alphaTest:.5,side:THREE.DoubleSide}),N);deck.castShadow=true;deck.frustumCulled=false;setDeck(POSE.shoe);scene.add(deck);if(short){const d=deck;await morph(POSE.shoe,POSE.half,.5,.4,.5);SFX.shuffle();await morph(POSE.half,POSE.pile,.7,1.4,.34);SFX.card();await morph(POSE.pile,POSE.fan,.45,.5);await wait(.25);SFX.card();await morph(POSE.fan,POSE.shoe,.45,.3,.5);d.removeFromParent();d.dispose();if(deck===d)deck=null;return .5}const host=$('rit');let f=.5,stop=false;
  await morph(POSE.shoe,POSE.half,.6,.4,.5);for(let k=0;k<2;k++){SFX.shuffle();await morph(POSE.half,POSE.pile,.75,1.4,.34);if(!k){await wait(.12);await morph(POSE.pile,POSE.half,.35,0,.1)}}
  SFX.card();await morph(POSE.pile,POSE.fan,.55,.5);ribbon=1;marker=new THREE.Group();const m=mesh(new THREE.BoxGeometry(.05,1.62,.42),basic({color:'#c8ff2e'}));m.rotation.x=-PI/2;marker.add(m);marker.position.set(0,.2,.35);scene.add(marker);
  C.say('À vous de couper',2600);host.hidden=false;host.innerHTML=`<p>${T('Glisse le marqueur, puis coupe.')}</p><div class="deck"><input type="range" id="cutr" min="12" max="88" value="50" aria-label="${T('Où couper le paquet')}"></div><button class="p" id="cutb">${T('Couper ici')}</button>`;
  f=await new Promise(res=>{const i=$('cutr');let t=setTimeout(()=>cut3?.(),9000);const mv=()=>{const u=i.value/50-1;marker.position.x=u*SPREAD;marker.position.z=-.1+u*u*.3;marker.rotation.y=-u*.2};i.oninput=mv;mv();i.onpointerdown=()=>{clearTimeout(t);t=setTimeout(()=>cut3?.(),15000)};cut3=()=>{clearTimeout(t);cut3=null;res(+i.value/100)};$('cutb').onclick=()=>cut3?.()});
  ribbon=0;host.hidden=true;host.innerHTML='';SFX.place();const c=Math.round(N*f),two=i=>{const p=POSE.fan(i);return i<c?[p[0]*.35-1,p[1],p[2],0,p[4]]:[p[0]*.35+1,p[1],p[2],0,p[4]]},swap=i=>[0,.02+(i<c?i+N-c:i-c)*.012,-.1,0,.95];marker.removeFromParent();
  await morph(POSE.fan,two,.4);SFX.place();await morph(two,swap,.5,.2,.5);SFX.card();await morph(swap,POSE.shoe,.5,.3,.5);deck.removeFromParent();deck.dispose();deck=null;
  const b=new Card(0);await b.ready;b.g.position.copy(SHOE);b.g.scale.setScalar(.8);scene.add(b.g);toss();SFX.card();await b.slide(RACK,-1.4,.7,.5);drop(b);return f}

/* pétales des cartes-estampes: ils tombent sur la table, puis s'effacent */
const petalG=(()=>{const h=new THREE.Shape();h.moveTo(0,-.09);h.quadraticCurveTo(.09,0,0,.1);h.quadraticCurveTo(-.09,0,0,-.09);return new THREE.ShapeGeometry(h,6)})(),fall=[];let petalT=2;
const petals=dt=>{for(const p of[...fall]){p.t+=dt;const k=p.t/p.d,f=Math.min(1,k*1.4);p.m.position.set(p.x+Math.sin(p.t*2.4+p.x)*.18+p.vx*f,lerp(p.y,.012,f),p.z+p.vz*f);if(f<1)p.m.rotation.set(-PI/2+Math.sin(p.t*3)*.9,Math.cos(p.t*2.6)*.7,p.t*1.5);else p.m.rotation.x=-PI/2,p.m.rotation.y=0;p.m.material.opacity=Math.min(1,(1-k)*4);if(k>=1){scene.remove(p.m);p.m.material.dispose();fall.splice(fall.indexOf(p),1)}}
  if((petalT-=dt)>0||cfg.q!=='haute'||calm()||BJ.S.card<8)return;petalT=rnd(1.2,3);const L=[...ents.values()].filter(c=>c.up&&c.turn<.02&&!c.gone&&c.n%13<10&&(c.n%52/13|0)%2===1);if(!L.length)return;const c=L[Math.random()*L.length|0],s=(c.n%52/13|0),m=mesh(petalG,basic({color:ART.CARDS[BJ.S.card].ink[s],transparent:true,side:THREE.DoubleSide}));const q=c.g.position;fall.push({m,t:0,d:rnd(4,6),x:q.x+rnd(-.3,.3),y:rnd(.5,.9),z:q.z+rnd(-.4,.3),vx:rnd(-1,1),vz:rnd(-.5,.7)});scene.add(m)};


/* ---- table en ligne: jusqu'à cinq joueurs. Moi au centre, les autres en arc entre ma main et le croupier ---- */
const HUE=['#c8ff2e','#ff3d8b','#38f0ff','#ffb35c','#b48cff'],WIDE=7.2,ARC={1:[[-1.5,.05]],2:[[-1.5,.05],[1.5,.05]],3:[[-1.65,.3],[0,-.3],[1.65,.3]],4:[[-1.84,.4],[-.63,-.28],[.63,-.28],[1.84,.4]]},SS=[0,.86,.86,.74,.62],LOW={1:[[-2.9,-.4]],2:[[-2.9,-.4],[2.9,-.4]],3:[[-4.1,-.1],[-2.35,-.5],[2.9,-.4]],4:[[-4.1,-.1],[-2.35,-.5],[2.35,-.5],[4.1,-.1]]},low=()=>H<480; // LOW: téléphone couché
const seat=i=>{const n=st.ps.length,k=(i-st.me+n)%n;if(!k)return{x:0,z:1.1,me:1};if(low()){const[x,z]=LOW[n-1][k-1];return{x,z,s:.84}}const[x,z]=ARC[n-1][k-1],w=cam.aspect>.85?1.55:1;return{x:x*w,z,s:w>1?Math.max(.76,SS[n-1]):SS[n-1]}};
// Mes mains: une grande au centre, sinon côte à côte.
const NL=(n,i)=>low()?{x:(i-(n-1)/2)*(n<3?1.3:.78)+(n<2?0:.35),z:.3,s:n<2?1.05:n<3?.9:.6,w:n<2?1.6:n<3?1:.7,dx:.5,bz:0}:n<2?{x:0,z:2.45,s:1.26,w:3.4,dx:.62,bz:1.1}:n===2?{x:i?1.2:-1.2,z:2.45,s:1.08,w:2,dx:.56,bz:1.25}:{x:(i-(n-1)/2)*(n===3?1.55:1.2),z:2.35,s:n===3?.86:.74,w:n===3?1.2:.95,dx:.45,bz:1.35};
const netSpot=(p,j,n,i,c)=>{if(p===st.me){const L=NL(n,j),dx=Math.min(L.dx*L.s,L.w/Math.max(1,c));return{x:L.x+(i-(c-1)/2)*dx,z:L.z,s:L.s,r:(i-(c-1)/2)*-.05,y:.012+i*.022}}
  const S=seat(p),s=n>1?S.s*.7:S.s,dx=Math.min(.42*s/.62,(n>1?.42:.78)*S.s/.62/Math.max(1,c)*1.25),hx=n>1?(j%2?.29:-.29)*S.s/.62:0,hz=n>2?(j<2?-.2:.42):0;return{x:S.x+hx+(i-(c-1)/2)*dx,z:S.z+hz,s,r:(i-(c-1)/2)*-.05-S.x*.05,y:.012+i*.016}};
const betAt=(p,j,n)=>{if(p===st.me){const L=NL(n,j);if(low())return n<3?[n<2?-1.05:j?1.75:-1.05,n<2?.1:.1]:[-1.3,(j-(n-1)/2)*.6];return[n<2?0:(j-(n-1)/2)*(n===2?.95:.78),L.bz]}const S=seat(p);return[S.x+(n>1?(j-(n-1)/2)*.3:0),S.z-(n>2?.86:.7)*S.s/.62]};
const PK=.58,homeOf=p=>{const h=hoardPos('p'+p);if(h)return h;if(p===st.me)return PLAYER;const S=seat(p);return new THREE.Vector3(S.x*1.25,.2,S.z+1)};
let insS={};
function netSync(q){STS.net=q;if(!live_('net')||mo!=='net')return;st={...q.v,bet:q.bet,hands:q.v.ps[q.v.me]?.hands||[]};STS.net=q;const v=st,want=[],n=v.ps.length,turn=q.dealing?.23*1:0;
  if(!v.ps[v.me])return;seats();mimes(v);const hole=ents.get('hole');if(hole&&v.d[1]>=0){ents.delete('hole');hole.face(v.d[1]);ents.set(v.d[1],hole)}
  v.d.forEach((c,i)=>{const p=spot('d',0,i,v.d.length,1);p.z=-2.16;p.s*=.92;want.push({n:c,k_:c<0?'hole':undefined,p,up:c>=0&&c!==q.held,slow:sus&&i>0,t:i<2?(i*(n+1)+n)*turn:0})});
  veilMine(v,v.sp?[]:v.ps[v.me].hands,q.dealing);v.ps.forEach((P,p)=>P.hands.forEach((h,j)=>h.c.forEach((c,i)=>want.push({n:c,p:netSpot(p,j,P.hands.length,i,h.c.length),up:!secret.has(c),t:i<2?(i*(n+1)+p)*turn:0,k:p}))));place(want);
  v.ps.forEach((P,p)=>{const b=P.bank-(v.ph==='bet'?p===v.me?q.bet:P.ready?P.bet:0:0);if(p===v.me)return low()?hoard('p'+p,b,-2.25,.6,.42,{per:2,cols:6,h:7,wait:v.ph==='done'}):hoard('p'+p,b,n===2?1.42:-2.12,n===2?.35:1.25,.44,{per:2,cols:6,h:8,wait:v.ph==='done'});const S=seat(p),k=S.s*.42,left=S.x<=0,wait=v.ph==='done';hoard('p'+p,P.on?b:0,S.x+(left?-1:1)*S.s*(low()?1.05:.98),S.z-.62*S.s,k,{per:1,cols:4,h:6,f:.6,wait,dir:left?-1:1})});for(const k of[...hoards.keys()])if(!v.ps[+k.slice(1)])unhoard(k);
  if(v.ph==='bet')v.ps.forEach((P,p)=>{const[x,z]=betAt(p,0,1);setPile(p+'/0',p===v.me?q.bet:P.ready?P.bet:0,x,z,true,{net:p!==v.me,k:p===v.me?1:PK,home:homeOf(p)})});
  else if(v.ph!=='done'&&v.ph!=='over'){v.ps.forEach((P,p)=>P.hands.forEach((h,j)=>{const[x,z]=betAt(p,j,P.hands.length);setPile(p+'/'+j,h.bet,x,z,false,{net:p!==v.me,k:p===v.me?1:PK,home:homeOf(p),side:false})}));for(const k of[...piles.keys()]){const[p,j]=k.split('/');if(j!==undefined&&!v.ps[p]?.hands[j]){const P=piles.get(k);piles.delete(k);takePile(P,P.home)}}}else if(v.ph==='over')clearPiles();
  v.ps.forEach((P,p)=>{const k='i'+p;if(!P.ins)return delete insS[p];if(!insS[p]){insS[p]=1;const[x,z]=betAt(p,0,1),m=p===v.me;setPile(k,P.ins,x+(m?.95:.36),z,false,{k:m?1:PK,home:homeOf(p)})}if(insS[p]===1&&(v.ph==='play'||v.open&&!bj(v.d))){insS[p]=2;wait(1.1).then(()=>{const P=piles.get(k);if(P&&mo==='net'){piles.delete(k);takePile(P,BANKER)}})}});
  if(v.ph!=='done'&&over==='win')over='';resizeSoon();netPins()}
const payNet=()=>{const v=st;settle(v.ps.flatMap((P,p)=>P.hands.map((h,j)=>({k:p+'/'+j,res:h.res,bet:h.bet,pay:payout(h,v.d),dx:p===v.me&&P.hands.length<2?-.85:0}))),v.ps.map((P,p)=>['i'+p,P.ins]))};
const netAim=()=>{if(!st?.ps)return'nmise';const p=st.ph;return p==='play'&&st.cur?st.cur.p===st.me?'ntoi':'nlui':p==='dealer'&&sus?'sus':p==='bet'||p==='over'?'nmise':'nbase'};
function netPins(){if(!st?.ps?.[st.me]||st.ph==='over')return;const d=$('n-dealer');d.style.visibility=st.d.length?'':'hidden';put(d,0,0,-1.36);const E=[...$('n-seats').children];if(st.ps.length<2){if(E[0]){E[0].style.visibility=st.ph==='bet'&&!st.shuf?'':'hidden';put(E[0],0,0,-.35)}}else{let k=0;st.ps.forEach((P,i)=>{if(i===st.me)return;const e=E[k++];if(!e)return;const S=seat(i),n=P.hands.length;put(e,S.x,0,S.z+(n?.46*S.s/.62+(n>2?.2:0):-.1)+.03,.5,0,1)})}
  const sp=$('n-me').querySelector('#spot');if(sp){const[x,z]=betAt(st.me,0,1);put(sp,x,0,z)}else[...($('n-me').querySelector('.hs')?.children||[])].forEach((e,j)=>{const L=NL(st.hands.length,j);put(e,L.x,0,L.z+.7*L.s+.17)})}
// Un cercle de mise et une lanterne par joueur: la lanterne s'allume devant celui qui joue.
const glowT=tex(canvas(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffffffcc');g.addColorStop(.35,'#ffffff55');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128)}));
const SEATS=HUE.map(h=>{const g=new THREE.Group(),flat=(G,o)=>{const e=mesh(G,basic({transparent:true,depthWrite:false,color:h,...o}));e.rotation.x=-PI/2;g.add(e);return e},ring=flat(new THREE.RingGeometry(.42,.455,48),{opacity:.5}),glow=flat(new THREE.PlaneGeometry(1,1),{map:glowT,opacity:0,blending:THREE.AdditiveBlending});ring.position.y=.005;glow.position.y=.004;
  const lan=new THREE.Group(),m=basic({color:h}),b=mesh(new THREE.SphereGeometry(.13,18,12),m,0,.17,0);b.scale.y=1.12;const dk=new THREE.MeshLambertMaterial({color:'#160b22'});for(const y of[.03,.31])lan.add(mesh(new THREE.CylinderGeometry(.065,.065,.05,16),dk,0,y,0));for(const y of[.11,.17,.23]){const r=mesh(new THREE.TorusGeometry(Math.sqrt(1-((y-.17)/.146)**2)*.131,.006,6,24),dk,0,y,0);r.rotation.x=PI/2;lan.add(r)}lan.add(b);g.add(lan);const mk=mesh(new THREE.PlaneGeometry(.62,.68),basic({transparent:true,alphaTest:.05,side:THREE.DoubleSide}),0,.34,0);const mh=new THREE.Group();mk.castShadow=true;mk.position.y=.34;mk.position.set(0,.34,0);mh.add(mk);mh.rotation.order='YXZ';g.add(mh);g.visible=false;scene.add(g);return{g,ring,glow,lan,mk,mh,yaw:0,fall:0,hop:0,tilt:0,m,h,k:0,av:-1}});
function seats(){SEATS.forEach((e,i)=>{const o=mo==='net'&&st?.ps&&st.ph!=='over'&&i<st.ps.length;e.g.visible=!!o;if(!o)return;const me=i===st.me,[x,z]=betAt(i,0,st.ps[i].hands.length>1?st.ps[i].hands.length:1),n=st.ps[i].hands.length,k=me?1:PK;e.g.position.set(me?n>1?0:x:seat(i).x,0,z);e.ring.visible=n<2;e.ring.scale.setScalar(k);e.lan.scale.setScalar(me?1:.8);e.lan.position.set(me?(n>1?-2.1:-.95):-.46*(cam.aspect>.85?1.25:1),0,me?0:.02);e.lan.visible=BJ.S.theme==='yokai';const av=st.ps[i].av||0;if(e.av!==av){e.av=av;maskTex(av).then(t=>{if(e.av===av){e.mk.material.map=t;e.mk.material.needsUpdate=true}})}const S0=me?1:(seat(i).s||.62)/.62;e.mh.scale.setScalar(me?1:.66*Math.min(1.3,S0));e.mh.position.set(me?(n>1?2.1:1):.46*(cam.aspect>.85?1.25:1),0,me?0:.02);e.mk.material.opacity=st.ps[i].on?1:.35;e.off=!st.ps[i].on})}
// Les masques regardent celui qui joue, tapent la table pour tirer, balaient pour rester et réagissent au résultat.
const souls=dt=>{if(mo!=='net'||!st?.ps)return;const act=st.ph==='play'&&st.cur?st.cur.p:-1,k=1-Math.exp(-dt*5);SEATS.forEach((e,i)=>{if(!e.g.visible)return;const p=e.mh.getWorldPosition(_a);let tx=0,tz=st.ph==='dealer'||st.ph==='done'?-3:4;if(act>=0&&act!==i){const o=SEATS[act].g.position;tx=o.x;tz=o.z+.3}const yaw=act===i?0:Math.max(-.85,Math.min(.85,Math.atan2(tx-p.x,Math.abs(tz-p.z)+.8)));
  e.yaw=lerp(e.yaw,yaw,k);const b=Math.sin(now*(act===i?3.2:1.6)+i*1.7);e.mh.rotation.set(-.42-e.fall*1.05,e.yaw,e.tilt+b*.03);e.mk.position.y=.34+Math.max(0,b)*.02+e.hop;e.mk.position.x=e.sw||0})};
const mime=(i,k)=>{const e=SEATS[i];if(!e?.g.visible||calm())return;const x=e.g.position.x;
  if(k==='hit')run(.5,t=>{const u=Math.abs(Math.sin(t*PI*2));e.hop=u*.16;e.tilt=0}).then(()=>e.hop=0),wait(.25).then(()=>snd('place',x,{g:.5})),wait(.5).then(()=>snd('place',x,{g:.5}));
  else if(k==='stand')run(.6,t=>{e.sw=Math.sin(t*PI*2)*.13;e.tilt=-Math.sin(t*PI*2)*.22}).then(()=>{e.sw=e.tilt=0});
  else if(k==='bust'||k==='lose')run(k==='bust'?1.7:1.3,t=>{const u=t<.25?1-Math.cos(t*4*PI/2):t<.75?1:1-io((t-.75)*4);e.fall=u*(k==='bust'?1:.42);e.tilt=k==='bust'?Math.sin(t*26)*.16*(1-t):-.12*u}).then(()=>{e.fall=e.tilt=0});
  else if(k==='win')run(1.1,t=>{e.hop=Math.abs(Math.sin(t*PI*3))*.3*(1-t*.5);e.tilt=Math.sin(t*PI*6)*.2*(1-t)}).then(()=>{e.hop=e.tilt=0})};
let was=null;const mimes=v=>{const o=was;was=v;if(!o||o.ps.length!==v.ps.length)return;v.ps.forEach((P,p)=>{const O=o.ps[p];if(O.tag!==P.tag)return;if(v.ph==='done'&&o.ph!=='done'&&P.hands.length){const d=p*.12+1.1;return void wait(d).then(()=>mime(p,P.net>0?'win':P.net<0?'lose':''))}if(o.ph!=='play')return;
  P.hands.forEach((h,j)=>{const q=O.hands[j];if(!q)return;if(h.c.length>q.c.length)total(h.c).t>21?wait(.75).then(()=>mime(p,'bust')):mime(p,'hit');else if(h.done&&!q.done&&h.c.length===q.c.length)mime(p,'stand')})})};
let homeG=null,posterId=0;
const extra=dt=>{if(mo==='net'&&st?.ps)SEATS.forEach((e,i)=>{if(!e.g.visible)return;const a=st.ph==='play'&&st.cur?.p===i||st.ph==='bet'&&st.ps[i]?.ready;e.k=lerp(e.k,a?1:0,1-Math.exp(-dt*6));const b=e.off?.12:.32+.68*e.k*(.94+.06*Math.sin(now*3));e.m.color.set(e.h).multiplyScalar(b*dimK);e.glow.material.opacity=e.k*.5*dimK;e.glow.position.x=e.lan.visible?e.lan.position.x:0;e.glow.scale.setScalar(1.5);e.ring.material.opacity=.3+.5*e.k});
  if(homeG)homeG.children.forEach((g,i)=>{const u=g.userData;if(!u.f)return;const t=now*u.f+u.p;g.position.set(u.x+Math.sin(t)*u.a,u.y+Math.sin(t*1.3)*.09,u.z+Math.cos(t)*u.a*.5);if(u.card){g.rotation.set(1.18+Math.sin(t*.9)*.12,u.ry+Math.sin(t*.7)*.22,u.rz)}else g.rotation.set(u.rx+t*.6,t*.8,u.rz)})};
// Menu: le croupier devant sa salle, des cartes et des jetons en l'air, des piles sur la table.
function poster(show){const id=++posterId;if(homeG){homeG.children.forEach(g=>{g.userData.c&&g.userData.c.in.children.forEach(m=>m.material.dispose())});scene.remove(homeG);homeG=null}if(!show)return;resizeSoon();const G=homeG=new THREE.Group();
  const P=[[0,24],[13,49],[39,11],[26,50]][Math.random()*4|0];P.forEach((n,i)=>{const c=new Card(n),s=i?1:-1;c.turn=0;c.pose();c.g.scale.setScalar(.95);c.g.userData={c,card:1,f:.55,p:i*2.1,x:s*1.7,y:1.35+i*.35,z:-3,a:.07,ry:s*-.25,rz:s*-.18};c.g.visible=false;c.ready.then(()=>c.g.visible=id===posterId);G.add(c.g)});
  const V=BJ.rule().chips;for(let i=0;i<7;i++){const m=chipMesh(V[i%5],.62+i%3*.16),s=i%2?1:-1;m.castShadow=false;m.userData={f:.3+i%3*.09,p:i*1.7,x:s*(.95+i%4*.42),y:2.1+(i*.37)%1.5,z:-3.4-(i%3)*.3,a:.16,rx:i,rz:i*.7};G.add(m)}
  for(const[x,z,n]of[[-1.45,-1.7,7],[-.75,-1.35,4],[.8,-1.4,5],[1.5,-1.75,8]])for(let i=0;i<n;i++){const m=chipMesh(V[(i+(n&3))%5]);m.position.set(x+rnd(-.025,.025),HH+i*HH*2,z+rnd(-.025,.025));m.rotation.y=rnd(0,6);G.add(m)}scene.add(G)}

/* étiquettes du jeu, posées dans la scène */
const put=(e,x,y,z,ax=.5,ay=.5,stay)=>{if(!e)return;V3.set(x,y,z).project(cam);let X=(V3.x+1)/2*W-mr.left;if(stay){const w=e.offsetWidth/2+5;X=Math.max(w,Math.min(W-w-mr.left,X))}e.style.transform=`translate(${X.toFixed(1)}px,${((1-V3.y)/2*H-mr.top).toFixed(1)}px) translate(${-ax*100}%,${-ay*100}%)`};
const bub=()=>document.querySelector(mo==='net'?'#n-scene .say':'#scene .say');
const talk=()=>{const b=bub();if(b&&!b.hidden){V3.set(1.05,2.7,-4.7).project(cam);b.style.left=Math.min(W-136,(V3.x+1)/2*W)+'px';b.style.top=Math.max(62-(mo==='net'?mr.top:0),(1-V3.y)/2*H-mr.top)+'px'}};
function pins(){if(!st||mo==='home')return;if(mo==='net'){netPins();return talk()}$('dealer').style.visibility=st.d.length?'':'hidden';put($('dealer'),0,0,-1.12);const bet=$('spot');if(bet)put(bet,BET[0],0,BET[1]);else[...$('hands').children].forEach((e,i)=>{const L=lay(st.hands.length,i);put(e,L.x,0,L.z+.7*L.s+.17)});talk();
  const d=document.querySelector('#rit .deck');if(d&&ribbon){V3.set(-SPREAD*.76,0,.15).project(cam);const x0=(V3.x+1)/2*W,y=(1-V3.y)/2*H;V3.set(SPREAD*.76,0,.15).project(cam);d.style.cssText=`left:${x0-14-mr.left}px;width:${(V3.x+1)/2*W-x0+28}px;top:${y-mr.top-60}px`}}

/* tes gestes: glisser un jeton jusqu'au cercle, soulever le coin de tes cartes */
let grip=null,gripEnd=0;const secret=new Set(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.3),ndc=new THREE.Vector2();
const at3=(e,y=0)=>{ray.setFromCamera(ndc.set(e.clientX/W*2-1,1-e.clientY/H*2),cam);plane.constant=-y;return ray.ray.intersectPlane(plane,new THREE.Vector3())};
const dropGrip=()=>{if(grip?.m)scene.remove(grip.m);grip=null};
const chipBtns=()=>[...document.querySelectorAll(mo==='net'?'#n-foot [data-chip]:not(:disabled)':'#foot [data-c]:not(:disabled)')].map(b=>[+(b.dataset.c||b.dataset.chip),b]).sort((a,b)=>b[0]-a[0]);
const circle=()=>mo==='net'?betAt(st.me,0,1):BET;
const grab=(e,v,from)=>{const L=chipBtns(),b=L.find(x=>x[0]<=v)||L.at(-1);if(!b)return false;const c=chipMesh(b[0],1.05);c.position.copy(from);scene.add(c);grip={m:c,v:b[0],id:e.pointerId,to:from.clone(),from:from.clone()};SFX.buzz();snd('pop',from.x);return true};
const mySecret=()=>[...ents.values()].filter(c=>secret.has(c.n)&&!c.gone);
const unveilAll=()=>{if(!secret.size)return;secret.clear();document.body.classList.remove('secret');gripEnd=performance.now();for(const c of ents.values())if(c.side==='p'&&!c.up&&c.n>=0){c.up=true;chain(c,async()=>{snd('flip',c.g.position.x);const a=c.turn,l=c.lift,b=c.bend.value;await run(.3,t=>{const k=io(t);c.turn=lerp(a,0,k);c.lift=lerp(l,0,k)+Math.sin(k*PI)*.25;c.bend.value=lerp(b,0,k);c.pose()});c.lift=0;c.bend.value=0;c.pose()})}};
const press3=e=>{if(!live_()||mo==='home'||grip||!st||e.target.closest('dialog,input'))return;const bt=e.target.closest('[data-c],[data-chip]');
  if(bt&&!bt.disabled){grip={wait:bt,v:+(bt.dataset.c||bt.dataset.chip),x:e.clientX,y:e.clientY,id:e.pointerId};return}if(e.target.closest('button'))return;
  if(secret.size){const p=at3(e,.1),L=mySecret();if(p&&L.some(c=>Math.abs(p.x-c.g.position.x)<.62*c.g.scale.x&&Math.abs(p.z-c.g.position.z)<.85*c.g.scale.x)){grip={peek:L,y:e.clientY,x:e.clientX,id:e.pointerId,k:0,t:performance.now()};SFX.buzz();e.stopPropagation();return}}
  if(st.ph==='bet'){const Hh=hoards.get(mo==='net'?'p'+st.me:'moi');if(!Hh)return;ray.setFromCamera(ndc.set(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(Hh.g.children)[0];let v=h?.object.userData.v,p=h?.point;if(!v){const q=at3(e,.15);if(q&&Math.abs(q.x-Hh.g.position.x-.3)<.62&&Math.abs(q.z-Hh.g.position.z-.35)<.7){p=q;v=25}}if(v&&grab(e,v,p.clone().setY(.4)))e.stopPropagation()}};
const move3=e=>{const g=grip;if(!g||e.pointerId!==g.id)return;if(g.wait){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<16)return;const v=g.v;grip=null;const p=at3(e,.4);if(p)grab(e,v,p.setY(.4));return}
  if(g.peek){const k=g.k=Math.max(0,Math.min(1,(g.y-e.clientY)/120));g.peek.forEach((c,i)=>{const u=Math.max(0,k-i*.08);c.turn=1-.42*io(u);c.lift=.42*u;c.bend.value=.26*Math.sin(u*PI*.6);c.pose()});return}
  const p=at3(e,.42);if(p)g.to.copy(p).setY(.42)};
const up3=e=>{const g=grip;if(!g||e.pointerId!==g.id)return;grip=null;if(g.wait)return;gripEnd=performance.now();
  if(g.peek){if(g.k>.86||g.k<.06&&performance.now()-g.t<350)return unveilAll();return void run(.22,t=>g.peek.forEach(c=>{if(c.up)return;c.turn=lerp(c.turn,1,t);c.lift=lerp(c.lift,0,t);c.bend.value=lerp(c.bend.value,0,t);c.pose()}))}
  const[x,z]=circle(),ok=st?.ph==='bet'&&e.type==='pointerup'&&Math.hypot(g.to.x-x,g.to.z-z)<1.05,b=ok&&chipBtns().find(q=>q[0]===g.v);if(b){dropAt=g.m.position.clone();scene.remove(g.m);b[1].click();dropAt=null;return}
  const a=g.m.position.clone(),h=meHome();run(.3,t=>{g.m.position.lerpVectors(a,h,io(t))}).then(()=>scene.remove(g.m))};
addEventListener('pointerdown',press3,true);addEventListener('pointermove',move3);addEventListener('pointerup',up3);addEventListener('pointercancel',up3);
// Un geste vient d'avoir lieu sur la table: il ne doit pas aussi compter comme « tirer » ou « rester ».
const busy3=()=>!!grip&&!grip.wait||performance.now()-gripEnd<350;
const holdChip=dt=>{if(!grip?.m)return;const k=1-Math.exp(-dt*22),g=grip,d=g.to.x-g.m.position.x;g.m.position.lerp(g.to,k);g.m.rotation.z=lerp(g.m.rotation.z,-d*.9,k);g.m.rotation.x=lerp(g.m.rotation.x,(g.to.z-g.m.position.z)*.9,k)};
const veilMine=(v,H,dealt)=>{const playing=v.ph==='play'||v.ph==='ins';if(dealt&&BJ.S.peek&&!calm()&&playing&&H.length===1&&H[0].c.length===2){secret.clear();H[0].c.forEach(n=>secret.add(n))}else if(secret.size&&(!playing||H.length!==1||H[0].c.length!==2||!secret.has(H[0].c[0])||H[0].done))unveilAll();document.body.classList.toggle('secret',secret.size>0)};

/* gestes du croupier */
const tapHand=()=>handsOn()?run(.8,t=>HD.L.off=Math.abs(Math.sin(t*PI*3))*.14).then(()=>HD.L.off=0):run(.9,t=>D.armL.rotation.z=Math.max(0,Math.sin(t*PI*6))*.05),shrug=()=>handsOn()?(HD.L.go(V(-1.5,.75,-3.3),{curl:.05,pitch:-.35,roll:.9,hold:.55,rate:10}),HD.R.go(V(1.5,.75,-3.3),{curl:.05,pitch:-.35,roll:-.9,hold:.55,rate:10}),run(.9,t=>D.roll=Math.sin(t*PI)*.08)):run(.9,t=>{const k=Math.sin(t*PI);for(const a of[D.armL,D.armR])a.position.y=a.userData.y+k*.2;D.roll=k*.08}),droop=()=>run(1.3,t=>{const k=Math.sin(Math.min(1,t*1.2)*PI);D.nod=-k*.12;D.roll=-k*.07}),shakeHead=()=>run(.9,t=>D.roll=Math.sin(t*PI*6)*.08*(1-t));
const drawV=(C,md='solo')=>{const w=(k,f)=>{const o=C[k];C[k]=(...a)=>{if(live_(md))f(...a);return o(...a)}};
  w('toss',()=>{});w('reveal',()=>handsOn()?0:run(.5,t=>D.armL.rotation.z=Math.sin(t*PI)*-.12));w('shrug',shrug);w('tap',tapHand);w('nod',nod);w('wink',()=>D.set('wink',480));w('mood',(m='',ms=0)=>D.set(m||'calm',ms));w('say',t=>{if(t&&D.mood==='calm')D.set('talk',420)});
  w('react',k=>{if(k==='win'||k==='bj'){cheer();if(k==='bj')setTimeout(cheer,2000)}else if(k==='lose')droop();else if(k==='bust'){shakeHead();D.k===7&&leafFly();D.k===8&&puff();D.k===9&&ghost()}else nod()})};

/* ---- branchements: chaque effet 2D a son équivalent en volume ---- */
const wrap=(o,k,f)=>{const old=o[k];o[k]=(...a)=>f(old,...a)};
const here=s=>live_()&&s?.id==={solo:'scene',net:'n-scene'}[mode()],mainOn=m=>live_()&&mode()!=='home'&&m===(mode()==='net'?NM:MAIN);
const hidden=side=>[...ents.values()].filter(c=>c.side===side&&!c.up).pop();
async function peel(side){const c=hidden(side);if(!c)return;await c.idle;if(c.gone)return;c.up=true;await(c.idle=lift_(c,()=>c.peel()))}
const fast=async f=>{boost++;try{return await f()}finally{boost--;if(!boost)speed=1}};let speed=1;document.addEventListener('pointerdown',()=>{if(boost)speed=9},true);
wrap(Anim,'natural',(o,main,h,open)=>!mainOn(main)?o(main,h,open):fast(async()=>{await wait(1.75);over='bj';dimTo=.28;MUSIC.hush(2600);SFX.thump();await wait(.6);await peel('p');open()}));
wrap(Anim,'unveil',(o,root)=>live_('solo')&&(root.id==='dealer'||root.id==='hands')?fast(()=>peel(root.id==='dealer'?'d':'p')):o(root));
wrap(Anim,'light',(o,m)=>{const d=dimTo<1;if(mainOn(m)){dimTo=1;if(over==='bj')over=''}return o(m)||d});
wrap(Anim,'flash',async(o,m,then)=>{if(!mainOn(m)||!Anim.full())return o(m,then);dimTo=.28;await Anim.nap(620);dimTo=1;then()});
wrap(Anim,'still',(o,s,v)=>{if(here(s))sus=!!v;return o(s,v)});
wrap(Anim,'hype',(o,n)=>{fx.hype=n;return o(n)});
wrap(Stage,'party',async(o,m)=>{if(!mainOn(m))return o(m);over='win';const L=await rain(cfg.q==='haute'?46:20);await wait(1.8);if(over==='win')over='';collect(L.filter(c=>chips.includes(c)),meHome())});
wrap(Stage,'shake',(o,m)=>mainOn(m)?void(quake=1):o(m));
wrap(Stage,'pay',(o,s,h,to,done)=>!here(s)?o(s,h,to,done):mode()==='net'?payNet():pay(h,done));
wrap(Stage,'stopPay',o=>{if(live_()&&st?.ph==='done'){payId++;clearPiles()}o()});
wrap(Stage,'sweep',(o,s,b)=>here(s)?sweepAll():o(s,b));
wrap(Stage,'rack',(o,s,l,a)=>{if(here(s))trayTo=Math.max(0,1-l/a);return o(s,l,a)});
wrap(Stage,'shuffle',(o,s,C,x)=>here(s)?shuffle(C,x?.cut===false):o(s,C,x));wrap(Stage,'cutNow',o=>{cut3?.();return o()});
wrap(MUSIC,'beat',(o,i)=>{beat=1;o(i)});
wrap(BJ,'setLite',o=>{o();if(ready)quality()});

/* ---- boucle ---- */
let beat=0,last=0,acc=0,trayTo=0,tray=null;const step=dt=>{now+=dt*speed;tick()};
let fN=0,fT=0,fE=null;const meter=ms=>{const on=BJ.S.showFps;if(!on){if(fE){fE.remove();fE=null}return}if(!fE){fE=document.createElement('div');fE.id='fps';document.body.append(fE);fN=0;fT=ms}fN++;if(ms-fT>500){fE.textContent=Math.round(fN*1000/(ms-fT))+' FPS';fN=0;fT=ms}};
let film=0,half=0,soft2=0;const frame=ms=>{const cap=BJ.S.fps;if(cap&&ms-last<1000/cap-2.5)return;meter(ms);if(!film)adapt(ms-last);const real=Math.min(.4,(ms-last)/1000||.016),dt=Math.min(.05,real);last=ms;step(real);acc+=dt;let n=0;while(acc>=1/60&&n++<3){acc-=1/60;physics()}for(const c of chips)if(c.b){const p=c.b.translation(),q=c.b.rotation();c.m.position.set(p.x,p.y,p.z);c.m.quaternion.set(q.x,q.y,q.z,q.w)}
  if(!sus)beat=Math.max(0,beat-dt*2.4);else beat*=.8;// Avec la salle, le rythme arrive adouci: ça bouge, mais plus rien ne flashe.
  soft2=lerp(soft2,beat,1-Math.exp(-dt*9));const bt=wide?soft2*.55:beat;room?.beat.forEach(f=>f(bt,dt));salon?.beat.forEach(f=>f(soft2,dt));{const tt=sus?last3:last3=now;live.forEach(f=>f(tt,sus?0:dt));room?.live.forEach(f=>f(tt));salon?.live.forEach(f=>f(tt))}sky.step(now,sus?dt*.15:dt);if(room?.snow){snowT=Math.min(1,snowT+dt/70);snowCap.scale.y=.2+1.4*snowT;snowCap.position.y=.16+.05*snowCap.scale.y}table.u.snow.value=room?.snow?.35+.65*snowT:0;print.material.opacity=.75*table.u.ring_.value;lampV.value.copy(LAMP).applyMatrix4(cam.matrixWorldInverse);gloss.value=(cfg.q==='haute'?1:0)*(.3+.7*dimK);soft.value=lerp(soft.value,cfg.q!=='haute'||mo==='home'?0:shot==='sus'?3:2.1,.06);table.u.pool.value=cfg.q==='haute'?1:0;sheen.value=now*.12+(cur?cur[4]:0)*.03+px*.6+py*.4+ox*.3;petals(dt);table.u.time.value=now;table.u.hype.value=lerp(table.u.hype.value,fx.hype,.03);table.u.beat.value=wide?soft2*.3:beat;table.u.few2.value=wide?1:0;table.u.ring_.value=lerp(table.u.ring_.value,mo==='solo'&&!(st?.hands.length>2||st?.ph==='cut')?1:0,.1);dimming(dt);const l=.25+.75*dimK;const lb=wide?.08*soft2:.3*beat;lampA.intensity=26*(1+lb)*l;lampB.intensity=34*(1+lb)*l;if(tray){tray.scale.y=lerp(tray.scale.y,.05+trayTo,.06);tray.position.y=tray.scale.y*.3;tray.visible=trayTo>.01}if(!drag){ox*=Math.exp(-dt*1.6);oy*=Math.exp(-dt*1.6)}
  if(deck)deck.visible=mo!=='home';if(marker)marker.visible=mo!=='home';extra(dt);burn(dt);manos(dt);holdChip(dt);souls(dt);camera(dt);if(phone&&(half^=1))gl.shadowMap.needsUpdate=true;if(comp)shine3();else gl.render(scene,cam);pins()};let last3=0;
// Menu ouvert ou écran caché: on ne dessine plus rien, mais les animations en cours se terminent.
const bare=()=>{noHoards();for(const e of loose)scene.remove(e);loose.clear();secret.clear();dropGrip();payId++;for(const c of ents.values()){c.gone=true;drop(c)}ents.clear();for(const c of[...leaving])drop(c);for(const c of[...chips])kill(c);piles.clear();insS={};insState='';over='';sus=false;dimTo=1};
let sub='';const check=()=>{const m=on()?mode():'',u=m+$('net').hidden;if(u!==sub){sub=u;resizeSoon()}v=!!m&&!document.hidden;if(m!==mo){bare();mo=m;st=STS[m]||null;if(m){resize();poster(m==='home');if(m==='solo'&&st)sync({...st,dealt:false});if(m==='net'&&st)netSync({...st,dealing:false})}else poster(false);seats()}
  if(v!==running){running=v;if(v){resize();last=performance.now();cur=null}gl.setAnimationLoop(v?frame:null);if(!v)for(const c of[...leaving])drop(c)}};
setInterval(()=>{check();if(!running&&jobs.size)step(.12)},100);
let rz=0;const resizeSoon=()=>{if(!rz)rz=requestAnimationFrame(()=>{rz=0;botTo=under()})};
const quality=()=>{const l=BJ.quality();if(l===cfg.lv)return;cfg.lv=l;cfg.q=l==='basse'?'légère':'haute';resize();particles();scene.traverse(o=>{for(const m of[o.material].flat())if(m)m.needsUpdate=true})};
const canvasSize=()=>{if(running)resize()};addEventListener('resize',canvasSize);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail=true;refresh();BJ.toast('La 3D s\'est arrêtée: retour à la table 2D.')});
let worn='';const refresh=()=>{document.body.classList.toggle('v3d',on());check();if(mo==='solo'&&st)sync({...st,dealt:false});if(mo==='net'&&st)netSync({...st,dealing:false});if(mo==='home')poster(true)};
// Une tenue à la fois, toujours lue au dernier moment: deux changements rapprochés ne se croisent pas.
let dq=Promise.resolve();const dress=()=>{if(!ready)return;if(!on())refresh();return dq=dq.then(dressNow).catch(e=>console.warn('3D: tenue',e))};
async function dressNow(){const S=BJ.S;const w=[S.dealer,S.back,S.card,LANG].join('/');felt();imprint();kind.value={gold:1,holo:2}[ART.CARDS[S.card].shine]||0;for(const k in chipM)if(!k.startsWith(S.chips+'/')){chipM[k].forEach(m=>{m.map.dispose();m.bumpMap?.dispose();m.dispose()});delete chipM[k]}await decor(S.table);
  if(w!==worn){const o=worn.split('/');worn=w;if(o[1]!==String(S.back)){const ob=backT;backT=await backTex(S.back);setTimeout(()=>ob.dispose(),500);for(const c of ents.values())c.in.children[1].material.map=backT;if(tray)tray.material[2].map=backT}if(o[0]!==String(S.dealer)){await dealer(S.dealer);gather()}for(const c of ents.values())if(c.n>=0)cardTex(c.n,S.card).then(t=>c.f.material.map=t)}refresh()}
wrap(BJ,'home',o=>{o();check()});drawV(BJ.homeDealer,'home');
wrap(Anim,'doors',(o,f)=>{if(!f||!live_()||calm())return o(f);document.body.classList.add('glide');clearTimeout(glT);glT=setTimeout(()=>document.body.classList.remove('glide'),900);SFX.card();f();check()});let glT=0;
window.V3={HD,V,etat:()=>({geo:gl.info.memory.geometries,tex:gl.info.memory.textures,dens,wide}),at:(x,y,z)=>{const v=V(x,y,z).project(cam);return[(v.x+1)/2*W,(1-v.y)/2*H]},film:ms=>{if(!film)gl.setAnimationLoop(null),film=last;frame(film+=ms)},busy:busy3,secret:()=>secret.size>0,unveil:unveilAll,fever:n=>{fever=n},sync:v=>{STS.solo=v;check();sync(v)},net:v=>{STS.net=v;check();netSync(v)},dealer:drawV,dress,enter:()=>{check();if(mo==='solo'&&st)sync({...st,dealt:false})},on,live:(m='solo')=>live_(m),turned:n=>Promise.resolve(ents.get(n)?.idle),info:gl.info,peek:()=>({chips:chips.length,cards:[...ents.values()].map(c=>[c.n,+c.turn.toFixed(2),+c.g.position.x.toFixed(2),+c.g.position.z.toFixed(2)]),piles:[...piles].map(([k,p])=>[k,p.amount,p.list.reduce((a,c)=>a+c.v,0)]),shot,jobs:jobs.size,left:leaving.size,running,mode:mo,at:cur&&cur.slice(0,3).map(v=>+v.toFixed(2)),q:cfg.q,bot,dim:dimTo,room:roomK,who:D.k,mem:gl.info.memory.textures})};
(async()=>{try{await Promise.all([document.fonts.load('20px "Dela Gothic One"'),document.fonts.load('20px "Yeseva One"'),document.fonts.load('900 16px Zen'),RAPIER.init()]);while(!BJ.S||!BJ.BACKS)await new Promise(r=>setTimeout(r,30));
  world=new RAPIER.World({x:0,y:-16,z:0});world.createCollider(RAPIER.ColliderDesc.cuboid(20,1,20).setTranslation(0,-1,0).setFriction(.6).setRestitution(.2));for(const[x,y,z,a,b,c]of[[0,1,-4.1,20,1.2,.2],[0,1,6.2,20,3,.2],[-3.4,2,0,.2,4,20],[3.4,2,0,.2,4,20]]){const k=world.createCollider(RAPIER.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z));if(x)walls.push(k)}
  worn=[BJ.S.dealer,BJ.S.back,BJ.S.card,LANG].join('/');backT=await backTex(BJ.S.back);await Promise.all([decor(BJ.S.table),dealer(BJ.S.dealer)]);felt();imprint();kind.value={gold:1,holo:2}[ART.CARDS[BJ.S.card].shine]||0;
  const m=new THREE.MeshPhongMaterial({color:'#160b22',shininess:60}),s=mesh(new THREE.BoxGeometry(1.1,.5,1.3),m,3.6,.25,-3.3);s.rotation.y=.35;s.castShadow=true;tray=mesh(new THREE.BoxGeometry(.78,.6,1.08),[0,0,1,0,0,0].map(t=>new THREE.MeshLambertMaterial(t?{map:backT}:{color:'#cfc0ac'})),RACK.x,.02,RACK.z);tray.rotation.y=-1.2;tray.scale.y=.05;scene.add(s,tray);gather();ready=true;cfg.lv=BJ.quality();cfg.q=cfg.lv==='basse'?'légère':'haute';W=innerWidth;H=innerHeight;refresh();for(let i=0;i<52;i++){await new Promise(r=>setTimeout(r,70));if(on())await cardTex(i,BJ.S.card)}}catch(e){fail=true;console.warn('3D indisponible',e)}})();
