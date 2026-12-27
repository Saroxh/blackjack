// Prototype 3D: table, cartes et jetons en volume; personnages dessinés à plat, comme un théâtre de papier.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import{raster,tex,canvas,cardTex,backTex,dealerTex,decorTex,chipTex,CHIP,VB,DV}from'./art3d.js';
import{makeTable}from'./table.js';
const $=i=>document.getElementById(i),fmt=n=>n.toLocaleString('fr-CA',{maximumFractionDigits:1}),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI;
const cfg={q:'haute',cam:true,mus:.4};SFX.vol=()=>.55;SFX.who=()=>6;MUSIC.vol=()=>cfg.mus;

/* temps: tout avance avec l'horloge de l'image */
let now=0;const jobs=new Set();
const run=(dur,f,ease=t=>t)=>new Promise(r=>{const j={t0:now,dur,f:t=>f(ease(t)),r};jobs.add(j)});
const tick=()=>{for(const j of jobs){const t=Math.min(1,(now-j.t0)/j.dur);if(t<0)continue;j.f(t);if(t>=1){jobs.delete(j);j.r()}}};
const wait=s=>run(s,()=>{}),out=t=>1-(1-t)**3,io=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;

const gl=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;gl.setClearColor('#0d0812');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,80);
scene.add(new THREE.AmbientLight('#fff2ff',PI*.72));const sun=new THREE.DirectionalLight('#fff4e6',PI*.42);sun.position.set(-3.2,9,-1.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:18});sun.shadow.bias=-.0015;sun.shadow.radius=3;sun.target.position.set(0,0,-.3);scene.add(sun,sun.target);
const lampA=new THREE.PointLight('#c8ff2e',26,9,1.8),lampB=new THREE.PointLight('#ff3d8b',34,9,1.8);lampA.position.set(-2.7,2.4,-3.5);lampB.position.set(2.7,2.4,-3.5);scene.add(lampA,lampB);

const table=makeTable(1024);scene.add(table.m,table.shade);
const basic=(o)=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(g,m,x=0,y=0,z=0)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);return e};
// bord rouge laqué
{const L=(w,h,d,c,y,z)=>{const e=mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({color:c,shininess:80,specular:'#ff9c90'}),0,y,z);e.castShadow=e.receiveShadow=true;scene.add(e)};L(30,.2,.34,'#e4262c',.06,-4.05);L(30,.5,.2,'#8c0f1a',-.2,-4.2)}

