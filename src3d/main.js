// Table en 3D: cartes, jetons et décor en volume; personnages dessinés à plat, comme un théâtre de papier.
// Cette vue suit l'état du jeu (BJ.S) sans jamais le modifier. Éteinte, elle laisse toute la place à la version 2D.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import{raster,tex,canvas,cardTex,backTex,dealerTex,chipTex,VB}from'./art3d.js';
import{makeTable}from'./table.js';
import{makeDecor,weather}from'./decors.js';
const $=i=>document.getElementById(i),MAIN=document.querySelector('body>main'),fmt=n=>n.toLocaleString('fr-CA',{maximumFractionDigits:1}),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,cfg={q:'haute',get cam(){return BJ.S?.cam!==false&&!calm()}};

/* temps: tout avance avec l'horloge de l'image */
let now=0;const jobs=new Set();
let boost=0;const run=(dur,f,ease=t=>t)=>new Promise(r=>{const j={t0:now,dur:Math.max(.001,dur*(calm()?.15:BJ.pace())),f:t=>f(ease(t)),r};jobs.add(j)});
const tick=()=>{for(const j of jobs){const t=Math.min(1,(now-j.t0)/j.dur);if(t<0)continue;j.f(t);if(t>=1){jobs.delete(j);j.r()}}};
const wait=s=>run(s,()=>{}),out=t=>1-(1-t)**3,io=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;

const cv=document.createElement('canvas');cv.id='gl3';cv.setAttribute('aria-hidden','true');document.body.append(cv);
const gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;gl.setClearColor('#0d0812');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,80);
scene.add(new THREE.AmbientLight('#fff2ff',PI*.72));const sun=new THREE.DirectionalLight('#fff4e6',PI*.42);sun.position.set(-3.2,9,-1.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:18});sun.shadow.bias=-.0015;sun.shadow.radius=3;sun.target.position.set(0,0,-.3);scene.add(sun,sun.target);
const lampA=new THREE.PointLight('#c8ff2e',26,9,1.8),lampB=new THREE.PointLight('#ff3d8b',34,9,1.8);lampA.position.set(-2.7,2.4,-3.5);lampB.position.set(2.7,2.4,-3.5);scene.add(lampA,lampB);

const table=makeTable(1536);scene.add(table.m,table.shade);let mr={left:0,top:0};
const basic=(o)=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(g,m,x=0,y=0,z=0)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);return e};
// bord de table, aux couleurs de la salle
const rails=[],snowM=new THREE.MeshLambertMaterial({color:'#fff4fb'}),snowCap=mesh(new THREE.BoxGeometry(30,.1,.36),snowM,0,.16,-4.06);snowCap.visible=false;scene.add(snowCap);
{const L=(w,h,d,y,z)=>{const e=mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshPhongMaterial({shininess:80,specular:'#8a6a60'}),0,y,z);e.castShadow=e.receiveShadow=true;scene.add(e);rails.push(e)};L(30,.2,.34,.06,-4.05);L(30,.5,.2,-.2,-4.2)}

/* ---- décor ---- */
const U=1/48,fx={hype:0},live=[],sky=weather();scene.add(sky.g);let room=null,roomK=-1,snowT=0; // 48 unités de dessin pour une unité de scène
const free=o=>o.traverse(e=>{e.geometry?.dispose();for(const m of[e.material].flat())if(m){m.map?.dispose();m.dispose()}});
async function decor(k){if(k===roomK)return;roomK=k;const n=await makeDecor(k,fx);if(k!==roomK)return free(n.root);if(room){scene.remove(room.root);free(room.root)}room=n;scene.add(n.root);
  const T=BJ.TABLES[k],css=getComputedStyle(document.documentElement);rails[0].material.color.set(T[2]);rails[1].material.color.set(T[3]);const a=new THREE.Color(css.getPropertyValue('--lampA').trim()),b=new THREE.Color(css.getPropertyValue('--lampB').trim());table.u.la_.value.copy(a);table.u.lb_.value.copy(b);lampA.color.copy(a);lampB.color.copy(b);snowT=0;particles();gather()}
const particles=()=>{const hi=cfg.q==='haute'&&!calm();sky.rain.visible=!!room?.rain&&hi;sky.snow.visible=!!room?.snow&&hi;table.u.rain.value=room?.rain&&hi?1:0;snowCap.visible=!!room?.snow};
const felt=()=>{const F=BJ.FELTS[BJ.S.felt],u=table.u;u.cloth.value=BJ.S.felt===5?0:1;u.c1.value.set(F[2]);u.c2.value.set(F[3]);u.c3.value.set(F[4])};
// Texte imprimé sur le tapis, en arc
const print=mesh(new THREE.PlaneGeometry(5,1.25),basic({transparent:true,depthWrite:false,opacity:.55}),0,.004,.62);print.rotation.x=-PI/2;scene.add(print);
const imprint=()=>{const lac=BJ.S.felt===5,t=T('Blackjack paie 3 pour 2'),c=canvas(1280,320,x=>{x.font=`${lac?52:60}px ${lac?'"Dela Gothic One"':'"Yeseva One"'}`;x.fillStyle=lac?'#c39be6':getComputedStyle(document.documentElement).getPropertyValue('--soft')||'#ffc9c4';x.textAlign='center';x.textBaseline='middle';const R_=900,w=[...t].map(l=>x.measureText(l).width+4),tot=w.reduce((a,b)=>a+b,0);let a=tot/2/R_;x.translate(640,-690);for(const[i,l]of[...t].entries()){const h=w[i]/2/R_;a-=h;x.save();x.rotate(a);x.fillText(l,0,R_);x.restore();a-=h}});print.material.map?.dispose();print.material.map=tex(c);print.material.needsUpdate=true};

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
const toss=()=>run(.4,t=>{D.armR.rotation.z=Math.sin(t*PI)*.16;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.12});
const nod=()=>run(.45,t=>D.nod=-Math.sin(t*PI)*.09);
const cheer=async()=>{D.set('joy',3000);if(D.k===6){D.scratch=true;await run(1.5,t=>{D.armL.rotation.z=Math.sin(t*PI*8)*.05;D.armR.position.y=D.armR.userData.y+Math.sin(t*PI)*.3;D.roll=Math.sin(t*PI*6)*.06});D.scratch=false;D.roll=0}
  else if(D.k===7)await run(1.4,t=>{const e=Math.sin(t*PI);D.armL.rotation.z=e*(.2+.1*Math.sin(t*PI*8));D.armR.rotation.z=-e*(.2-.1*Math.sin(t*PI*8));D.body.scale.set(1+.02*Math.sin(t*PI*8)*e,1-.015*Math.sin(t*PI*8)*e,1)});
  else if(D.k===8)await run(1.5,t=>{D.whip=Math.sin(t*PI*6)*.22*(1-t);D.roll=Math.sin(t*PI*4)*.05}).then(()=>D.whip=D.roll=0);
  else if(D.k===9)await run(1.8,t=>D.rise=Math.sin(t*PI)*.45);
  else await run(.8,t=>{const e=Math.sin(t*PI)*(.75+.25*Math.sin(t*PI*6));D.armL.rotation.z=e*.24;D.armR.rotation.z=-e*.24})};
