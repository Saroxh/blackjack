// Aventure: carrière de dix duels, défi du jour identique pour tous, Nuit des pouvoirs.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n),nameOf=d=>T(ART.DEALERS[d].n);
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const POWERS={eye:['Œil du renard','Voir la carte cachée du croupier.'],swap:['Échange','Remplacer ta dernière carte.'],undo:['Retour du temps','Annuler une carte qui te fait dépasser.']};
const got=n=>{const p={eye:0,swap:0,undo:0};CAREER.slice(0,n).forEach(c=>{if(c.pw)p[c.pw]=3});return p};
const face=(d,id)=>ART.dealer(id,d).replace('viewBox="0 0 260 200"','viewBox="70 -2 120 136"').replace('class="dealer"','class="dealer" style="overflow:hidden;aspect-ratio:auto"');
const sit=()=>{BJ.leaveHome();BJ.render();BJ.enter()},go=f=>{$('modes').close();$('duel').open&&$('duel').close();$('home').hidden?(f(),BJ.render(),BJ.enter()):Anim.doors(()=>{f();sit()})};
/* carrière */
const left=()=>Math.max(0,S().career.from+CAREER[S().career.i].res-S().bank); // réserve restante du croupier
// Duel gagné: on passe au suivant dès qu'on quitte la table, même si l'app a été fermée entre-temps.
const forward=()=>{const c=S().career;if(!c.won)return;if(c.i===9)c.done=true;else{c.i++;c.from=c.end}c.won=0;delete S().slots.career};
const newDuel=()=>{forward();const c=S().career,R=CAREER[c.i],n=got(c.i);BJ.toMode('career',{bank:c.from,bet:R.min,last:R.min,tbl:0,shoe:[],stop:1,dealer:R.d,table:R.t,pw:Object.values(n).some(Boolean)?n:null})};
const career=()=>go(()=>{const s=S().slots.career;s&&s.dealer===CAREER[S().career.i].d&&s.bank+s.hands.reduce((a,h)=>a+h.bet,0)>=CAREER[S().career.i].min?BJ.toMode('career'):newDuel();if(S().rd===0&&S().ph==='bet')setTimeout(()=>BJ.solo.line('defi'),900)});
/* défi du jour */
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',dayN=t=>{const[y,m,d]=t.split('-').map(Number);return Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,0,1))/864e5)};
const chk=(d,v,n)=>parseInt(sha256(`défi:${d}:${v}:${n}`).slice(0,3),16)%1024;
const clean=n=>String(n).toUpperCase().replace(/[^A-Z0-9À-ÖØ-Þ]/g,'').slice(0,12)||'JOUEUR';
const code=(day,score,name)=>{const d=dayN(day),v=Math.round(score*2),n=clean(name);let x=(d*2**21+v)*1024+chk(d,v,n),o='';for(let i=0;i<10;i++){o=ABC[x%31]+o;x=Math.floor(x/31)}return`${n}-${o}`};
const read=t=>{const m=/([A-Z0-9À-ÖØ-Þ]{1,12})-([A-Z2-9]{10})(?![A-Z0-9])/.exec(String(t).toUpperCase());if(!m)return null;let x=0;for(const c of m[2]){const i=ABC.indexOf(c);if(i<0)return null;x=x*31+i}const k=x%1024;x=Math.floor(x/1024);const v=x%2**21,d=Math.floor(x/2**21);return chk(d,v,m[1])===k?{n:m[1],d,s:v/2}:null};
BJ.daily={code,read};
const D=()=>{const d=S().daily;if(d.d!==today()){S().daily={d:today(),f:[]};delete S().slots.daily}return S().daily};
const daily=()=>{const d=D();if(d.s!==undefined)return;go(()=>S().slots.daily?BJ.toMode('daily'):BJ.toMode('daily',{bank:1000,bet:25,last:25,shoe:[],stop:0,tbl:0}))};
const power=()=>go(()=>S().slots.power?BJ.toMode('power'):BJ.toMode('power',{bank:1000,bet:25,last:25,shoe:[],stop:1,tbl:0}));
const me=()=>{try{return localStorage.getItem('bj-name')||''}catch(e){return''}};
function draw(){forward();const s=S(),c=s.career,R=CAREER[c.i],d=D(),run=!!s.slots.career,bk=run?s.slots.career.bank:c.from,done=d.s!==undefined;
  const list=[{n:me()||T('Toi'),s:d.s,me:1},...(d.f||[])].filter(x=>x.s!==undefined).sort((a,b)=>b.s-a.s);
  $('m-body').innerHTML=`<section class="card adv"><h3>${T('Carrière')}</h3><p>${T('Vide la réserve de dix croupiers, l\'un après l\'autre. Tes jetons de carrière sont à part.')}</p><ol class="path">${CAREER.map((x,i)=>`<li class="${i<c.i||c.done?'ok':i===c.i?'now':''}"><div class="pv" style="background:${BJ.TABLES[x.t][4]}">${i<=c.i||c.done?face(x.d,'cv'+i):ic('lock')}</div><small>${i<=c.i||c.done?nameOf(x.d):i+1}</small></li>`).join('')}</ol>
   ${c.done?`<p><b>${T('Tu as battu les dix croupiers!')}</b></p><button class="x full" data-m="restart">${T('Recommencer la carrière')}</button>`:`<div class="rule"><b>${T(`Duel ${c.i+1}`)}: ${nameOf(R.d)}</b><span>${T(R.r)}</span><span>${T('Réserve à vider')}: <b>${fmt(R.res)}</b>. ${T('Tes jetons')}: <b>${fmt(bk)}</b></span>${R.pw?`<span>${T('À gagner')}: <b>${T(POWERS[R.pw][0])}</b>. ${T(POWERS[R.pw][1])}</span>`:''}</div><button class="x full" data-m="career">${T(run?'Continuer le duel':'Commencer le duel')}</button>`}</section>
  <section class="card"><h3>${T('Défi du jour')}</h3><p>${T('Dix manches, 1 000 jetons, les mêmes cartes pour tout le monde. Un seul essai par jour.')}</p>${done?`<ol class="rk">${list.map((x,i)=>`<li class="${x.me?'me':''}"><b>${i+1}</b><span></span><b>${fmt(x.s)}</b></li>`).join('')}</ol><label class="nm">${T('Ton nom')}<input id="d-name" maxlength="12" autocomplete="off"></label><button class="x full" data-m="share">${ic('share')}<span>${T('Partager mon score')}</span></button><div class="add"><input id="d-code" aria-label="${T('Code d\'un ami')}" placeholder="${T('Code d\'un ami')}" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-m="add">${T('Ajouter')}</button></div><p id="d-msg" role="status"></p>`:`<button class="x full" data-m="daily">${T(s.slots.daily?`Continuer, manche ${Math.min(10,s.slots.daily.rd+1)} sur 10`:'Jouer le défi')}</button>`}</section>
  <section class="card"><h3>${T('Nuit des pouvoirs')}</h3><p>${T('Trois pouvoirs yōkai à chaque manche, avec des jetons à part. Jusqu\'où peux-tu monter?')}</p><ul class="pws">${Object.entries(POWERS).map(([k,[n,t]])=>`<li>${ic(k)}<span><b>${T(n)}</b>${T(t)}</span></li>`).join('')}</ul><p>${T('Record')}: <b>${fmt(s.power.top)}</b></p><button class="x full" data-m="power">${T('Entrer')}</button></section>`;
  if(done){[...$('m-body').querySelectorAll('.rk span')].forEach((e,i)=>e.textContent=list[i].n);$('d-name').value=me()}
  BJ.bossCard?.();$('m-body').querySelector('.path .now')?.scrollIntoView?.({inline:'center',block:'nearest'})}
