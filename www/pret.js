// Plus de jetons en solo: une main de la rédemption, ou un prêt remboursé sur les gains. Jetons fictifs, aucun achat.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n);
const TRY=[500,250,100],LOANS=[[1000,1],[5000,5],[25000,12]],FEE=1.1,YUREI=9; // l'enjeu baisse à chaque échec et remonte après une victoire
const face=d=>ART.dealer('pr'+d,d).replace('viewBox="0 0 260 200"','viewBox="70 -2 120 136"').replace('class="dealer"','class="dealer" style="overflow:hidden;aspect-ratio:auto"');
const broke=()=>S().mode==='solo'&&S().bank<5&&S().ph==='bet';
function draw(){const s=S(),b=broke(),n=BJ.lvl();$('br-t').textContent=T(b?'Plus de jetons':'Ton prêt');
  $('br-b').innerHTML=(b?`<section class="card"><div class="who"><div class="pv">${face(YUREI)}</div><div><h3>${T('Main de la rédemption')}</h3><p>${T('Une seule main contre Yūrei, sans rien risquer. Gagne et repars avec {0} jetons.',fmt(TRY[s.redeem.i]*2))}</p></div></div>${s.redeem.i<2?`<p><small>${T('Si tu perds, tu peux réessayer, mais la récompense baisse.')}</small></p>`:''}<button class="x full" data-w="redeem">${T(s.slots.redemption?'Continuer la main':'Jouer la main')}</button></section>`:'')+
    `<section class="card"><div class="who"><div class="pv">${face(8)}</div><div><h3>${T('Le prêt de Bakeneko')}</h3><p>${s.debt>0?T('Il te reste {0} jetons à rembourser. Bakeneko prend le quart de chaque gain en solo.',fmt(s.debt)):T('Des jetons tout de suite. Tu rends 10 % de plus: Bakeneko prend le quart de chaque gain en solo.')}</p></div></div>${
      s.debt>0?(b?`<p><small>${T('Rembourse d\'abord ce prêt pour en prendre un autre.')}</small></p>`:`<button class="x full" data-w="pay"${s.bank>=s.debt?'':' disabled'}>${T('Tout rembourser')}</button>`):
      `<div class="loans">${LOANS.map(([v,l])=>`<button data-loan="${v}"${n<l?' disabled':''}><b>${fmt(v)}</b><small>${T(n<l?'Niveau '+l:'à rendre: '+fmt(v*FEE))}</small></button>`).join('')}</div>`}</section>`+
    (b?`<button class="full" data-w="free">${T('Voir les jetons gratuits')}</button>`:'')}
BJ.broke=()=>{draw();$('pret').showModal()};
const redeem=()=>{const s=S();if(s.slots.redemption)BJ.toMode('redemption');else{const v=s.redeem.v=TRY[s.redeem.i];BJ.toMode('redemption',{bank:v,bet:v,last:v,shoe:[],stop:1,tbl:0,dealer:YUREI,table:7});setTimeout(()=>S().mode==='redemption'&&BJ.solo.line('defi'),700)}BJ.enter()};
$('pret').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.disabled)return;const s=S(),k=t.dataset.w,v=+t.dataset.loan;
  if(k==='redeem'&&broke()){$('pret').close();redeem()}
  else if(k==='free'){$('pret').close();BJ.free()}
  else if(k==='pay'&&s.debt>0&&s.bank>=s.debt){s.bank-=s.debt;s.debt=0;if(s.ph==='bet'){s.bet=0;s.side=null}$('pret').close();free_();BJ.render()}
  else if(v&&broke()&&!s.debt&&BJ.lvl()>=LOANS.find(x=>x[0]===v)?.[1]){s.bank+=v;s.debt=Math.round(v*FEE);s.bet=25;s.tbl=0;s.shoe=[];s.msg='Place ta mise';$('pret').close();SFX.win();BJ.render();BJ.toast(T('Prêt accordé: +{0}',fmt(v)),true)}});
const free_=()=>{BJ.count('debt');BJ.tell(T('Prêt remboursé. Tu ne dois plus rien.'));BJ.check()};
// Appelé à la fin d'une manche solo gagnée: renvoie la part prise par le prêteur.
BJ.garnish=net=>{const s=S();if(s.mode!=='solo'||!(s.debt>0)||net<=0)return 0;const p=Math.min(s.debt,Math.ceil(net/4));s.debt-=p;s.bank-=p;if(!s.debt)setTimeout(free_,900);return p};
const mr=BJ.modeRound;BJ.modeRound=net=>{mr(net);const s=S();if(s.mode==='redemption'&&net)setTimeout(()=>s.mode==='redemption'&&BJ.solo.line(net>0?'battu':'gagne'),1900)};
const me=BJ.modeEnd;BJ.modeEnd=()=>{const s=S();if(s.mode!=='redemption')return me();const g=s.bank;BJ.toMode('solo');delete s.slots.redemption;
  if(g>0){s.bank+=g;s.redeem.i=0;s.bet=25;s.tbl=0;s.shoe=[];s.msg='Place ta mise';BJ.count('phenix')}else s.redeem.i=Math.min(2,s.redeem.i+1);BJ.render();
  $('du-t').textContent=T(g>0?'Tu es de retour!':'Pas cette fois');
  $('du-b').innerHTML=`<div class="res"><div class="pv">${face(YUREI)}</div><p>${g>0?T('Yūrei te laisse repartir avec {0} jetons.',fmt(g)):T('Yūrei t\'attend pour une autre main. Récompense: {0} jetons.',fmt(TRY[s.redeem.i]*2))}</p></div>${g>0?`<button class="x full" data-w="back">${T('Retour à la table')}</button>`:`<button class="x full" data-w="retry">${T('Réessayer')}</button>${s.debt?'':`<button class="full" data-w="loan">${T('Voir le prêt')}</button>`}`}`;$('duel').showModal();BJ.check()};
$('duel').addEventListener('click',e=>{const k=e.target.closest('[data-w]')?.dataset.w;if(!k)return;$('duel').close();if(k==='retry')redeem();else if(k==='loan')BJ.broke();else BJ.enter()},true);
const hud=BJ.hud;BJ.hud=()=>{hud();const s=S(),h=$('hud');if(s.mode==='redemption')h.innerHTML=`<span>${T('Rédemption')}</span>`;else if(s.mode==='solo'&&s.debt>0){h.hidden=false;h.innerHTML=`<span>${T('Prêt')} <b>${fmt(s.debt)}</b></span>`}};
$('hud').addEventListener('click',e=>{const s=S();if(s.mode==='solo'){e.stopImmediatePropagation();if(s.debt>0&&s.ph==='bet')BJ.broke();else if(s.debt>0)BJ.toast('Bakeneko prend le quart de chaque gain.',true)}else if(s.mode==='redemption'){e.stopImmediatePropagation();BJ.toast('Gagne cette main pour repartir.',true)}},true);
}