const ghost=()=>run(2.2,t=>{const o=1-.86*Math.sin(Math.min(1,Math.max(0,t*1.15))*PI);for(const n of['body','head','armL','armR'])D[n].userData.e.material.opacity=o}),leafFly=()=>run(1,t=>{D.leaf.rotation.z=t*PI*4;D.leaf.position.y=D.leaf.userData.y-D.head.userData.y+Math.sin(t*PI)*1.1}),puff=()=>run(1,t=>{const k=1+.22*Math.sin(t*PI);D.tailL.scale.setScalar(k);D.tailR.scale.setScalar(k)});

/* ---- cartes ---- */
const CW=1,CH=1.4,R=.09,TH=.018;let backT;const faceG=new THREE.PlaneGeometry(CW,CH,14,8),sideG=(()=>{const P=[];for(const[cx,cy,a]of[[CW/2-R,CH/2-R,0],[-CW/2+R,CH/2-R,PI/2],[-CW/2+R,-CH/2+R,PI],[CW/2-R,-CH/2+R,1.5*PI]])for(let i=0;i<=6;i++)P.push([cx+Math.cos(a+i*PI/12)*R,cy+Math.sin(a+i*PI/12)*R]);
  const Q=[];P.forEach((p,i)=>{const q=P[(i+1)%P.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.1));for(let k=0;k<n;k++)Q.push([lerp(p[0],q[0],k/n),lerp(p[1],q[1],k/n)])});const v=[],ix=[];Q.forEach(([x,y],i)=>{v.push(x,y,TH/2,x,y,-TH/2);const a=i*2,b=((i+1)%Q.length)*2;ix.push(a,a+1,b,b,a+1,b+1)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g})();
const sheen={value:0},kind={value:0};
class Card{ // groupe posé sur la table: face vers le haut quand turn=0, vers le bas quand turn=1
  constructor(n){this.n=n;this.idle=Promise.resolve();this.bend={value:0};const b=this.bend,mat=o=>{const{face,...oo}=o,m=new THREE.MeshLambertMaterial(oo);m.onBeforeCompile=s=>{s.uniforms.uBend=b;s.uniforms.uSh=sheen;s.uniforms.uKind=kind;if(o.face)s.fragmentShader='uniform float uSh,uKind;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`if(uKind>.5){float q=fract(vMapUv.x*.75+vMapUv.y*.45+uSh);float w=smoothstep(.36,.5,q)*smoothstep(.64,.5,q);vec3 c=uKind>1.5?.5+.5*cos(6.283*(q*1.6+vec3(0.,.33,.67))):vec3(1.,.93,.6);outgoingLight+=c*(uKind>1.5?.16+.5*w:.6*w);}\n#include <opaque_fragment>`);s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+vec3(-8.*uBend*position.x*sign(objectNormal.z+.0001),0.,0.));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=uBend*(4.*position.x*position.x-1.);')};m.customProgramCacheKey=()=>'carte'+(o.face?1:0);return m};
    this.g=new THREE.Group();this.in=new THREE.Group();this.in.rotation.order='YXZ';this.in.rotation.x=-PI/2;this.g.add(this.in);const f=this.f=mesh(faceG,mat({color:'#fff',alphaTest:.5,face:1}),0,0,TH/2),k=mesh(faceG,mat({map:backT,alphaTest:.5}),0,0,-TH/2);k.rotation.y=PI;k.material.onBeforeCompile=s=>{s.uniforms.uBend=b;s.vertexShader='uniform float uBend;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z-=uBend*(4.*position.x*position.x-1.);')};k.material.customProgramCacheKey=()=>'dos';
    const e=mesh(sideG,mat({color:'#e9dcc8',side:THREE.DoubleSide}));f.castShadow=k.castShadow=true;f.receiveShadow=k.receiveShadow=true;this.in.add(f,k,e);this.turn=1;this.lift=0;this.pose();this.ready=cardTex(n,BJ.S.card).then(t=>{f.material.map=t;f.material.needsUpdate=true})}
  pose(){this.in.rotation.y=0;this.in.quaternion.setFromEuler(new THREE.Euler(-PI/2,0,0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),this.turn*PI));this.in.position.y=this.lift}
  async slide(to,rot,scale,dur=.55){const p=this.g.position,a=p.clone(),r0=this.g.rotation.y,s0=this.g.scale.x;await run(dur,t=>{const k=out(t);p.lerpVectors(a,to,k);p.y=lerp(a.y,to.y,k)+Math.sin(Math.min(1,t*1.4)*PI)*.32;this.g.rotation.y=lerp(r0,rot,k);this.g.scale.setScalar(lerp(s0,scale,k));this.bend.value=Math.sin(t*PI)*-.05})}
  async flip(dur=.42,from=this.turn,to=1-Math.round(this.turn)){await run(dur,t=>{const k=io(t);this.turn=lerp(from,to,k);const s=Math.sin(PI*Math.min(1,Math.abs(this.turn-Math.round(from))));this.lift=s*.62;this.bend.value=s*.15*(from>to?1:-1);this.pose()});this.lift=0;this.bend.value=0;this.pose()}
  // le croupier décolle le coin, hésite, puis retourne
  async peel(){await run(.9,t=>{this.turn=1-.2*io(t);this.lift=.36*io(t);this.bend.value=.2*io(t);this.pose()});await run(.55,t=>{this.turn=.8+Math.sin(t*PI*2)*.018;this.pose()});const l=this.lift,b=this.bend.value;await run(.5,t=>{const k=io(t);this.turn=lerp(.8,0,k);this.lift=lerp(l,0,k)+Math.sin(k*PI)*.45;this.bend.value=lerp(b,0,k);this.pose()});this.lift=0;this.bend.value=0;this.pose()}}
