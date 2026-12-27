// Mode en ligne: liaison directe entre appareils (WebRTC). PeerJS sert seulement à se trouver avec le code.
'use strict';
{
const $=i=>document.getElementById(i),B=window.BJ,PRE='saroxh-blackjack-v1-',PROTO=1,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const myId=store('bj-id')||(()=>{const v=rnd(16).map(b=>b.toString(16).padStart(2,'0')).join('');store('bj-id',v);return v})();
const clean=n=>String(n).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,'').trim().slice(0,14)||'Joueur';
const available=typeof Peer==='function'&&typeof RTCPeerConnection==='function';
let peer,conn,tbl,links=new Map(),V=null,role=null,code='',loop,beat,heard=0,tries=0,until=0,bet=0,tip='',seen=new Set(),lock,session=0,opening;

if(!available)$('netBtn').hidden=true;
$('netBtn').onclick=()=>{$('net').hidden=false;$('n-name').value=store('bj-name')||'';$('n-err').textContent=''};
$('n-back').onclick=()=>{stop();$('net').hidden=true};
$('n-create').onclick=()=>{begin();host()};
const goJoin=()=>{code=$('n-code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==5)return say('Le code a 5 caractères.');begin();join()};
$('n-join').onclick=goJoin;$('n-code').onkeydown=e=>{if(e.key==='Enter')goJoin()};
$('n-quit').onclick=()=>stop('');
$('n-invite').onclick=async e=>{const b=e.currentTarget;let ok=true;
  try{await navigator.clipboard.writeText(`Rejoins ma table de blackjack avec le code ${code}`)}catch(x){ok=false}
  b.textContent=ok?'Copié':'Code: '+code;setTimeout(()=>b.textContent='Copier le code',1800)};
const say=t=>$('n-err').textContent=t;
const busy=x=>['n-create','n-join'].forEach(i=>$(i).disabled=x);
const name=()=>clean($('n-name').value);

function begin(){stop();store('bj-name',name());busy(true);say('Connexion…');tries=0}
function stop(msg){
  session++;clearInterval(loop);clearInterval(beat);clearTimeout(opening);
  try{if(role==='guest')conn?.send({t:'bye'});for(const c of links.keys())c.send({t:'end'})}catch(e){}
  const p=peer;peer=conn=tbl=V=null;role=null;links.clear();seen.clear();setTimeout(()=>p?.destroy(),150);
  lock?.release?.().catch(()=>{});lock=null;busy(false);$('game').hidden=true;$('lobby').hidden=false;if(msg!==undefined)say(msg)}
function enter(){busy(false);say('');$('lobby').hidden=true;$('game').hidden=false;$('n-title').textContent='Table '+code;awake()}
const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&role)awake()});
addEventListener('pagehide',()=>peer?.destroy());
const netErr=e=>['network','server-error','socket-error','socket-closed'].includes(e.type)?'Pas de connexion au service en ligne. Vérifie ton Internet.':'Connexion impossible. Essaie un autre réseau.';

/* hôte */
function host(){
  const s=session;code=rnd(5).map(b=>ABC[b%ABC.length]).join('');
  peer=new Peer(PRE+code,window.BJ_PEER||{});const p=peer;
  p.on('open',()=>{if(s!==session||tbl)return;role='host';tbl=new Table();tbl.join(myId,name(),Date.now());enter();push();
    loop=setInterval(()=>{const now=Date.now();let ch=false;
      for(const[c,l]of links)if(now-l.heard>15000){links.delete(c);c.close();tbl.drop(l.id,now);ch=true}
      if(tbl.tick(now)||ch)push()},200)});
  p.on('connection',c=>{if(links.size>=12)return c.close();
    c.on('data',m=>{if(s===session)receive(c,m)});
    const gone=()=>{const l=links.get(c);if(s!==session||!l)return;links.delete(c);tbl.drop(l.id,Date.now());push()};
    c.on('close',gone);c.on('error',gone)});
  p.on('disconnected',()=>setTimeout(()=>{if(s===session&&!p.destroyed&&p.disconnected)p.reconnect()},2000));
  p.on('error',e=>{if(s!==session)return;if(e.type==='unavailable-id'&&!tbl){p.destroy();return host()}if(!tbl)stop(netErr(e))});
}
function receive(c,m){
  if(!m||typeof m!=='object')return;const now=Date.now(),l=links.get(c);
  if(!l){
    if(m.t!=='hi')return;const no=x=>{c.send({t:'no',m:x});setTimeout(()=>c.close(),500)};
    if(m.v!==PROTO)return no('Mettez tous l\'app à jour pour jouer ensemble.');
    if(typeof m.id!=='string'||!/^[0-9a-f]{32}$/.test(m.id)||m.id===myId)return no('Connexion refusée.');
    if(!tbl.join(m.id,clean(m.name),now))return no('La table est pleine.');
    for(const[o,x]of links)if(x.id===m.id){links.delete(o);o.close()}
    links.set(c,{id:m.id,heard:now});return push();
  }
  l.heard=now;
  if(m.t==='p')return c.send({t:'p'});
  if(m.t==='bye'){links.delete(c);tbl.drop(l.id,now,true);c.close();return push()}
  apply(l.id,m,now);
}
function apply(id,m,now){
  if(m.t==='bet')tbl.bet(id,m.v);else if(m.t==='ready')tbl.ready(id,now);else if(m.t==='refill')tbl.refill(id);
  else if(m.t==='ins')tbl.insure(id,m.v===true,now);else if(m.t==='act')tbl.act(id,m.k,now);else return;push()}
