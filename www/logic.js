// Règles communes au mode solo et au mode en ligne. Une carte est un entier de 0 à 311 (6 paquets).
'use strict';
const val=n=>Math.min(n%13+1,10);
const total=c=>{let t=c.reduce((a,n)=>a+val(n),0),soft=c.some(n=>val(n)===1)&&t<12;return{t:soft?t+10:t,soft}};
const bj=c=>c.length===2&&total(c).t===21;
const natural=h=>!h.split&&bj(h.c);
const newShoe=()=>{const a=[...Array(312).keys()],r=new Uint32Array(312);crypto.getRandomValues(r);for(let i=311;i>0;i--){const j=r[i]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const advise=(c,upc,canD,canS)=>{
  const u=val(upc)===1?11:val(upc),{t,soft}=total(c),v=val(c[0]),in_=(a,b)=>u>=a&&u<=b,D=alt=>canD?'double':alt;
  if(canS){if(v===1||v===8)return'split';
    if(v===9&&u!==7&&u<10||(v===7||v===2||v===3)&&u<=7||v===6&&u<=6||v===4&&in_(5,6))return'split'}
  if(soft){if(t>=19)return'stand';
    if(t===18)return in_(3,6)?D('stand'):u<=8?'stand':'hit';
    if(t===17&&in_(3,6)||(t===15||t===16)&&in_(4,6)||(t===13||t===14)&&in_(5,6))return D('hit');return'hit'}
  if(t>=17)return'stand';if(t>=13)return u<=6?'stand':'hit';if(t===12)return in_(4,6)?'stand':'hit';
  if(t===11&&u<=10||t===10&&u<=9||t===9&&in_(3,6))return D('hit');return'hit'};
const payout=(h,d)=>{const p=total(h.c).t,q=total(d).t;
  if(p>21)return 0;if(natural(h))return bj(d)?h.bet:h.bet*2.5;if(bj(d))return 0;
  return q>21||p>q?h.bet*2:p===q?h.bet:0};