const SHOE=new THREE.Vector3(3.3,.3,-3.3),RACK=new THREE.Vector3(-3.6,.1,-3.4);
/* ---- jetons: vraie physique ---- */
const CR=.36,HH=.052,chipG=new THREE.CylinderGeometry(CR,CR,HH*2,36),gemG=new THREE.CylinderGeometry(CR*1.04,CR*1.04,HH*2.1,8),chipM={};let world,chips=[],hitT=0;
const spawn=(v,x,y,z,vel=[0,0,0],spin=[0,0,0],rot)=>{const T=chipM[BJ.S.chips+'/'+v]??=(t=>[new THREE.MeshLambertMaterial({map:t.side}),new THREE.MeshLambertMaterial({map:t.top}),new THREE.MeshLambertMaterial({map:t.top})])(chipTex(BJ.cc(v),String(BJ.lab(v)),BJ.S.chips,BJ.CHIPS[BJ.S.chips][3])),m=new THREE.Mesh(BJ.S.chips===4?gemG:chipG,T);m.castShadow=m.receiveShadow=true;scene.add(m);
  const q=new THREE.Quaternion().setFromEuler(rot||new THREE.Euler(0,Math.random()*6,0)),b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(q).setLinvel(...vel).setAngvel({x:spin[0],y:spin[1],z:spin[2]}).setCcdEnabled(true).setAngularDamping(.6));world.createCollider(RAPIER.ColliderDesc.cylinder(HH,CR).setRestitution(.22).setFriction(.55).setDensity(2),b);const c={m,b,v,vy:0};m.position.set(x,y,z);m.quaternion.copy(q);chips.push(c);return c};
const kill=c=>{scene.remove(c.m);if(c.b)world.removeRigidBody(c.b);c.b=null;chips=chips.filter(x=>x!==c)};
const split=v=>{const o=[];for(const x of[25000,10000,5000,1000,500,100,50,25,5])while(v>=x&&o.length<12){o.push(x);v-=x}return o};
const BET=[0,-.3];
const stack=async(v,x,z,from)=>{const L=split(v),r=[];for(let i=0;i<L.length;i++){r.push(spawn(L[i],x+rnd(-.02,.02),HH+i*HH*2+.55,z+rnd(-.02,.02),[0,-1,0]));if(i%2===0)SFX.chip();await wait(.075)}return r};
const collect=async(L,to,arc=.6)=>{SFX.chip();await Promise.all(L.map(async(c,i)=>{if(!chips.includes(c))return;await wait(i*.03);if(c.b){world.removeRigidBody(c.b);c.b=null}const a=c.m.position.clone(),q=c.m.quaternion.clone(),f=new THREE.Quaternion();await run(.5,t=>{const k=io(t);c.m.position.lerpVectors(a,to,k);c.m.position.y+=Math.sin(k*PI)*arc;c.m.quaternion.slerpQuaternions(q,f,k)});kill(c)}))};
const rain=async n=>{const V=BJ.rule().chips,L=[];for(let i=0;i<n;i++){L.push(spawn(V[i%5],rnd(-2,2),rnd(4,6),rnd(-1.6,2.6),[rnd(-1,1),rnd(-3,0),rnd(-1,1)],[rnd(-9,9),rnd(-4,4),rnd(-9,9)],new THREE.Euler(rnd(0,6),rnd(0,6),0)));if(i%2)await wait(.035)}return L};
const knock=(p)=>{for(const c of chips)if(c.b){const t=c.b.translation(),dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);if(d<1.2){c.b.wakeUp();c.b.applyImpulse({x:(dx||rnd(-.2,.2))*.12+rnd(-.05,.05),y:.05+t.y*.06,z:(dz||.1)*.12+rnd(.02,.1)},true);c.b.applyTorqueImpulse({x:rnd(-.01,.01),y:0,z:rnd(-.01,.01)},true)}}SFX.chip()};
const physics=()=>{let hard=false;for(const c of chips)if(c.b)c.vy=c.b.linvel().y;world.step();for(const c of chips)if(c.b){const p=c.b.translation();if(p.y<-3){kill(c);continue}if(c.vy<-1.6&&c.b.linvel().y>c.vy+1.4)hard=true}if(hard&&now-hitT>.11){hitT=now;SFX.chip()}};