function push(){const now=Date.now();for(const[c,l]of links)try{if(c.open)c.send({t:'st',s:tbl.view(l.id,now)})}catch(e){}update(tbl.view(myId,now))}

/* invité */
function join(){
  const s=session;peer=new Peer(window.BJ_PEER||{});const p=peer,mine=()=>s===session&&p===peer;let ended=false;
  const lost=t=>{if(!mine()||ended)return;ended=true;clearTimeout(opening);clearInterval(beat);p.destroy();
    if(role!=='guest')return stop(t);
    if(++tries>4)return stop('La table est fermée ou l\'hôte est parti.');
    $('n-msg').textContent='Reconnexion…';until=0;setTimeout(()=>{if(s===session)join()},2500)};
  opening=setTimeout(()=>lost('Connexion impossible. Essaie un autre réseau.'),role==='guest'?8000:20000);
  p.on('open',()=>{if(!mine())return;const c=conn=p.connect(PRE+code,{reliable:true});
    c.on('open',()=>{heard=Date.now();c.send({t:'hi',v:PROTO,id:myId,name:name()});
      beat=setInterval(()=>{if(Date.now()-heard>15000)return lost();try{c.send({t:'p'})}catch(e){}},4000)});
    c.on('data',m=>{if(!mine())return;heard=Date.now();
      if(m?.t==='end')return stop('L\'hôte a fermé la table.');
      if(m?.t==='no')return stop(String(m.m));
      if(m?.t==='st'&&m.s){clearTimeout(opening);tries=0;if(role!=='guest'){role='guest';enter()}update(m.s)}});
    c.on('close',()=>lost('La table s\'est fermée.'))});
  p.on('error',e=>lost(e.type==='peer-unavailable'?'Aucune table avec ce code.':netErr(e)));
}
const send=m=>{if(role==='host')apply(myId,m,Date.now());else if(conn?.open)conn.send(m)};

/* affichage */
function update(v){
  const old=V;V=v;until=v.left?Date.now()+v.left:0;const me=v.ps[v.me];
  if(!old||old.ph!==v.ph){if(v.ph==='bet'){bet=me?.bet||0;seen.clear()}
    if(v.ph==='done'&&me?.hands.length)me.net>0?[523,659,784].forEach((f,i)=>B.tone(f,.18,i*.09)):me.net<0&&B.tone(170,.2)}
  const my=v.ph==='play'&&v.cur.p===v.me,was=old&&old.ph==='play'&&old.cur.p===old.me;if(my&&!was)B.tone(620,.12);
  tip='';render()}
const row=(c,k)=>`<div class="row">${c.map((n,i)=>{const id=k+i+':'+n,isNew=!seen.has(id),fl=isNew&&seen.has(k+i+':-1');seen.add(id);
  const cls=fl?'flip':isNew?'new':'';return n<0?B.back(cls,isNew?i*150:0):B.cardSvg(n,cls,isNew&&!fl&&i<2?i*150:0)}).join('')}</div>`;
const RES=h=>h.res?{win:natural(h)?'Blackjack':'Gagné',push:'Égalité',lose:total(h.c).t>21?'Dépassé':'Perdu'}[h.res]:total(h.c).t>21?'Dépassé':'';
const hand=(h,p,j,big)=>{const act=V.ph==='play'&&V.cur.p===p&&V.cur.h===j;
  return `<div class="hand ${act?'on':h.res==='win'?'win':''}">${row(h.c,p+'/')}<div class="tag"><b>${B.show(h.c,h.done||h.res)}</b>${RES(h)||(big?' Mise '+B.fmt(h.bet):'')}</div></div>`};
