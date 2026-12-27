// Règles communes au mode solo et au mode en ligne. Une carte est un entier de 0 à 311 (6 paquets).
'use strict';
const val=n=>Math.min(n%13+1,10);
const total=c=>{let t=c.reduce((a,n)=>a+val(n),0),soft=c.some(n=>val(n)===1)&&t<12;return{t:soft?t+10:t,soft}};
const bj=c=>c.length===2&&total(c).t===21;
const natural=h=>!h.split&&bj(h.c);
const newShoe=(decks=6)=>{const N=52*decks,a=[...Array(N).keys()],r=new Uint32Array(N);crypto.getRandomValues(r);for(let i=N-1;i>0;i--){const j=r[i]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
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
const payout=(h,d)=>{const p=total(h.c).t,q=total(d).t;
  if(p>21)return 0;if(natural(h))return bj(d)?h.bet:h.bet*2.5;if(bj(d))return 0;
  return q>21||p>q?h.bet*2:p===q?h.bet:0};
const VERSION='3.0.0';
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
