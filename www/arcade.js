// Salle de jeux: trois façons de gagner (ou de perdre) des jetons fictifs du solo.
'use strict';
{
const $=i=>document.getElementById(i),fmt=n=>BJ.fmt(n),R=n=>{const a=new Uint32Array(1);do crypto.getRandomValues(a);while(a[0]>=4294967296-4294967296%n);return a[0]%n};
const CROWN='<path d="M2 16V5l4.500 4L10 2l3.500 7L18 5v11z" fill="#f0b93a" stroke="#a8740c" stroke-width=".8" stroke-linejoin="round"/>',SEVEN='<path d="M3 2h14v4L10.500 19H6l5.500-12H7v2H3z" fill="#c4162f" stroke="#7d0f20" stroke-width=".7"/>';
const suit=(i,c)=>`<path d="${ART.SUIT[i]}" fill="${c}"/>`;
// Chances sur 20 par rouleau, et gain pour trois pareils. Deux trèfles: 2 fois la mise.
const SYM=[[suit(2,'#23694f'),6,5],[suit(3,'#e08a00'),5,8],[suit(1,'#c4162f'),4,15],[suit(0,'#1b2238'),2,50],[CROWN,2,100],[SEVEN,1,500]].map(([a,w,x])=>[a.replace(/(\.\d*?[1-9])0+(?=\D)/g,'$1'),w,x]);
const ic=i=>`<svg viewBox="0 0 20 20">${SYM[i][0]}</svg>`,pick=()=>{let n=R(20);for(let i=0;;i++)if((n-=SYM[i][1])<0)return i};
const slotPay=r=>r[0]===r[1]&&r[1]===r[2]?SYM[r[0]][2]:r.filter(x=>x===0).length===2?2:0;
BJ.SLOT={sym:SYM,pick,pay:slotPay};BJ.slotRTP=()=>{let e=0;for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let c=0;c<6;c++)e+=SYM[a][1]*SYM[b][1]*SYM[c][1]*slotPay([a,b,c]);return e/8000};
let tab='s',busy=false,bet=25,reels=[4,5,4],scr=null,hl=null;
const EVERY=2*36e5,PRIZE=[[25,35],[50,30],[100,20],[250,10],[500,4],[2000,1]];
const bank=()=>$('a-bank').innerHTML=window.ic('chip')+fmt(BJ.S.bank),out=t=>$('a-out').textContent=t;
const won=(n,big)=>{BJ.S.bank+=n;BJ.save();bank();big?SFX.big():SFX.win();SFX.buzz(true);out(`+${fmt(n)} ${T('jetons')}`)};
const take=()=>{if(BJ.S.bank<bet){out(T('Il te manque des jetons.'));return false}BJ.S.bank-=bet;BJ.save();bank();SFX.chip();return true};
const bets=()=>`<div class="bets">${[25,100,500,1000].map(v=>`<button data-bet="${v}" class="${v===bet?'x':''}"${hl?' disabled':''}>${fmt(v)}</button>`).join('')}</div>`;
const rank=n=>n%13===0?13:n%13; // l'as est la plus haute
const mult=(n,up)=>{const p=(up?13-rank(n):rank(n)-1)/12;return p>0?.97/p:0};
const odds=m=>m?'×'+m.toLocaleString(LANG==='en'?'en-CA':'fr-CA',{maximumFractionDigits:2}):'';
const half=n=>Math.floor(n*2)/2;
function draw(){
  bank();$('a-tabs').innerHTML=[['s','Machine à sous'],['g','Carte à gratter'],['h','Plus ou moins']].map(([k,t])=>`<button data-t="${k}" class="${k===tab?'x':''}">${T(t)}</button>`).join('');const B=$('a-body');
  if(tab==='s')B.innerHTML=`<div class="slot" id="a-slot">${reels.map((r,i)=>`<div class="reel"><div id="a-r${i}">${ic(r)}</div></div>`).join('')}</div><p id="a-out" role="status"></p>${bets()}<button class="p full" id="a-spin" style="text-align:center">${T('Lancer')}</button><div class="pay">${SYM.map((s,i)=>`<span>${ic(i).repeat(3)}<b>×${s[2]}</b></span>`).reverse().join('')}<span>${ic(0).repeat(2)}<b>×2</b></span></div><p style="margin:12px 0 0">${T('Jetons fictifs, sans valeur. À long terme, la machine garde environ 3 % des mises.')}</p>`;
  else if(tab==='g'){const w=Math.max(0,(BJ.S.scratch||0)+EVERY-Date.now());B.innerHTML=`<p>${T('Gratte les cases: trois montants pareils et tu les gagnes. Une carte gratuite toutes les 2 heures.')}</p>${scr?`<div class="scr" id="a-scr">${scr.v.map((v,i)=>`<button data-s="${i}" class="${scr.o[i]?'o':''} ${scr.done&&v===scr.win?'w':''}" aria-label="${scr.o[i]?v:T('Gratte!')}">${v}</button>`).join('')}</div>`:''}<p id="a-out" role="status"></p>${scr&&!scr.done?'':`<button class="p full" id="a-new" style="text-align:center"${w?' disabled':''}>${w?T('Prochaine carte')+': '+T(BJ.dur(w)):T('Carte à gratter')}</button>`}`}
  else B.innerHTML=`<p>${T('La prochaine carte sera-t-elle plus haute ou plus basse? L\'as est la plus haute. Une carte égale ne compte pas. Encaisse quand tu veux.')}</p><div class="hl">${hl?BJ.cardSvg(hl.n,'flip'):BJ.back('',0)}<b>${hl?T('Gain possible: '+fmt(half(hl.w))):''}</b></div><p id="a-out" role="status"></p>${hl?`<div class="g"><button class="p" data-hl="1"${mult(hl.n,1)?'':' disabled'}>${T('Plus haut')} ${odds(mult(hl.n,1))}</button><button class="p" data-hl="0"${mult(hl.n,0)?'':' disabled'}>${T('Plus bas')} ${odds(mult(hl.n,0))}</button></div><button class="full" id="a-cash" style="text-align:center;margin-top:8px"${hl.k?'':' disabled'}>${T('Encaisser '+fmt(half(hl.w)))}</button>`:bets()+`<button class="p full" id="a-go" style="text-align:center">${T('Commencer avec '+fmt(bet))}</button>`}`}
