// Progression: niveaux, succès, skins exclusifs, historique des jetons et meilleures manches.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,C=k=>S().cnt[k]||0,fmt=n=>BJ.fmt(n);
// [id, nom, description, but, valeur, étoiles]
const ACH=[
  ['first','Première donne','Joue une manche',1,()=>C('rounds'),1],['r100','Habitué','Joue 100 manches',100,()=>C('rounds'),2],['r1000','Pilier de la salle','Joue 1 000 manches',1000,()=>C('rounds'),5],
  ['w50','Belle main','Gagne 50 manches',50,()=>C('wins'),2],['w500','Terreur du casino','Gagne 500 manches',500,()=>C('wins'),5],
  ['bj1','Vingt et un!','Fais un blackjack',1,()=>C('bj'),1],['bj21','Porte-bonheur','Fais 21 blackjacks',21,()=>C('bj'),3],['bj100','Chasseur de fantômes','Fais 100 blackjacks',100,()=>C('bj'),5],
  ['streak5','En feu','Gagne 5 manches de suite',5,()=>C('streakTop'),2],['streak10','Possédé','Gagne 10 manches de suite',10,()=>C('streakTop'),5],
  ['split4','Main à quatre','Joue quatre mains dans une manche',1,()=>C('split4'),2],['dbl25','Quitte ou double','Gagne 25 mains doublées',25,()=>C('dbl'),3],
  ['five','Équilibriste','Fais 21 avec cinq cartes ou plus',1,()=>C('five'),2],['risk','Tapis!','Gagne en misant tous tes jetons',1,()=>C('risk'),2],
  ['big1k','Gros coup','Gagne 1 000 jetons en une manche',1000,()=>C('bigTop'),2],['big10k','Coup du siècle','Gagne 10 000 jetons en une manche',10000,()=>C('bigTop'),4],
  ['b10k','À l\'aise','Possède 10 000 jetons',10000,()=>C('bankTop'),2],['b100k','Fortune','Possède 100 000 jetons',100000,()=>C('bankTop'),4],['b1m','Millionnaire','Possède 1 000 000 de jetons',1e6,()=>C('bankTop'),5],
  ['coach100','Bon élève','Fais 100 bons coups avec l\'entraîneur',100,()=>S().st.cok||0,3],['count5','Compteur','Réussis 5 exercices de comptage de suite',5,()=>S().csTop||0,3],
  ['perfect','Âmes sœurs','Touche une paire parfaite',1,()=>C('perfect'),2],['trio','Œil de poker','Gagne une mise 21+3',1,()=>C('trio'),1],
  ['c3','Premiers masques','Bats 3 croupiers en carrière',3,()=>C('stage'),2],['c5','La moitié du chemin','Bats 5 croupiers en carrière',5,()=>C('stage'),3],['c10','Maître des yōkai','Bats les 10 croupiers',10,()=>C('stage'),8],
  ['daily1','Rendez-vous','Termine un défi du jour',1,()=>C('daily'),1],['daily7','Une semaine de rave','Termine 7 défis du jour',7,()=>C('daily'),4],['daily2k','Journée parfaite','Finis un défi du jour avec 2 000 jetons',2000,()=>C('dailyTop'),3],
  ['pow25','Sorcier','Utilise 25 pouvoirs',25,()=>C('powers'),2],['pow5k','Nuit blanche','Atteins 5 000 jetons dans la Nuit des pouvoirs',5000,()=>C('powTop'),3],
  ['on10','Entre amis','Joue 10 manches en ligne',10,()=>C('online'),2],['tour','Champion','Gagne un tournoi en ligne',1,()=>C('tour'),3],['duo','Face à face','Gagne un duel en ligne',1,()=>C('duo'),3],
  ['phenix','Phénix','Gagne une main de la rédemption',1,()=>C('phenix'),2],['debt','Parole tenue','Rembourse un prêt',1,()=>C('debt'),2],
  ['jackpot','Jackpot!','Touche le jackpot du solo',1,()=>C('jackpot'),8],
  ['boss1','Briseur de vent','Bats le Tengu',1,()=>C('boss'),5],['boss2','Os brisés','Bats Gashadokuro',2,()=>C('boss'),6],['boss3','Mer calme','Bats Umibōzu',3,()=>C('boss'),8],
  ['skins','Collectionneur','Possède 25 skins',25,()=>S().own.length,3]];