const btn=(a,l,c='a',d)=>`<button data-n="${a}" class="${c}"${d?' disabled':''}>${l}</button>`;
function render(){
  const v=V,me=v.ps[v.me],my=v.ph==='play'&&v.cur.p===v.me;if(!me)return;
  const alone=v.ps.length===1;
  $('n-dealer').innerHTML=v.d.length?`${row(v.d,'d/')}<div class="tag">Croupier <b>${B.show(v.open?v.d:v.d.slice(0,1),v.open&&total(v.d).t>16)}</b></div>`:`<div class="row">${B.back('',0)}${B.back('',0)}</div><div class="tag">Croupier</div>`;
  $('n-seats').innerHTML=v.ps.map((p,i)=>i===v.me?'':`<div class="seat ${v.ph==='play'&&v.cur.p===i?'act':''} ${p.on?'':'off'} ${p.hands.length>1?'many':''}"><strong>${esc(p.name)}</strong><span>${B.fmt(p.bank)}</span>${
    p.hands.length?`<div class="hs">${p.hands.map((h,j)=>hand(h,i,j)).join('')}</div>`:`<div class="tag">${!p.on?'Déconnecté':v.ph==='bet'?p.ready?'Prêt, '+B.fmt(p.bet):'Mise…':'Attend'}</div>`}</div>`).join('')||`<div class="seat" style="max-width:320px;align-content:center"><strong>Personne d'autre pour l'instant</strong><span>Donne le code ${esc(code)} à tes amis</span></div>`;
  $('n-me').className='hand'+(me.hands.length>1?' many':'');
  $('n-me').innerHTML=(me.hands.length?`<div class="hs">${me.hands.map((h,j)=>hand(h,v.me,j,1)).join('')}</div>`:v.ph==='bet'?`<button id="spot" style="width:118px;height:118px" data-n="undo" aria-label="Mise ${bet}, toucher pour retirer un jeton"><div id="pile">${B.pile(bet)}</div><span>${bet?B.fmt(bet):'Mise'}</span></button>`:'')+
    `<div>${esc(me.name)}: <b>${B.fmt(me.bank-(v.ph==='bet'?bet:0))}</b> jetons</div>`;
  $('n-msg').textContent=v.ph==='bet'?me.ready?'En attente des autres':'Place ta mise':v.ph==='ins'?me.asked?'Les autres décident':'Une assurance?':
    v.ph==='play'?my?me.hands.length>1?`À toi, main ${v.cur.h+1} sur ${me.hands.length}`:'À toi de jouer':'Au tour de '+v.ps[v.cur.p].name:
    v.ph==='dealer'?'Le croupier joue':!me.hands.length?'Manche terminée':me.net>0?'Gagné! +'+B.fmt(me.net):me.net<0?'Perdu, −'+B.fmt(-me.net):'Égalité, mise rendue';
  let f='';
  if(v.ph==='bet')f=me.bank<5?btn('refill','Reprendre 1 000 jetons','p'):me.ready?btn('ready','Changer ma mise'):
    `<div id="chips">${B.CH.map(([x,c])=>`<button class="chip" data-chip="${x}" style="--c:${c}" aria-label="Ajouter ${x}"${bet+x>me.bank?' disabled':''}>${x}</button>`).join('')}</div><div class="g">${btn('clear','Effacer','a',!bet)}${btn('ready',alone?'Jouer':'Prêt','p',bet<5)}</div>`;
  else if(v.ph==='ins'&&!me.asked)f=`<div class="g">${btn('insNo','Non merci')}${btn('insYes','Assurer pour '+B.fmt(me.hands[0].bet/2),'p')}</div>`;
  else if(my){const h=me.hands[v.cur.h],two=h.c.length===2&&me.bank>=h.bet;
    f=`<div class="g">${btn('hit','Tirer','p')}${btn('stand','Rester','p')}</div><div class="g">${btn('double','Doubler','a',!two)}${btn('split','Séparer','a',!canSplit(h,me))}${btn('hint',tip||'Conseil',tip?'a tip':'a')}</div>`}
  $('n-foot').innerHTML=f;clock();
}
const canSplit=(h,me)=>h.c.length===2&&me.bank>=h.bet&&val(h.c[0])===val(h.c[1])&&me.hands.length<4;
const clock=()=>{const s=until&&V&&['bet','ins','play'].includes(V.ph)?Math.ceil((until-Date.now())/1000):0;$('n-time').textContent=s>0?s+' s':''};
setInterval(()=>{if(V)clock()},250);
const setBet=x=>{bet=x;send({t:'bet',v:x});B.tone(700,.04);render()};
function press(a){
  const me=V?.ps[V.me];if(!me)return;
  if(a==='undo'){if(V.ph==='bet'&&!me.ready&&bet)setBet(bet-[...B.CH].reverse().find(x=>x[0]<=bet)[0])}
  else if(a==='clear')setBet(0);
  else if(a==='refill'){bet=25;send({t:a})}
  else if(a==='ready')send({t:a});
  else if(a==='insYes'||a==='insNo')send({t:'ins',v:a==='insYes'});
  else if(V.ph==='play'&&V.cur.p===V.me){
    if(a==='hint'){const h=me.hands[V.cur.h];tip=B.NAMES[advise(h.c,V.d[0],h.c.length===2&&me.bank>=h.bet,canSplit(h,me))]+'!';render()}
    else{B.tick();send({t:'act',k:a})}}
}
$('game').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.disabled||!V)return;
  if(t.dataset.chip){const x=+t.dataset.chip;if(V.ph==='bet'&&bet+x<=V.ps[V.me].bank)setBet(bet+x)}else if(t.dataset.n)press(t.dataset.n)});
addEventListener('keydown',e=>{if($('game').hidden||$('net').hidden||e.ctrlKey||e.metaKey||e.repeat)return;
  const k={t:'hit',r:'stand',d:'double',s:'split',c:'hint'}[e.key.toLowerCase()];
  if(k)press(k);else if(e.key==='Enter'&&!e.target.closest('button')&&V?.ph==='bet'&&bet>=5)press('ready')});
}
