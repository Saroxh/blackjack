// Jetons gratuits du mode solo: roue, bonus du jour, tirelire et échange d'étoiles. Aucun achat, jamais.
'use strict';
{
const $=i=>document.getElementById(i),fmt=n=>BJ.fmt(n);
const DAILY=[200,250,300,400,500,750,1500],WHEEL=[50,300,100,500,75,200,150,1000],COL=['#c4162f','#1b2238','#23694f','#f0b93a','#2b3f73','#c96a16','#5d2f7e','#fffdf7'];
const SPIN=4*36e5,PIG_H=100,PIG_MAX=1000,STAR=250;
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const F=()=>{const S=BJ.S;S.free??={n:0,last:'',spin:0,pig:Date.now()-2*36e5};const f=S.free,now=Date.now();if(f.pig>now)f.pig=now;if(f.spin>now)f.spin=now;return f}; // horloge reculée: on repart de maintenant
const pig=()=>Math.min(PIG_MAX,Math.floor((Date.now()-F().pig)/36e5*PIG_H/5)*5);
const spinIn=()=>Math.max(0,F().spin+SPIN-Date.now());
BJ.freeReady=()=>(F().last!==today())+(spinIn()===0)+(pig()>=PIG_MAX);
const dur=ms=>{const m=Math.ceil(ms/6e4);return m>=60?`Dans ${Math.floor(m/60)} h ${String(m%60).padStart(2,0)}`:`Dans ${m} min`};BJ.dur=dur;
let busy=false,angle=0;
const give=(n,big)=>{BJ.S.bank+=n;big?SFX.big():SFX.win();SFX.buzz(true);BJ.save();$('f-msg').textContent=`+${fmt(n)} ${T('jetons')}`;BJ.homeInfo();draw()};
const pt=(a,r)=>`${100+r*Math.sin(a)} ${100-r*Math.cos(a)}`,seg=Math.PI*2/WHEEL.length;
$('f-wheel').innerHTML=`<svg viewBox="0 0 200 212" aria-hidden="true"><g transform="translate(0 12)"><circle cx="100" cy="100" r="99" fill="#c98a16"/><circle cx="100" cy="100" r="95" fill="#f0b93a"/><g id="f-rot" style="transform-box:view-box;transform-origin:100px 100px">${WHEEL.map((v,i)=>`<path d="M100 100L${pt(i*seg-seg/2,90)}A90 90 0 0 1 ${pt(i*seg+seg/2,90)}z" fill="${COL[i]}"/><text x="100" y="32" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="800" font-size="19" fill="${i===3||i===7?'#2e0510':'#fff'}" transform="rotate(${i*45} 100 100)">${v}</text>`).join('')}</g><circle cx="100" cy="100" r="19" fill="#c98a16"/><circle cx="100" cy="100" r="15" fill="#f0b93a"/></g><path d="M86 0h28l-14 28z" fill="#fff" stroke="#2e0510" stroke-width="2" stroke-linejoin="round"/></svg>`;
function draw(){
  const f=F(),done=f.last===today(),k=done?(f.n-1)%7:f.n%7,p=pig(),w=spinIn(),b=(id,t,on)=>{$(id).textContent=T(t);$(id).disabled=!on||busy};
  $('f-bank').textContent=`${fmt(BJ.S.bank)} ${T('jetons')}`;
  b('f-spin',w?dur(w):'Tourner la roue',!w);
  $('f-days').innerHTML=DAILY.map((v,i)=>`<li class="${i===k&&!done?'now':i<k||i===k&&done?'got':''}"><small>${T('Jour '+(i+1))}</small><b>${fmt(v)}</b></li>`).join('');
  b('f-day',done?'Reviens demain':'Prendre le bonus',!done);
  $('f-fill').style.width=p/PIG_MAX*100+'%';$('f-pig').textContent=`${fmt(p)} / ${fmt(PIG_MAX)}`;b('f-take','Vider la tirelire',p>=5);
  $('f-star').textContent=BJ.pl(BJ.S.stars,'étoile');b('f-swap',`1 étoile contre ${STAR} jetons`,BJ.S.stars>0);
}
$('f-spin').onclick=async()=>{if(busy||spinIn())return;const f=F(),i=crypto.getRandomValues(new Uint32Array(1))[0]%WHEEL.length;f.spin=Date.now();busy=true;$('f-msg').textContent='';
  // le gain est inscrit avant l'animation: fermer l'app ne le fait pas perdre
  BJ.S.bank+=WHEEL[i];BJ.save();const from=angle;angle=(Math.floor(angle/360)+6)*360-i*45+(Math.random()*30-15);$('f-spin').disabled=true;
  const a=$('f-rot').animate([{transform:`rotate(${from}deg)`},{transform:`rotate(${angle}deg)`}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?1:3800,easing:'cubic-bezier(.12,.7,.12,1)',fill:'forwards'});SFX.chip();
  await a.finished.catch(()=>{});busy=false;BJ.S.bank-=WHEEL[i];give(WHEEL[i],WHEEL[i]>=500)};
$('f-day').onclick=()=>{const f=F();if(f.last===today())return;const v=DAILY[f.n%7];f.n++;f.last=today();give(v,v>=750)};
$('f-take').onclick=()=>{const p=pig();if(p<5)return;F().pig=Date.now();give(p)};
$('f-swap').onclick=()=>{if(BJ.S.stars<1)return;BJ.S.stars--;give(STAR)};
BJ.free=()=>{$('f-msg').textContent='';draw();$('free').showModal()};
$('freeBtn').onclick=BJ.free;$('free').addEventListener('close',BJ.homeInfo);
setInterval(()=>{if($('free').open&&!busy)draw()},15000);
}