/* ---- décor ---- */
const beatFx=[],U=1/48; // 48 unités de dessin pour une unité de scène
let hype=0;
async function decor(){
  const[disc,torii]=await decorTex(),pan=(t,z,k,y)=>{const e=mesh(new THREE.PlaneGeometry(DV[2]*U*k,DV[3]*U*k),basic({map:t,transparent:true,depthWrite:false}),0,y,z);e.position.x=(DV[0]+DV[2]/2-195)*U*k;e.position.y=y+(160-(DV[1]+DV[3]/2))*U*k;scene.add(e);return e};
  scene.add(Object.assign(mesh(new THREE.PlaneGeometry(60,34),basic({map:tex(canvas(8,256,x=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0d0812');g.addColorStop(.45,'#1d0d33');g.addColorStop(.8,'#3a1557');g.addColorStop(1,'#1a0b2a');x.fillStyle=g;x.fillRect(0,0,8,256)}))}),0,4,-15),{renderOrder:-9}));
  const d=pan(disc,-11.5,1.5,-1.2);d.renderOrder=-8;beatFx.push(t=>d.scale.setScalar(1+.03*t));const to=pan(torii,-8.6,1.25,-1.1);to.renderOrder=-6;
  // enceintes en volume
  const boxM=new THREE.MeshLambertMaterial({color:'#1d1029'}),ink=basic({color:'#0d0812'}),ac=basic({color:'#c8ff2e'}),cones=[];
  for(const s of[-1,1])for(const[x,z]of[[4.9,-7.6],[6.7,-7.1],[8.6,-6.6],[10.6,-6.2]])for(const y of[0,1.9]){const g=new THREE.Group();g.position.set(s*x,y,z);g.rotation.y=-s*.22;g.add(mesh(new THREE.BoxGeometry(1.7,1.82,1.1),boxM));const r=mesh(new THREE.RingGeometry(.6,.68,40),ac,0,0,.56),c=mesh(new THREE.CircleGeometry(.6,40),ink,0,0,.555),k=mesh(new THREE.ConeGeometry(.24,.2,24,1,true),ac,0,0,.6);k.rotation.x=PI/2;g.add(r,c,k);cones.push(k);scene.add(g)}
  beatFx.push(t=>cones.forEach(c=>c.scale.setScalar(1+.35*t)));
  // foule découpée dans le papier
  const man=tex(canvas(128,192,x=>{x.fillStyle='#0d0812';x.beginPath();x.ellipse(64,40,27,32,0,0,7);x.fill();x.beginPath();x.moveTo(4,192);x.quadraticCurveTo(2,84,64,78);x.quadraticCurveTo(126,84,124,192);x.fill()})),men=[];
  for(let i=0;i<20;i++){const x=(i%10-4.5)*1.15+rnd(-.2,.2)+(i>9?.55:0);if(Math.abs(x)<1)continue;const z=i>9?-6.3:-7.2,e=mesh(new THREE.PlaneGeometry(1.25,1.9),basic({map:man,transparent:true,color:'#fff',depthWrite:false}),x,-.35,z);const st=mesh(new THREE.CapsuleGeometry(.035,.5,3,8),basic({color:i%3?'#c8ff2e':'#ff3d8b'}),i%2?.5:-.5,.75,.02);st.rotation.z=i%2?-.3:.3;e.add(st);scene.add(e);men.push({e,y:-.35,p:Math.random(),st})}
  beatFx.push((t,dt)=>men.forEach(m=>{m.e.position.y=m.y+Math.sin(Math.min(1,t)*PI)*(.04+hype*.09)*(m.p<.35+hype*.15?1:.25);m.st.visible=hype>1}));
  // lanternes
  const ribs=c=>tex(canvas(16,128,x=>{x.fillStyle=c;x.fillRect(0,0,16,128);x.fillStyle='#0005';for(let i=1;i<8;i++)x.fillRect(0,i*16,16,2.5)})),halo=c=>tex(canvas(128,128,x=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,c+'aa');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,128,128)}));
  for(const[x,y,z,c,k]of[[-2.75,2.75,-4.9,'#c8ff2e',1],[2.75,2.75,-4.9,'#ff3d8b',1],[-4.6,3.5,-6.4,'#ff3d8b',.8],[4.6,3.5,-6.4,'#c8ff2e',.8]]){const g=new THREE.Group();g.position.set(x,y+3,z);const s=mesh(new THREE.SphereGeometry(.42*k,28,20),basic({map:ribs(c)}),0,-3,0);s.scale.y=1.25;g.add(s);for(const d of[-.52,.52])g.add(mesh(new THREE.CylinderGeometry(.17*k,.17*k,.12,20),ink,0,-3+d*k,0));g.add(mesh(new THREE.CylinderGeometry(.012,.012,2.5,6),ink,0,-1.2,0));const h=new THREE.Sprite(new THREE.SpriteMaterial({map:halo(c),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));h.position.y=-3;h.scale.setScalar(2.6*k);g.add(h);scene.add(g);const ph=Math.random()*6;live.push(t=>{g.rotation.z=Math.sin(t*.9+ph)*.035;g.rotation.x=Math.sin(t*.7+ph)*.03})}
  // lasers
  const las=(x,c,ph)=>{const g=new THREE.PlaneGeometry(.12,16);g.translate(0,-8,0);const e=mesh(g,basic({color:c,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),x,9,-9.4);scene.add(e);live.push(t=>e.rotation.z=Math.sin(t*.42+ph)*.5)};las(-3,'#c8ff2e',0);las(3,'#c8ff2e',2);las(-1,'#a06bff',4);las(1,'#a06bff',5.2)}
const live=[];

/* ---- croupier ---- */
const D={};
async function dealer(){const t=await dealerTex(),K=1.12*U,W=VB[2]*K,H=VB[3]*K,pan=(map,px,py,x,y,z)=>{ // pivot donné dans le repère du dessin
    const g=new THREE.Group(),e=mesh(new THREE.PlaneGeometry(W,H),basic({map,transparent:true,depthWrite:false,alphaTest:.02}));e.position.set((VB[0]+VB[2]/2-px)*K,-(VB[1]+VB[3]/2-py)*K,0);g.add(e);g.position.set(x+(px-130)*K,y+(160-py)*K,z);g.userData={e,x:g.position.x,y:g.position.y};return g};
  const r=D.root=new THREE.Group();r.position.set(0,0,-4.75);r.rotation.x=-.3;D.body=pan(t.body,130,176,0,0,0);D.head=pan(t.head.calm,130,95,0,0,.12);D.armL=pan(t.armL,78,126,0,0,.62);D.armR=pan(t.armR,182,126,0,0,.62);[D.body,D.head,D.armL,D.armR].forEach((g,i)=>{g.children[0].renderOrder=i>1?3+i:i;r.add(g)});for(const g of[D.armL,D.armR]){g.position.y+=.33;g.userData.y+=.33}scene.add(r);D.t=t;D.mood='calm';
  const face=m=>D.head.userData.e.material.map=t.head[m];D.set=(m,ms=0)=>{D.mood=m;face(m);clearTimeout(D.mt);if(ms)D.mt=setTimeout(()=>D.set('calm'),ms)};(function blink(){setTimeout(()=>{if(D.mood==='calm'){face('blink');setTimeout(()=>D.mood==='calm'&&face('calm'),120)}blink()},rnd(2200,5200))})();
  live.push(t=>{const b=Math.sin(t*1.5)*.018;D.body.position.y=D.body.userData.y+b;D.head.position.y=D.head.userData.y+b*1.4+(D.nod||0);D.head.rotation.z=Math.sin(t*.8)*.012+(D.roll||0)});
  // platines en volume, avec un sillon qui tourne
  for(const[x,c]of[[-1.3,'#c8ff2e'],[1.35,'#ff3d8b']]){const g=new THREE.Group();g.position.set(x,.05,-3.42);const v=tex(canvas(256,256,x=>{x.translate(128,128);x.fillStyle='#0b0610';x.beginPath();x.arc(0,0,128,0,7);x.fill();x.strokeStyle='#4a3163';for(let r=118;r>52;r-=6){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}x.fillStyle='#fff4e6';x.globalAlpha=.18;for(const a of[.3,3.44]){x.beginPath();x.moveTo(0,0);x.arc(0,0,122,a,a+.5);x.fill()}x.globalAlpha=1;x.fillStyle=c;x.beginPath();x.arc(0,0,44,0,7);x.fill();x.fillStyle='#0d0812';x.beginPath();x.arc(20,0,7,0,7);x.arc(0,0,5,0,7);x.fill()}));
    const top=new THREE.MeshLambertMaterial({map:v}),sd=new THREE.MeshLambertMaterial({color:'#0b0610'}),e=mesh(new THREE.CylinderGeometry(.72,.75,.1,48),[sd,top,sd]);e.castShadow=true;g.add(e);scene.add(g);live.push((t,dt)=>e.rotation.y-=dt*(D.scratch?Math.sin(t*16)*9:1.9))}}
const toss=()=>run(.4,t=>{D.armR.rotation.z=Math.sin(t*PI)*.16;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.12});
const nod=()=>run(.45,t=>D.nod=-Math.sin(t*PI)*.09);
const cheer=async()=>{D.set('joy',3000);D.scratch=true;await run(1.5,t=>{D.armL.rotation.z=Math.sin(t*PI*8)*.05;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.3;D.roll=Math.sin(t*PI*6)*.06});D.scratch=false;D.roll=0};
let sayT;const say=(t,ms=1700)=>{$('say').textContent=t;$('say').hidden=false;SFX.say(t);clearTimeout(sayT);sayT=setTimeout(()=>$('say').hidden=true,ms)};

/* ---- cartes ---- */
const CW=1,CH=1.4,R=.09,TH=.018;let backT;const faceG=new THREE.PlaneGeometry(CW,CH,14,8),sideG=(()=>{const P=[];for(const[cx,cy,a]of[[CW/2-R,CH/2-R,0],[-CW/2+R,CH/2-R,PI/2],[-CW/2+R,-CH/2+R,PI],[CW/2-R,-CH/2+R,1.5*PI]])for(let i=0;i<=6;i++)P.push([cx+Math.cos(a+i*PI/12)*R,cy+Math.sin(a+i*PI/12)*R]);
  const Q=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.1));for(let k=0;k<n;k++)Q.push([lerp(p[0],q[0],k/n),lerp(p[1],q[1],k/n)])});const v=[],ix=[];Q.forEach(([x,y],i)=>{v.push(x,y,TH/2,x,y,-TH/2);const a=i*2,b=((i+1)%Q.length)*2;ix.push(a,a+1,b,b,a+1,b+1)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g})();
class Card{ // groupe posé sur la table: face vers le haut quand turn=0, vers le bas quand turn=1
  constructor(n){this.n=n;this.bend={value:0};const b=this.bend,mat=o=>{const m=new THREE.MeshLambertMaterial(o);m.onBeforeCompile=s=>{s.uniforms.uBend=b;s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+vec3(-8.*uBend*position.x*sign(objectNormal.z+.0001),0.,0.));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=uBend*(4.*position.x*position.x-1.);')};m.customProgramCacheKey=()=>'carte';return m};
    this.g=new THREE.Group();this.in=new THREE.Group();this.in.rotation.order='YXZ';this.in.rotation.x=-PI/2;this.g.add(this.in);const f=this.f=mesh(faceG,mat({color:'#fff',alphaTest:.5}),0,0,TH/2),k=mesh(faceG,mat({map:backT,alphaTest:.5}),0,0,-TH/2);k.rotation.y=PI;k.material.onBeforeCompile=s=>{s.uniforms.uBend=b;s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z-=uBend*(4.*position.x*position.x-1.);')};k.material.customProgramCacheKey=()=>'dos';
    const e=mesh(sideG,mat({color:'#e9dcc8',side:THREE.DoubleSide}));f.castShadow=k.castShadow=true;f.receiveShadow=k.receiveShadow=true;this.in.add(f,k,e);this.turn=1;this.lift=0;this.pose();this.ready=cardTex(n).then(t=>{f.material.map=t;f.material.needsUpdate=true})}
  pose(){this.in.rotation.y=0;this.in.quaternion.setFromEuler(new THREE.Euler(-PI/2,0,0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),this.turn*PI));this.in.position.y=this.lift}
  async slide(to,rot,scale,dur=.55){const p=this.g.position,a=p.clone(),r0=this.g.rotation.y,s0=this.g.scale.x;await run(dur,t=>{const k=out(t);p.lerpVectors(a,to,k);p.y=lerp(a.y,to.y,k)+Math.sin(Math.min(1,t*1.4)*PI)*.32;this.g.rotation.y=lerp(r0,rot,k);this.g.scale.setScalar(lerp(s0,scale,k));this.bend.value=Math.sin(t*PI)*-.05})}
  async flip(dur=.42,from=this.turn,to=1-Math.round(this.turn)){await run(dur,t=>{const k=io(t);this.turn=lerp(from,to,k);const s=Math.sin(PI*Math.min(1,Math.abs(this.turn-Math.round(from))));this.lift=s*.62;this.bend.value=s*.15*(from>to?1:-1);this.pose()});this.lift=0;this.bend.value=0;this.pose()}
  // le croupier décolle le coin, hésite, puis retourne
  async peel(){await run(.9,t=>{this.turn=1-.2*io(t);this.lift=.36*io(t);this.bend.value=.2*io(t);this.pose()});await run(.55,t=>{this.turn=.8+Math.sin(t*PI*2)*.018;this.pose()});SFX.flip();const l=this.lift,b=this.bend.value;await run(.5,t=>{const k=io(t);this.turn=lerp(.8,0,k);this.lift=lerp(l,0,k)+Math.sin(k*PI)*.45;this.bend.value=lerp(b,0,k);this.pose()});this.lift=0;this.bend.value=0;this.pose()}}
const SHOE=new THREE.Vector3(3.3,.3,-3.3),RACK=new THREE.Vector3(-3.6,.1,-3.4);let hands={d:[],p:[]};
const place=(who,i,n)=>{const p=who==='p',s=p?1.42:1.08,dx=Math.min(p?.62:.74,(p?3.4:3.2)/Math.max(1,n))*s;return{pos:new THREE.Vector3((i-(n-1)/2)*dx,.012+i*.022,p?2.05:-2.05),rot:(i-(n-1)/2)*-.05,s}};
const deal=async(who,n,up=true)=>{const c=new Card(n);await c.ready;hands[who].push(c);const L=hands[who];c.g.position.copy(SHOE);c.g.rotation.y=.9;c.g.scale.setScalar(.8);scene.add(c.g);toss();SFX.card();L.slice(0,-1).forEach((o,i)=>{const t=place(who,i,L.length),a=o.g.position.clone(),r=o.g.rotation.y;run(.35,k=>{const e=out(k);o.g.position.lerpVectors(a,t.pos,e);o.g.rotation.y=lerp(r,t.rot,e)})});const t=place(who,L.length-1,L.length);await c.slide(t.pos,t.rot,t.s);if(up){SFX.flip();await c.flip(.36,1,0)}return c};
const sweep=()=>{const L=[...hands.d,...hands.p];hands={d:[],p:[]};if(L.length)SFX.card();return Promise.all(L.map(async(c,i)=>{await wait(i*.05);if(c.turn<.5)await c.flip(.2,0,1);await c.slide(RACK,-1.2,.7,.4);scene.remove(c.g);c.in.children.forEach(m=>m.material.dispose())}))};

/* ---- jetons: vraie physique ---- */
const CR=.36,HH=.052,chipG=new THREE.CylinderGeometry(CR,CR,HH*2,36),chipM={};let world,chips=[],hitT=0;
const spawn=(v,x,y,z,vel=[0,0,0],spin=[0,0,0],rot)=>{const T=chipM[v]??=(t=>[new THREE.MeshLambertMaterial({map:t.side}),new THREE.MeshLambertMaterial({map:t.top}),new THREE.MeshLambertMaterial({map:t.top})])(chipTex(v)),m=new THREE.Mesh(chipG,T);m.castShadow=m.receiveShadow=true;scene.add(m);
  const q=new THREE.Quaternion().setFromEuler(rot||new THREE.Euler(0,Math.random()*6,0)),b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(q).setLinvel(...vel).setAngvel({x:spin[0],y:spin[1],z:spin[2]}).setCcdEnabled(true).setAngularDamping(.6));world.createCollider(RAPIER.ColliderDesc.cylinder(HH,CR).setRestitution(.22).setFriction(.55).setDensity(2),b);const c={m,b,v,vy:0};m.position.set(x,y,z);m.quaternion.copy(q);chips.push(c);return c};
const kill=c=>{scene.remove(c.m);if(c.b)world.removeRigidBody(c.b);c.b=null;chips=chips.filter(x=>x!==c)};
const split=v=>{const o=[];for(const x of[500,100,50,25,5])while(v>=x&&o.length<12){o.push(x);v-=x}return o};
const BET=[0,-.3];
const stack=async(v,x,z,from)=>{const L=split(v),r=[];for(let i=0;i<L.length;i++){r.push(spawn(L[i],x+rnd(-.02,.02),HH+i*HH*2+.55,z+rnd(-.02,.02),[0,-1,0]));if(i%2===0)SFX.chip();await wait(.075)}return r};
const collect=async(L,to,arc=.6)=>{SFX.chip();await Promise.all(L.map(async(c,i)=>{if(!chips.includes(c))return;await wait(i*.03);if(c.b){world.removeRigidBody(c.b);c.b=null}const a=c.m.position.clone(),q=c.m.quaternion.clone(),f=new THREE.Quaternion();await run(.5,t=>{const k=io(t);c.m.position.lerpVectors(a,to,k);c.m.position.y+=Math.sin(k*PI)*arc;c.m.quaternion.slerpQuaternions(q,f,k)});kill(c)}))};
const rain=async n=>{const V=[5,25,50,100,500],L=[];for(let i=0;i<n;i++){L.push(spawn(V[i%5],rnd(-2,2),rnd(4,6),rnd(-1.6,2.6),[rnd(-1,1),rnd(-3,0),rnd(-1,1)],[rnd(-9,9),rnd(-4,4),rnd(-9,9)],new THREE.Euler(rnd(0,6),rnd(0,6),0)));if(i%2)await wait(.035)}SFX.big();return L};
const knock=(p)=>{for(const c of chips)if(c.b){const t=c.b.translation(),dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);if(d<1.2){c.b.wakeUp();c.b.applyImpulse({x:(dx||rnd(-.2,.2))*.12+rnd(-.05,.05),y:.05+t.y*.06,z:(dz||.1)*.12+rnd(.02,.1)},true);c.b.applyTorqueImpulse({x:rnd(-.01,.01),y:0,z:rnd(-.01,.01)},true)}}SFX.chip()};
const physics=()=>{let hard=false;for(const c of chips)if(c.b)c.vy=c.b.linvel().y;world.step();for(const c of chips)if(c.b){const p=c.b.translation();if(p.y<-3){kill(c);continue}if(c.vy<-1.6&&c.b.linvel().y>c.vy+1.4)hard=true}if(hard&&now-hitT>.11){hitT=now;SFX.chip()}};

/* ---- caméra ---- */
// Chaque plan: point visé, inclinaison, rotation, largeur et hauteur à montrer.
const SHOT={base:[[0,.35,-2.1],50,0,4.9,8.7],deal:[[0,.3,-2],53,0,4.9,8.6],toi:[[0,.3,-1.85],52,0,4.5,8.3],sus:[[0,1.6,-3.5],33,-13,3.6,5.7],bj:[[0,.2,1.2],42,15,3.4,4.6],win:[[0,.8,-2.2],38,0,5.6,9.4],mise:[[0,.35,-2.1],47,-5,4.6,8.5]};
let shot='base',cur=null,W=1,H=1,shift=0,gx=0,gy=0,px=0,py=0,ox=0,oy=0,orbit=0;const T3=new THREE.Vector3();
const go=s=>{shot=cfg.cam?s:'base'};
const goal=()=>{const[t,p,a,w,h]=SHOT[shot],k=2*Math.tan(cam.fov*PI/360),usable=Math.max(.45,(H-(H<480?150:262))/H);return[t[0],t[1],t[2],p,a+(orbit&&shot==='bj'?Math.sin(now*.6)*9:0),Math.max(w/(k*cam.aspect),h/(k*usable))]};
const camera=dt=>{const g=goal(),e=1-Math.exp(-dt*(shot==='sus'?2.1:2.9));cur=cur?cur.map((v,i)=>lerp(v,g[i],e)):g;px=lerp(px,gx,1-Math.exp(-dt*6));py=lerp(py,gy,1-Math.exp(-dt*6));const el=(Math.max(16,Math.min(84,cur[3]+(py+oy)*9)))*PI/180,az=(cur[4]+(px+ox)*11)*PI/180,d=cur[5];T3.set(cur[0],cur[1],cur[2]);cam.position.set(T3.x+Math.sin(az)*Math.cos(el)*d,T3.y+Math.sin(el)*d,T3.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(T3)};
let gb=null,bb=0;addEventListener('deviceorientation',e=>{if(e.gamma===null)return;if(gb===null){gb=e.gamma;bb=e.beta||0}gb+=(e.gamma-gb)*.006;bb+=((e.beta||0)-bb)*.006;gx=Math.max(-1,Math.min(1,(gb-e.gamma)/18));gy=Math.max(-1,Math.min(1,((e.beta||0)-bb)/18))});
const ray=new THREE.Raycaster();let drag=null;const cv=$('gl');
cv.addEventListener('pointerdown',e=>{$('menu').hidden=true;drag={x:e.clientX,y:e.clientY,ox,oy,m:0}});
addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse'){gx=.5-e.clientX/W;gy=(e.clientY/H-.5)*.6}return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>8){ox=Math.max(-3,Math.min(3,drag.ox-dx/W*4));oy=Math.max(-2.6,Math.min(3,drag.oy+dy/H*6))}});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(d.m<9&&e.type==='pointerup'){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(chips.map(c=>c.m))[0];if(h)knock(h.point)}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
const resize=()=>{W=innerWidth;H=innerHeight;const hi=cfg.q==='haute';gl.setPixelRatio(Math.min(devicePixelRatio,hi?2:1.25));gl.setSize(W,H,false);cam.aspect=W/H;shift=Math.min(72,H*.095);cam.setViewOffset(W,H,0,shift,W,H);cam.updateProjectionMatrix();table.u.refl.value=hi?1:0;gl.shadowMap.enabled=hi;sun.castShadow=hi;
  if(hi)table.m.onBeforeRender=table.obr;else table.m.onBeforeRender=()=>{}};table.obr=table.m.onBeforeRender;addEventListener('resize',resize);

/* ---- interface ---- */
const show=(c,end)=>{const{t,soft}=total(c);return bj(c)?'21':soft&&t<21&&!end?`${t-10} ou ${t}`:t};
const S={bank:1000,bet:0,last:25,ph:'mise',d:[],p:[],shoe:[],streak:0};let tagD='',tagP='',tagC='';
const bank=()=>$('bank').textContent=fmt(S.bank)+' jetons',msg=t=>$('msg').textContent=t;
const btns=h=>$('act').innerHTML=h,B=(a,l,c='',d)=>`<button data-a="${a}" class="${c}"${d?' disabled':''}>${l}</button>`;
const V=new THREE.Vector3(),pin=(el,x,y,z,txt,cls='')=>{el.hidden=!txt;if(!txt)return;if(el._t!==txt+cls){el._t=txt+cls;el.innerHTML=txt;el.className='tag '+cls}V.set(x,y,z).project(cam);el.style.transform=`translate(-50%,-50%) translate(${((V.x+1)/2*W).toFixed(1)}px,${((1-V.y)/2*H).toFixed(1)}px)`};
function betUi(){S.ph='mise';go('mise');msg(S.bet?`Mise ${fmt(S.bet)}`:'Place ta mise');bank();btns(`<div class="g">${[25,50,100,500].map(v=>`<button data-c="${v}" style="background:${CHIP[v]};color:#0d0812;font-weight:900"${v>S.bank?' disabled':''}>+${v}</button>`).join('')}</div><div class="g">${B('undo','Reprendre','',!S.bet)}${B('deal','Distribuer','p',!S.bet)}</div>`)}
const rn=(a,b)=>rnd(a,b);
const stroke=(w,h,c)=>{let t=`M${rn(2,8)} ${h*.5}`,b='';for(let x=0;x<=w-26;x+=18)t+=`L${x+rn(4,10)} ${rn(h*.05,h*.15)}`;for(let i=0;i<7;i++)t+=`L${w-rn(i%2?16:0,i%2?30:10)} ${h*(.12+i*.125)}`;for(let x=w-26;x>=0;x-=18)b+=`L${x+rn(0,8)} ${rn(h*.85,h*.96)}`;return`<path d="${t+b}z" fill="${c}"/>`};
const paint=async(tx,c,ink,sh)=>{const fs=Math.min(62,560/tx.length),d=$('paint');d.innerHTML=`<svg viewBox="0 0 440 190"><g transform="rotate(-5 220 95)"><g transform="translate(20 38)">${stroke(400,112,c)}</g><g font-family="Dela Gothic One" font-size="${fs}" text-anchor="middle"><text x="223" y="${98+fs*.36}" fill="${sh}">${tx}</text><text x="219" y="${94+fs*.36}" fill="${ink}">${tx}</text></g></g></svg>`;const e=d.firstChild;e.animate([{clipPath:'inset(-20% 100% -20% 0)'},{clipPath:'inset(-20% -5% -20% 0)'}],{duration:280,easing:'ease-out',fill:'both'});await wait(1.35);if(e.isConnected)e.animate([{opacity:1},{opacity:0}],{duration:260,fill:'both'}).onfinish=()=>e.remove()};

/* ---- manche ---- */
let betChips=[],extra=[],rig=null,busy=false;
const pull=()=>S.shoe.pop();
async function round(){if(busy||!S.bet)return;busy=true;S.ph='donne';btns('');msg('');S.last=S.bet;if(S.shoe.length<80)S.shoe=newShoe(6);if(rig){S.shoe.push(...[...rig].reverse());rig=null}
  const[a,b,c,d]=[pull(),pull(),pull(),pull()];S.p=[a,c];S.d=[b,d];S.open=false;S.res='';go('deal');say('Rien ne va plus');[a,b,c,d].forEach(cardTex);tagP=tagD='';
  await deal('p',a);tagP=show([a]);await deal('d',b);tagD=show([b]);const nat=bj(S.p);await deal('p',c,!nat);if(!nat)tagP=show(S.p);const hole=await deal('d',d,false);void hole;
  if(nat){go('bj');orbit=1;MUSIC.hush(2400);SFX.thump();await wait(.9);await hands.p[1].peel();tagP='21';SFX.buzz(true);await wait(.35);return finish()}
  if(bj(S.d)){nod();await wait(.4);return finish()}
  busy=false;turn()}
function turn(){S.ph='jeu';go('toi');msg('');const can=S.p.length===2&&S.bank>=S.bet;btns(`<div class="g">${B('hit','Tirer','p')}${B('stand','Rester','p c')}</div><div class="g">${B('double','Doubler','',!can)}</div>`)}
async function hit(){if(busy||S.ph!=='jeu')return;busy=true;const n=pull();S.p.push(n);await deal('p',n);tagP=show(S.p,total(S.p).t>=21);busy=false;const t=total(S.p).t;if(t>=21){S.ph='x';btns('');msg('');busy=true;await wait(.35);t>21?finish():bankTurn()}else turn()}
async function stand(){if(busy||S.ph!=='jeu')return;busy=true;S.ph='x';btns('');msg('');tagP=show(S.p,true);bankTurn()}
async function dbl(){if(busy||S.ph!=='jeu'||S.bank<S.bet||S.p.length!==2)return;busy=true;S.ph='x';btns('');msg('');S.bank-=S.bet;bank();betChips.push(...await stack(S.bet,BET[0]+.8,BET[1]));S.bet*=2;const n=pull();S.p.push(n);await deal('p',n);tagP=show(S.p,true);await wait(.3);total(S.p).t>21?finish():bankTurn()}
async function bankTurn(){const hot=S.bet>=.15*(S.bank+S.bet);if(hot){go('sus');MUSIC.hush(2000);SFX.thump();await wait(.9);await hands.d[1].peel()}else{go('deal');SFX.flip();await wait(.2);await hands.d[1].flip(.42,1,0)}
  S.open=true;tagD=show(S.d,total(S.d).t>16);if(dealerHits(S.d))say('J\'ai '+total(S.d).t);
  while(dealerHits(S.d)){await wait(hot?.7:.45);const n=pull();S.d.push(n);if(hot){MUSIC.hush(1500);SFX.thump();}const c=await deal('d',n,!hot);if(hot){await wait(.25);await c.peel()}tagD=show(S.d,total(S.d).t>16)}
  await wait(hot?.6:.35);finish()}
async function finish(){if(!S.open&&total(S.p).t<=21){SFX.flip();await hands.d[1].flip(.4,1,0);S.open=true;tagD=show(S.d,true);await wait(.35)}
  const h={c:S.p,bet:S.bet},back=payout(h,S.d),net=back-S.bet,nat=natural(h),bust=total(S.p).t>21,db=total(S.d).t>21;S.res=net>0?'win':'';
  if(net>0){hype=Math.min(5,hype+1);msg(`${nat?'Blackjack!':db?'Le croupier dépasse!':'Gagné!'} +${fmt(net)}`);say(nat?'Blackjack, bravo!':db?'Je dépasse!':'Bien joué!');cheer();SFX.buzz(true);if(nat){MUSIC.drop(true);paint('Blackjack!','#ff3d8b','#fff4e6','#0d0812');await wait(.5);go('win');extra=await rain(cfg.q==='haute'?46:24)}else{MUSIC.win();go(net>=200?'win':'toi');if(db)paint('Croupier dépassé!','#c8ff2e','#0d0812','#ff3d8b');SFX.win();extra=await stack(net,BET[0]-.85,BET[1])}await wait(nat?1.9:.9)}
  else if(net<0){hype=Math.max(0,hype-(bust?2:1));MUSIC.lose(bust);msg(`${bust?'Dépassé':bj(S.d)?'Blackjack du croupier':'Perdu'}, −${fmt(-net)}`);if(bust)paint('Dépassé','#0d0812','#c8ff2e','#ff3d8b');say(bust?'Dommage':total(S.d).t+' pour la banque');go('base');await wait(.9)}
  else{msg('Égalité, mise rendue');say('Égalité');go('base');await wait(.8)}
  orbit=0;S.ph='fin';const all=[...betChips,...extra];betChips=[];extra=[];if(net>=0){S.bank+=back;await collect(all,new THREE.Vector3(-.6,.3,5.6));SFX.win()}else await collect(all,new THREE.Vector3(0,.4,-4.4));bank();go('base');busy=false;
  if(S.bank<25){S.bank+=1000;bank();msg('Prototype: 1 000 jetons rendus')}
  btns(`<div class="g">${B('new','Changer la mise')}${B('again','Rejouer '+fmt(S.last),'p',S.last>S.bank)}</div>`)}
async function clear(){busy=true;btns('');msg('');tagD=tagP='';await sweep();S.bet=0;S.p=[];S.d=[];busy=false}
async function addBet(v){if(S.bank<v||S.ph!=='mise')return;S.bank-=v;S.bet+=v;betUi();const n=betChips.length;betChips.push(spawn(v,BET[0]+rnd(-.025,.025),HH*2*Math.min(n,14)+.7,BET[1]+rnd(-.025,.025),[0,-1.5,0]));SFX.buzz()}
const A={hit,stand,double:dbl,deal:round,async undo(){S.bank+=S.bet;S.bet=0;const L=betChips;betChips=[];betUi();collect(L,new THREE.Vector3(0,.3,5.6))},async new(){if(busy)return;await clear();betUi()},async again(){if(busy)return;const l=S.last;await clear();S.ph='mise';go('mise');S.bank-=l;S.bet=l;bank();busy=true;betChips=await stack(l,...BET);busy=false;round()}};
$('act').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;MUSIC.start();b.dataset.c?addBet(+b.dataset.c):A[b.dataset.a]?.()};
const labels=()=>{const m=$('menu');m.querySelector('[data-t=cam]').textContent='Caméra: '+(cfg.cam?'mobile':'fixe');m.querySelector('[data-t=q]').textContent='Qualité: '+cfg.q;m.querySelector('[data-t=mus]').textContent='Musique: '+(cfg.mus?'oui':'non')};
$('tests').onclick=()=>{labels();$('menu').hidden=!$('menu').hidden};
// Les essais préparent le sabot, puis jouent une manche ordinaire.
const demo=async(cards,bet)=>{if(busy)return msg('Attends la fin de la manche');if(S.ph==='jeu')return msg('Termine ta main d\'abord');if(S.ph==='fin')await clear();if(S.bet)await A.undo();if(S.bank<bet)S.bank=1000;S.ph='mise';rig=cards;S.bank-=bet;S.bet=bet;bank();busy=true;btns('');msg('');betChips=await stack(bet,...BET);busy=false;round()};
let auto=true,slow=0;const quality=q=>{cfg.q=q;resize();scene.traverse(o=>{for(const m of[o.material].flat())if(m)m.needsUpdate=true})};
$('menu').onclick=async e=>{const k=e.target.dataset.t;if(!k)return;MUSIC.start();if(k==='cam'){cfg.cam=!cfg.cam;if(!cfg.cam)shot='base';return labels()}if(k==='q'){auto=false;quality(cfg.q==='haute'?'légère':'haute');return labels()}if(k==='mus'){cfg.mus=cfg.mus?0:.4;MUSIC.setVol();return labels()}
  $('menu').hidden=true;if(k==='bj')demo([0,6,11,22],100);else if(k==='sus')demo([9,5,22,35,8],300);else if(k==='big'){const L=await rain(cfg.q==='haute'?60:30);await wait(3.2);collect(L.filter(c=>chips.includes(c)),new THREE.Vector3(0,.3,5.8))}else{if(!chips.length){const L=await stack(885,...BET);extra.push(...L);await wait(.6);knock({x:.1,z:-.5});await wait(3);collect(L.filter(c=>chips.includes(c)),new THREE.Vector3(0,.3,5.6));extra=[]}else knock({x:.1,z:-.5})}};

/* ---- boucle ---- */
let beat=0,last=0,acc=0,fr=[],fT=0;MUSIC.beat=()=>beat=1;
const frame=ms=>{const dt=Math.min(.05,(ms-last)/1000||.016);fr.push(ms-last);last=ms;now+=dt;tick();acc+=dt;let n=0;while(acc>=1/60&&n++<3){acc-=1/60;physics()}for(const c of chips)if(c.b){const p=c.b.translation(),q=c.b.rotation();c.m.position.set(p.x,p.y,p.z);c.m.quaternion.set(q.x,q.y,q.z,q.w)}
  beat=Math.max(0,beat-dt*2.4);beatFx.forEach(f=>f(beat,dt));live.forEach(f=>f(now,dt));table.u.time.value=now;table.u.hype.value=lerp(table.u.hype.value,hype,.03);table.u.beat.value=beat;lampA.intensity=26*(1+.3*beat);lampB.intensity=34*(1+.3*beat);if(!drag){ox*=Math.exp(-dt*1.6);oy*=Math.exp(-dt*1.6)}
  camera(dt);gl.render(scene,cam);pin($('t-d'),0,0,-1.12,S.ph==='mise'?'':tagD&&`Croupier <b>${tagD}</b>`);pin($('t-p'),0,0,3.22,S.ph==='mise'?'':tagP&&`<b>${tagP}</b> Mise ${fmt(S.bet)}`,S.ph==='jeu'?'on':S.res);if(!$('say').hidden){V.set(1.05,2.9,-4.7).project(cam);$('say').style.left=Math.min(W-128,(V.x+1)/2*W)+'px';$('say').style.top=Math.max(64,(1-V.y)/2*H)+'px'}
  if(ms-fT>1000){const s=[...fr].sort((a,b)=>a-b),m=fr.reduce((a,b)=>a+b,0)/fr.length;$('fps').textContent=`${Math.round(1000/m)} images/s, pire ${Math.round(s.at(-1))} ms${cfg.q==='haute'?'':', légère'}`;slow=m>28?slow+1:0;if(auto&&slow>5&&cfg.q==='haute'){auto=false;quality('légère')}fr=[];fT=ms}};
(async()=>{try{await Promise.all([document.fonts.load('20px "Dela Gothic One"'),document.fonts.load('900 16px Zen'),RAPIER.init()]);world=new RAPIER.World({x:0,y:-16,z:0});world.createCollider(RAPIER.ColliderDesc.cuboid(20,1,20).setTranslation(0,-1,0).setFriction(.6).setRestitution(.2));for(const[x,y,z,a,b,c]of[[0,1,-4.1,20,1.2,.2],[0,1,6.2,20,3,.2],[-3.4,2,0,.2,4,20],[3.4,2,0,.2,4,20]])world.createCollider(RAPIER.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z));
  backT=await backTex();await Promise.all([decor(),dealer()]);
  // sabot et support de défausse
  {const m=new THREE.MeshPhongMaterial({color:'#160b22',shininess:60}),s=mesh(new THREE.BoxGeometry(1.1,.5,1.3),m,3.6,.25,-3.3);s.rotation.y=.35;s.castShadow=true;scene.add(s)}
  resize();betUi();gl.setAnimationLoop(frame);$('load').style.opacity=0;setTimeout(()=>$('load').remove(),600);window.P3={S,chips:()=>chips,go,demo,busy:()=>busy,ph:()=>S.ph,info:gl.info,cfg,rig:c=>rig=c,shot:()=>shot,keep:()=>auto=false}}catch(e){$('load').textContent='Impossible de lancer la 3D: '+e.message;throw e}})();
