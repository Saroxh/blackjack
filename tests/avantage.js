// Avantage de la maison à chaque table, en jouant la stratégie de base du jeu. node tests/avantage.js [millions de manches]
const fs=require('fs'),vm=require('vm');const src=fs.readFileSync(__dirname+'/../www/logic.js','utf8').replace("'use strict';",'');
const M=+process.argv[2]||2;const run=vm.runInThisContext('(crypto=>{'+src+`;return (R,N)=>{let shoe=[],net=0;const dr=()=>shoe.pop(),stop=52*R.decks/4;
 for(let i=0;i<N;i++){if(shoe.length<stop+0)shoe=newShoe(R.decks);
  const p=[dr()],d=[dr()];p.push(dr());if(!R.enhc)d.push(dr());const H=[{c:p,bet:1}];
  if(!bj(d)&&!bj(p))for(let k=0;k<H.length;k++){const h=H[k];if(h.c.length==1)h.c.push(dr());
   while(!h.ace&&total(h.c).t<21){const a=advise(h.c,d[0],mayDouble(h.c,R),h.c.length==2&&val(h.c[0])==val(h.c[1])&&H.length<(R.hands||4),R);
    if(a=='stand')break;if(a=='hit'){h.c.push(dr());continue}if(a=='double'){h.bet=2;h.c.push(dr());break}
    const c=h.c.pop();h.split=true;h.ace=val(c)==1;H.splice(k+1,0,{c:[c],bet:1,split:true,ace:h.ace});h.c.push(dr())}}
  if(R.enhc)d.push(dr());if(H.some(h=>total(h.c).t<=21&&!natural(h)))while(dealerHits(d,R))d.push(dr());
  for(const h of H)net+=payout(h,d)-h.bet}return -net/N*100}})`)(require('crypto').webcrypto);
const RULES=vm.runInThisContext('(()=>{'+src+';return RULES})()');let bad=0;
for(const R of RULES){const e=run(R,M*1e6);const ok=Math.abs(e-R.edge)<4.6/Math.sqrt(M*1e6)*100*1.15/1.15+.05;if(!ok)bad++;console.log(R.n,'mesuré',e.toFixed(2)+' %','affiché',R.edge+' %',ok?'':'ÉCART')}
process.exit(bad?1:0);