$('advBtn').onclick=()=>{draw();$('modes').showModal();$('m-body').scrollTop=0;const n=$('m-body').querySelector('.now');if(n)n.parentNode.scrollLeft=n.offsetLeft-n.parentNode.clientWidth/2+30};
const say=t=>$('d-msg').textContent=T(t),keep=()=>{const v=$('d-name')?.value.trim();if(v)try{localStorage.setItem('bj-name',v.slice(0,14))}catch(e){}return v||me()};
$('modes').addEventListener('click',async e=>{const k=e.target.closest('[data-m]')?.dataset.m;if(!k)return;const s=S();
  if(k==='career')career();else if(k==='daily')daily();else if(k==='power')power();
  else if(k==='restart'){s.career={i:0,from:500,won:0,done:false};delete s.slots.career;BJ.save();draw()}
  else if(k==='share'){const d=D(),c=code(d.d,d.s,keep()),t=T('Défi Blackjack du jour: {0} jetons. Bats-moi avec ce code: {1}',fmt(d.s),c);try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);say('Copié')}}catch(x){if(x?.name!=='AbortError')$('d-msg').textContent=c}}
  else if(k==='add'){const d=D(),r=read($('d-code').value);if(!r)return say('Ce code n\'est pas valide.');if(r.d!==dayN(d.d))return say('Ce code vient d\'un autre jour.');d.f=[...(d.f||[]).filter(x=>x.n!==r.n),{n:r.n,s:r.s}].slice(-20);BJ.save();draw();say('Ami ajouté.')}});
