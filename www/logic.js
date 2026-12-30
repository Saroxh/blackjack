// Règles communes au mode solo et au mode en ligne. Une carte est un entier de 0 à 311 (6 paquets).
'use strict';
const val=n=>Math.min(n%13+1,10);
const total=c=>{let t=c.reduce((a,n)=>a+val(n),0),soft=c.some(n=>val(n)===1)&&t<12;return{t:soft?t+10:t,soft}};
const bj=c=>c.length===2&&total(c).t===21;
const natural=h=>!h.split&&bj(h.c);
// seed: même texte, même sabot pour tout le monde (défi du jour).
const seeded=(seed,r)=>{let h=sha256(seed),x=[0,8,16,24].map(i=>parseInt(h.slice(i,i+8),16)|0);if(!x.some(Boolean))x[0]=1;for(let i=0;i<r.length;i++){let t=x[3];t^=t<<11;t^=t>>>8;x=[t^x[0]^x[0]>>>19,x[0],x[1],x[2]];r[i]=x[0]}};
const newShoe=(decks=6,seed)=>{const N=52*decks,a=[...Array(N).keys()],r=new Uint32Array(N);seed===undefined?crypto.getRandomValues(r):seeded(seed,r);for(let i=N-1;i>0;i--){const j=r[i]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// Tables du solo. h17: le croupier tire sur 17 souple. enhc: pas de carte cachée (Europe). dbl911: doubler sur 9, 10 et 11 seulement.
// edge: avantage de la maison en % avec la stratégie de base, vérifié par tests/avantage.js.
const RULES=[{n:'Débutant',min:5,max:500,decks:6,chips:[5,25,50,100,500],edge:0.4},
  {n:'Le Strip',min:25,max:2500,decks:8,h17:1,chips:[25,50,100,500,1000],edge:0.6},
  {n:'Européenne',min:50,max:5000,decks:6,enhc:1,dbl911:1,hands:2,chips:[50,100,500,1000,5000],edge:0.7},
  {n:'Salon privé',min:500,max:50000,decks:2,chips:[500,1000,5000,10000,25000],edge:0.2}];
const dealerHits=(d,R={})=>{const{t,soft}=total(d);return t<17||!!R.h17&&t===17&&soft};
const mayDouble=(c,R={})=>{if(c.length!==2)return false;const{t,soft}=total(c);return!R.dbl911||!soft&&t>=9&&t<=11};
const advise=(c,upc,canD,canS,R={})=>{
  const u=val(upc)===1?11:val(upc),{t,soft}=total(c),v=val(c[0]),in_=(a,b)=>u>=a&&u<=b,D=alt=>canD?'double':alt;
  if(canS&&!(R.enhc&&(v===8&&u>=10||v===1&&u===11))){if(v===1||v===8)return'split';
    if(v===9&&u!==7&&u<10||(v===7||v===2||v===3)&&u<=7||v===6&&u<=6||v===4&&in_(5,6))return'split'}
  if(soft){if(R.h17&&t===19&&u===6)return D('stand');if(t>=19)return'stand';
    if(t===18)return in_(R.h17?2:3,6)?D('stand'):u<=8?'stand':'hit';
    if(t===17&&in_(3,6)||(t===15||t===16)&&in_(4,6)||(t===13||t===14)&&in_(5,6))return D('hit');return'hit'}
  if(t>=17)return'stand';if(t>=13)return u<=6?'stand':'hit';if(t===12)return in_(4,6)?'stand':'hit';
  if(R.enhc&&u>=10)return'hit';if(t===11&&(u<=10||R.h17)||t===10&&u<=9||t===9&&in_(3,6))return D('hit');return'hit'};
// Conseil quand le croupier montre ses deux cartes et gagne les égalités.
const adviseOpen=(c,d,canD,canS)=>{const{t,soft}=total(c),{t:q,soft:qs}=total(d),v=val(c[0]);
  if(q>=17){if(canS&&(v===10?0:v===9&&q===18||v===1||v===8&&q===17))return'split';if(t>q)return'stand';if(soft&&t===21)return'stand';return canD&&!soft&&(t===11&&q<20||t===10&&q<19)?'double':'hit'}
  if(!qs&&q>=12){if(canS&&v!==5&&!(v===10&&q<13))return'split';if(canD&&(soft?t<20:t<=11&&t>=(q>=14?5:8)))return'double';return t>=(soft?18:12)?'stand':'hit'}
  return advise(c,q>=10||q<7?9:q-1,canD&&q!==10&&q!==11,canS&&(v===8||v===1),{})};
// X: règle spéciale d'un duel. bj: blackjack payé autrement. tie: le croupier gagne les égalités sous ce total. five: cinq cartes sans dépasser gagnent.
// seven: une main gagnante avec un 7 paie 3 pour 2. p22: 22 est une égalité. s5: une main avec un 5 qui dépasse rend la mise. dbl: une main doublée paie 2 pour 1. win: paiement d'une victoire. d22: le croupier qui finit à 22 fait égalité.
const payout=(h,d,X={})=>{const p=total(h.c).t,q=total(d).t;
  if(p>21)return X.p22&&p===22||X.s5&&h.c.some(n=>val(n)===5)?h.bet:0;if(natural(h))return bj(d)?X.tie>21?0:h.bet:h.bet*(X.bj||2.5);if(bj(d))return 0;
  if(X.five&&h.c.length>4)return h.bet*2;if(X.d22&&q===22)return h.bet;
  return q>21||p>q?h.bet*(X.seven&&h.c.some(n=>val(n)===7)?2.5:X.dbl&&h.dbl?3:X.win||2):p===q&&!(p<X.tie)?h.bet:0};
/* carrière: dix duels. d: croupier, t: salle, res: réserve à vider, x: règle spéciale, pw: pouvoir gagné */
const CAREER=[
  {d:7,t:6,res:500,min:5,max:100,chips:[5,25,50,100],x:{seven:1},r:'Une main gagnante avec un 7 paie 3 pour 2.'},
  {d:0,t:0,res:800,min:5,max:200,chips:[5,25,50,100],x:{},r:'Les règles classiques, sans surprise.',pw:'eye'},
  {d:4,t:2,res:1200,min:25,max:300,chips:[25,50,100],x:{tie:20,bj:3.5},r:'Il gagne les égalités à 17, 18 et 19, mais un blackjack paie 5 pour 2.'},
  {d:1,t:1,res:2000,min:25,max:500,chips:[25,50,100,500],h17:1,x:{bj:3},r:'Elle tire sur 17 souple, mais un blackjack paie 2 pour 1.'},
  {d:5,t:3,res:3000,min:50,max:1000,chips:[50,100,500,1000],h17:1,x:{five:1},r:'Cinq cartes sans dépasser: tu gagnes d\'office. Il tire sur 17 souple.',pw:'swap'},
  {d:8,t:5,res:5000,min:50,max:1000,chips:[50,100,500,1000],h17:1,dbl911:1,x:{p22:1},r:'Finir à 22 ne te coûte rien. Elle tire sur 17 souple.'},
  {d:3,t:4,res:8000,min:100,max:2000,chips:[100,500,1000],h17:1,dbl911:1,x:{},r:'Il tire sur 17 souple, et tu doubles seulement sur 9, 10 ou 11.'},
  {d:2,t:0,res:12000,min:100,max:3000,chips:[100,500,1000],h17:1,gift:5,x:{},r:'Toutes les cinq manches, il t\'offre une mise minimum. Il tire sur 17 souple.',pw:'undo'},
  {d:9,t:6,res:20000,min:500,max:5000,chips:[500,1000,5000],x:{d22:1,bj:3.5},r:'Si elle finit à 22, c\'est une égalité. Un blackjack paie 5 pour 2.'},
  {d:6,t:7,res:40000,min:500,max:10000,chips:[500,1000,5000,10000],expo:1,x:{tie:22},r:'Il montre ses deux cartes, mais il gagne toutes les égalités.'}].map((c,i)=>({decks:6,i,...c}));
/* boss: un tous les dix niveaux. Mêmes jetons à part que la carrière. */
const BOSS=[{d:10,t:6,bank:2000,res:1500,min:50,max:1000,chips:[50,100,500,1000],x:{tie:20},hot:1,r:'Chaque victoire de suite paie 25 % de plus, jusqu\'au double. Il gagne les égalités à 17, 18 et 19.'},
  {d:11,t:4,bank:4000,res:2500,min:100,max:2000,chips:[100,500,1000],x:{s5:1,tie:19},r:'Une main avec un 5 qui dépasse te rend ta mise. Il gagne les égalités à 17 et 18.'},
  {d:12,t:7,bank:8000,res:10000,min:100,max:5000,chips:[100,500,1000,5000],x:{dbl:1},h17:1,tide:3,r:'Une main doublée paie 2 pour 1. Toutes les trois manches, la mise minimum monte. Il tire sur 17 souple.'}];
// Après les trois premiers, ils reviennent en colère, avec le double de jetons à chaque tour. streak: victoires de suite, rd: manche en cours.
const bossRule=(k,streak=0,rd=0)=>{const B=BOSS[k%3],m=2**Math.min(10,Math.floor(k/3)),min=B.min*m*(B.tide?1+Math.floor(Math.max(0,rd)/B.tide):1);return{decks:6,...B,k,angry:k>2,bank:B.bank*m,res:B.res*m,min,max:Math.max(min,B.max*m),chips:B.chips.map(c=>c*m),x:{...B.x,...(B.hot&&streak>0?{win:2+Math.min(4,streak)*.25}:{})}}};
const DAILY_R={decks:6,min:5,max:500,chips:[5,25,50,100,500],x:{},hands10:10},POWER_R={decks:6,min:5,max:1000,chips:[5,25,50,100,500],x:{}};
/* mises spéciales: multiplicateur du gain (0: perdu) */
const suitOf=n=>Math.floor(n/13)%4;
const PAIR=[[25,'Paire parfaite'],[12,'Paire de couleur'],[6,'Paire mixte']],TRIO=[[100,'Brelan assorti'],[40,'Quinte flush'],[30,'Brelan'],[10,'Suite'],[5,'Couleur']];
const sidePair=(a,b)=>{if(a%13!==b%13)return null;const s=suitOf(a),t=suitOf(b);return s===t?PAIR[0]:s%2===t%2?PAIR[1]:PAIR[2]};
const sideTrio=c=>{const r=c.map(n=>n%13).sort((a,b)=>a-b),fl=c.every(n=>suitOf(n)===suitOf(c[0])),three=r[0]===r[2],st=!three&&(r[1]===r[0]+1&&r[2]===r[1]+1||r[0]===0&&r[1]===11&&r[2]===12);
  return three?TRIO[fl?0:2]:st?TRIO[fl?1:3]:fl?TRIO[4]:null};
const VERSION='3.5.0';
// Compte Hi-Lo: 2 à 6 valent +1, 7 à 9 valent 0, 10, figures et as valent −1.
const hilo=n=>{const v=val(n);return v===1||v===10?-1:v<7?1:0};
// SHA-256 synchrone (crypto.subtle manque dans certaines vues web). Sert à reconnaître un joueur sans divulguer son identifiant.
const sha256=str=>{
  const rot=(x,n)=>x>>>n|x<<32-n,K=[],H=[];
  for(let n=2;K.length<64;n++){let p=true;for(let i=2;i*i<=n;i++)if(n%i===0){p=false;break}
    if(p){const f=x=>(x-Math.floor(x))*4294967296|0;if(H.length<8)H.push(f(Math.sqrt(n)));K.push(f(Math.cbrt(n)))}}
  const b=[...new TextEncoder().encode(str)],bits=b.length*8;b.push(128);while(b.length%64!==56)b.push(0);
  for(let i=7;i>=0;i--)b.push(i>3?0:bits>>>i*8&255);
  for(let o=0;o<b.length;o+=64){const w=[];let[A,B,C,D,E,F,G,I]=H;
    for(let i=0;i<64;i++){
      if(i<16)w[i]=b[o+i*4]<<24|b[o+i*4+1]<<16|b[o+i*4+2]<<8|b[o+i*4+3];
      else{const x=w[i-15],y=w[i-2];w[i]=w[i-16]+(rot(x,7)^rot(x,18)^x>>>3)+w[i-7]+(rot(y,17)^rot(y,19)^y>>>10)|0}
      const t=I+(rot(E,6)^rot(E,11)^rot(E,25))+(E&F^~E&G)+K[i]+w[i]|0,u=(rot(A,2)^rot(A,13)^rot(A,22))+(A&B^A&C^B&C)|0;
      I=G;G=F;F=E;E=D+t|0;D=C;C=B;B=A;A=t+u|0}
    [A,B,C,D,E,F,G,I].forEach((x,i)=>H[i]=H[i]+x|0)}
  return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')};