/* ---- caméra ---- */
// Chaque plan: point visé, inclinaison, rotation, largeur et hauteur à montrer.
const SHOT={base:[[0,.35,-1.85],50,0,4.9,8.8],deal:[[0,.3,-1.8],53,0,4.9,8.7],toi:[[0,.3,-1.65],52,0,4.5,8.4],sus:[[0,1.6,-3.5],33,-13,3.6,5.7],bj:[[0,.2,1.2],42,15,3.4,4.6],win:[[0,.8,-2.2],38,0,5.6,9.4],mise:[[0,.35,-2.1],47,-5,4.6,8.5],coupe:[[0,.5,-1.9],46,0,4.9,8.4],quatre:[[0,.3,-1.5],54,0,4.9,9.6]};
// Hauteur prise en bas par les boutons et les messages: la table se cadre au-dessus.
let botTo=200;const under=()=>{const f=$('foot').getBoundingClientRect(),m=$('mid').getBoundingClientRect();return Math.min(H*.62,Math.max(90,H-Math.min(f.top,m.height>4?m.top:H))+(H<480?8:48))};
let shot='base',over='',sus=false,st=null,cur=null,W=1,H=1,top=60,bot=200,quake=0,gx=0,gy=0,px=0,py=0,ox=0,oy=0;const T3=new THREE.Vector3();
const aim=()=>{ // le plan dépend de l'état de la partie
  if(!cfg.cam)return'base';if(over)return over;const p=st?.ph;if(st?.hands.length>2&&!sus)return'quatre';return p==='bet'?'mise':p==='cut'?'coupe':p==='dealer'?sus?'sus':'deal':p==='done'?'base':'toi'};