BJ.ACH=ACH;const need=n=>75*n*(n-1); // expérience totale pour atteindre le niveau n
const level=()=>{let n=1;while(S().xp>=need(n+1))n++;return n};BJ.lvl=level;
const RANK=[[1,'Novice'],[3,'Joueur du soir'],[6,'Habitué des ruelles'],[10,'Main sûre'],[15,'Dompteur de renards'],[20,'Esprit de la table'],[30,'Légende yōkai']],rank=n=>[...RANK].reverse().find(r=>n>=r[0])[1];
let queue=[],busy=false;const next=()=>{const m=queue.shift();if(!m){busy=false;return}busy=true;BJ.toast(m,true);SFX.win();setTimeout(next,3300)};
const tell=m=>{queue.push(m);if(!busy)setTimeout(next,busy=true&&1200)};BJ.tell=tell;
const xp=n=>{const a=level();S().xp+=n;const b=level();if(b>a){const g=b*100;S().mode==='solo'?S().bank+=g:S().slots.solo&&(S().slots.solo.bank+=g);setTimeout(()=>{if(S().ph==='done'||S().ph==='bet')BJ.bankText()},2200);tell(`${T('Niveau '+b)}! ${T(rank(b))}. +${T(fmt(g)+' jetons')}`)}};BJ.xp=xp;
const EXCL=()=>[['d',ART.DEALERS.map(d=>[d.n,d.p])],['b',BJ.BACKS],['f',BJ.FELTS],['j',BJ.CHIPS]].flatMap(([k,L])=>L.map((x,i)=>[k+i,x[0],x[1]?.a])).filter(x=>x[2]);
const check=()=>{for(const[id,n,,goal,v,st]of ACH)if(!S().ach.includes(id)&&v()>=goal){S().ach.push(id);S().stars+=st;const sk=EXCL().find(x=>x[2]===id);if(sk&&!S().own.includes(sk[0]))S().own.push(sk[0]);tell(`${T('Succès')}: ${T(n)}${/[!?]$/.test(T(n))?'':'.'} +${BJ.pl(st,'étoile')}${sk?`, ${T('skin')}: ${T(sk[1])}`:''}`);xp(100)}BJ.save()};BJ.check=check;
BJ.count=(k,n=1)=>{if(!n)return;S().cnt[k]=C(k)+n};BJ.top=(k,v)=>{if(v>C(k))S().cnt[k]=v};
const old=BJ.round;BJ.round=o=>{old(o);const{hands,d,net,online,mode,risk,own}=o,s=S(),c=BJ.count,win=hands.filter(h=>h.res==='win');
  c('rounds');if(net>0)c('wins');c('bj',hands.filter(natural).length);c('dbl',win.filter(h=>h.dbl).length);if(hands.length>3)c('split4');if(hands.some(h=>h.c.length>4&&total(h.c).t===21))c('five');if(online)c('online');
  if(net>0){c('cur');BJ.top('streakTop',C('cur'));if(!online||own)BJ.top('bigTop',net);if(risk&&mode!=='daily'&&mode!=='redemption')c('risk')}else if(net<0)s.cnt.cur=0;
  if(mode==='solo'||own){BJ.top('bankTop',s.bank-(s.debt||0));s.hist.push(s.bank);if(s.hist.length>240)s.hist=s.hist.filter((_,i)=>i%2);}
  if(net>0&&mode!=='redemption'&&(!online||own)){s.best.push({n:net,b:hands.reduce((a,h)=>a+h.bet,0),t:Date.now(),p:hands.map(h=>total(h.c).t).slice(0,4),d:total(d).t,m:online?'online':mode});s.best.sort((a,b)=>b.n-a.n);s.best.length=Math.min(8,s.best.length)}
  xp(10+(net>0?5:0)+(hands.some(natural)?15:0));check()};
