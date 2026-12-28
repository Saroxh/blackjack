// Plus de jetons en solo: une main de la rédemption, ou un prêt remboursé sur les gains. Jetons fictifs, aucun achat.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n);
const TRY=[500,250,100],LOANS=[[1000,1],[5000,5],[25000,12]],FEE=1.1,YUREI=9; // l'enjeu baisse à chaque échec et remonte après une victoire
const face=d=>ART.dealer('pr'+d,d).replace('viewBox="0 0 260 200"','viewBox="70 -2 120 136"').replace('class="dealer"','class="dealer" style="overflow:hidden;aspect-ratio:auto"');
const broke=()=>S().mode==='solo'&&S().bank<5&&S().ph==='bet';
function draw(){const s=S(),b=broke(),n=BJ.lvl();$('br-t').textContent=T(b?'Plus de jetons':'Ton prêt');
  $('br-b').innerHTML=(b?`<section class="card"><div class="who"><div class="pv">${face(YUREI)}</div><div><h3>${T('Main de la rédemption')}</h3><p>${T('Une seule main contre Yūrei, sans rien risquer. Gagne et repars avec {0} jetons.',fmt(TRY[s.redeem.i]*2))}</p></div></div>${s.redeem.i<2?`<p><small>${T('Si tu perds, tu peux réessayer, mais la récompense baisse.')}</small></p>`:''}<button class="x full" data-w="redeem">${T(s.slots.redemption?'Continuer la main':'Jouer la main')}</button></section>`:'')+
    `<section class="card"><div class="who"><div class="pv">${face(8)}</div><div><h3>${T('Le prêt de Bakeneko')}</h3><p>${s.debt>0?T('Il te reste {0} jetons à rembourser. Bakeneko prend le quart de chaque gain.',fmt(s.debt)):T('Des jetons tout de suite. Tu rends 10 % de plus: Bakeneko prend le quart de chaque gain.')}</p></div></div>${
      s.debt>0?(b?`<p><small>${T('Rembourse d\'abord ce prêt pour en prendre un autre.')}</small></p>`:`<button class="x full" data-w="pay"${s.bank>=s.debt?'':' disabled'}>${T('Tout rembourser')}</button>`):
      `<div class="loans">${LOANS.map(([v,l])=>`<button data-loan="${v}"${n<l?' disabled':''}><b>${fmt(v)}</b><small>${T(n<l?'Niveau '+l:'à rendre: '+fmt(v*FEE))}</small></button>`).join('')}</div>`}</section>`+
    (b?`<button class="full" data-w="free">${T('Voir les jetons gratuits')}</button>`:'')}
