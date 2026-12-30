// Mise en scène: jetons qui glissent, défausse, mélange et coupe du sabot, gestes, reflets, grands moments, décors vivants.
'use strict';
const Stage=(()=>{
const $=i=>document.getElementById(i),calm=()=>document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches,wait=ms=>new Promise(r=>setTimeout(r,ms*BJ.pace()));
const box=e=>{const r=e?.getBoundingClientRect?.();return r&&r.width?{x:r.x,y:r.y,w:r.width,h:r.height}:null};
const spot=(x,y,w=26)=>({x:x-w/2,y:y-w/2,w,h:w});
// Point du décor du croupier, dans ses propres coordonnées (260 × 200).
const at=(scene,x,y)=>{const m=scene.querySelector('.dealer')?.getScreenCTM();if(!m)return null;const p=new DOMPoint(x,y).matrixTransform(m);return spot(p.x,p.y)};
const flying=new Set();
function fly(html,a,b,{delay=0,dur=480,spin=0,fade=false,arc=0}={}){
  if(!a||!b||calm())return Promise.resolve();
  const f=document.createElement('div');f.className='coin';f.innerHTML=html;Object.assign(f.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'});document.body.append(f);flying.add(f);
  const dx=a.x+a.w/2-b.x-b.w/2,dy=a.y+a.h/2-b.y-b.h/2,s=Math.max(.3,Math.min(2,a.w/b.w));
  const an=f.animate([{transform:`translate(${dx}px,${dy}px) rotate(${spin}deg) scale(${s})`},{transform:`translate(${dx*.45}px,${dy*.45-arc}px) rotate(${spin*.4}deg) scale(${(1+s)/2+.06})`,offset:.5},{transform:'none',opacity:fade?.2:1}],{duration:dur*BJ.pace(),delay:delay*BJ.pace(),easing:'cubic-bezier(.35,.1,.25,1)',fill:'both'});
  return an.finished.catch(()=>{}).then(()=>{f.remove();flying.delete(f)})}
const clear=()=>{flying.forEach(f=>f.remove());flying.clear()};

/* argent */
let payRun=0;
// hands: [{el, bet, res, pay}] où el est la main affichée. to: destination des gains du joueur.
async function pay(scene,hands,to,done){
  const id=++payRun,tray=at(scene,130,186);if(calm()||!tray){done?.();return}
  const jobs=[];for(const h of hands){const st=h.el?.querySelector('.stake'),b=box(st);if(!b)continue;const html=st.innerHTML;
    if(h.res==='lose')jobs.push((async()=>{await wait(500);if(id!==payRun)return;st.style.visibility='hidden';SFX.chip(.02);await fly(html,b,tray,{dur:520,fade:true})})());
    else jobs.push((async()=>{await wait(500);if(id!==payRun)return;
      if(h.res==='win'){const w=document.createElement('div');w.className='stake won';w.innerHTML=BJ.stake(h.pay-h.bet);w.style.visibility='hidden';st.after(w);SFX.chip();await fly(w.innerHTML,tray,box(w),{arc:14});if(id!==payRun||!w.isConnected)return;w.style.visibility='';await wait(650);if(id!==payRun)return;
        const t=to?.(h);if(t){fly(w.innerHTML,box(w),t,{dur:460,delay:70,fade:true});w.style.visibility='hidden'}}
      const t=to?.(h);if(t&&st.isConnected){st.style.visibility='hidden';SFX.chip(.1);await fly(html,b,t,{dur:460,fade:true})}})())}
  await Promise.all(jobs);if(id===payRun)done?.()}
const stopPay=()=>{payRun++};
function count(el,a,b,f){if(calm()||a===b){el.textContent=f(b);return}const t0=performance.now(),id=el._c=(el._c||0)+1;const go=t=>{if(el._c!==id)return;const k=Math.min(1,(t-t0)/500);el.textContent=f(k<1?Math.round(a+(b-a)*k):b);if(k<1)requestAnimationFrame(go)};requestAnimationFrame(go)}

/* défausse: les cartes jouées glissent vers le support, à gauche du croupier */
function sweep(scene,boxes){
  if(calm())return;const r=box(scene.querySelector('.rack'))||at(scene,20,176);if(!r)return;const c=boxes.flatMap(b=>[...b.querySelectorAll('.row>svg:not(.ph)')]);if(!c.length)return;SFX.card();
  c.forEach((e,i)=>{const b=box(e);if(b)fly(e.outerHTML,b,{x:r.x+r.w/2-14,y:r.y+r.h/2-19,w:28,h:39},{dur:340,delay:Math.min(i,9)*32,spin:-20,fade:true})})}
const rack=(scene,left,all)=>scene.querySelector('.rack')?.style.setProperty('--n',Math.max(0,Math.min(1,1-left/all)).toFixed(3));

/* mélange, puis coupe */
let cutNow=null;
async function shuffle(scene,C,{cut=true,host=$('rit')}={}){
  C.say('Je mélange');SFX.shuffle();const B=BJ.back('',0),half=c=>`<div class="half ${c}">${Array.from({length:9},(_,i)=>`<div style="--i:${i}">${B}</div>`).join('')}</div>`;
  host.hidden=false;host.innerHTML=`<div class="riff">${half('l')}${half('r')}</div>`;
  await wait(calm()?200:1500);if(!calm()){SFX.shuffle();await wait(1300)}
  let f=.5;
  if(cut){C.say('À vous de couper',2600);
    host.innerHTML=`<p>${T('Glisse le marqueur, puis coupe.')}</p><div class="deck" style="--x:50%"><i></i><input type="range" id="cutr" min="12" max="88" value="50" aria-label="${T('Où couper le paquet')}"></div><button class="p" id="cutb">${T('Couper ici')}</button>`;
    f=await new Promise(res=>{const d=host.querySelector('.deck'),i=$('cutr');i.oninput=()=>d.style.setProperty('--x',i.value+'%');let t=setTimeout(()=>cutNow(),9000);i.onpointerdown=()=>{clearTimeout(t);t=setTimeout(()=>cutNow(),15000)};cutNow=()=>{clearTimeout(t);cutNow=null;res(+i.value/100)};$('cutb').onclick=()=>cutNow?.()});
    SFX.place();const d=host.querySelector('.deck');if(!calm())await d.animate([{clipPath:'inset(0)',transform:'none'},{transform:`translateX(${(50-f*100)*.8}%) scale(.9)`,opacity:0}],{duration:420,easing:'ease-in'}).finished.catch(()=>{})}
  host.hidden=true;host.innerHTML='';C.toss();SFX.card();
  await fly(B,at(scene,180,182),box(scene.querySelector('.rack'))||at(scene,20,176),{dur:620,spin:200,arc:30,fade:true}); // première carte brûlée
  return f}

/* gestes: toucher le tapis pour tirer, glisser de côté pour rester */
function gestures(el,can,act){let p=null,last=0;
  el.addEventListener('pointerdown',e=>{p=e.isPrimary&&!e.target.closest('button,input,a')&&can(e)?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null});
  el.addEventListener('pointercancel',()=>p=null);
  el.addEventListener('pointerup',e=>{if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,dt=e.timeStamp-p.t;p=null;if(!can()||e.timeStamp-last<550||document.querySelector('.fly'))return;
    if(Math.abs(dx)>70&&Math.abs(dy)<Math.abs(dx)*.6&&dt<900){last=e.timeStamp;trail(e.clientX-dx,e.clientY,dx);act('stand')}else if(Math.hypot(dx,dy)<12&&dt<400){last=e.timeStamp;ping(e.clientX,e.clientY);act('hit')}})}
const mark=(css,frames,dur)=>{if(calm())return;const d=document.createElement('div');d.className='mark';d.style.cssText=css;document.body.append(d);d.animate(frames,{duration:dur,easing:'ease-out',fill:'both'}).onfinish=()=>d.remove()};
const ping=(x,y)=>mark(`left:${x-30}px;top:${y-30}px;width:60px;height:60px;border-radius:50%;border:3px solid #fff8`,[{transform:'scale(.2)',opacity:1},{transform:'scale(1.3)',opacity:0}],420);
const trail=(x,y,dx)=>mark(`left:${dx>0?x:x+dx}px;top:${y-5}px;width:${Math.abs(dx)}px;height:10px;border-radius:9px;background:#fff7;transform-origin:${dx>0?0:100}% 50%`,[{transform:'scaleX(.1)',opacity:1},{transform:'none',opacity:0}],460);

/* grands moments */
function party(main){const fx=BJ.fxv().party;if(calm()||!fx)return;const g=document.createElement('div');g.className='glory';main.append(g);g.animate([{opacity:0},{opacity:Math.min(1,fx),offset:.3},{opacity:.8*Math.min(1,fx),offset:.6},{opacity:0}],{duration:2600}).onfinish=()=>g.remove();
  const W=innerWidth,H=innerHeight,cols=BJ.CHIPS[BJ.S.chips][2];
  for(let i=0;i<(BJ.lite?10:34*fx);i++){const d=document.createElement('div');d.className='coin';d.innerHTML=`<div class="chip" style="--c:${cols[i%5]};width:100%;height:100%"></div>`;const s=22+Math.random()*24;d.style.cssText=`left:${Math.random()*W}px;top:0;width:${s}px;height:${s}px`;document.body.append(d);
    const x=(Math.random()-.5)*120,sp=360+Math.random()*900;d.animate([{transform:`translate(0,-60px) rotateX(0) rotateZ(0)`},{transform:`translate(${x}px,${H+60}px) rotateX(${sp}deg) rotateZ(${sp/3}deg)`}],{duration:1300+Math.random()*1300,delay:Math.random()*700,easing:'cubic-bezier(.4,.1,.8,.7)',fill:'both'}).onfinish=()=>d.remove()}}
const shake=main=>{const k=BJ.fxv().shake;if(!calm()&&k)main.animate([0,-5*k,5*k,-3*k,3*k,0].map(x=>({transform:`translateX(${x}px)`})),{duration:300})};

/* reflets des cartes dorées et holographiques: suivent l'inclinaison, sinon la souris, sinon une dérive lente */
let tilt=0,tx=0,seen=0,asked=false;const grads=document.querySelectorAll('#sheens linearGradient');
addEventListener('deviceorientation',e=>{if(e.gamma===null)return;tilt=e.gamma*2.2+(e.beta||0)*1.1;seen=Date.now()});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){tilt=(e.clientX+e.clientY)*.16;seen=Date.now()}},{passive:true});
setInterval(()=>{if(document.hidden||BJ.lite||!ART.shiny(BJ.S?.card))return;if(Date.now()-seen>1500)tilt+=1.1;const d=tilt-tx;if(Math.abs(d)<.3)return;tx+=d*.3;grads.forEach(g=>g.setAttribute('gradientTransform',`translate(${(tx%240).toFixed(1)} 0)`))},50);
/* profondeur: les plans du décor glissent selon l'inclinaison du téléphone, ou la souris */
let gx=0,gy=0,bx=null,by=0,cx=0,cy=0,raf=0;const lim=v=>Math.max(-1,Math.min(1,v));
const shift=()=>{raf=0;const dx=gx-cx,dy=gy-cy;if(Math.abs(dx)<.004&&Math.abs(dy)<.004)return;cx+=dx*.12;cy+=dy*.12;const r=!$('home').hidden?$('h-scene'):!$('net').hidden?$('n-scene'):$('scene');for(const e of r.querySelectorAll('.yk'))e.style.translate=`${(cx*e.dataset.z).toFixed(1)}px ${(cy*e.dataset.z*.3).toFixed(1)}px`;raf=requestAnimationFrame(shift)};
const lean=(x,y)=>{if(calm()||BJ.lite||BJ.S.theme!=='yokai')return;gx=lim(x);gy=lim(y);raf||=requestAnimationFrame(shift)};
addEventListener('deviceorientation',e=>{if(e.gamma===null)return;const b=e.beta||0;if(bx===null){bx=e.gamma;by=b}bx+=(e.gamma-bx)*.006;by+=(b-by)*.006;lean((e.gamma-bx)/16,(b-by)/16)});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')lean(1-2*e.clientX/innerWidth,1-2*e.clientY/innerHeight)},{passive:true});
const askTilt=()=>{if(asked)return;asked=true;try{DeviceOrientationEvent.requestPermission?.().catch(()=>{})}catch(e){}};