const goal=()=>{shot=aim();let[t,p,a,w,h]=SHOT[shot],x=t[0];const k=2*Math.tan(cam.fov*PI/360);if(shot==='toi'&&st.hands.length>1)x=lay(st.hands.length,st.cur).x*.3;return[x,t[1],t[2],p,a+(shot==='bj'?Math.sin(now*.6)*9:0),Math.max(w/(k*cam.aspect),h/(k*Math.max(.4,(H-top-bot)/H)))]};
const camera=dt=>{if(Math.abs(bot-botTo)>.3){bot=lerp(bot,botTo,1-Math.exp(-dt*4));cam.setViewOffset(W,H,0,(bot-top)/2,W,H)}const g=goal(),e=1-Math.exp(-dt*(shot==='sus'?2.1:2.9));cur=cur?cur.map((v,i)=>lerp(v,g[i],e)):g;px=lerp(px,gx,1-Math.exp(-dt*6));py=lerp(py,gy,1-Math.exp(-dt*6));const el=(Math.max(16,Math.min(84,cur[3]+(py+oy)*9)))*PI/180,az=(cur[4]+(px+ox)*11)*PI/180,d=cur[5];T3.set(cur[0],cur[1],cur[2]);cam.position.set(T3.x+Math.sin(az)*Math.cos(el)*d,T3.y+Math.sin(el)*d,T3.z+Math.cos(az)*Math.cos(el)*d);cam.lookAt(T3);if(quake>0){cam.position.x+=Math.sin(now*70)*quake*.06;quake=Math.max(0,quake-dt*3)}};
let gb=null,bb=0;addEventListener('deviceorientation',e=>{if(e.gamma===null)return;if(gb===null){gb=e.gamma;bb=e.beta||0}gb+=(e.gamma-gb)*.006;bb+=((e.beta||0)-bb)*.006;gx=Math.max(-1,Math.min(1,(gb-e.gamma)/18));gy=Math.max(-1,Math.min(1,((e.beta||0)-bb)/18))});
const ray=new THREE.Raycaster();let drag=null;
MAIN.addEventListener('pointerdown',e=>{if(!on()||e.target.closest('button,input')||!canTurn(e))return;drag={x:e.clientX,y:e.clientY,ox,oy,m:0}});
addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse'){gx=.5-e.clientX/W;gy=(e.clientY/H-.5)*.6}return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>8){ox=Math.max(-3,Math.min(3,drag.ox-dx/W*4));oy=Math.max(-2.6,Math.min(3,drag.oy+dy/H*6))}});
const up=e=>{if(!drag)return;const d=drag;drag=null;if(d.m<9&&e.type==='pointerup'){ray.setFromCamera(new THREE.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);const h=ray.intersectObjects(chips.map(c=>c.m))[0];if(h&&st?.ph!=='play')knock(h.point)}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
const resize=()=>{W=innerWidth;H=innerHeight;const hi=cfg.q==='haute';gl.setPixelRatio(Math.min(devicePixelRatio,hi?2:1.25));table.m.getRenderTarget().setSize(hi?1536:16,hi?1536:16);gl.setSize(W,H,false);cam.aspect=W/H;botTo=under();bot=botTo;mr=MAIN.getBoundingClientRect();cam.setViewOffset(W,H,0,(bot-top)/2,W,H);cam.updateProjectionMatrix();table.u.refl.value=hi?1:0;gl.shadowMap.enabled=hi;sun.castShadow=hi;
  if(hi)table.m.onBeforeRender=table.obr;else table.m.onBeforeRender=()=>{}};table.obr=table.m.onBeforeRender;


/* ---- lumière: la salle s'éteint, seules les cartes restent ---- */
let dimK=1,dimTo=1;const mats=[];const gather=()=>{mats.length=0;const seen=new Set();for(const r of[scene])r.traverse(o=>{for(const m of[o.material].flat())if(m?.isMeshBasicMaterial&&!seen.has(m)){seen.add(m);m.userData.c??=m.color.clone();mats.push(m)}else if(m?.isSpriteMaterial){m.userData.c??=m.color.clone();mats.push(m)}})};
const dimming=dt=>{if(Math.abs(dimK-dimTo)<.002)return;dimK=lerp(dimK,dimTo,1-Math.exp(-dt*7));mats.forEach(m=>m.color.copy(m.userData.c).multiplyScalar(dimK));table.u.dim.value=.25+.75*dimK};

/* ---- la table suit la partie ---- */
let ready=false,fail=false,running=false;const ents=new Map(),leaving=new Set(),piles=new Map();let payId=0,insState='';
const on=()=>ready&&!fail&&BJ.S?.view!=='2d',seen=()=>$('home').hidden&&$('net').hidden,live_=()=>on()&&seen();
const canTurn=e=>st?.ph!=='play'||!BJ.S.gest||e.clientY<H*.42;
const V3=new THREE.Vector3();
// Place de chaque main: une au centre, deux côte à côte, trois ou quatre sur deux rangs.
const lay=(n,i)=>n<2?{x:0,z:2.05,s:1.42,w:3.4,dx:.62,bx:0,bz:BET[1],off:0}:n===2?{x:i?1.22:-1.22,z:2,s:1.12,w:2.1,dx:.56,bx:i?1.22:-1.22,bz:-.2,off:0}:{x:i%2?1.42:-.92,z:i<2?.6:2.32,s:.88,w:1.5,dx:.5,bx:(i%2?1.42:-.92)-1.02,bz:i<2?.75:2.47,off:0};
const spot=(who,h,i,n,H_)=>{if(who==='d'){const s=1.08,dx=Math.min(.74*s,3.2/Math.max(1,n));return{x:(i-(n-1)/2)*dx,z:-2.05,s,r:(i-(n-1)/2)*-.05,y:.012+i*.022}}const L=lay(H_,h),dx=Math.min(L.dx*L.s,L.w/Math.max(1,n));return{x:L.x+(i-(n-1)/2)*dx,z:L.z,s:L.s,r:(i-(n-1)/2)*-.05,y:.012+i*.022}};
const chain=(c,f)=>c.idle=c.idle.then(f).catch(()=>{});
const enter=(c,p,up,delay)=>chain(c,async()=>{await c.ready;if(delay)await wait(delay/Math.max(.01,1));if(c.gone)return;c.g.position.copy(SHOE);c.g.rotation.y=.9;c.g.scale.setScalar(.8);scene.add(c.g);toss();SFX.card();const q=c.to;await c.slide(new THREE.Vector3(q.x,q.y,q.z),q.r,q.s,.5);if(c.up&&!c.gone){SFX.flip();await c.flip(.32,1,0)}});
const shiftCard=(c,p)=>{const far=Math.hypot(c.to.x-p.x,c.to.z-p.z)>.02||c.to.s!==p.s;c.to=p;if(!far)return;chain(c,async()=>{const a=c.g.position.clone(),r=c.g.rotation.y,s=c.g.scale.x,q=c.to,b=new THREE.Vector3(q.x,q.y,q.z),lift=a.distanceTo(b)>.9?.4:.03;await run(.34,t=>{const k=out(t);c.g.position.lerpVectors(a,b,k);c.g.position.y+=Math.sin(t*PI)*lift;c.g.rotation.y=lerp(r,q.r,k);c.g.scale.setScalar(lerp(s,q.s,k))})})};
const drop=c=>{scene.remove(c.g);c.in.children.forEach(m=>m.material.dispose());leaving.delete(c)};
const leave=(c,i=0)=>{c.gone=true;leaving.add(c);chain(c,async()=>{await wait(i*.04);if(c.turn<.5)await c.flip(.18,0,1);await c.slide(RACK,-1.2,.7,.38);drop(c)})};
const sweepAll=()=>{const L=[...ents.values()];ents.clear();if(L.length)SFX.card();L.forEach(leave)};

/* piles de mise */
const byTop=L=>[...L].filter(c=>chips.includes(c)).sort((a,b)=>b.m.position.y-a.m.position.y);
const pileTop=P=>P.list.reduce((y,c)=>chips.includes(c)&&Math.hypot(c.m.position.x-P.x,c.m.position.z-P.z)<CR?Math.max(y,c.m.position.y+HH):y,0);
const pour=(P,L,x=P.x,z=P.z)=>{P.q=(P.q||Promise.resolve()).then(async()=>{let n=0;for(const v of L){if(P.dead)return;P.list.push(spawn(v,x+rnd(-.02,.02),(x===P.x?pileTop(P):n*HH*2)+HH+.5,z+rnd(-.02,.02),[0,-1.2,0]));if(n++%2===0)SFX.chip();await wait(.07)}})};
const PLAYER=new THREE.Vector3(-.4,.3,5.9),BANKER=new THREE.Vector3(0,.4,-4.5);
const takePile=(P,to)=>{P.dead=true;return collect([...P.list],to)};
const setPile=(k,amount,x,z,bet)=>{let P=piles.get(k);if(!amount){if(P){piles.delete(k);takePile(P,PLAYER)}return}
  if(!P){P={list:[],amount:0,x,z};piles.set(k,P)}else if(Math.hypot(P.x-x,P.z-z)>.05){const dx=x-P.x,dz=z-P.z;P.x=x;P.z=z;const L=P.list.filter(c=>c.b).map(c=>({c,p:{...c.b.translation()}}));run(.35,t=>{const e=io(t);for(const{c,p}of L)if(c.b){c.b.setTranslation({x:p.x+dx*e,y:p.y+Math.sin(t*PI)*.25,z:p.z+dz*e},true);c.b.setLinvel({x:0,y:0,z:0},true)}})}
  const d=amount-P.amount;if(!d)return;P.amount=amount;if(d>0){const L=split(d);if(bet&&P.list.length+L.length>14){piles.delete(k);takePile(P,PLAYER);return setPile(k,amount,x,z,bet)}
    !bet&&P.list.length&&st.hands.length<2?pour(P,L,x+.8,z):pour(P,L)}
  else{let r=-d;const got=[];for(const c of byTop(P.list))if(c.v<=r){r-=c.v;got.push(c);if(!r)break}if(r){piles.delete(k);takePile(P,PLAYER);return setPile(k,amount,x,z,bet)}P.list=P.list.filter(c=>!got.includes(c));collect(got,PLAYER)}};
const clearPiles=()=>{for(const P of piles.values())takePile(P,PLAYER);piles.clear()};

function sync(v){st=v;if(!on())return;if(!seen())return;const n=v.hands.length,want=[];
  v.d.forEach((c,i)=>want.push({n:c,p:spot('d',0,i,v.d.length,1),up:!(v.hide&&i===1||c===v.hold),t:v.dealt?.25+i*.5:0}));
  v.hands.forEach((h,k)=>h.c.forEach((c,i)=>want.push({n:c,p:spot('p',k,i,h.c.length,n),up:c!==v.hold,t:v.dealt?i*.5:0,k})));
  const keep=new Set(want.map(w=>w.n));let g=0;for(const[k,c]of ents)if(!keep.has(k)){ents.delete(k);leave(c,g++)}
  for(const w of want){let c=ents.get(w.n);if(!c){c=new Card(w.n);c.to=w.p;c.up=w.up;c.side=w.k===undefined?'d':'p';ents.set(w.n,c);enter(c,w.p,w.up,w.t);continue}c.side=w.k===undefined?'d':'p';shiftCard(c,w.p);if(w.up&&!c.up){c.up=true;chain(c,async()=>{if(c.turn>.5&&!c.gone)await c.flip(.4,1,0)})}}
  if(v.ph==='bet'){if(payId%1===0)setPile('h0',v.bet,...BET,true);over=''}else if(v.ph!=='done'&&v.ph!=='cut')v.hands.forEach((h,i)=>{const L=lay(n,i);setPile('h'+i,h.bet,L.bx,L.bz)});
  if(v.ins&&!insState){insState='posée';setPile('ins',v.ins,1.55,-.85);if(v.ph==='play')wait(1.1).then(()=>{const P=piles.get('ins');if(P&&insState==='posée'){piles.delete('ins');insState='perdue';takePile(P,BANKER)}})}if(!v.ins)insState='';
  if(v.ph!=='done')over=over==='win'?'':over;if(v.ph!=='bet'&&n>1)MAIN.classList.add('many3');else MAIN.classList.remove('many3');resizeSoon();pins()}

/* gains: vers le croupier, ou payés puis ramenés au joueur */
async function pay(hands,done){const id=++payId,n=hands.length,ins=piles.get('ins'),jobs=[];await wait(.4);if(id!==payId)return;
  if(ins){piles.delete('ins');jobs.push((async()=>{if(!bj(st.d))return takePile(ins,BANKER);pour(ins,split(st.ins*2),ins.x,ins.z-.75);await wait(1);return takePile(ins,PLAYER)})())}
  hands.forEach((h,i)=>{const P=piles.get('h'+i);if(!P)return;jobs.push((async()=>{await P.q;if(h.res==='lose'){piles.delete('h'+i);return takePile(P,BANKER)}
    if(h.res==='win'){const L=split(h.pay-h.bet);n<2?pour(P,L,P.x-.85,P.z):pour(P,L);await P.q;await wait(.65)}if(id!==payId)return;piles.delete('h'+i);await takePile(P,PLAYER)})())});await Promise.all(jobs);if(id===payId)done?.()}

/* mélange, étalement et coupe */
const SPREAD=1.98,N=40;let deck=null,cut3=null,marker=null,ribbon=0;
const mat4=new THREE.Matrix4(),qx=new THREE.Quaternion(),eu=new THREE.Euler(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
const POSE={half:i=>[i%2?.78:-.78,.02+(i>>1)*.019,.35,i%2?-.12:.12,.95],pile:i=>[0,.02+i*.012,-.1,0,.95],fan:i=>{const u=i/(N-1)*2-1;return[u*SPREAD,.02+i*.0016,-.1+u*u*.3,-u*.2,.95]},shoe:i=>[SHOE.x,.3+i*.006,SHOE.z,.9,.7]};
const setDeck=f=>{for(let i=0;i<N;i++){const[x,y,z,r,s]=f(i);eu.set(-PI/2,0,r,'YXZ');qx.setFromEuler(new THREE.Euler(0,r,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,0)));mat4.compose(ps.set(x,y,z),qx,sc.setScalar(s));deck.setMatrixAt(i,mat4)}deck.instanceMatrix.needsUpdate=true};
const morph=(a,b,dur,lag=0,arc=0)=>run(dur,t=>setDeck(i=>{const k=io(Math.max(0,Math.min(1,t*(1+lag)-lag*(i/N)))),A=a(i),B=b(i);return A.map((v,j)=>lerp(v,B[j],k)+(j===1?Math.sin(k*PI)*arc:0))}));
async function shuffle(C){C.say('Je mélange');SFX.shuffle();clearPiles();sweepAll();deck?.removeFromParent();deck=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1.4),new THREE.MeshLambertMaterial({map:backT,alphaTest:.5,side:THREE.DoubleSide}),N);deck.castShadow=true;deck.frustumCulled=false;setDeck(POSE.shoe);scene.add(deck);const host=$('rit');let f=.5,stop=false;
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