/* écran Profil */
let tab='r';const pc=(a,b)=>Math.max(0,Math.min(100,a/b*100));
function chart(){const L=[...S().hist];if(L.length<2)return`<p>${T('Joue quelques manches en solo pour voir ta courbe.')}</p>`;const W=320,H=150,a=Math.min(...L),b=Math.max(...L),k=b-a||1,X=i=>i/(L.length-1)*W,Y=v=>H-8-(v-a)/k*(H-22),p=L.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  return`<div class="card"><h3>${T('Tes jetons')}</h3><svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Courbe de tes jetons')}"><path d="${p}L${W} ${H}L0 ${H}z" fill="var(--acc)" opacity=".18"/><path d="${p}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(L.length-1)-3}" cy="${Y(L.at(-1))}" r="5" fill="var(--hot)"/></svg><div class="ax"><span>${T('Au plus bas')}<b>${fmt(a)}</b></span><span>${T('Au plus haut')}<b>${fmt(b)}</b></span><span>${T('Maintenant')}<b>${fmt(L.at(-1))}</b></span></div></div>`}
function draw(){const s=S(),n=level(),a=need(n),b=need(n+1);$('p-lvl').innerHTML=`<div class="lv"><b>${n}</b><div><span>${T(rank(n))}</span><div class="xb"><i style="width:${pc(s.xp-a,b-a)}%"></i></div><small>${T(`${fmt(s.xp-a)} sur ${fmt(b-a)} points`)}</small></div></div>`;
  $('p-tabs').innerHTML=[['r','Résumé'],['a','Mes succès'],['h','Historique']].map(([k,t])=>`<button data-pt="${k}" aria-pressed="${k===tab}">${T(t)}</button>`).join('');const t=s.st;
  if(tab==='r')$('p-body').innerHTML=`<dl id="dl">${[['Manches jouées',t.n],['Gagnées',t.n?`${t.w} (${Math.round(t.w/t.n*100)}${LANG==='en'?'':' '}%)`:0],['Perdues',t.l],['Égalités',t.p],['Blackjacks',t.bj],['Record de jetons',fmt(t.top)],['Plus longue série',C('streakTop')],['Bons coups (entraîneur)',t.cn?T(`${Math.round((t.cok||0)/t.cn*100)} % sur ${t.cn}`):'—'],['Croupiers battus',T(`${C('stage')} sur 10`)]].map(([x,y])=>`<div><dt>${T(x)}</dt><dd>${y}</dd></div>`).join('')}</dl><button id="reset">${T('Tout remettre à zéro')}</button>`;
  else if(tab==='a'){const E=EXCL();$('p-body').innerHTML=`<p class="cnt">${T(`${s.ach.length} sur ${ACH.length} succès`)}</p>`+[...ACH].sort((x,y)=>s.ach.includes(y[0])-s.ach.includes(x[0])).map(([id,nm,de,g,v,st])=>{const ok=s.ach.includes(id),x=Math.min(g,v()),sk=E.find(e=>e[2]===id);return`<div class="goal ${ok?'ok':''}"><span><strong>${T(nm)}</strong><br>${T(de)}${sk?`<br><em>${T('Skin exclusif')}: ${T(sk[1])}</em>`:''}</span><b aria-label="${BJ.pl(st,'étoile')}">${ok?ic('check'):`+${st}${ic('star')}`}</b>${ok?'':`<i style="--w:${pc(x,g)}%"></i><small>${T(`${fmt(x)} sur ${fmt(g)}`)}</small>`}</div>`}).join('')}
  else $('p-body').innerHTML=chart()+(BJ.canReplay?.(1)?`<button class="x full" id="p-rev" style="text-align:center">${T('Revoir mon dernier grand coup')}</button>`:'')+`<h3>${T('Meilleures manches')}</h3>`+(s.best.length?`<ol class="best">${s.best.map(b=>`<li><b>+${fmt(b.n)}</b><span>${`${b.p.join(' / ')} ${T('contre')} ${b.d}`}<small>${T('Mise '+fmt(b.b))} · ${new Date(b.t).toLocaleDateString(LANG==='en'?'en-CA':'fr-CA',{day:'numeric',month:'short'})}${b.m==='solo'?'':' · '+T({online:'En ligne',career:'Carrière',daily:'Défi du jour',power:'Nuit des pouvoirs',boss:'Boss'}[b.m]||'')}</small></span></li>`).join('')}</ol>`:`<p>${T('Tes plus gros gains apparaîtront ici.')}</p>`)}
$('statsBtn').onclick=()=>{check();draw();$('stats').showModal()};
$('stats').addEventListener('click',e=>{const t=e.target.closest('button');if(t?.dataset.pt){tab=t.dataset.pt;return draw()}if(t?.id==='p-rev'){$('stats').close();return BJ.replay(1)}if(t?.id==='reset'){if(!t.classList.contains('sure')){t.className='sure';t.textContent=T('Touche encore pour tout effacer');return}$('stats').close();BJ.reset()}});
const hi=BJ.homeInfo;BJ.homeInfo=()=>{hi();$('b-lvl').textContent=level();const c=S().career;$('h-adv').textContent=T(c.done?'10 duels gagnés':`Duel ${c.i+1} sur 10`)};
}
