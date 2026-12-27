// Grands moments: lumières coupées sur un blackjack, suspense du croupier, cartes vivantes, foule qui suit la série, portes coulissantes.
// Tout se passe en touchant l'écran. Rien ne clignote: chaque changement de lumière prend au moins un quart de seconde.
'use strict';
const Anim=(()=>{
const $=i=>document.getElementById(i),calm=()=>document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches;
const full=()=>!calm()&&!BJ.lite; // les longues animations sont coupées en mode allégé
const skips=new Set();document.addEventListener('pointerdown',()=>{for(const f of[...skips])f()},true);
const nap=ms=>new Promise(r=>{const end=()=>{clearTimeout(t);skips.delete(end);r()},t=setTimeout(end,ms*BJ.pace());skips.add(end)});
const run=a=>new Promise(r=>{const end=()=>{skips.delete(skip);r()},skip=()=>{try{a.finish()}catch(e){}};skips.add(skip);a.finished.then(end,end)});

/* lumières */
const veil=main=>main.querySelector(':scope>.dark');
const dark=main=>{if(veil(main))return;const d=document.createElement('div');d.className='dark';main.append(d);main.classList.add('hush');d.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'})};
const light=main=>{const d=veil(main);if(!d)return false;d.classList.remove('dark');d.classList.add('dusk');d.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in',fill:'both'}).onfinish=()=>{d.remove();if(!veil(main))main.classList.remove('hush')};return true};
// Retourne au ralenti la dernière carte cachée d'une main; le dessin de la face prend le relais.
async function unveil(root){const c=[...root.querySelectorAll('[data-back="1"]')].pop();if(!c)return;
  await run(c.animate([{transform:'none'},{transform:'translateY(-7%) scale(1.06)',offset:.45},{transform:'translateY(-7%) scale(0,1.06)'}],{duration:620*BJ.pace(),easing:'ease-in-out',fill:'forwards'}))}
async function natural(main,hand,open){await nap(1750);dark(main);MUSIC.hush(2600);SFX.thump();await nap(620);await unveil(hand);open()}
// Sans carte à retourner (en ligne, après une assurance): la salle s'éteint, puis se rallume.
async function flash(main,then){if(!full())return then();dark(main);await nap(620);light(main);then()}

/* suspense: la foule se fige */
const still=(scene,on)=>scene.classList.toggle('still',!!on&&!calm());

/* série de victoires */
let level=0;
const hype=n=>{level=n;for(const s of['scene','n-scene'])$(s)?.querySelectorAll('.lan').forEach((e,i)=>e.classList.toggle('lit',i<n*2));document.body.dataset.hype=n};
const jump=()=>{if(level<1||!full())return;const s=$($('net').hidden?'scene':'n-scene');if(!$('home').hidden||!s||s.classList.contains('still'))return;const h=4+level*3.4;
  const up=(e,k)=>e.animate([{transform:'none'},{transform:`translateY(${-k}px)`,easing:'ease-in',offset:.42},{transform:'none'}],{duration:460,easing:'ease-out',delay:Math.random()*60});
  if(BJ.S.theme!=='yokai')return s.querySelectorAll('.folk').forEach((e,i)=>up(e,h*(i?.5:.35)));
  s.querySelectorAll('.man').forEach(e=>{if(Math.random()<.25+level*.15)up(e,h*(.7+Math.random()*.6))})};
setInterval(()=>{if(!MUSIC.vol()&&!document.hidden)jump()},536); // sans musique, la foule garde le rythme

/* cartes vivantes: une carte au hasard bouge de temps en temps, ce qui coûte bien moins qu'une boucle par carte */
const ok=e=>{const s=e.ownerSVGElement;return s&&s.style.opacity!=='0'&&s.getBoundingClientRect().width>30};
function petal(g){const r=g.getBoundingClientRect(),d=document.createElement('i');d.className='petal';const leaf=g.classList.contains('drop2'),s=7+Math.random()*5;
  Object.assign(d.style,{left:r.x+Math.random()*r.width+'px',top:r.y+r.height*.4+'px',width:s+'px',height:s+'px',background:g.querySelector('g,path')?.querySelector?.('[fill]')?.getAttribute('fill')||g.querySelector('[fill]')?.getAttribute('fill')||'#ff3d8b',borderRadius:leaf?'0 70% 0 70%':'70% 0 70% 40%'});document.body.append(d);
  const x=(Math.random()-.4)*70,y=70+Math.random()*60;d.animate([{transform:'none',opacity:0},{opacity:.95,offset:.12},{transform:`translate(${x*.8}px,${y*.45}px) rotate(120deg) rotateX(60deg)`,offset:.5},{transform:`translate(${x}px,${y}px) rotate(260deg)`,opacity:0}],{duration:2600,easing:'ease-in-out'}).onfinish=()=>d.remove()}
const LIFE={lids:e=>e.animate([{transform:'none'},{transform:'scaleY(.08)',offset:.45},{transform:'none'}],{duration:240}),
  moon:e=>e.animate([{transform:'none'},{transform:'scale(1.09)'},{transform:'none'}],{duration:1500,easing:'ease-in-out'}),
  reed:e=>e.animate([{transform:'none'},{transform:'skewX(-5deg)',offset:.35},{transform:'skewX(2deg)',offset:.7},{transform:'none'}],{duration:1900,easing:'ease-in-out'}),drop1:petal,drop2:petal};
const PICK=Object.keys(LIFE).map(k=>`.row .${k}`).join();
setInterval(()=>{if(!full()||document.querySelector('dialog[open]'))return;const root=!$('home').hidden?$('home'):!$('net').hidden?$('game'):document.querySelector('body>main'),L=[...root.querySelectorAll(PICK)].filter(ok);if(!L.length)return;
  const e=L[Math.random()*L.length|0],k=Object.keys(LIFE).find(k=>e.classList.contains(k));LIFE[k](e)},850);

/* portes coulissantes. swap: change d'écran une fois les portes fermées. Sans swap, l'écran a déjà changé. */
let busy=null;
function doors(swap){if(busy||!full()){swap?.();return}
  const d=busy=document.createElement('div');d.className='doors';d.innerHTML='<div class="l"></div><div class="r"></div>';
  if(BJ.S.theme==='yokai'){const half=c=>`<svg viewBox="0 0 200 400" preserveAspectRatio="${c==='l'?'xMaxYMid':'xMinYMid'} slice"><g fill="none" stroke="#7a4fa3" stroke-width="3" opacity=".5">${[0,1,2,3].map(i=>`<path d="M-40 ${330+i*18}q20-22 40 0t40 0 40 0 40 0 40 0 40 0 40 0"/>`).join('')}</g><g transform="translate(${c==='l'?200:0} 190)"><circle r="92" fill="#ff3d8b"/><g transform="translate(-195 -190)">${YOKAI.HEAD.kitsune()}</g></g></svg>`;
    for(const c of['l','r'])d.querySelector('.'+c).innerHTML=half(c)}
  document.body.append(d);SFX.card();const p=BJ.pace(),[l,r]=d.children,o={duration:270*p,easing:'cubic-bezier(.4,0,.6,1)',fill:'both'};
  const shut=swap?[l.animate([{transform:'translateX(-101%)'},{transform:'none'}],o),r.animate([{transform:'translateX(101%)'},{transform:'none'}],o)]:[d.animate([{opacity:0},{opacity:1}],{duration:130,fill:'both'})];
  const open=()=>{try{swap?.()}finally{const q={duration:380*p,delay:90*p,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'};l.animate([{transform:'none'},{transform:'translateX(-101%)'}],q);const a=r.animate([{transform:'none'},{transform:'translateX(101%)'}],q),end=()=>{d.remove();busy=null};a.finished.then(end,end)}};
  let done=false;const once=()=>{if(!done){done=true;open()}};Promise.all(shut.map(a=>a.finished)).then(once,once);setTimeout(once,700)} // jamais coincé, même si l'app passe en arrière-plan
return{full,nap,dark,light,unveil,natural,flash,still,hype,jump,doors}})();