/* étiquettes du jeu, posées dans la scène */
const put=(e,x,y,z,ax=.5,ay=.5)=>{if(!e)return;V3.set(x,y,z).project(cam);e.style.transform=`translate(${((V3.x+1)/2*W-mr.left).toFixed(1)}px,${((1-V3.y)/2*H-mr.top).toFixed(1)}px) translate(${-ax*100}%,${-ay*100}%)`};
const bub=()=>document.querySelector('#scene .say');
function pins(){if(!st)return;$('dealer').style.visibility=st.d.length?'':'hidden';put($('dealer'),0,0,-1.12);const bet=$('spot');if(bet)put(bet,BET[0],0,BET[1]);else[...$('hands').children].forEach((e,i)=>{const L=lay(st.hands.length,i);put(e,L.x,0,L.z+.7*L.s+.17)});const b=bub();if(b&&!b.hidden){V3.set(1.05,2.7,-4.7).project(cam);b.style.left=Math.min(W-136,(V3.x+1)/2*W)+'px';b.style.top=Math.max(62,(1-V3.y)/2*H-mr.top)+'px'}
  const d=document.querySelector('#rit .deck');if(d&&ribbon){V3.set(-SPREAD*.76,0,.15).project(cam);const x0=(V3.x+1)/2*W,y=(1-V3.y)/2*H;V3.set(SPREAD*.76,0,.15).project(cam);d.style.cssText=`left:${x0-14-mr.left}px;width:${(V3.x+1)/2*W-x0+28}px;top:${y-mr.top-60}px`}}