/* Bakeneko apporte le prêt: deux yeux dans le noir, puis la lumière, une pile poussée sur la table et le sceau de la dette. Toucher pour passer. */
async function lend(v,due,to='bank'){
  if(!Anim.full())return;const d=document.createElement('div');d.id='lend';d.setAttribute('role','status');
  const cat=id=>ART.dealer(id,8),one=BJ.pile(v>5000?1000:v/10,1);
  d.innerHTML=`<div class="moon"></div><div class="cat">${cat('ld1')}<div class="dk">${cat('ld2')}</div></div><div class="heap">${[4,6,5].map(n=>`<div>${Array.from({length:n},(_,i)=>one.replace(/top:[^;"]*/,`top:${-i*8}px`)).join('')}</div>`).join('')}</div><p class="sum">+<span>0</span></p><p class="seal"><small>${T('Dette')}</small><b>${fmt(due)}</b></p>`;
  document.body.append(d);const q=s=>d.querySelector(s),K=BJ.pace(),all=[],E='cubic-bezier(.2,.8,.25,1)';let end;const over=new Promise(r=>end=r);
  const an=(e,k,o)=>{const a=e.animate(k,{fill:'both',easing:E,...o,duration:o.duration*K,delay:(o.delay||0)*K});all.push(a);return a},at=(ms,f)=>{const t=setTimeout(f,ms*K);over.then(()=>clearTimeout(t))};
  d.onclick=()=>end();MUSIC.hush(2600);SFX.thump();
  an(d,[{opacity:0},{opacity:1}],{duration:260});
  const day=q('.cat>.dealer'),night=q('.dk'),lids=night.querySelector('.lids'),heap=q('.heap');
  an(day,[{opacity:0},{opacity:1}],{duration:500,delay:1000});an(q('.moon'),[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:800,delay:950});
  an(lids,[{transform:'scaleY(0)',opacity:0},{transform:'scaleY(1)',opacity:1,offset:.35},{transform:'scaleY(1)',offset:.7},{transform:'scaleY(.08)',offset:.8},{transform:'scaleY(1)',opacity:1}],{duration:850,delay:180});an(night,[{opacity:1},{opacity:0}],{duration:400,delay:1100});
  an(q('.cat'),[{transform:'translateY(5%)'},{transform:'none'}],{duration:900,delay:900});
  for(const[s,o,a]of[['.tailL','70px 170px',-9],['.tailR','190px 170px',9]]){const e=day.querySelector(s);if(e){e.style.transformOrigin=o;an(e,[{transform:'none'},{transform:`rotate(${a}deg)`},{transform:'none'}],{duration:1300,delay:1000,iterations:3,easing:'ease-in-out'})}}
  // les pattes avancent, la pile glisse vers le joueur
  for(const[s,x]of[['.foreL',7],['.foreR',-7]]){const e=day.querySelector(s);if(e)an(e,[{transform:'none'},{transform:`translate(${x}px,-3px)`,offset:.3},{transform:`translate(${x}px,9px)`,offset:.65},{transform:'none'}],{duration:1100,delay:1450,easing:'ease-in-out'})}
  an(heap,[{opacity:0,transform:'translate(-50%,-17vmin) scale(.35)'},{opacity:1,transform:'translate(-50%,-17vmin) scale(.35)',offset:.12},{opacity:1,transform:'translate(-50%,3vmin) scale(1.06)',offset:.82},{opacity:1,transform:'translate(-50%,0) scale(1)'}],{duration:850,delay:1500});
  at(1500,()=>{day.dataset.mood='joy';SFX.chip()});at(1750,()=>SFX.chip());at(2050,()=>SFX.chip());
  an(q('.sum'),[{opacity:0,transform:'translate(-50%,14px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:350,delay:1950});at(1950,()=>Stage.count(q('.sum span'),0,v,fmt));
  an(q('.seal'),[{opacity:0,transform:'rotate(4deg) scale(2.1)'},{opacity:1,transform:'rotate(-9deg) scale(.94)',offset:.75},{opacity:1,transform:'rotate(-9deg) scale(1)'}],{duration:380,delay:2650,easing:'cubic-bezier(.5,0,.9,.4)'});at(2900,()=>{SFX.thump(70);SFX.buzz(true)});at(3150,()=>{day.dataset.wink=''});
  at(4100,end);await over;all.forEach(a=>{try{a.finish()}catch(e){}});
  const b=Stage.box($(to)),h=Stage.box(heap);const out=d.animate([{opacity:1},{opacity:0}],{duration:320*K,fill:'forwards'});
  if(b&&h)for(let i=0;i<6;i++)Stage.fly(one,{x:h.x+h.w/2-20+(i-3)*9,y:h.y+h.h-40,w:40,h:40},{x:b.x+b.w/2-10,y:b.y,w:20,h:20},{delay:i*60,dur:460,fade:true});
  await out.finished.catch(()=>{});d.remove()}
BJ.lend=lend;
BJ.broke=()=>{draw();$('pret').showModal()};
// En ligne, avec les jetons du solo: emprunter ou prendre un bonus sans quitter la table.
BJ.brokeNet=(min,cb)=>{const s=S(),n=BJ.lvl();$('br-t').textContent=T(s.bank<5?'Plus de jetons':'Pas assez de jetons');
  $('br-b').innerHTML=`<section class="card"><div class="who"><div class="pv">${face(8)}</div><div><h3>${T('Le prêt de Bakeneko')}</h3><p>${s.debt>0?T('Il te reste {0} jetons à rembourser. Bakeneko prend le quart de chaque gain.',fmt(s.debt)):T('Des jetons tout de suite. Tu rends 10 % de plus: Bakeneko prend le quart de chaque gain.')}</p></div></div>${s.debt>0?`<p><small>${T('Rembourse d\'abord ce prêt pour en prendre un autre.')}</small></p>`:`<div class="loans">${LOANS.map(([v,l])=>`<button data-nl="${v}"${n<l||v<min?' disabled':''}><b>${fmt(v)}</b><small>${T(n<l?'Niveau '+l:'à rendre: '+fmt(v*FEE))}</small></button>`).join('')}</div>`}</section><button class="full" data-nl="0">${T('Voir les jetons gratuits')}</button><p><small>${T('Sans jetons, la main de la rédemption t\'attend aussi en solo.')}</small></p>`;
  $('br-b').querySelectorAll('[data-nl]').forEach(b=>b.onclick=()=>{const v=+b.dataset.nl;$('pret').close();if(!v)return BJ.free();if(s.debt>0||s.bank>=min)return;s.bank+=v;s.debt=Math.round(v*FEE);BJ.save();cb();lend(v,s.debt,'n-bank')});$('pret').showModal()};
const redeem=()=>{const s=S();if(s.slots.redemption)BJ.toMode('redemption');else{const v=s.redeem.v=TRY[s.redeem.i];BJ.toMode('redemption',{bank:v,bet:v,last:v,shoe:[],stop:1,tbl:0,dealer:YUREI,table:7});setTimeout(()=>S().mode==='redemption'&&BJ.solo.line('defi'),700)}BJ.enter()};
$('pret').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.disabled)return;const s=S(),k=t.dataset.w,v=+t.dataset.loan;
  if(k==='redeem'&&broke()){$('pret').close();redeem()}
  else if(k==='free'){$('pret').close();BJ.free()}
  else if(k==='pay'&&s.debt>0&&s.bank>=s.debt){s.bank-=s.debt;s.debt=0;if(s.ph==='bet'){s.bet=0;s.side=null}$('pret').close();free_();BJ.render()}
  else if(v&&broke()&&!s.debt&&BJ.lvl()>=LOANS.find(x=>x[0]===v)?.[1]){s.bank+=v;s.debt=Math.round(v*FEE);s.bet=25;s.tbl=0;s.shoe=[];s.msg='Place ta mise';$('pret').close();BJ.save();lend(v,s.debt).then(()=>{SFX.win();if(S().mode==='solo'&&S().ph==='bet')BJ.render();BJ.toast(T('Prêt accordé: +{0}',fmt(v)),true)})}});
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
