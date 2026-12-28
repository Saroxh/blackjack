// Les deux bras du croupier en volume. Chaque main suit une cible avec un peu d'inertie; le coude se place tout seul.
import * as THREE from 'three';
const A=1.45,B=1.6,HL=.88,PI=Math.PI,UP=new THREE.Vector3(0,1,0),v=()=>new THREE.Vector3();
export const makeHands=(scene,{thick=1}={})=>{
  const grad=new THREE.DataTexture(new Uint8Array([120,120,120,255,190,190,190,255,255,255,255,255]),3,1);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
  const toon=()=>new THREE.MeshToonMaterial({gradientMap:grad}),M={skin:toon(),dark:toon(),robe:toon(),line:toon()},root=new THREE.Group();scene.add(root);
  const mesh=(g,m,x=0,y=0,z=0)=>{const e=new THREE.Mesh(g,m);e.position.set(x,y,z);e.castShadow=true;return e},caps=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10).rotateX(PI/2).translate(0,0,l/2);
  const S1=caps(.058,.15),S2=caps(.05,.12),T1=caps(.062,.13),T2=caps(.052,.1),palm=new THREE.SphereGeometry(1,20,14),knob=new THREE.SphereGeometry(1,14,10);
  const make=s=>{
    const hand=new THREE.Group(),F=[];const p=mesh(palm,M.skin,0,0,.24);p.scale.set(.205,.085,.25);hand.add(p);hand.scale.setScalar(1.2);const w=mesh(knob,M.skin,0,0,.03);w.scale.set(.12,.09,.14);hand.add(w);
    for(let i=0;i<4;i++){const g=new THREE.Group(),h=new THREE.Group(),l=[.86,1,.96,.78][i];g.position.set((i-1.5)*.1*-s,.005,.4-Math.abs(i-1.4)*.022);g.rotation.y=(i-1.5)*.07*-s;g.scale.setScalar(l);h.position.z=.16;h.add(mesh(S2,M.skin));g.add(mesh(S1,M.skin),h);hand.add(g);F.push([g,h])}
    const t=new THREE.Group(),t2=new THREE.Group();t.position.set(-s*.15,-.02,.14);t2.position.z=.14;t2.add(mesh(T2,M.skin));t.add(mesh(T1,M.skin),t2);hand.add(t);
    const cuff=mesh(new THREE.TorusGeometry(.175*thick,.03,8,24),M.line),up=mesh(new THREE.CylinderGeometry(.27*thick,.33*thick,1,18,1,true),M.robe),fo=mesh(new THREE.CylinderGeometry(.19*thick,.27*thick,1,18,1,true),M.robe),el=mesh(knob,M.robe),inn=mesh(new THREE.CircleGeometry(.185*thick,18),M.dark);el.scale.setScalar(.272*thick);
    root.add(hand,cuff,up,fo,el,inn);
    const H={s,hand,F,t,t2,rest:new THREE.Vector3(s*.52,.09,-3.32),p:v(),q:v(),curl:.35,pitch:.25,roll:0,want:{p:v(),curl:.35,pitch:.25,roll:0},rate:9,follow:null,id:0,sh:v(),off:0};
    H.p.copy(H.rest);H.want.p.copy(H.rest);
    // Va à un endroit, y reste un moment, puis retourne au repos.
    H.go=(p,{curl=.35,pitch=.35,roll=0,rate=13,hold=.4}={})=>{H.want.p.copy(p);H.want.curl=curl;H.want.pitch=pitch;H.want.roll=roll;H.rate=rate;H.follow=null;H.left=hold;return++H.id};
    H.with=(f,o={})=>{const id=H.go(f(),{hold:9,rate:26,...o});H.follow=f;return()=>{if(H.id===id)H.home()}};
    H.home=(hold=0)=>{H.follow=null;H.left=hold;if(!hold){H.want.p.copy(H.rest);H.want.curl=.35;H.want.pitch=.25;H.want.roll=0;H.rate=8;H.id++}};
    return H};
  const L=make(-1),R=make(1),d=v(),f=v(),W=v(),E=v(),pole=v(),x=v(),m4=new THREE.Matrix4();
  const tube=(e,a,b)=>{d.subVectors(b,a);const l=d.length();e.position.copy(a).addScaledVector(d,.5);e.scale.set(1,l,1);e.quaternion.setFromUnitVectors(UP,d.normalize())};
  let lean=0;
  const step=(dt,t,base)=>{let need=0;for(const H of[L,R]){
      if(H.follow){const p=H.follow();if(p)H.want.p.copy(p);else H.home()}else if(H.left>0&&(H.left-=dt)<=0)H.home();
      const k=1-Math.exp(-dt*H.rate),q=H.want;H.p.lerp(q.p,k);H.curl+=(q.curl-H.curl)*k;H.pitch+=(q.pitch-H.pitch)*k;H.roll+=(q.roll-H.roll)*k;need=Math.max(need,H.p.z+3.1)}
    lean+=(Math.min(1,Math.max(0,need/1.8))-lean)*(1-Math.exp(-dt*7));
    for(const H of[L,R]){const s=H.s,S=H.sh.set(s*1.12,1.02+base,-4.42+lean*.42),idle=!H.follow&&!(H.left>0);
      const T=x.copy(H.p);if(idle){T.y+=Math.sin(t*1.5+s)*.012;T.x+=Math.sin(t*.9+s*2)*.01}T.y+=H.off;
      f.set(T.x-S.x*.72,0,T.z-S.z).normalize();const c=Math.cos(H.pitch),n=Math.sin(H.pitch);W.copy(T).addScaledVector(f,-HL*c);W.y+=HL*n;
      d.subVectors(W,S);let D=d.length();const max=(A+B)*.985;if(D>max){d.multiplyScalar(max/D);W.copy(S).add(d);D=max;W.y=Math.max(W.y,.06)}
      d.normalize();const a=(A*A-B*B+D*D)/(2*D),h=Math.sqrt(Math.max(0,A*A-a*a));pole.set(s*.85,.5,.1);pole.addScaledVector(d,-pole.dot(d)).normalize();E.copy(S).addScaledVector(d,a).addScaledVector(pole,h);
      const[hd,cu,up,fo,el,inn]=[H.hand,...root.children.slice(H===L?1:7,H===L?6:12)];
      hd.position.copy(W);const F=f.clone().multiplyScalar(c).setY(-n),X=new THREE.Vector3().crossVectors(UP,F).normalize(),Y=new THREE.Vector3().crossVectors(F,X);hd.quaternion.setFromRotationMatrix(m4.makeBasis(X,Y,F));hd.rotateZ(H.roll);
      H.F.forEach(([g,j],i)=>{g.rotation.x=H.curl*1.15+i*.03;j.rotation.x=H.curl*1.35});H.t.rotation.set(H.curl*.5,-s*(.85-H.curl*.55),0);H.t2.rotation.set(H.curl*.35,s*H.curl*.6,0);
      tube(up,S,E);tube(fo,E,W);el.position.copy(E);d.subVectors(W,E).normalize();cu.position.copy(W).addScaledVector(d,-.02);cu.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d);inn.position.copy(cu.position);inn.quaternion.copy(cu.quaternion);H.q.copy(W)}};
  // La main touche-t-elle vraiment ce point, ou s'arrête-t-elle avant?
  const reach=p=>{const z=-1.35;return p.z>z?new THREE.Vector3(p.x*(1-Math.min(.5,(p.z-z)*.18)),p.y,z):p.clone()};
  return{L,R,root,step,reach,HL,mats:M,get lean(){return lean},dress(D){M.skin.color.set(D.skin||'#f0bf97').multiplyScalar(.74);M.dark.color.set(D.sk2||'#7a4a2a');M.robe.color.set(D.yk?D.robe:D.shirt);{const l=M.robe.color.getHSL({}).l;M.robe.color.multiplyScalar(l>.8?.42:l>.5?.6:1)}M.line.color.set(D.yk?D.line:D.cuff||'#ffffff')},show(b){root.visible=b}}};