async function spin(){
  if(busy||!take())return;busy=true;out('');$('a-slot').classList.remove('win');$('a-spin').disabled=true;
  const r=[pick(),pick(),pick()],w=slotPay(r)*bet;BJ.S.bank+=w;BJ.save(); // résultat inscrit avant l'animation
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,H=104;
  await Promise.all(r.map((s,i)=>{const n=14+i*6,L=[s,...Array(n).fill(0).map(()=>R(6)),reels[i]],el=$('a-r'+i);if(!el)return;el.innerHTML=L.map(ic).join('');const a=el.animate([{transform:`translateY(${-(n+1)*H}px)`},{transform:'translateY(6px)',offset:.94},{transform:'none'}],{duration:calm?1:1100+i*450,easing:'cubic-bezier(.2,.55,.3,1)'});return a.finished.then(()=>SFX.place()).catch(()=>{})}));
  reels=r;busy=false;BJ.S.bank-=w;if(tab!=='s'||!$('arcade').open){BJ.S.bank+=w;BJ.save();return}
  $('a-spin').disabled=false;if(w){$('a-slot').classList.add('win');won(w,w>=bet*15)}else out(T('Rien cette fois'))}
function scratchNew(){if(Date.now()<(BJ.S.scratch||0)+EVERY)return;let n=R(100),win=0;for(const[v,w]of PRIZE)if((n-=w)<0){win=v;break}
  const o=PRIZE.map(p=>p[0]).filter(v=>v!==win);const v=[win,win,win];while(v.length<9){const x=o[R(o.length)];if(v.filter(y=>y===x).length<2)v.push(x)}
  for(let i=8;i>0;i--){const j=R(i+1);[v[i],v[j]]=[v[j],v[i]]}
  BJ.S.scratch=Date.now();BJ.S.bank+=win;BJ.save();scr={v,o:Array(9).fill(0),win,done:false};draw();BJ.S.bank-=win;bank();BJ.S.bank+=win} // déjà acquis, révélé en grattant
function rub(i){if(!scr||scr.done||scr.o[i])return;scr.o[i]=1;SFX.card();SFX.buzz();const b=$('a-scr').children[i];b.classList.add('o');
  if(scr.v.filter((v,j)=>v===scr.win&&scr.o[j]).length===3){scr.done=true;scr.o.fill(1);draw();BJ.S.bank-=scr.win;won(scr.win,scr.win>=500)}}
function guess(up){const m=mult(hl.n,up);if(!m)return;const c=R(312),a=rank(hl.n),b=rank(c);SFX.flip();
  if(a===b){hl.n=c;draw();return out(T('Égale, on continue'))}
  if((b>a)===!!up){hl={n:c,w:hl.w*m,k:hl.k+1};if(hl.w>=bet*50){hl.w=bet*50;draw();const w=half(hl.w);hl=null;keep();draw();won(w,true);return}draw();SFX.chip()}
  else{hl=null;draw();const s=$('a-body').querySelector('.hl svg');s.outerHTML=BJ.cardSvg(c,'flip');out(T('Raté!'))}
  keep()}
const keep=()=>{BJ.S.hl=hl?{...hl,bet}:null;BJ.save()}; // une partie en cours survit à la fermeture de l'app
$('arcBtn').onclick=()=>{const k=BJ.S.hl;if(k&&!hl){hl={n:k.n,w:k.w,k:k.k};bet=k.bet}draw();$('arcade').showModal()};
$('arcade').addEventListener('close',()=>BJ.homeInfo());
$('arcade').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
  if(d.t){if(!busy){tab=d.t;draw()}}else if(d.bet){if(!busy){bet=+d.bet;draw();SFX.chip()}}else if(b.id==='a-spin')spin();else if(b.id==='a-new')scratchNew();else if(d.s)rub(+d.s);
  else if(b.id==='a-go'){if(take()){hl={n:R(312),w:bet,k:0};draw();SFX.flip();keep()}}else if(d.hl)guess(+d.hl);else if(b.id==='a-cash'&&hl?.k){const w=half(hl.w);hl=null;keep();draw();won(w,w>=bet*5)}});
$('arcade').addEventListener('pointermove',e=>{if(!e.buttons||tab!=='g')return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-s]');if(b)rub(+b.dataset.s)});
}
