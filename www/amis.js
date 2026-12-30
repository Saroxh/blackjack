// Classement du groupe, sans serveur. Chaque appareil tient ses chiffres de la semaine (parties libres en ligne) et échange ceux des amis à chaque table.
'use strict';
{
const $=i=>document.getElementById(i),KEY='bj-amis',S=()=>BJ.S,fmt=n=>BJ.fmt(n);
// La semaine commence le lundi. On la désigne par le numéro de son lundi.
const week=()=>{const d=new Date(),k=(d.getDay()+6)%7;return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5-k-4)/7)};
let F={};try{F=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(F))}catch(e){}};
let id='';const mine=()=>{if(!id){let k='';try{k=localStorage.getItem('bj-id')||''}catch(e){}id=sha256('ami:'+k).slice(0,16)}
  const w=week(),nm=(()=>{try{return localStorage.getItem('bj-name')||''}catch(e){return''}})(),av=(()=>{try{return+localStorage.getItem('bj-av')||0}catch(e){return 0}})();let m=F[id];
  if(!m)m=F[id]={w,n:0,net:0,big:0,bad:0,cur:0,t:0};if(m.w!==w)Object.assign(m,{p:m.w===w-1?m.net:undefined,pn:m.w===w-1?m.n:0,w,n:0,net:0,big:0,bad:0,cur:0,t:Date.now()});m.name=nm;m.av=av;return m};
const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const okay=m=>m&&typeof m==='object'&&/^[0-9a-f]{16}$/.test(m.id)&&num(m.w,2000,9999)&&m.w<=week()+1&&num(m.n,0,1e5)&&num(m.net,-1e12,1e12)&&num(m.big,0,1e12)&&num(m.bad,0,1e4)&&num(m.t,0,Date.now()+864e5);
const name=x=>String(x??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,'').trim().slice(0,14)||T('Joueur');
BJ.amis={
  // Fin d'une manche en ligne avec ses propres jetons, à une table d'au moins deux joueurs.
  round(me,v){if(!me.own||v.ps.length<2||!me.hands.length&&!me.fb)return;const m=mine(),net=(me.hands.length?me.net:0)+(me.fb?.n||0);m.n++;m.net+=net;m.big=Math.max(m.big,me.hands.reduce((a,h)=>a+h.bet,0));m.cur=net<0?m.cur+1:net>0?0:m.cur;m.bad=Math.max(m.bad,m.cur);m.t=Date.now();save()},
  pack(){mine();const w=week();return Object.entries(F).filter(([,m])=>m.t&&m.w>=w-1).sort((a,b)=>b[1].t-a[1].t).slice(0,24).map(([id,m])=>({id,name:m.name,av:m.av,w:m.w,n:m.n,net:m.net,big:m.big,bad:m.bad,p:m.p,pn:m.pn,t:m.t}))},
  merge(L){if(!Array.isArray(L))return;const me=(mine(),id);let ch=false;for(const m of L.slice(0,24)){if(!okay(m)||m.id===me||F[m.id]?.t>=m.t)continue;F[m.id]={name:name(m.name),av:num(m.av,0,11)?m.av|0:0,w:m.w,n:m.n,net:m.net,big:m.big,bad:m.bad,p:num(m.p,-1e12,1e12)?m.p:undefined,pn:num(m.pn,0,1e5)?m.pn:0,t:m.t};ch=true}
    const old=Object.entries(F).filter(([k])=>k!==me).sort((a,b)=>b[1].t-a[1].t).slice(40);for(const[k]of old)delete F[k];if(ch){save();if($('amis').open)draw()}},
  all:()=>F,week};
const sg=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
function draw(){mine();const w=week(),me=id,L=Object.entries(F).filter(([,m])=>m.w===w&&m.n).map(([k,m])=>({k,...m})).sort((a,b)=>b.net-a.net),
    P=Object.entries(F).map(([k,m])=>({k,name:m.name,v:m.w===w?m.p:m.w===w-1?m.net:undefined,n:m.w===w?m.pn:m.n})).filter(m=>m.v!==undefined&&m.n).sort((a,b)=>b.v-a.v),
    top=f=>L.reduce((a,b)=>f(b)>f(a)?b:a,L[0]),big=L.length&&top(m=>m.big),bad=L.length&&top(m=>m.bad),nm=m=>m.k===me?T('Toi'):m.name;
  $('am-b').innerHTML=L.length?`<ol class="rk am">${L.map((m,i)=>`<li class="${m.k===me?'me':''}"><b>${i+1}</b>${YOKAI.mask(m.av||0)}<span></span><b class="${m.net<0?'neg':''}">${sg(m.net)}</b></li>`).join('')}</ol><dl id="am-d"><div><dt>${T('Plus grosse mise')}</dt><dd>${fmt(big.big)}<small></small></dd></div><div><dt>${T('Pire série')}</dt><dd>${T(`${bad.bad} défaite${bad.bad>1?'s':''}`)}<small></small></dd></div></dl>${P.length?`<p class="last"></p>`:''}<p><small>${T('Remis à zéro chaque lundi. Compte les parties libres en ligne, à deux joueurs ou plus. Les chiffres s\'échangent quand vous jouez ensemble.')}</small></p>`:
    `<p>${T('Personne n\'a encore joué cette semaine. Joue une partie libre en ligne avec un ami: le classement se remplit tout seul.')}</p>${P.length?'<p class="last"></p>':''}`;
  $('am-b').querySelectorAll('.am span').forEach((e,i)=>e.textContent=nm(L[i]));const S2=$('am-b').querySelectorAll('#am-d small');if(S2.length){S2[0].textContent=nm(big);S2[1].textContent=nm(bad)}
  const l=$('am-b').querySelector('.last');if(l)l.textContent=T('La semaine passée: {0}, avec {1}',nm(P[0]),sg(P[0].v))}
$('n-rank').onclick=()=>{draw();$('amis').showModal()};
}
