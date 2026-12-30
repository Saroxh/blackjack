// Boss: tous les dix niveaux, un yōkai avec sa propre règle. Le battre donne son skin. Jetons à part, essais illimités.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n),R=()=>bossRule(S().boss.k,S().boss.s,S().boss.r),need=()=>10*(S().boss.k+1);
const ready=()=>BJ.lvl()>=need(),name=B=>T(ART.DEALERS[B.d].n)+(B.angry?' '+T('en colère'):'');
const face=(d,id)=>ART.dealer(id,d).replace('viewBox="0 0 260 200"','viewBox="60 -6 140 146"').replace('class="dealer"','class="dealer" style="overflow:hidden;aspect-ratio:auto"');
const prize=k=>10+5*Math.min(10,k);
BJ.bossCard=()=>{const s=S(),B=R(),ok=ready(),run=!!s.slots.boss,e=document.createElement('section');e.className='card boss'+(ok?'':' far');
  e.innerHTML=`<div class="who"><div class="pv" style="background:${BJ.TABLES[B.t][4]}">${face(B.d,'bo')}</div><div><h3>Boss: ${name(B)}</h3><p>${T(ok?B.r:'Il t\'attend au niveau {0}. Tu es au niveau {1}.',need(),BJ.lvl())}</p></div></div>${ok?`<p>${T('Réserve à vider')}: <b>${fmt(B.res)}</b>. ${T('Tes jetons')}: <b>${fmt(run?s.slots.boss.bank:B.bank)}</b>. ${T('À gagner')}: <b>${B.angry?BJ.pl(prize(B.k),'étoile'):T('son skin de croupier')}</b></p><button class="x full" data-boss="go">${T(run?'Continuer le combat':'Combattre')}</button>`:''}`;
  $('m-body').prepend(e)};
const fight=fresh=>{const s=S();if(!ready())return;if(s.slots.boss&&!fresh&&s.slots.boss.dealer===R().d)BJ.toMode('boss');else{s.boss.s=s.boss.r=0;const B=R();BJ.toMode('boss',{bank:B.bank,bet:B.min,last:B.min,tbl:0,shoe:[],stop:1,dealer:B.d,table:B.t,pw:null})}
  if(!s.boss.r&&s.ph==='bet')setTimeout(()=>s.mode==='boss'&&BJ.solo.line('defi'),900)};
$('modes').addEventListener('click',e=>{if(!e.target.closest('[data-boss]'))return;$('modes').close();const f=()=>{fight();BJ.leaveHome();BJ.render();BJ.enter()};$('home').hidden?f():Anim.doors(f)});
const mr=BJ.modeRound;BJ.modeRound=net=>{mr(net);const s=S();if(s.mode!=='boss')return;const o=R().min;s.boss.r=(s.boss.r||0)+1;s.boss.s=net>0?(s.boss.s||0)+1:net<0?0:s.boss.s||0;const B=R();
  if(BJ.modeOver())setTimeout(()=>s.mode==='boss'&&BJ.solo.line(s.bank<B.min?'gagne':'battu'),1900);else if(B.min>o)setTimeout(()=>BJ.toast(T('La marée monte: mise minimum {0}.',fmt(B.min)),true),1600);BJ.save();BJ.render()};
const me=BJ.modeEnd;BJ.modeEnd=()=>{const s=S();if(s.mode!=='boss')return me();const B=R(),w=s.bank-B.bank>=B.res,st=prize(B.k);BJ.toMode('solo');delete s.slots.boss;
  if(w){s.boss.k++;s.stars+=st;s.bank+=B.res;BJ.count('boss');BJ.xp(300);BJ.check()}s.boss.s=s.boss.r=0;BJ.save();BJ.render();
  $('du-t').textContent=T(w?'Boss vaincu!':'Le boss tient bon');
  $('du-b').innerHTML=`<div class="res"><div class="pv">${face(B.d,'bv')}</div><p>${T(w?'{0} est battu!':'{0} garde sa réserve. Tu peux réessayer quand tu veux.',name(B))}</p>${w?`<p class="pill">${ic('star')}+${st} ${ic('chip')}+${fmt(B.res)} ${T('en solo')}</p>${B.angry?'':`<p>${T('Nouveau croupier')}: <b>${name(B)}</b>. ${T('Il t\'attend dans la boutique, déjà à toi.')}</p><button class="x full" data-bo="wear">${T('L\'asseoir à ma table')}</button>`}<p><small>${T('Prochain boss: niveau {0}.',need())}</small></p>`:`<button class="x full" data-bo="retry">${T('Réessayer')}</button>`}</div><button class="full" data-bo="home">${T('Menu')}</button>`;
  $('duel').dataset.boss=B.d;$('duel').showModal();if(w){Stage.party(document.querySelector('body>main'));SFX.big()}};
$('duel').addEventListener('click',e=>{const k=e.target.closest('[data-bo]')?.dataset.bo;if(!k)return;$('duel').close();const s=S();if(k==='retry'){fight(true);BJ.enter()}else if(k==='wear'){s.dealer=+$('duel').dataset.boss;BJ.dress();BJ.save();BJ.render();BJ.enter()}else Anim.doors(BJ.home)},true);
const hud=BJ.hud;BJ.hud=()=>{hud();const s=S();if(s.mode!=='boss')return;const B=R(),l=Math.max(0,B.bank+B.res-s.bank),x=B.hot?`<small>${T('Gains')} ×${((B.x.win||2)-1).toLocaleString(LANG)}</small>`:B.tide?`<small>${T('Marée dans {0}',B.tide-(s.boss.r||0)%B.tide)}</small>`:'';$('hud').innerHTML=`<span>${T('Réserve')} <b>${fmt(l)}</b></span><i><u style="width:${Math.min(100,l/B.res*100)}%"></u></i>${x}`};
$('hud').addEventListener('click',e=>{if(S().mode==='boss'){e.stopImmediatePropagation();BJ.toast(T(R().r),true)}},true);
const hi=BJ.homeInfo;BJ.homeInfo=()=>{hi();const s=S();if(!ready())return;$('h-adv').textContent=T('Un boss t\'attend!');if(s.boss.said!==s.boss.k){s.boss.said=s.boss.k;BJ.save();BJ.tell(T('{0} t\'attend dans Aventure!',name(R())))}};
}
