// Fièvre (bonus pendant une série de victoires) et jackpot progressif du solo. Jetons fictifs.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n),SEED=1000,FULL=100;
const STEP=[[8,3,.3],[5,2,.2],[3,1,.1]],heat=n=>STEP.find(x=>n>=x[0])||[0,0,0]; // [série, force des flammes, bonus]
const solo=()=>S().mode==='solo';
// Trois 7 dans une main: la moitié du jackpot. As et valet de pique dès la donne: tout.
const hit=h=>{const c=h.c;if(c.length===2&&natural(h)&&c.some(n=>n%52===0)&&c.some(n=>n%52===10))return 1;return c.length===3&&c.every(n=>n%13===6)?.5:0};
let won=0;
// Appelé une fois par manche solo: nourrit le jackpot et renvoie les jetons ajoutés au gain normal.
BJ.bonus=(net,hands)=>{const s=S();won=0;if(!solo())return{n:0};const put=hands.reduce((a,h)=>a+h.bet,0);s.jack=(s.jack||SEED)+Math.max(1,Math.floor(put/100));let n=0,note='';
  const k=heat(s.streak||0)[2];if(net>0&&k){n=Math.ceil(net*k);note=T('Fièvre: +{0}',fmt(n))}
  let p=0,b=0;for(const h of hands){const x=hit(h);if(x>p){p=x;b=h.bet}}
  if(p){won=Math.max(5,Math.floor(s.jack*p*Math.min(1,b/FULL)/5)*5);s.jack=Math.max(SEED,s.jack-won);n+=won;note=[note,`${T('Jackpot')}: +${fmt(won)}`].filter(Boolean).join('<br>');BJ.count('jackpot')}
  return{n,note}};
const show=()=>{const s=S(),on=solo()&&$('home').hidden,f=on?heat(s.streak||0):[0,0,0],j=$('jack');if(document.body.dataset.fever!==String(f[1]))document.body.dataset.fever=f[1];window.V3?.fever?.(f[1]);
  j.hidden=!on;if(on){const t=`<small>${T('Jackpot')}</small><b>${fmt(s.jack||SEED)}</b>${f[1]?`<em>${T('Fièvre')} +${f[2]*100}${LANG==='en'?'%':' %'}</em>`:''}`;if(j._t!==t){j._t=t;j.innerHTML=t}}};
BJ.fever=show;
/* le jackpot tombe: la salle s'éteint, les rouleaux s'arrêtent un à un */
async function jackpot(v){
  if(!Anim.full()||!BJ.fxv().party){BJ.toast(`${T('Jackpot')}! +${fmt(v)}`,true);SFX.big();return}
  const d=document.createElement('div');d.id='jp';d.setAttribute('role','status');const digits=[...String(Math.round(v))];
  d.innerHTML=`<i></i><i></i><i></i><div class="fox">${ART.dealer('jp1',6)}</div><p class="neon">${T('Jackpot')}</p><div class="reels">${digits.map((x,i)=>`<span><u>${Array.from({length:21+i*4},(_,k)=>`<b>${k===20+i*4?x:(+x+k*3+1)%10}</b>`).join('')}</u></span>`).join('')}</div><p class="sub">${T('jetons')}</p>`;
  document.body.append(d);const K=BJ.pace();let end;const over=new Promise(r=>end=r),all=[],an=(e,k,o)=>{const a=e.animate(k,{fill:'both',easing:'cubic-bezier(.2,.8,.25,1)',...o,duration:o.duration*K,delay:(o.delay||0)*K});all.push(a);return a},at=(ms,f)=>{const t=setTimeout(f,ms*K);over.then(()=>clearTimeout(t))};
  d.onclick=()=>end();MUSIC.hush(1800);SFX.thump();an(d,[{opacity:0},{opacity:1}],{duration:380});an(d.querySelector('.fox'),[{opacity:0,transform:'translate(-50%,8%)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:800,delay:250});
  an(d.querySelector('.neon'),[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],{duration:600,delay:500});
  d.querySelectorAll('i').forEach((e,i)=>an(e,[{opacity:0,transform:'translate(-50%,-50%) scale(.3)'},{opacity:.7,offset:.3},{opacity:0,transform:'translate(-50%,-50%) scale(1.5)'}],{duration:3000,delay:300+i*1000,iterations:3,easing:'ease-out'}));
  d.querySelectorAll('u').forEach((e,i)=>{const n=e.children.length-1;an(e,[{transform:'translateY(0)'},{transform:`translateY(${-n/(n+1)*100}%)`}],{duration:1300+i*380,delay:700,easing:'cubic-bezier(.15,.6,.2,1)'});at(2000+i*380,()=>{SFX.chip();SFX.buzz()})});
  const stop=2100+digits.length*380;at(stop,()=>{d.querySelector('.dealer').dataset.mood='joy';MUSIC.drop(true);SFX.big();SFX.buzz(true)});at(stop+2300,end);await over;all.forEach(a=>{try{a.effect.updateTiming({iterations:1});a.finish()}catch(e){}});
  const o=d.animate([{opacity:1},{opacity:0}],{duration:350*K,fill:'forwards'});Stage.party(document.querySelector('body>main'));await o.finished.catch(()=>{});d.remove()}
BJ.jackpot=jackpot;
let before=0;const mr=BJ.modeRound;BJ.modeRound=net=>{mr(net);const s=S(),n=solo()?heat(s.streak||0)[1]:0;
  if(won){const v=won;won=0;setTimeout(()=>jackpot(v),1500)}else if(n>before)setTimeout(()=>{SFX.thump(70);BJ.toast(T('Fièvre! +{0} % sur chaque gain',heat(s.streak)[2]*100),true)},1500);before=n;show()};
$('jack').onclick=()=>BJ.toast(T('As et valet de pique: tout le jackpot. Trois 7: la moitié. Mise au moins {0}, sinon tu en gagnes une part.',FULL),true);
const h=BJ.hud;BJ.hud=()=>{h();show()};const hm=BJ.home;BJ.home=()=>{hm();show()};const lh=BJ.leaveHome;BJ.leaveHome=(...a)=>{lh(...a);show()};
}
