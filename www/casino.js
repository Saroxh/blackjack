// La salle autour de la table (grand écran, en 3D): jouer à la machine à sous ou à la roulette du décor, avec les jetons du solo.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n),R=n=>{const a=new Uint32Array(1);do crypto.getRandomValues(a);while(a[0]>=4294967296-4294967296%n);return a[0]%n};
const P=document.createElement('section');P.id='visit';P.hidden=true;P.dataset.raw='';document.body.append(P);
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
// Chaque case de la roulette: gagne-t-elle avec n, et combien paie-t-elle pour 1?
const RULE={red:[n=>RED.has(n),1],black:[n=>n>0&&!RED.has(n),1],even:[n=>n>0&&n%2===0,1],odd:[n=>n%2===1,1],low:[n=>n>0&&n<19,1],high:[n=>n>18,1],d1:[n=>n>0&&n<13,2],d2:[n=>n>12&&n<25,2],d3:[n=>n>24,2],c1:[n=>n>0&&n%3===1,2],c2:[n=>n>0&&n%3===2,2],c3:[n=>n>0&&n%3===0,2]};
const wins=(k,n)=>k[0]==='n'?+k.slice(1)===n:RULE[k][0](n),pays=k=>k[0]==='n'?35:RULE[k][1];
BJ.roulette={pay:(bets,n)=>Object.entries(bets).reduce((a,[k,v])=>a+(wins(k,n)?v*(pays(k)+1):0),0),keys:[...Array(37).keys()].map(i=>'n'+i).concat(Object.keys(RULE))};
let kind=null,busy=false,bet=25,chip=25,bets={},last={},hist=[],hold=0; // hold: gain déjà inscrit, pas encore montré
const CH=[5,25,100,500,1000],sum=()=>Object.values(bets).reduce((a,v)=>a+v,0),free=()=>S().bank-sum();
const top=t=>`<div class="vt"><b>${T(t)}</b><span class="pill">${ic('chip')}<i id="v-bank">${fmt(S().bank-hold)}</i></span><button class="ib" id="v-out" aria-label="${T('Retour à la table')}">${ic('x')}</button></div>`;
const chipsRow=(v,at)=>`<div class="vc">${CH.map(x=>`<button class="chip${x===v?' on':''}" data-${at}="${x}" style="--c:${BJ.cc(x)}" aria-pressed="${x===v}" aria-label="${x}"${busy?' disabled':''}>${BJ.lab(x)}</button>`).join('')}</div>`;
let msg='';
const cell=(k,t,c)=>`<button data-r="${k}" class="${c}"${busy?' disabled':''}>${t}${bets[k]?`<u style="--c:${BJ.cc([...CH].reverse().find(x=>x<=bets[k])||5)}">${bets[k]>=1000?bets[k]/1000+'k':bets[k]}</u>`:''}</button>`;
function draw(){if(!kind)return;const f=document.activeElement,key=f&&P.contains(f)?f.id?'#'+f.id:f.dataset.r?`[data-r=${f.dataset.r}]`:f.dataset.vb?`[data-vb="${f.dataset.vb}"]`:f.dataset.vr?`[data-vr="${f.dataset.vr}"]`:'':'';
  if(kind==='slot')P.innerHTML=top('Machine à sous')+`<p id="v-msg" role="status">${msg}</p><div class="vp">${BJ.SLOT.sym.map(s=>`<span><svg viewBox="0 0 20 20">${s[0]}</svg>×${s[2]}</span>`).reverse().join('')}<span><svg viewBox="0 0 20 20">${BJ.SLOT.sym[0][0]}</svg><svg viewBox="0 0 20 20">${BJ.SLOT.sym[0][0]}</svg>×2</span></div><div class="vr">${chipsRow(bet,'vb')}<button class="p" id="spin3"${busy||S().bank<bet?' disabled':''}>${T('Lancer')}</button></div>`;
  else{const N=[2,1,0].map(r=>`${Array.from({length:12},(_,c)=>{const n=c*3+r+1;return cell('n'+n,n,RED.has(n)?'r':'b')}).join('')}${cell('c'+(r+1),'2:1','o')}`).join('');
    P.innerHTML=top('Roulette')+`<p id="v-msg" role="status">${msg}</p><div class="vh">${hist.slice(0,10).map(n=>`<i class="${n?RED.has(n)?'r':'b':'z'}">${n}</i>`).join('')}</div><div class="board">${cell('n0','0','z')}${N}<div class="out">${cell('d1','1–12','o')}${cell('d2','13–24','o')}${cell('d3','25–36','o')}</div><div class="out six">${cell('low','1–18','o')}${cell('even',T('Pair'),'o')}${cell('red',T('Rouge'),'r')}${cell('black',T('Noir'),'b')}${cell('odd',T('Impair'),'o')}${cell('high','19–36','o')}</div></div><div class="vr">${chipsRow(chip,'vr')}<button id="r-clr"${busy||!sum()&&!Object.keys(last).length?' disabled':''}>${T(sum()?'Effacer':'Même mise')}</button><button class="p" id="spin3"${busy||!sum()?' disabled':''}>${T(sum()?'Lancer '+fmt(sum()):'Lancer')}</button></div>`}
  if(key)P.querySelector(key)?.focus()}