/* gestes du croupier */
const tapHand=()=>run(.9,t=>D.armL.rotation.z=Math.max(0,Math.sin(t*PI*6))*.05),shrug=()=>run(.9,t=>{const k=Math.sin(t*PI);for(const a of[D.armL,D.armR])a.position.y=a.userData.y+k*.2;D.roll=k*.08}),droop=()=>run(1.3,t=>{const k=Math.sin(Math.min(1,t*1.2)*PI);D.nod=-k*.12;D.roll=-k*.07}),shakeHead=()=>run(.9,t=>D.roll=Math.sin(t*PI*6)*.08*(1-t));
const drawV=C=>{const w=(k,f)=>{const o=C[k];C[k]=(...a)=>{if(live_())f(...a);return o(...a)}};
  w('toss',()=>{});w('reveal',()=>run(.5,t=>D.armL.rotation.z=Math.sin(t*PI)*-.12));w('shrug',shrug);w('tap',tapHand);w('nod',nod);w('wink',()=>D.set('wink',480));w('mood',(m='',ms=0)=>D.set(m||'calm',ms));w('say',t=>{if(t&&D.mood==='calm')D.set('talk',420)});
  w('react',k=>{if(k==='win'||k==='bj'){cheer();if(k==='bj')setTimeout(cheer,2000)}else if(k==='lose')droop();else if(k==='bust'){shakeHead();D.k===7&&leafFly();D.k===8&&puff();D.k===9&&ghost()}else nod()})};

/* ---- branchements: chaque effet 2D a son équivalent en volume ---- */
const wrap=(o,k,f)=>{const old=o[k];o[k]=(...a)=>f(old,...a)};
const solo=s=>live_()&&s?.id==='scene',mainOn=m=>live_()&&m===MAIN;
const hidden=side=>[...ents.values()].filter(c=>c.side===side&&!c.up).pop();
async function peel(side){const c=hidden(side);if(!c)return;await c.idle;if(c.gone)return;c.up=true;await(c.idle=c.peel())}
const fast=async f=>{boost++;try{return await f()}finally{boost--;if(!boost)speed=1}};let speed=1;document.addEventListener('pointerdown',()=>{if(boost)speed=9},true);
wrap(Anim,'natural',(o,main,h,open)=>!mainOn(main)?o(main,h,open):fast(async()=>{await wait(1.75);over='bj';dimTo=.28;MUSIC.hush(2600);SFX.thump();await wait(.6);await peel('p');open()}));
wrap(Anim,'unveil',(o,root)=>live_()&&(root.id==='dealer'||root.id==='hands')?fast(()=>peel(root.id==='dealer'?'d':'p')):o(root));
wrap(Anim,'light',(o,m)=>{const d=dimTo<1;if(m===MAIN){dimTo=1;if(over==='bj')over=''}return o(m)||d});
wrap(Anim,'flash',async(o,m,then)=>{if(!mainOn(m)||!Anim.full())return o(m,then);dimTo=.28;await Anim.nap(620);dimTo=1;then()});
wrap(Anim,'still',(o,s,v)=>{if(s?.id==='scene')sus=!!v&&live_();return o(s,v)});
wrap(Anim,'hype',(o,n)=>{fx.hype=n;return o(n)});
wrap(Stage,'party',async(o,m)=>{if(!mainOn(m))return o(m);over='win';const L=await rain(cfg.q==='haute'?46:20);await wait(1.8);if(over==='win')over='';collect(L.filter(c=>chips.includes(c)),PLAYER)});
wrap(Stage,'shake',(o,m)=>mainOn(m)?void(quake=1):o(m));
wrap(Stage,'pay',(o,s,h,to,done)=>solo(s)?pay(h,done):o(s,h,to,done));
wrap(Stage,'stopPay',o=>{if(on()&&st?.ph==='done'){payId++;clearPiles()}o()});
wrap(Stage,'sweep',(o,s,b)=>solo(s)?sweepAll():o(s,b));
wrap(Stage,'rack',(o,s,l,a)=>{if(s?.id==='scene')trayTo=Math.max(0,1-l/a);return o(s,l,a)});
wrap(Stage,'shuffle',(o,s,C,x)=>solo(s)?shuffle(C):o(s,C,x));wrap(Stage,'cutNow',o=>{cut3?.();return o()});
wrap(MUSIC,'beat',(o,i)=>{beat=1;o(i)});
wrap(BJ,'setLite',o=>{o();if(ready)quality()});

/* ---- boucle ---- */
let beat=0,last=0,acc=0,trayTo=0,tray=null;const step=dt=>{now+=dt*speed;tick()};
const frame=ms=>{const real=Math.min(.4,(ms-last)/1000||.016),dt=Math.min(.05,real);last=ms;step(real);acc+=dt;let n=0;while(acc>=1/60&&n++<3){acc-=1/60;physics()}for(const c of chips)if(c.b){const p=c.b.translation(),q=c.b.rotation();c.m.position.set(p.x,p.y,p.z);c.m.quaternion.set(q.x,q.y,q.z,q.w)}
  if(!sus)beat=Math.max(0,beat-dt*2.4);else beat*=.8;room?.beat.forEach(f=>f(beat,dt));{const tt=sus?last3:last3=now;live.forEach(f=>f(tt,sus?0:dt));room?.live.forEach(f=>f(tt))}sky.step(now,sus?dt*.15:dt);if(room?.snow){snowT=Math.min(1,snowT+dt/70);snowCap.scale.y=.2+1.4*snowT;snowCap.position.y=.16+.05*snowCap.scale.y}table.u.snow.value=room?.snow?.35+.65*snowT:0;print.material.opacity=.75*table.u.ring_.value;sheen.value=now*.12+(cur?cur[4]:0)*.03+px*.6+py*.4+ox*.3;petals(dt);table.u.time.value=now;table.u.hype.value=lerp(table.u.hype.value,fx.hype,.03);table.u.beat.value=beat;table.u.ring_.value=lerp(table.u.ring_.value,st&&(st.hands.length>2||st.ph==='cut')?0:1,.1);dimming(dt);const l=.25+.75*dimK;lampA.intensity=26*(1+.3*beat)*l;lampB.intensity=34*(1+.3*beat)*l;if(tray){tray.scale.y=lerp(tray.scale.y,.05+trayTo,.06);tray.position.y=tray.scale.y*.3;tray.visible=trayTo>.01}if(!drag){ox*=Math.exp(-dt*1.6);oy*=Math.exp(-dt*1.6)}
  camera(dt);gl.render(scene,cam);pins()};let last3=0;