$('modes').addEventListener('close',()=>BJ.homeInfo());
/* pendant la partie */
BJ.modeRound=()=>{const s=S(),R=BJ.rule();if(s.mode==='career'){const c=s.career;if(!left()&&!c.won){c.won=1;c.end=s.bank;s.stars+=3+(c.i>>1);s.slots.solo.bank+=R.res/2;BJ.xp(150);BJ.top('stage',c.i+1);setTimeout(()=>s.mode==='career'&&BJ.solo.line('battu'),1900)}else if(s.bank<R.min)setTimeout(()=>s.mode==='career'&&BJ.solo.line('gagne'),1900)}
  if(s.mode==='power'){s.power.top=Math.max(s.power.top,s.bank);BJ.top('powTop',s.bank)}BJ.check()};
BJ.modeEnd=()=>{const s=S();if(s.mode==='career'){const c=s.career,R=CAREER[c.i],w=c.won>0;$('du-t').textContent=T(w?'Duel gagné!':'Duel perdu');
    if(w){const st=3+(c.i>>1),ch=R.res/2,last=c.i===9;
      $('du-b').innerHTML=`<div class="res"><div class="pv">${face(R.d,'dv')}</div><p>${T('{0} est battu!',nameOf(R.d))}</p><p class="pill">${ic('star')}+${st} ${ic('chip')}+${fmt(ch)} ${T('en solo')}</p>${R.pw?`<p>${ic(R.pw)} ${T('Nouveau pouvoir')}: <b>${T(POWERS[R.pw][0])}</b>. ${T(POWERS[R.pw][1])} ${T('Trois fois par duel.')}</p>`:''}</div>${last?'':`<div class="rule"><b>${T(`Duel ${c.i+2}`)}: ${nameOf(CAREER[c.i+1].d)}</b><span>${T(CAREER[c.i+1].r)}</span></div><button class="x full" data-u="next">${T('Duel suivant')}</button>`}<button class="full" data-u="home">${T('Menu')}</button>`;}
    else $('du-b').innerHTML=`<div class="res"><div class="pv">${face(R.d,'dv')}</div><p>${T('{0} garde sa réserve. Tu repars avec les jetons du début du duel.',nameOf(R.d))}</p></div><button class="x full" data-u="next">${T('Réessayer')}</button><button class="full" data-u="home">${T('Menu')}</button>`;
    $('duel').showModal()}
  else if(s.mode==='daily'){const d=s.daily,v=s.bank;d.s=v;BJ.count('daily');BJ.top('dailyTop',v);BJ.xp(100);s.stars+=v>=1000?2:1;$('du-t').textContent=T('Défi terminé');$('du-b').innerHTML=`<div class="res"><p class="huge">${fmt(v)}</p><p>${T(v>1000?'Tu finis plus riche qu\'au départ.':'Reviens demain pour de nouvelles cartes.')}</p><p class="pill">${ic('star')}+${v>=1000?2:1}</p></div><button class="x full" data-u="board">${T('Comparer avec tes amis')}</button><button class="full" data-u="home">${T('Menu')}</button>`;BJ.toMode('solo');delete s.slots.daily;BJ.check();$('duel').showModal()}};
$('duel').addEventListener('cancel',e=>e.preventDefault());
$('duel').addEventListener('click',e=>{e.stopPropagation();const k=e.target.closest('[data-u]')?.dataset.u;if(!k)return;$('duel').close();if(k==='next'){newDuel();BJ.enter();setTimeout(()=>BJ.solo.line('defi'),900)}else Anim.doors(()=>{BJ.home();if(k==='board')$('advBtn').click()})},true);
/* bandeau: où en est le duel, le défi ou la nuit */
BJ.hud=()=>{const s=S(),h=$('hud');h.hidden=s.mode==='solo';if(h.hidden||s.mode==='redemption')return;if(s.mode==='career'){const R=CAREER[s.career.i],l=left();h.innerHTML=`<span>${T('Réserve')} <b>${fmt(l)}</b></span><i><u style="width:${Math.min(100,l/R.res*100)}%"></u></i>`}
  else if(s.mode==='daily')h.innerHTML=`<span>${T(`Manche ${Math.max(1,Math.min(10,s.ph==='bet'?s.rd+1:s.rd))} sur 10`)}</span>`;else h.innerHTML=`<span>${T('Record')} <b>${fmt(s.power.top)}</b></span>`};
$('hud').onclick=()=>{const s=S();BJ.toast(s.mode==='career'?T(CAREER[s.career.i].r):s.mode==='daily'?T('Les mêmes cartes pour tout le monde.'):T('Trois pouvoirs yōkai à chaque manche.'),true)};
const home=BJ.home;BJ.home=()=>{if(S().mode!=='solo')BJ.toMode('solo');home()};
}
