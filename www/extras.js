// Menu, défis du jour, boutique, exercice de comptage et avis de mise à jour. window.BJ relie les modules.
'use strict';
window.BJ={online:typeof RTCPeerConnection==='function'};
{
const $=i=>document.getElementById(i),today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const pl=(n,w)=>T(`${n} ${w}${(LANG==='en'?n!==1:n>1)?'s':''}`);BJ.pl=pl;
/* id: [but, étoiles, texte] */
const GOALS={play:[15,1,'Joue 15 manches'],win:[5,1,'Gagne 5 manches'],bust:[3,1,'Vois le croupier dépasser 3 fois'],coach:[10,1,'Fais 10 bons coups avec l\'entraîneur'],count:[1,1,'Réussis un exercice de comptage'],
  bj:[1,2,'Fais un blackjack'],dbl:[2,2,'Gagne 2 mains doublées'],split:[1,2,'Gagne une manche après avoir séparé'],streak:[3,2,'Gagne 3 manches de suite'],big:[1,2,'Gagne 250 jetons ou plus en une manche'],online:[3,2,'Joue 3 manches en ligne']};
function day(){
  const S=BJ.S,t=today();
  if(!S.day||S.day.d!==t){let x=parseInt(sha256(t).slice(0,8),16);const all=Object.keys(GOALS).filter(k=>k!=='online'||BJ.online),c=[]; // toujours un défi facile en premier
    while(c.length<3){const pool=all.filter(k=>!c.some(y=>y.k===k)&&(c.length||GOALS[k][1]===1));c.push({k:pool[x%pool.length],n:0});x=Math.floor(x/7)+13}S.day={d:t,c};BJ.save()}
  return S.day}
let toastT;
BJ.toast=(m,raw)=>{const t=$('toast');t.textContent=raw?m:T(m);try{t.hidePopover();}catch(e){}try{t.showPopover()}catch(e){}clearTimeout(toastT);toastT=setTimeout(()=>{try{t.hidePopover()}catch(e){}},3500)};
BJ.event=(k,n=1)=>{const c=day().c.find(c=>c.k===k),g=GOALS[k];if(!c||c.n>=g[0])return;
  c.n=Math.min(g[0],Math.max(0,c.n+n));if(c.n>=g[0]){BJ.S.stars+=g[1];BJ.toast(`${T('Défi réussi')}: ${T(g[2])}. +${pl(g[1],'étoile')}`,true)}BJ.save()};
BJ.round=({hands,d,net,online})=>{const w=hands.filter(h=>h.res==='win');
  BJ.event('play');if(net>0)BJ.event('win');if(total(d).t>21)BJ.event('bust');if(hands.some(natural))BJ.event('bj');
  const x=w.filter(h=>h.dbl).length;if(x)BJ.event('dbl',x);if(net>0&&hands.length>1)BJ.event('split');if(net>=250)BJ.event('big');if(online)BJ.event('online');
  if(net>0)BJ.event('streak');else if(net<0)BJ.event('streak',-9)};

/* accueil et réglages */
const H=Croupier($('h-scene'),'c0');BJ.homeDealer=H;
const sets=()=>{document.querySelectorAll('[data-set]').forEach(b=>{const on=!!BJ.S[b.dataset.set];b.setAttribute('aria-pressed',on)});cyc()};
BJ.homeInfo=()=>{const S=BJ.S,d=day();$('h-bank').textContent=T(['play','ins','dealer'].includes(S.ph)?'Main en cours':RULES[S.tbl].n);$('h-wallet').innerHTML=ic('chip')+BJ.fmt(S.bank)+ic('star')+S.stars;
  $('b-goals').textContent=d.c.filter(c=>c.n>=GOALS[c.k][0]).length+'/'+d.c.length;{const n=BJ.freeReady();$('b-free').textContent=n||'';$('freeBtn').classList.toggle('ready',!!n)}document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===LANG))};
let fan=0;
BJ.home=()=>{SFX.preload();SFX.ambience(false);MUSIC.stop();MUSIC.reset();$('home').hidden=false;$('net').hidden=true;BJ.homeInfo();H.mood('joy',2600);H.say('Bienvenue!');setTimeout(H.wink,1500);H.look(0,.4);
  if(BJ.S.hello){delete BJ.S.hello;BJ.save();setTimeout(()=>BJ.toast('Nouveau style: la rave de yōkai! Le casino est dans les réglages.'),900)}
  const p=[[0,24],[13,49],[39,11],[26,50]][fan++%4];$('h-cards').innerHTML=`<div class="row">${BJ.cardSvg(p[0],'new',350)}${BJ.cardSvg(p[1],'new',850)}</div>`;if(!window.V3?.live('home'))H.launch([$('h-cards')])};