// Menu ouvert ou écran caché: on ne dessine plus rien, mais les animations en cours se terminent.
const check=()=>{const v=live_()&&!document.hidden;if(v!==running){running=v;if(v){resize();last=performance.now();cur=null}gl.setAnimationLoop(v?frame:null);if(!v)for(const c of[...leaving])drop(c)}};
setInterval(()=>{check();if(!running&&jobs.size)step(.12)},100);
let rz=0;const resizeSoon=()=>{if(!rz)rz=requestAnimationFrame(()=>{rz=0;botTo=under()})};
const quality=()=>{const q=BJ.lite?'légère':'haute';if(q===cfg.q)return;cfg.q=q;resize();particles();scene.traverse(o=>{for(const m of[o.material].flat())if(m)m.needsUpdate=true})};
const canvasSize=()=>{if(running)resize()};addEventListener('resize',canvasSize);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail=true;refresh();BJ.toast('La 3D s\'est arrêtée: retour à la table 2D.')});
let worn='';const refresh=()=>{const v=on();document.body.classList.toggle('v3d',v);if(!v){for(const c of ents.values()){c.gone=true;drop(c)}ents.clear();for(const c of[...chips])kill(c);piles.clear()}check();if(v&&st)sync({...st,dealt:false})};
// Une tenue à la fois, toujours lue au dernier moment: deux changements rapprochés ne se croisent pas.
let dq=Promise.resolve();const dress=()=>{if(!ready)return;if(!on())refresh();return dq=dq.then(dressNow).catch(e=>console.warn('3D: tenue',e))};
async function dressNow(){const S=BJ.S;const w=[S.dealer,S.back,S.card,LANG].join('/');felt();imprint();kind.value={gold:1,holo:2}[ART.CARDS[S.card].shine]||0;for(const k in chipM)if(!k.startsWith(S.chips+'/')){chipM[k].forEach(m=>{m.map.dispose();m.dispose()});delete chipM[k]}await decor(S.table);
  if(w!==worn){const o=worn.split('/');worn=w;if(o[1]!==String(S.back)){const ob=backT;backT=await backTex(S.back);setTimeout(()=>ob.dispose(),500);for(const c of ents.values())c.in.children[1].material.map=backT;if(tray)tray.material[2].map=backT}if(o[0]!==String(S.dealer)){await dealer(S.dealer);gather()}for(const c of ents.values())cardTex(c.n,S.card).then(t=>c.f.material.map=t)}refresh()}
wrap(BJ,'home',o=>{o();check()});
window.V3={sync:v=>{st=v;sync(v)},dealer:drawV,dress,enter:()=>{check();if(st&&live_())sync({...st,dealt:false})},on,live:live_,info:gl.info,peek:()=>({chips:chips.length,cards:[...ents.values()].map(c=>[c.n,+c.turn.toFixed(2),+c.g.position.x.toFixed(2),+c.g.position.z.toFixed(2)]),piles:[...piles].map(([k,p])=>[k,p.amount,p.list.reduce((a,c)=>a+c.v,0)]),shot,jobs:jobs.size,left:leaving.size,running,q:cfg.q,bot,dim:dimTo,room:roomK,who:D.k,mem:gl.info.memory.textures})};
(async()=>{try{await Promise.all([document.fonts.load('20px "Dela Gothic One"'),document.fonts.load('20px "Yeseva One"'),document.fonts.load('900 16px Zen'),RAPIER.init()]);while(!BJ.S||!BJ.BACKS)await new Promise(r=>setTimeout(r,30));
  world=new RAPIER.World({x:0,y:-16,z:0});world.createCollider(RAPIER.ColliderDesc.cuboid(20,1,20).setTranslation(0,-1,0).setFriction(.6).setRestitution(.2));for(const[x,y,z,a,b,c]of[[0,1,-4.1,20,1.2,.2],[0,1,6.2,20,3,.2],[-3.4,2,0,.2,4,20],[3.4,2,0,.2,4,20]])world.createCollider(RAPIER.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z));
  worn=[BJ.S.dealer,BJ.S.back,BJ.S.card,LANG].join('/');backT=await backTex(BJ.S.back);await Promise.all([decor(BJ.S.table),dealer(BJ.S.dealer)]);felt();imprint();kind.value={gold:1,holo:2}[ART.CARDS[BJ.S.card].shine]||0;
  const m=new THREE.MeshPhongMaterial({color:'#160b22',shininess:60}),s=mesh(new THREE.BoxGeometry(1.1,.5,1.3),m,3.6,.25,-3.3);s.rotation.y=.35;s.castShadow=true;tray=mesh(new THREE.BoxGeometry(.78,.6,1.08),[0,0,1,0,0,0].map(t=>new THREE.MeshLambertMaterial(t?{map:backT}:{color:'#cfc0ac'})),RACK.x,.02,RACK.z);tray.rotation.y=-1.2;tray.scale.y=.05;scene.add(s,tray);gather();ready=true;cfg.q=BJ.lite?'légère':'haute';W=innerWidth;H=innerHeight;refresh();for(let i=0;i<52;i++){await new Promise(r=>setTimeout(r,70));if(on())await cardTex(i,BJ.S.card)}}catch(e){fail=true;console.warn('3D indisponible',e)}})();