const settle=(w,t,big)=>{hold=0;busy=false;msg=t;if(w){big?SFX.big():SFX.win();SFX.buzz(true)}draw()};
async function spinSlot(){if(busy||S().bank<bet)return;busy=true;const r=[0,0,0].map(BJ.SLOT.pick),w=BJ.SLOT.pay(r)*bet;S().bank+=w-bet;hold=w;BJ.save();SFX.chip();msg='';draw(); // résultat inscrit avant l'animation
  await V3.casino.spin(r);settle(w,w?`+${fmt(w)} ${T('jetons')}`:T('Rien cette fois'),w>=bet*15)}
async function spinWheel(){const s=sum();if(busy||!s||s>S().bank)return;busy=true;const n=R(37),b=bets,w=BJ.roulette.pay(b,n);S().bank+=w-s;hold=w;BJ.save();SFX.chip();msg=T('Rien ne va plus');draw();
  await V3.casino.spin(n);hist.unshift(n);last=b;bets={};const c=T(n?RED.has(n)?'rouge':'noir':'zéro');settle(w,`${n}, ${c}. ${w?`+${fmt(w)} ${T('jetons')}`:T('Rien cette fois')}`,w>=s*10)}
P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(b.id==='v-out')return V3.casino.leave();if(busy)return;
  if(b.id==='spin3')return kind==='slot'?spinSlot():spinWheel();if(d.vb){bet=+d.vb;SFX.chip();return draw()}if(d.vr){chip=+d.vr;SFX.chip();return draw()}
  if(d.r){if(chip>free()){msg=T('Il te manque des jetons.');return draw()}bets={...bets,[d.r]:(bets[d.r]||0)+chip};msg='';SFX.chip();SFX.buzz();return draw()}
  if(b.id==='r-clr'){if(sum())bets={};else{const t=Object.values(last).reduce((a,v)=>a+v,0);if(t<=S().bank)bets={...last};else msg=T('Il te manque des jetons.')}SFX.chip();draw()}});
P.addEventListener('contextmenu',e=>{const k=e.target.closest('[data-r]')?.dataset.r;if(!k)return;e.preventDefault();if(busy||!bets[k])return;const v=bets[k]-chip;bets={...bets};if(v>0)bets[k]=v;else delete bets[k];SFX.chip();draw()});
addEventListener('keydown',e=>{if(kind&&(e.key==='Enter'||e.key===' ')&&!e.target.closest?.('button')&&!e.repeat){e.preventDefault();$('spin3')?.click()}});
const tie=()=>{if(window.V3)V3.onVisit=k=>{kind=k;hold=0;busy=false;msg='';bets={};P.hidden=!k;P.dataset.k=k||'';document.body.classList.toggle('visit',!!k);if(k)return draw();
  const s=S();if(s.ph==='bet'&&s.bet>s.bank)s.bet=0;if(s.ph==='bet'||s.ph==='done')BJ.render();BJ.save()}};
tie();addEventListener('load',tie);
}