const leave=()=>{H.stop();$('home').hidden=true};BJ.leaveHome=leave;
const sit=()=>{leave();BJ.render();BJ.enter()};
$('h-solo').onclick=()=>['play','ins','dealer'].includes(BJ.S.ph)?Anim.doors(sit):BJ.tables();
BJ.tables=()=>{const S=BJ.S;$('t-bank').innerHTML=ic('chip')+BJ.fmt(S.bank);
  $('t-list').innerHTML=RULES.map((R,i)=>`<button data-sit="${i}" aria-pressed="${S.tbl===i}"${S.bank<R.min&&!(i===0)?' disabled':''}><b>${T(R.n)}</b><b>${T(`${BJ.fmt(R.min)} à ${BJ.fmt(R.max)}`)}</b><small>${[T(R.decks+' paquets'),T(R.h17?'Le croupier tire sur 17 souple':'Le croupier reste sur 17'),R.enhc?T('Sans carte cachée, double sur 9 à 11'):'',T('Avantage de la maison: '+BJ.fmt(R.edge)+' %')].filter(Boolean).join(' · ')}</small></button>`).join('');$('tables').showModal()};
$('tables').addEventListener('click',e=>{const b=e.target.closest('[data-sit]');if(!b||b.disabled)return;$('tables').close();Anim.doors(()=>{BJ.sit(+b.dataset.sit);sit()})});
$('menuBtn').onclick=()=>Anim.doors(BJ.home);
$('lg').onclick=e=>{const l=e.target.dataset.lang;if(!l||l===LANG)return;I18N.set(l);sets();BJ.render();BJ.homeInfo()};$('h-wallet').onclick=()=>BJ.free();
$('setBtn').onclick=()=>{sets();$('settings').showModal()};
$('settings').addEventListener('click',e=>{const k=e.target.dataset?.set;if(!k)return;BJ.S[k]=!BJ.S[k];BJ.save();sets();if(k==='vib')SFX.buzz(true);if(k==='persp')BJ.dress();if(k==='voice')SFX.speak('Bienvenue!')});
$('count').addEventListener('close',BJ.homeInfo);
// Réglages à plusieurs choix
const CYC={theme:[['yokai','Rave de yōkai'],['casino','Casino']],mus:[[0,'Aucune'],[.2,'Faible'],[.4,'Moyenne'],[.8,'Forte']],fx:[['auto','Auto'],['full','Complètes'],['lite','Allégées']],fast:[[false,'Normale'],[true,'Rapide']],view:[['3d','3D'],['2d','2D']],cam:[[true,'Mobile'],[false,'Fixe']],src:[['jeu','Le jeu'],['fichiers','Mes fichiers'],['spotify','Spotify']],efx:[['calme','Calmes'],['normal','Normaux'],['rave','Rave']],peek:[[false,'Ouvertes'],[true,'À découvrir']],gq:[['auto','Auto'],['basse','Basse'],['moyenne','Moyenne'],['haute','Haute'],['ultra','Ultra']],fps:[[30,'30'],[60,'60'],[120,'120'],[0,'Écran']]};
const VOL=[[0,'Aucun'],[.3,'Faible'],[.6,'Moyen'],[1,'Fort']];CYC.vol=VOL;
const cyc=()=>{const S=BJ.S;document.querySelectorAll('[data-seg]').forEach(d=>{const k=d.dataset.seg,L=CYC[k],on=L.findIndex(x=>x[0]===S[k]);d.innerHTML=L.map(([,t],i)=>`<button data-cyc="${k}" data-v="${i}" aria-pressed="${i===Math.max(0,on)}">${T(t)}</button>`).join('')});const td=window.V3?.on();$('o-view').hidden=!window.V3;BJ.spot?.();BJ.files?.();$('efx-t').textContent=T({calme:'Pas de pluie de jetons, ni secousse, ni lumière qui suit la musique.',normal:'De l\'ambiance, sans rien de brusque.',rave:'Tout à fond: plus de jetons, de lasers et de lumière.'}[S.efx]);$('o-cam').hidden=!td;for(const i of['o-gq','o-fps','o-pf','o-peek'])$(i).hidden=!td;{const b=$('o-gq').parentNode;b.hidden=b.previousElementSibling.hidden=!td}document.querySelector('[data-set=showFps]').hidden=!td;document.querySelector('[data-set=persp]').hidden=!!td};
$('settings').addEventListener('click',e=>{const k=e.target.dataset?.cyc;if(!k)return;const v=CYC[k][+e.target.dataset.v][0];if(k==='theme'){BJ.setTheme(v);if(v==='casino')MUSIC.stop()}else BJ.S[k]=v;BJ.save();if(k==='vol'){SFX.card();SFX.chip(.35)}if(k==='mus'){v?(MUSIC.start(),MUSIC.setVol()):MUSIC.stop()}if(k==='src'){v==='spotify'?MUSIC.stop():MUSIC.playing?MUSIC.swap():MUSIC.start();BJ.mix()}if(k==='fx'||k==='gq'){autoLite=false;BJ.setLite()}if(k==='efx'){BJ.efxOn();window.V3?.efx();if(v!=='calme')Stage.party(document.querySelector('body>main'))}if(k==='view')window.V3?.dress();if(k==='peek'&&v)BJ.toast('Touche tes cartes pour les retourner, ou glisse vers le haut pour soulever le coin.',true);cyc()});
$('settings').addEventListener('close',()=>{if(!$('home').hidden){MUSIC.stop();BJ.home()}});
/* rythme, mode allégé automatique, lever du jour */
/* force des effets: jetons qui pleuvent, secousse, rythme, noirceur avant un blackjack (1: rien), flammes, halo */
const EFX={calme:{party:0,shake:0,beat:0,dim:.82,flame:.35,glow:.55},normal:{party:.55,shake:.45,beat:.55,dim:.5,flame:.75,glow:1},rave:{party:1.3,shake:1,beat:1.15,dim:.28,flame:1,glow:1.35}};
BJ.fxv=()=>EFX[BJ.S?.efx]||EFX.normal;BJ.efxOn=()=>{document.body.dataset.efx=BJ.S.efx};
let autoLite=false,slow=0;BJ.pace=()=>BJ.S?.fast?.5:1;BJ.lite=false;
BJ.setLite=()=>{BJ.efxOn();BJ.lite=BJ.S.fx==='lite'||BJ.S.fx==='auto'&&autoLite;document.body.classList.toggle('lite',BJ.lite)};
BJ.quality=()=>BJ.S.gq&&BJ.S.gq!=='auto'?BJ.S.gq:BJ.lite?'basse':'haute';
BJ.watch=()=>{if(BJ.S.fx!=='auto'||autoLite)return;const L=[];let p=0;const f=t=>{if(p)L.push(t-p);p=t;if(L.length<90&&!document.hidden)return requestAnimationFrame(f);if(L.length<90)return;L.sort((a,b)=>a-b);if(L[60]>30){if(++slow>=2){autoLite=true;BJ.setLite();BJ.toast('Animations allégées pour garder le jeu fluide.')}}else slow=0};requestAnimationFrame(f)};
BJ.dawn=()=>document.documentElement.style.setProperty('--dawn',Math.min(1,(BJ.S.night||0)/40).toFixed(2));
BJ.level=()=>{const k=MUSIC.level;document.querySelectorAll('#lvl i').forEach((x,i)=>x.classList.toggle('on',i<=Math.min(4,k)));$('lvl').classList.toggle('max',k>=4);$('lvl').hidden=!MUSIC.vol();Anim.hype(Math.min(5,k))};
MUSIC.beat=()=>{const q=BJ.fxv().beat;if(!q)return;Anim.jump();if(BJ.lite||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const r=document.querySelector($('net').hidden?'#scene':'#n-scene');r.querySelectorAll('.disc,.cone').forEach(e=>e.animate([{transform:`scale(${1+.045*q})`},{transform:'none'}],{duration:420,easing:'ease-out'}));r.querySelectorAll('.eq').forEach(e=>e.animate([{transform:'scaleY(1.25)'},{transform:`scaleY(${.55+Math.random()*.4})`}],{duration:480,easing:'ease-out',fill:'forwards'}))};
$('rulesBtn').onclick=()=>{$('rules').showModal()};

/* défis et boutique */
function goals(){
  $('stars').textContent=T('Les défis changent chaque jour.');$('g-bank').innerHTML=ic('star')+BJ.S.stars;
  $('goalList').innerHTML=day().c.map(c=>{const[n,s,t]=GOALS[c.k],ok=c.n>=n;return`<div class="goal ${ok?'ok':''}"><span>${T(t)}</span><b aria-label="${pl(s,'étoile')}">+${s}${ic('star')}</b><i style="--w:${c.n/n*100}%"></i><small>${T(ok?'Réussi':`${c.n} sur ${n}`)}</small></div>`}).join('')}
$('goalsBtn').onclick=()=>{goals();$('goals').showModal()};
/* boutique: lettre d'identifiant, clé dans S, titre, monnaie, [nom, prix], aperçu */
const obj=L=>L.map(x=>[x.n,x.p]);let tab='c',arm='';
const SHOP={c:['card','Cartes',0,()=>obj(ART.CARDS),i=>`<div class="pv two">${[11,37].map(n=>`<svg viewBox="0 0 100 140">${ART.card(n,i)}</svg>`).join('')}</div>`],
  d:['dealer','Croupiers',0,()=>obj(ART.DEALERS),i=>`<div class="pv" style="background:var(--room)">${ART.dealer('sd'+i,i).replace('viewBox="0 0 260 200"','viewBox="70 -2 120 136"').replace('class="dealer"','class="dealer" style="overflow:hidden;aspect-ratio:auto"')}</div>`],
  t:['table','Tables',0,()=>BJ.TABLES,i=>{const t=BJ.TABLES[i];return`<div class="pv" style="background:linear-gradient(#0000 60%,${t[2]} 60% 66%,${t[3]} 66% 76%,var(--felt) 76%),${t[4]}"></div>`}],
  j:['chips','Jetons',0,()=>BJ.CHIPS,i=>`<div class="pv" style="--t:${BJ.CHIPS[i][3]}"><div class="chip" data-k="${i}" style="--c:${BJ.CHIPS[i][2][1]}">25</div></div>`],
  b:['back','Dos',1,()=>BJ.BACKS,i=>`<div class="pv">${BJ.backN(i,'',0)}</div>`],
  f:['felt','Tapis',1,()=>BJ.FELTS,i=>{const x=BJ.FELTS[i];return`<div class="pv"><em style="background:radial-gradient(circle at 50% 25%,${x[2]},${x[3]} 45%,${x[4]})"></em></div>`}]};
function shop(){
  const S=BJ.S,[key,,star,list,pic]=SHOP[tab];$('s-bank').innerHTML=ic('chip')+BJ.fmt(S.bank)+ic('star')+S.stars;
  $('s-tabs').innerHTML=Object.entries(SHOP).map(([k,v])=>`<button data-tab="${k}" class="${k===tab?'x':''}">${ic({c:'cards',d:'user',t:'room',j:'chip',b:'deck',f:'cloth'}[k])}${T(v[1])}</button>`).join('');
  const L=list(),yk=S.theme==='yokai'?{c:8,d:6,t:5,j:5,b:5,f:5}[tab]:0,ord=[...L.keys()];$('s-list').innerHTML=[...ord.slice(yk),...ord.slice(0,yk)].map(i=>{const x=L[i];const own=S.own.includes(tab+i),id=tab+i,lk=!own&&x[1]?.a;return`<button data-buy="${id}" class="${own?'own':arm===id?'arm':lk||S[star?'stars':'bank']<x[1]?'far':''}" aria-pressed="${S[key]===i}">${pic(i)}<span>${T(x[0])}</span><small${own?'':` aria-label="${lk?T('Se débloque avec un succès'):star?pl(x[1],'étoile'):T(BJ.fmt(x[1])+' jetons')}"`}>${S[key]===i?ic('check')+T('Choisi'):own?T('Choisir'):lk?ic('trophy')+T(BJ.ACH.find(a=>a[0]===lk)[1]):arm===id?T('Touche pour acheter'):ic(star?'star':'chip')+BJ.fmt(x[1])}</small></button>`}).join('')}
$('shopBtn').onclick=()=>{arm='';$('shopMsg').textContent='';shop();$('shop').showModal()};$('shop').addEventListener('close',()=>BJ.homeInfo());
$('shop').addEventListener('click',e=>{const tb=e.target.closest('[data-tab]');if(tb){tab=tb.dataset.tab;arm='';$('shopMsg').textContent='';return shop()}
  const b=e.target.closest('[data-buy]');if(!b)return;const S=BJ.S,id=b.dataset.buy,i=+id.slice(1),[key,,star,list]=SHOP[id[0]],it=list()[i],cur=star?'stars':'bank';$('shopMsg').textContent='';if(S.own.includes(id))arm='';
  if(!S.own.includes(id)){if(it[1]?.a){const a=BJ.ACH.find(a=>a[0]===it[1].a);$('shopMsg').textContent=`${T('Succès: {0}',T(a[1]))}. ${T(a[2])}`;return}if(S[cur]<it[1]){$('shopMsg').textContent=T('Il te manque {0} pour {1}.',star?pl(it[1]-S.stars,'étoile'):T(BJ.fmt(it[1]-S.bank)+' jetons'),T(it[0]));arm='';shop();return}
    if(arm!==id){arm=id;SFX.pop();return shop()} // premier toucher: on confirme avant de payer
    arm='';
    S[cur]-=it[1];S.own.push(id);SFX.win();$('shopMsg').textContent=T('{0} débloqué!',T(it[0]))}else SFX.flip();if(id[0]==='c'&&ART.shiny(i))Stage.askTilt();
  S[key]=i;BJ.dress();BJ.save();BJ.render();shop();if(id[0]==='d')SFX.speak('Bienvenue!')});

/* comptage */
let cT,cfg={n:20,ms:1100},sum=0;
const SPD=[['Lent',1700],['Moyen',1100],['Rapide',650]],LEN=[20,40,52];
const cstart=()=>{clearTimeout(cT);$('cbody').innerHTML=`<p>${T('De 2 à 6, ajoute 1. De 7 à 9, rien. Pour 10, figures et as, enlève 1. Garde le total en tête, puis donne-le à la fin.')}</p>
  <h3>${T('Vitesse')}</h3><div class="g">${SPD.map(([t,ms])=>`<button data-ms="${ms}" class="${cfg.ms===ms?'x':''}">${T(t)}</button>`).join('')}</div>
  <h3>${T('Cartes')}</h3><div class="g">${LEN.map(n=>`<button data-len="${n}" class="${cfg.n===n?'x':''}">${n}</button>`).join('')}</div>
  <p style="margin:14px 0 0">${T('Série en cours')}: <b>${BJ.S.cs||0}</b>, ${T('record')}: <b>${BJ.S.csTop||0}</b></p><button class="x full" data-c="go" style="text-align:center;margin-top:14px">${T('Commencer')}</button>`};
const crun=()=>{const deck=newShoe().slice(0,cfg.n);sum=deck.reduce((a,n)=>a+hilo(n),0);let i=0;
  $('cbody').innerHTML=`<div id="showcard">${T('Prêt?')}</div><p id="cn" style="margin-top:10px"></p><button class="full" data-c="stop" style="text-align:center">${T('Arrêter')}</button>`;
  const next=()=>{if(i>=deck.length)return cask();$('showcard').innerHTML=BJ.cardSvg(deck[i++],'flip',0);$('cn').textContent=T(`Carte ${i} sur ${deck.length}`);SFX.card();cT=setTimeout(next,cfg.ms)};cT=setTimeout(next,900)};
const cask=()=>{$('cbody').innerHTML=`<p>${T('Quel est ton total?')}</p><div class="step"><button data-c="-" aria-label="${T('Moins')}">−</button><output id="cv">0</output><button data-c="+" aria-label="${T('Plus')}">+</button></div><button class="x full" data-c="ok" style="text-align:center">${T('Vérifier')}</button>`};
const sg=n=>n>0?'+'+n:n<0?'−'+-n:'0';
$('countBtn').onclick=()=>{cstart();$('count').showModal()};
$('count').addEventListener('close',()=>clearTimeout(cT));
$('count').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const S=BJ.S,k=b.dataset.c;
  if(b.dataset.ms){cfg.ms=+b.dataset.ms;cstart()}else if(b.dataset.len){cfg.n=+b.dataset.len;cstart()}
  else if(k==='go')crun();else if(k==='stop'||k==='again')cstart();
  else if(k==='+'||k==='-'){const o=$('cv');o.value=sg((o._n=(o._n||0)+(k==='+'?1:-1)));SFX.pop()}
  else if(k==='ok'){const ok=($('cv')._n||0)===sum;S.cs=ok?(S.cs||0)+1:0;S.csTop=Math.max(S.csTop||0,S.cs);BJ.save();ok?SFX.win():SFX.lose();
    $('cbody').innerHTML=`<p style="font:400 28px/1.2 'Yeseva One',Georgia,serif">${ok?T('Exact!'):T('Raté, c\'était {0}',sg(sum))}</p><p>${T('Série en cours')}: <b>${S.cs}</b>, ${T('record')}: <b>${S.csTop}</b></p><button class="x full" data-c="again" style="text-align:center">${T('Recommencer')}</button>`;if(ok)BJ.event('count')}});

}