/* décors vivants */
const R=(a,b)=>(a+Math.random()*(b-a)).toFixed(1),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const folk=()=>{const man=(x,s,o)=>`<g class="man"><g transform="translate(${x} 160) scale(${s})"><path opacity="${o}" d="M-34 40V0q-2-46 20-54-8-6-8-20 0-22 22-22t22 22q0 14-8 20 22 8 20 54v40z"/><path class="stick" d="M${x%4?30:-30}-56l${x%4?9:-9}-42" stroke="${x%3?'#c8ff2e':'#ff3d8b'}"/></g></g>`;
  return`<svg class="folk a" viewBox="0 0 900 160" preserveAspectRatio="xMidYMax slice">${[60,210,330,585,700,850].map((x,i)=>man(x,[1.05,.9,1.12,1,1.15,.92][i],.34)).join('')}</svg><svg class="folk b" viewBox="0 0 900 160" preserveAspectRatio="xMidYMax slice">${[130,275,640,790].map((x,i)=>man(x,[1.3,1.18,1.28,1.2][i],.42)).join('')}</svg>`};
const DECOR=[()=>'<i class="lamp" style="left:14%"></i><i class="lamp" style="left:86%"></i>',()=>many(7,()=>`<i class="glint" style="left:${R(4,96)}%;top:${R(6,62)}%;animation-delay:${R(-6,0)}s"></i>`),
  ()=>many(3,i=>`<i class="gull" style="top:${12+i*11}%;animation-delay:${-i*7-3}s;animation-duration:${22+i*6}s"></i>`),()=>'<b class="neon" style="left:15%">21</b><b class="neon two" style="left:86%">★</b>',
  ()=>many(3,i=>`<i class="star" style="left:${R(20,95)}%;top:${R(0,24)}%;animation-delay:${i*4+1}s"></i>`)+many(9,()=>`<i class="twk" style="left:${R(2,98)}%;top:${R(4,66)}%;animation-delay:${R(-4,0)}s"></i>`)];
const dress=(scene,table,dealer)=>{const l=scene.querySelector('.live');if(!l||l.dataset.k===table+'/'+dealer)return;l.dataset.k=table+'/'+dealer;l.innerHTML=table>4?YOKAI.DECOR[table-5]()+folk()+'<i class="dawn"></i>':folk()+DECOR[table]()+(dealer===2?many(20,()=>`<i class="snow" style="left:${R(0,100)}%;animation-duration:${R(5,11)}s;animation-delay:${R(-11,0)}s;--d:${R(-24,24)}px;scale:${R(.5,1.3)}"></i>`):'')};
return{box,at,fly,clear,pay,stopPay,count,sweep,rack,shuffle,gestures,party,shake,askTilt,dress,spot,cutNow:()=>cutNow?.()}})();
