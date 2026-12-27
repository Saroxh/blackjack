// Menu, défis du jour, boutique, exercice de comptage et avis de mise à jour. window.BJ relie les modules.
'use strict';
window.BJ={online:typeof RTCPeerConnection==='function'&&!window.BJ_SOLO};
{
const $=i=>document.getElementById(i),today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const pl=(n,w)=>`${n} ${w}${n>1?'s':''}`;
/* id: [but, étoiles, texte] */
const GOALS={play:[15,1,'Joue 15 manches'],win:[5,1,'Gagne 5 manches'],bust:[3,1,'Vois le croupier dépasser 3 fois'],coach:[10,1,'Fais 10 bons coups avec l\'entraîneur'],count:[1,1,'Réussis un exercice de comptage'],
  bj:[1,2,'Fais un blackjack'],dbl:[2,2,'Gagne 2 mains doublées'],split:[1,2,'Gagne une manche après avoir séparé'],streak:[3,2,'Gagne 3 manches de suite'],big:[1,2,'Gagne 250 jetons ou plus en une manche'],online:[3,2,'Joue 3 manches en ligne']};
function day(){
  const S=BJ.S,t=today();
  if(!S.day||S.day.d!==t){let x=parseInt(sha256(t).slice(0,8),16);const all=Object.keys(GOALS).filter(k=>k!=='online'||BJ.online),c=[]; // toujours un défi facile en premier
    while(c.length<3){const pool=all.filter(k=>!c.some(y=>y.k===k)&&(c.length||GOALS[k][1]===1));c.push({k:pool[x%pool.length],n:0});x=Math.floor(x/7)+13}S.day={d:t,c};BJ.save()}
  return S.day}
let toastT;
BJ.toast=m=>{const t=$('toast');t.textContent=m;try{t.hidePopover();}catch(e){}try{t.showPopover()}catch(e){}clearTimeout(toastT);toastT=setTimeout(()=>{try{t.hidePopover()}catch(e){}},3500)};
BJ.event=(k,n=1)=>{const c=day().c.find(c=>c.k===k),g=GOALS[k];if(!c||c.n>=g[0])return;
  c.n=Math.min(g[0],Math.max(0,c.n+n));if(c.n>=g[0]){BJ.S.stars+=g[1];BJ.toast(`Défi réussi: ${g[2]}. +${pl(g[1],'étoile')}`)}BJ.save()};
BJ.round=({hands,d,net,online})=>{const w=hands.filter(h=>h.res==='win');
  BJ.event('play');if(net>0)BJ.event('win');if(total(d).t>21)BJ.event('bust');if(hands.some(natural))BJ.event('bj');
  const x=w.filter(h=>h.dbl).length;if(x)BJ.event('dbl',x);if(net>0&&hands.length>1)BJ.event('split');if(net>=250)BJ.event('big');if(online)BJ.event('online');
  if(net>0)BJ.event('streak');else if(net<0)BJ.event('streak',-9)};

/* menu */
const sets=()=>document.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',!!BJ.S[b.dataset.set]));
$('menuBtn').onclick=()=>{sets();volL();$('menu').showModal()};
$('menu').addEventListener('click',e=>{const k=e.target.dataset?.set;if(!k)return;BJ.S[k]=!BJ.S[k];BJ.save();sets();if(k==='vib')SFX.buzz(true)});
const VOL=[[0,'Aucun'],[.3,'Faible'],[.6,'Moyen'],[1,'Fort']],volL=()=>$('volBtn').dataset.l=(VOL.find(v=>v[0]===BJ.S.vol)||VOL[2])[1];
$('volBtn').onclick=()=>{BJ.S.vol=VOL[(VOL.findIndex(v=>v[0]===BJ.S.vol)+1)%4][0];BJ.save();volL();SFX.card();SFX.chip(.35)};
$('rulesBtn').onclick=()=>{$('menu').close();$('rules').showModal()};
$('goalsBtn').onclick=()=>{$('menu').close();$('shopMsg').textContent='';shop();$('goals').showModal()};

/* défis et boutique */
function shop(){
  const S=BJ.S;$('stars').innerHTML=`Tu as <b>${pl(S.stars,'étoile')}</b>. Les défis changent chaque jour.`;
  $('goalList').innerHTML=day().c.map(c=>{const[n,s,t]=GOALS[c.k];return`<div class="goal"><span>${t}</span><b>${c.n>=n?'Réussi':`${c.n} sur ${n}`}</b><i style="--w:${c.n/n*100}%"></i><small>${pl(s,'étoile')}</small></div>`}).join('');
  const list=(id,L,key,pic)=>$(id).innerHTML=L.map((x,i)=>{const own=S.own.includes(id[0]+i);return`<button data-buy="${id[0]}${i}" aria-pressed="${S[key]===i}">${pic(x,i)}${x[0]}<small>${S[key]===i?'Choisi':own?'Choisir':pl(x[1],'étoile')}</small></button>`}).join('');
  list('backs',BJ.BACKS,'back',(x,i)=>BJ.backN(i,'',0));list('felts',BJ.FELTS,'felt',x=>`<em style="background:radial-gradient(circle at 50% 25%,${x[2]},${x[3]} 45%,${x[4]})"></em>`)}
$('goals').addEventListener('click',e=>{const b=e.target.closest('[data-buy]');if(!b)return;const S=BJ.S,id=b.dataset.buy,i=+id[1],isB=id[0]==='b',it=(isB?BJ.BACKS:BJ.FELTS)[i];
  if(!S.own.includes(id)){if(S.stars<it[1]){$('shopMsg').textContent=`Il te manque ${pl(it[1]-S.stars,'étoile')} pour ${it[0]}.`;return}
    S.stars-=it[1];S.own.push(id);SFX.win();$('shopMsg').textContent=it[0]+' débloqué!'}else{SFX.flip();$('shopMsg').textContent=''}
  S[isB?'back':'felt']=i;BJ.dress();BJ.render();shop()});

/* comptage */
let cT,cfg={n:20,ms:1100},sum=0;
const SPD=[['Lent',1700],['Moyen',1100],['Rapide',650]],LEN=[20,40,52];
const cstart=()=>{clearTimeout(cT);$('cbody').innerHTML=`<p>De 2 à 6, ajoute 1. De 7 à 9, rien. Pour 10, figures et as, enlève 1. Garde le total en tête, puis donne-le à la fin.</p>
  <h3>Vitesse</h3><div class="g">${SPD.map(([t,ms])=>`<button data-ms="${ms}" class="${cfg.ms===ms?'x':''}">${t}</button>`).join('')}</div>
  <h3>Cartes</h3><div class="g">${LEN.map(n=>`<button data-len="${n}" class="${cfg.n===n?'x':''}">${n}</button>`).join('')}</div>
  <p style="margin:14px 0 0">Série en cours: <b>${BJ.S.cs||0}</b>, record: <b>${BJ.S.csTop||0}</b></p><div class="g"><button data-x>Fermer</button><button class="x" data-c="go">Commencer</button></div>`};
const crun=()=>{const deck=newShoe().slice(0,cfg.n);sum=deck.reduce((a,n)=>a+hilo(n),0);let i=0;
  $('cbody').innerHTML='<div id="showcard">Prêt?</div><p id="cn" style="margin-top:10px"></p><button class="full" data-c="stop" style="text-align:center">Arrêter</button>';
  const next=()=>{if(i>=deck.length)return cask();$('showcard').innerHTML=BJ.cardSvg(deck[i++],'flip',0);$('cn').textContent=`Carte ${i} sur ${deck.length}`;SFX.card();cT=setTimeout(next,cfg.ms)};cT=setTimeout(next,900)};
const cask=()=>{$('cbody').innerHTML='<p>Quel est ton total?</p><div class="step"><button data-c="-" aria-label="Moins">−</button><output id="cv">0</output><button data-c="+" aria-label="Plus">+</button></div><button class="x full" data-c="ok" style="text-align:center">Vérifier</button>'};
const sg=n=>n>0?'+'+n:n<0?'−'+-n:'0';
$('countBtn').onclick=()=>{$('menu').close();cstart();$('count').showModal()};
$('count').addEventListener('close',()=>clearTimeout(cT));
$('count').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const S=BJ.S,k=b.dataset.c;
  if(b.dataset.ms){cfg.ms=+b.dataset.ms;cstart()}else if(b.dataset.len){cfg.n=+b.dataset.len;cstart()}
  else if(k==='go')crun();else if(k==='stop'||k==='again')cstart();
  else if(k==='+'||k==='-'){const o=$('cv');o.value=sg((o._n=(o._n||0)+(k==='+'?1:-1)));SFX.pop()}
  else if(k==='ok'){const ok=($('cv')._n||0)===sum;S.cs=ok?(S.cs||0)+1:0;S.csTop=Math.max(S.csTop||0,S.cs);BJ.save();ok?SFX.win():SFX.lose();
    $('cbody').innerHTML=`<p style="font:400 28px/1.2 'Yeseva One',Georgia,serif">${ok?'Exact!':'Raté, c\'était '+sg(sum)}</p><p>Série en cours: <b>${S.cs}</b>, record: <b>${S.csTop}</b></p><div class="g"><button data-x>Fermer</button><button class="x" data-c="again">Recommencer</button></div>`;if(ok)BJ.event('count')}});

/* mise à jour: la page des versions doit être publique pour que cet avis fonctionne */
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false};
const URL_='https://github.com/Saroxh/blackjack/releases/latest';
BJ.outdated=v=>{if(!/^\d+\.\d+\.\d+$/.test(v)||!newer(v,VERSION)||BJ.told===v)return;BJ.told=v;$('ver').innerHTML=`Version ${VERSION}. <a href="${URL_}" target="_blank" rel="noopener" style="color:#a3182f;font-weight:700">Télécharger la ${v}</a>`;BJ.toast(`La version ${v} est disponible. Le lien est dans le menu.`)};
BJ.boot=()=>{$('ver').textContent='Version '+VERSION;day();if(window.BJ_SOLO)return;
  fetch('https://api.github.com/repos/Saroxh/blackjack/releases/latest').then(r=>r.ok?r.json():null).then(j=>j&&BJ.outdated(String(j.tag_name).replace(/^v/,''))).catch(()=>{})};
}
