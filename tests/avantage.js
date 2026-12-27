// Avantage de la maison à chaque table, en jouant la stratégie de base du jeu. node tests/avantage.js [millions de manches]
const fs=require('fs'),vm=require('vm');const src=fs.readFileSync(__dirname+'/../www/logic.js','utf8').replace("'use strict';",'');
const M=+process.argv[2]||2;const run=vm.runInThisContext('(crypto=>{'+src+`;return (R,N)=>{let shoe=[],net=0;const dr=()=>shoe.pop(),stop=52*R.decks/4;
 for(let i=0;i<N;i++){if(shoe.length<stop+0)shoe=newShoe(R.decks);
  const p=[dr()],d=[dr()];p.push(dr());if(!R.enhc)d.push(dr());const H=[{c:p,bet:1}];
  if(!bj(d)&&!bj(p))for(let k=0;k<H.length;k++){const h=H[k];if(h.c.length==1)h.c.push(dr());
   while(!h.ace&&total(h.c).t<21){const cd=mayDouble(h.c,R),cs=h.c.length==2&&val(h.c[0])==val(h.c[1])&&H.length<(R.hands||4),a=R.expo?adviseOpen(h.c,d,cd,cs):advise(h.c,d[0],cd,cs,R);
    if(a=='stand')break;if(a=='hit'){h.c.push(dr());continue}if(a=='double'){h.bet=2;h.c.push(dr());break}
    const c=h.c.pop();h.split=true;h.ace=val(c)==1;H.splice(k+1,0,{c:[c],bet:1,split:true,ace:h.ace});h.c.push(dr())}}
  if(R.enhc)d.push(dr());if(H.some(h=>total(h.c).t<=21&&!natural(h)))while(dealerHits(d,R))d.push(dr());
  for(const h of H)net+=payout(h,d,R.x)-h.bet}return -net/N*100}})`)(require('crypto').webcrypto);
const RULES=vm.runInThisContext('(()=>{'+src+';return RULES})()');let bad=0;
for(const R of RULES){const e=run(R,M*1e6);const ok=Math.abs(e-R.edge)<4.6/Math.sqrt(M*1e6)*100*1.15/1.15+.05;if(!ok)bad++;console.log(R.n,'mesuré',e.toFixed(2)+' %','affiché',R.edge+' %',ok?'':'ÉCART')}
// Duels de la carrière: jouables (ni perdus d'avance, ni gratuits). Le conseil du jeu suit la stratégie normale.
const X=vm.runInThisContext('(()=>{'+src+';return{CAREER,sidePair,sideTrio}})()');
for(const R of X.CAREER){const e=run(R,M*4e5);const ok=e<3.2&&e>-5;if(!ok)bad++;console.log('duel',R.i+1,'avantage de la maison',e.toFixed(2)+' %',ok?'':'ÉCART')}
// Mises spéciales, calcul exact sur 6 et 8 paquets
for(const k of[6,8]){let e=0,t=0,n=0;const N=52*k,one=n=>n;for(let a=0;a<52;a++)for(let b=0;b<52;b++)for(let c=0;c<52;c++){let w=k*(b===a?k-1:k)*(k-(c===a)-(c===b));if(c===a&&c===b)w=k*(k-1)*(k-2);n+=w;const p=X.sidePair(a,b),q=X.sideTrio([a,b,c]);e+=w*(p?p[0]:-1);t+=w*(q?q[0]:-1)}
  console.log(k,'paquets: paire',(-e/n*100).toFixed(1)+' %','21+3',(-t/n*100).toFixed(1)+' %');if(e>0||t>0||-e/n>.09||-t/n>.09)bad++}
process.exit(bad?1:0);
