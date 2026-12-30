// Mode en ligne: liaison directe entre appareils (WebRTC). PeerJS sert seulement à se trouver avec le code.
'use strict';
{
const $=i=>document.getElementById(i),B=window.BJ,PRE='saroxh-blackjack-v1-',PROTO=2,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const myId=store('bj-id')||(()=>{const v=rnd(16).map(b=>b.toString(16).padStart(2,'0')).join('');store('bj-id',v);return v})();
const clean=n=>String(n).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g,'').trim().slice(0,14)||T('Joueur');
const available=typeof Peer==='function'&&BJ.online;
const C=Croupier($('n-scene'),'c2');window.V3?.dealer(C,'net');
const REACT=['Bien joué!','Ouch…','Chanceux!','Allez!','Haha!','Bonne partie'];
let peer,conn,tbl,links=new Map(),V=null,role=null,code='',loop,beat,heard=0,until=0,bet=0,tip='',seen=new Set(),lock,session=0,opening,mode=0,bubs={},dealing=false,lastSay=0,ended=false;

if(!available)$('netBtn').hidden=true;
const lobby=()=>{BJ.leaveHome();$('net').hidden=false;$('n-name').value||=store('bj-name')||'';say('');masks();stakes();$('n-av').querySelector('[aria-pressed=true]').scrollIntoView({inline:'center',block:'nearest'})};
$('netBtn').onclick=lobby;
$('n-back').onclick=()=>{stop();BJ.home()};
let stake=0;const stakes=()=>{const free=mode===0,b=B.S.bank;if(free&&b<STAKES[stake].min)stake=0;$('n-stk').innerHTML=STAKES.map((x,i)=>`<button data-stk="${i}" aria-pressed="${i===stake}"${free&&i&&b<x.min?' disabled':''}>${B.fmt(x.min)}</button>`).join('');$('n-stkt').textContent=free?T('Mise minimum {0}. Tu joues avec tes {1} jetons.',B.fmt(STAKES[stake].min),B.fmt(b)):T('Mise minimum {0}. Chacun reçoit {1} jetons, à part.',B.fmt(STAKES[stake].min),B.fmt(STAKES[stake].bank))};
$('n-stk').onclick=e=>{const b=e.target.closest('[data-stk]');if(!b)return;stake=+b.dataset.stk;SFX.chip();stakes()};
$('lobby').addEventListener('click',e=>{const m=e.target.dataset?.mode;if(m===undefined)return;mode=+m;document.querySelectorAll('#lobby [data-mode]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===mode));stakes()});
$('n-create').onclick=()=>{begin();host()};
const goJoin=()=>{const c=$('n-code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==5)return say('Le code a 5 caractères.');begin();code=c;join(20000,why=>stop(why))};
$('n-join').onclick=goJoin;$('n-code').onkeydown=e=>{if(e.key==='Enter')goJoin()};
/* Un seul porte-jetons: en partie libre, on joue avec les jetons du solo. Le solo est mis à jour à la fin de chaque manche. */
let mySum=0,known=0,owe=0,left='';
/* Ma place, gardée deux minutes: si l'app se ferme, on revient à la table. got: gains de cette table déjà comptés dans mes jetons. */
let got,seatT=0,fresh=false;const SEAT='bj-seat',KEEP=115000,
  keepSeat=now=>{if(!V||V.sp||V.ph==='over'||!now&&Date.now()-seatT<1500)return;seatT=Date.now();store(SEAT,JSON.stringify({code,t:seatT,got,v:V}))},
  dropSeat=()=>{got=undefined;try{localStorage.removeItem(SEAT)}catch(e){}},
  seat=()=>{try{const s=JSON.parse(store(SEAT));return s&&/^[A-Z0-9]{5}$/.test(s.code)&&s.v?.ps?.[s.v.me]&&Date.now()-s.t<KEEP?s:null}catch(e){return null}};
const leftFrom=c=>{try{const s=JSON.parse(store('bj-left'));return s?.code===c&&Date.now()-s.t<18e4}catch(e){return false}};
const wallet=()=>{const w={bank:B.S.bank,debt:B.S.debt||0,left:left===code||leftFrom(code),got};mySum=0;known=B.S.bank;owe=w.debt;return w},mine=v=>v&&!v.sp&&v.ps[v.me]?.own?v.ps[v.me]:null,inHand=v=>['ins','play','dealer'].includes(v.ph)&&(v.ps[v.me].hands.length>0||!!v.ps[v.me].fb?.live);
// Bonus, prêt ou niveau gagné pendant qu'on est assis: la table en est prévenue.
const track=()=>{if(!mine(V))return;const d=B.S.bank-known,b=B.S.debt||0;if(!d&&b===owe)return;mySum+=d;known=B.S.bank;owe=b;setTimeout(()=>send({t:'purse',sum:mySum,debt:owe}),0)};
const bankIn=v=>{const me=mine(v);if(!me)return;if(left||leftFrom(code)){left='';try{localStorage.removeItem('bj-left')}catch(e){}}track();me.bank=Math.max(0,me.bank+mySum-(me.sum||0));me.sum=mySum;if(!inHand(v)||v.ph==='done'){pocket(me.bank);got=me.led}};
const pocket=n=>{const s=B.S;if(s.bank===n)return;s.bank=known=n;s.st.top=Math.max(s.st.top,n-(s.debt||0));if(s.ph==='bet'&&s.bet>n){s.bet=0;s.side=null}B.save()};
// Partir en pleine manche: la mise est perdue, comme en quittant une vraie table.
$('n-quit').onclick=()=>{const me=mine(V);if(me){track();if(inHand(V)){pocket(me.bank);left=code}}dropSeat();stop('');if(left)store('bj-left',JSON.stringify({code:left,t:Date.now()}))};
const say=t=>$('n-err').textContent=T(t);
const busy=x=>['n-create','n-join','n-scan'].forEach(i=>$(i).disabled=x);
const name=()=>clean($('n-name').value);
const avatar=()=>{let a=+store('bj-av');if(store('bj-av')===null||!(a>=0&&a<12)){a=rnd(1)[0]%12;store('bj-av',String(a))}return a},avOf=p=>Number.isInteger(p.av)?p.av%12:parseInt(String(p.tag).slice(0,6),16)%12||0;
const masks=()=>{const a=avatar();$('n-av').innerHTML=YOKAI.MASKS.map((_,i)=>`<button data-av="${i}" aria-pressed="${i===a}" aria-label="${T('Ton masque')} ${i+1}">${YOKAI.mask(i)}</button>`).join('')};
$('n-av').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;store('bj-av',b.dataset.av);SFX.pop();const x=$('n-av').scrollLeft;masks();$('n-av').scrollLeft=x};

/* invitation: affichage et lecture du code QR */
BJ.qr=txt=>{const q=qrcode(0,'M');q.addData(txt);q.make();const n=q.getModuleCount();let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
  return`<svg viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="${T('Code QR de la table')}" shape-rendering="crispEdges"><path d="M0 0h${n+8}v${n+8}H0z" fill="#fff"/><path d="${d}"/></svg>`};
$('n-invite').onclick=()=>{$('n-qr').innerHTML=BJ.qr('blackjack://table/'+code);$('n-big').textContent=code;$('n-dlg').showModal()};
$('n-copy').onclick=async e=>{const b=e.currentTarget;let ok=true;try{await navigator.clipboard.writeText(T('Rejoins ma table de blackjack avec le code {0}',code))}catch(x){ok=false}
  b.textContent=T(ok?'Copié':'Copie impossible');setTimeout(()=>b.textContent=T('Copier le code'),1800)};
$('n-scan').onclick=()=>BJ.scan(t=>{const c=readCode(t);if(!c)return false;$('n-cdlg').close();enterBy(c);return true});
const readCode=t=>/^blackjack:\/\/table\/([A-Z0-9]{5})$/.exec(String(t))?.[1];
const enterBy=c=>{if(role)return BJ.toast('Quitte d\'abord ta table actuelle.');lobby();$('n-code').value=c;if($('n-name').value.trim())goJoin();else say('Entre ton nom, puis touche Rejoindre.')};
if(!navigator.mediaDevices?.getUserMedia)$('n-scan').hidden=true;
let cam;const camOff=()=>{cam?.getTracks().forEach(t=>t.stop());cam=null;$('n-cam').srcObject=null};
$('n-cdlg').addEventListener('close',camOff);
BJ.scan=async use=>{const dlg=$('n-cdlg'),v=$('n-cam');$('n-cmsg').textContent=T('Vise le code QR affiché sur l\'appareil de ton ami.');dlg.showModal();
  try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(!dlg.open)return st.getTracks().forEach(t=>t.stop());cam=st;v.srcObject=st;await v.play()}
  catch(e){$('n-cmsg').textContent=T('Caméra inaccessible. Autorise-la dans les réglages, ou tape le code.');return}
  const k=document.createElement('canvas'),g=k.getContext('2d',{willReadFrequently:true});
  const look=()=>{if(!cam)return;if(v.videoWidth){const z=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));k.width=v.videoWidth*z;k.height=v.videoHeight*z;g.drawImage(v,0,0,k.width,k.height);
      const f=g.getImageData(0,0,k.width,k.height),c=jsQR(f.data,k.width,k.height)?.data;if(c&&use(c)){SFX.pop();SFX.buzz(true);return dlg.close()}}
    setTimeout(look,160)};look()};
/* lien blackjack://table/CODE ouvert depuis l'appareil photo du téléphone */
if(typeof capacitorExports!=='undefined'&&window.Capacitor?.isNativePlatform?.()){const app=capacitorExports.registerPlugin('App'),go=u=>{const c=readCode(u);if(c)enterBy(c)};
  app.addListener('appUrlOpen',e=>go(e.url));app.addListener('backButton',()=>{ // bouton Retour d'Android
    const d=document.querySelector('dialog[open]');if(d)return d.close();if(role)return BJ.toast('Touche Quitter pour partir.');if(!$('net').hidden)return $('n-back').click();if($('home').hidden)return Anim.doors(BJ.home);app.minimizeApp()});
  app.getLaunchUrl().then(r=>r?.url&&go(r.url)).catch(()=>{})}

/* reprendre sa table après une fermeture de l'app: on montre la dernière image connue, puis on se rassoit (ou on reprend la table si l'hôte n'est plus là) */
const offer=()=>{const s=!role&&seat(),b=$('h-back');b.hidden=!s;if(s)b.lastElementChild.textContent=T('Reprendre la table {0}',s.code)};
$('h-back').onclick=()=>{const s=seat();$('h-back').hidden=true;if(!s)return BJ.toast('Cette table est fermée.');BJ.leaveHome();$('net').hidden=false;stop();$('n-name').value=store('bj-name')||'';code=s.code;got=s.got;fresh=true;left='';known=B.S.bank;mySum=0;owe=B.S.debt||0;role='guest';V=s.v;V.me=s.v.me;enter();render();recover()};
setInterval(()=>{if(!$('home').hidden)offer()},1000);
function begin(){stop();store('bj-name',name());busy(true);say('Connexion…')}
function kill(){clearInterval(loop);clearInterval(beat);clearTimeout(opening);const p=peer;peer=conn=null;links.clear();return p}
function stop(msg){
  try{if(role==='guest'&&conn?.open)conn.send({t:'bye'});for(const c of links.keys())c.send({t:'end'})}catch(e){}
  session++;const p=kill();setTimeout(()=>p?.destroy(),150);C.stop();Stage.stopPay();Anim.still($('n-scene'));Anim.light(document.querySelector('#game main'));SFX.ambience(false);MUSIC.stop();MUSIC.reset();$('n-rit').hidden=true;tbl=V=role=null;ended=away=false;bubs={};seen.clear();
  lock?.release?.().catch(()=>{});lock=null;busy(false);for(const d of['n-dlg','n-rdlg'])$(d).close();$('game').hidden=true;$('lobby').hidden=false;if(msg!==undefined)say(msg)}
function enter(){SFX.ambience(B.S.theme==='casino');MUSIC.start();busy(false);say('');$('lobby').hidden=true;$('game').hidden=false;Anim.doors();BJ.level();$('n-title').textContent='Table '+code;awake()}
const awake=async()=>{try{lock=await navigator.wakeLock?.request('screen')}catch(e){}};
/* Un téléphone fige l'app en arrière-plan: l'hôte passe alors la table à un invité, puis se rassoit à son retour. */
const mobile=window.BJ_MOBILE||!!window.Capacitor?.isNativePlatform?.();let away=false;
let probe=null;const poke=()=>{if(role!=='guest'||!conn?.open||!probe)return;const h=heard,f=probe;try{conn.send({t:'p'})}catch(e){return f()}setTimeout(()=>{if(probe===f&&heard===h)f()},3000)}; // au retour ou après un changement de réseau, on n'attend pas quinze secondes
addEventListener('online',poke);
document.addEventListener('visibilitychange',()=>{if(document.hidden)keepSeat(true);else if(!away)poke();
  if(document.hidden){if(!mobile||role!=='host'||!tbl||!links.size)return;
    for(const c of links.keys())try{c.send({t:'end'})}catch(e){}
    const p=kill();setTimeout(()=>p?.destroy(),100);tbl=null;role='guest';away=true;return}
  if(away){away=false;if(V)recover()}
  if(role)awake()});
addEventListener('pagehide',()=>{keepSeat(true);peer?.destroy()});
const netErr=e=>['network','server-error','socket-error','socket-closed'].includes(e.type)?'Pas de connexion au service en ligne. Vérifie ton Internet.':'Connexion impossible. Essaie un autre réseau.';

/* hôte. Le service de PeerJS n'accepte qu'un appareil par code: c'est lui qui départage deux hôtes. */
function host(){
  const s=session;code=rnd(5).map(b=>ABC[b%ABC.length]).join('');
  serve(()=>{const t=new Table(code,mode,stake);t.join(myId,name(),Date.now(),avatar(),wallet()).ver=VERSION;return t},(why,e)=>{if(s!==session)return;e?.type==='unavailable-id'?host():stop(netErr(e||{}))});
}
function serve(make,fail){
  kill()?.destroy();const s=session,p=peer=new Peer(PRE+code,window.BJ_PEER||{}),mine=()=>s===session&&p===peer;let up=false;
  opening=setTimeout(()=>{if(mine()&&!up){p.destroy();fail('delai')}},10000);
  p.on('open',()=>{if(!mine()||up)return;up=true;clearTimeout(opening);tbl=make();const first=role!=='host'&&!V;role='host';ended=false;if(first)enter();push();
    loop=setInterval(()=>{const now=Date.now();let ch=false;
      for(const[c,l]of links)if(now-l.heard>15000){links.delete(c);c.close();tbl.drop(l.id,now);ch=true}
      if(tbl.tick(now)||ch)push()},200)});
  p.on('connection',c=>{if(links.size>=12)return c.close();
    c.on('data',m=>{if(mine()&&tbl)receive(c,m)});
    const gone=()=>{const l=links.get(c);if(!mine()||!l||!tbl)return;links.delete(c);tbl.drop(l.id,Date.now());push()};
    c.on('close',gone);c.on('error',gone)});
  p.on('disconnected',()=>setTimeout(()=>{if(mine()&&up&&!p.destroyed&&p.disconnected)p.reconnect()},2000));
  p.on('error',e=>{if(!mine())return;if(!up){clearTimeout(opening);p.destroy();return fail('refus',e)}
    if(e.type==='unavailable-id'){tbl=null;role='guest';recover()}}); // un invité a repris la table pendant mon absence: je redeviens invité
}
const isVer=v=>/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(String(v));
function receive(c,m){
  if(!m||typeof m!=='object')return;const now=Date.now(),l=links.get(c);
  if(!l){
    if(m.t!=='hi')return;const no=x=>{c.send({t:'no',m:x});setTimeout(()=>c.close(),500)};
    if(m.v!==PROTO){c.send({t:'no',m:'Vos versions sont différentes. Mettez tous l\'app à jour.',ver:VERSION});return setTimeout(()=>c.close(),500)}
    if(typeof m.id!=='string'||!/^[0-9a-f]{32}$/.test(m.id)||m.id===myId)return no('Connexion refusée.');
    if(tbl.stake&&!(m.sp>=1))return no('Cette table demande la version 3.1 du jeu.'); // les anciennes versions ne connaissent que la mise de 5
    const p=m.sp===2&&!tbl.players.some(p=>p.id===m.id)?'full':tbl.join(m.id,clean(m.name),now,m.av,m.w); // sp 2: il regardait déjà, il ne s'assoit pas tout seul
    if(typeof p==='string'&&m.sp>=1){for(const[o,x]of links)if(x.id===m.id){links.delete(o);o.close()}links.set(c,{id:m.id,heard:now,said:0,spec:true,name:clean(m.name),av:m.av});return push()} // plus de place: il regarde
    if(p==='full')return no('La table est pleine.');if(p==='tour')return no('Le tournoi est déjà commencé.');
    for(const[o,x]of links)if(x.id===m.id){links.delete(o);o.close()}
    p.ver=isVer(m.ver)?m.ver:undefined;links.set(c,{id:m.id,heard:now,said:0});BJ.outdated(String(m.ver));return push();
  }
  l.heard=now;
  if(m.t==='p')return c.send({t:'p'});
  if(m.t==='wk'){BJ.amis?.merge(m.l);return gossip()}
  if(l.spec){if(m.t==='sit'){const p=tbl.join(l.id,l.name,now,l.av,m.w);if(typeof p==='object')l.spec=false;return push()}if(m.t!=='bye')return}
  if(m.t==='bye'){links.delete(c);tbl.drop(l.id,now,true);c.close();return push()}
  if(m.t==='re'){if(now-l.said<900)return;l.said=now}
  apply(l.id,m,now);
}
function apply(id,m,now){
  if(m.t==='re'){const p=tbl.players.findIndex(x=>x.id===id);if(!REACT[m.k]||p<0)return;for(const c of links.keys())if(c.open)c.send({t:'re',p,k:m.k});return bubble(p,m.k)}
  if(m.t==='bet')tbl.bet(id,m.v);else if(m.t==='fb')tbl.side(id,String(m.p),m.v);else if(m.t==='ready')tbl.ready(id,now);else if(m.t==='refill')tbl.refill(id);else if(m.t==='purse')tbl.purse(id,m.sum,m.debt);else if(m.t==='again')tbl.again(id);
  else if(m.t==='ins')tbl.insure(id,m.v===true,now);else if(m.t==='act')tbl.act(id,m.k,now);else return;push()}
/* classement de la semaine: chacun envoie ce qu'il sait, l'hôte le fait suivre */
let gosT=0;const gossip=()=>{if(gosT||!BJ.amis)return;gosT=setTimeout(()=>{gosT=0;const m={t:'wk',l:BJ.amis.pack()};if(role==='host')for(const c of links.keys())try{if(c.open)c.send(m)}catch(e){}if(role==='guest'&&conn?.open)conn.send(m)},700)};
function push(){const now=Date.now(),spec=[...links.values()].filter(l=>l.spec).length,see=id=>({...tbl.view(id,now),spec});for(const[c,l]of links)try{if(c.open)c.send({t:'st',s:see(l.id)})}catch(e){}update(see(myId))}

/* invité */
function join(ms,fail){
  kill()?.destroy();const s=session,p=peer=new Peer(window.BJ_PEER||{}),mine=()=>s===session&&p===peer;let over=false,seated=false;
  const lost=why=>{if(!mine()||over)return;over=true;if(probe===lost)probe=null;clearTimeout(opening);clearInterval(beat);p.destroy();seated?recover():fail(why)};
  opening=setTimeout(()=>lost('Connexion impossible. Essaie un autre réseau.'),ms);
  p.on('open',()=>{if(!mine())return;const c=conn=p.connect(PRE+code,{reliable:true});
    c.on('open',()=>{heard=Date.now();probe=lost;c.send({t:'hi',v:PROTO,ver:VERSION,id:myId,name:name(),av:avatar(),sp:V?.sp?2:1,w:wallet()});
      beat=setInterval(()=>{if(Date.now()-heard>15000)return lost();try{c.send({t:'p'})}catch(e){}},4000)});
    c.on('data',m=>{if(!mine()||over)return;heard=Date.now();
      if(m?.t==='no'){dropSeat();stop(String(m.m));if(isVer(m.ver))versions([{name:T('Ton ami'),ver:m.ver}]);return}
      if(m?.t==='wk')return BJ.amis?.merge(m.l);
      if(m?.t==='end'){ended=true;return lost()}
      if(m?.t==='re'){if(REACT[m.k]&&V?.ps[m.p])bubble(m.p,m.k);return}
      if(m?.t==='st'&&m.s){clearTimeout(opening);seated=true;ended=fresh=false;const first=!V;role='guest';if(first){if(m.s.stake)BJ.toast(T('Mise minimum: {0}',B.fmt((STAKES[m.s.stake]||STAKES[0]).min)),true);enter();BJ.outdated(String(m.s.ver))}update(m.s)}});
    c.on('close',()=>lost('La table s\'est fermée.'))});
  p.on('error',e=>lost(e.type==='peer-unavailable'?'Aucune table avec ce code.':netErr(e)));
}
/* L'hôte ne répond plus: revenir à la table, sinon la reprendre chacun son tour selon l'ordre des sièges. */
function recover(){
  if(V.sp){const s=session,t0=Date.now(),again=()=>{if(s!==session)return;if(Date.now()-t0>110000)return dropSeat(),stop('La table s\'est fermée.');join(7000,()=>setTimeout(again,1500))};until=0;$('n-msg').textContent=T('L\'hôte ne répond plus…');$('n-foot').innerHTML='';return setTimeout(again,900)} // un spectateur ne reprend jamais la table
  const s=session,t0=Date.now(),rank=V.ps.filter((p,i)=>p.on&&i!==V.host&&i<V.me).length,old=V.host===V.me;
  let skip=ended&&!old;ended=false;until=0;$('n-msg').textContent=T('L\'hôte ne répond plus…');$('n-foot').innerHTML='';$('n-time').textContent='';
  const step=()=>{if(s!==session)return;if(Date.now()-t0>110000)return dropSeat(),stop('La table s\'est fermée.');
    if(skip){skip=false;return setTimeout(claim,500+rank*4000)}join(7000,claim)};
  const claim=()=>{if(s!==session)return;if(Date.now()-t0<rank*4000)return setTimeout(step,800);
    serve(()=>{const t=Table.restore(V,code,myId,Date.now());if(fresh)t.join(myId,name(),Date.now(),avatar(),wallet());fresh=false;const p=t.find(myId);if(p)p.ver=VERSION;return t},()=>setTimeout(step,1200))};
  step();
}
Stage.gestures(document.querySelector('#game main'),e=>!window.V3?.busy()&&(!e||!window.V3?.live('net')||e.clientY>innerHeight*.42)&&B.S.gest&&V&&myTurn(V)&&!document.querySelector('dialog[open]'),k=>press(k));
const send=m=>{if(role==='host'&&tbl)apply(myId,m,Date.now());else if(conn?.open)conn.send(m)};
function bubble(p,k){const me=bubs[p]={k};SFX.pop();render();setTimeout(()=>{if(bubs[p]===me){delete bubs[p];if(V)render()}},2600)}

/* suspense: la carte arrive cachée, la salle se tait, puis elle se retourne; le total ne s'affiche qu'après */
let held=null,veiled=null,susN=0;
function suspense(old,v){
  const on=v.sus&&v.ph==='dealer'&&Anim.full();Anim.still($('n-scene'),on);if(on)$('game').classList.add('slow');else setTimeout(()=>{if(!(V?.sus&&V.ph==='dealer'))$('game').classList.remove('slow')},900);
  if(old&&old.d.length===v.d.length&&old.open===v.open&&old.ph===v.ph)return; // rien de neuf chez le croupier
  const id=++susN;held=veiled=null;if(!on||!v.open||!old||old.d.length<2)return;
  const n=!old.open?v.d[1]:v.d.length>old.d.length?v.d.at(-1):null;if(n===null)return;held=veiled=n;MUSIC.hush(1800);SFX.thump(old.open?62:undefined);
  (async()=>{await Anim.nap(old.open?850:450);if(id!==susN||!V)return;held=null;C.reveal();render();await(window.V3?.live('net')?Promise.race([V3.turned(n),new Promise(r=>setTimeout(r,2600))]):Anim.nap(350));if(id!==susN||!V)return;veiled=null;SFX.flip();render();if(queued){const q=queued;setTimeout(()=>{if(id===susN&&V&&queued===q)update(q)},250)}})();
}

/* une main dépasse 21: tout le monde le voit */
function busts(old,v){if(!old||v.ph!=='play'||old.ph!=='play')return;v.ps.forEach((p,i)=>p.hands.forEach((h,j)=>{const t=total(h.c).t,b=old.ps[i]?.hands[j];if(t<22||!b||total(b.c).t>21)return;
  const s=session;setTimeout(()=>{if(s!==session||!V)return;SFX.thump(70);if(i===v.me&&!v.sp)SFX.buzz();else SFX.lose?.();C.mood('joy',1800)},800)}))}

/* versions différentes: on joue quand même, mais on le dit, avec le bouton pour se mettre à jour */
const minor=v=>String(v).split('.').slice(0,2).join('.'),older=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]<y[i];return false};
const versions=L=>{const top=L.map(x=>x.ver).reduce((a,b)=>older(a,b)?b:a,VERSION),me=older(VERSION,top);
  $('ve-b').innerHTML=`<ul class="vers"><li><b></b><span>${VERSION}</span></li>${L.map(()=>'<li><b></b><span></span></li>').join('')}</ul><p>${T(me?'Ta version est plus ancienne. Mets-la à jour, puis reviens: ta place est gardée deux minutes.':'Demande à tes amis d\'installer la version {0}. Leur progression est gardée.',top)}</p><button class="x full" data-ve="${me?'maj':'link'}">${T(me?'Mettre à jour':'Copier le lien à envoyer')}</button>`;
  $('ve-b').querySelectorAll('li').forEach((li,i)=>{li.firstChild.textContent=i?L[i-1].name:T('Toi');if(i)li.lastChild.textContent=L[i-1].ver;if(older(i?L[i-1].ver:VERSION,top))li.className='old'});if(me)BJ.outdated(top);$('n-ver').showModal()};
$('n-ver').addEventListener('click',async e=>{const b=e.target.closest('[data-ve]');if(!b)return;if(b.dataset.ve==='maj'){$('n-ver').close();return $('majBtn').onclick()}
  let ok=true;try{await navigator.clipboard.writeText('https://github.com/Saroxh/blackjack/releases/latest')}catch(x){ok=false}b.textContent=T(ok?'Copié':'Copie impossible')});
let told=new Set();const who3=v=>{const L=v.ps.filter((p,i)=>i!==v.me&&p.on).map(p=>({name:p.name,tag:p.tag,ver:isVer(p.ver)?p.ver:v.ps[v.host]?.tag===p.tag&&isVer(v.ver)?v.ver:null})).filter(p=>p.ver&&minor(p.ver)!==minor(VERSION)&&!told.has(code+p.tag+p.ver));if(!L.length)return;L.forEach(p=>told.add(code+p.tag+p.ver));
  if(L.some(p=>older(VERSION,p.ver)))setTimeout(()=>{if(V&&!document.querySelector('dialog[open]'))versions(L)},1200);else setTimeout(()=>BJ.toast(T('{0} joue avec la version {1}. Les nouveautés ne marchent pas toutes avec cette personne.',L[0].name,L[0].ver),true),1500)};

/* parier sur la manche d'un ami */
let fbP=-1,fbV=0;const LVL=()=>STAKES[V?.stake]||STAKES[0],canFb=v=>v.f&&!v.tour&&!v.sp&&v.ph==='bet'&&!v.shuf,fbMax=()=>V.ps[V.me].bank-bet;
function fbDraw(){const p=V?.ps[fbP];if(!p||!canFb(V))return $('n-fb').close();$('fb-t').textContent=T('Parier sur {0}',p.name);$('fb-b').innerHTML=`<p>${T('Si sa manche est gagnante, tu gagnes autant que ton pari. Égalité: pari rendu.')}</p><div class="fbv">${B.pile(fbV)}<b>${B.fmt(fbV)}</b></div><div id="fb-c">${LVL().chips.map(x=>`<button class="chip" data-fc="${x}" style="--c:${B.cc(x)}" aria-label="${T(`Ajouter ${x}`)}"${fbV+x>fbMax()?' disabled':''}>${B.lab(x)}</button>`).join('')}</div><div class="g"><button data-fx="0">${T('Effacer')}</button><button class="x" data-fx="1">${T('Valider')}</button></div>`}
$('fb-b').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!V)return;if(b.dataset.fc){fbV+=+b.dataset.fc;SFX.chip();SFX.buzz();return fbDraw()}if(b.dataset.fx==='0'){fbV=0;return fbDraw()}const p=V.ps[fbP];if(p)send({t:'fb',p:p.tag,v:fbV});$('n-fb').close()});

/* affichage */
let queued=null;
function update(v){
  // Appareil lent: on finit de retourner la carte avant de montrer la suite.
  if(veiled!==null&&V&&(v.d.length!==V.d.length||v.ph!==V.ph)&&v.ph!=='bet'){queued=v;return}queued=null;
  $('game').dataset.role=role;if(!v.ps.length)return;
  // Spectateur: on voit la table depuis la place du premier joueur, sans y toucher.
  v.sp=v.me<0;if(v.sp)v.me=0;const old=V;who3(v);if(v.sp&&!old?.sp)BJ.toast(v.tour?.r?'Le tournoi est déjà commencé: tu regardes la partie.':'La table est pleine: tu regardes la partie.');bankIn(v);V=v;until=v.left?Date.now()+v.left:0;const me=v.sp?null:v.ps[v.me];
  if(!old||old.ph!==v.ph||old.sp&&!v.sp){if(v.ph==='bet'){bet=me?.bet||0;seen.clear()}
    if(v.ph==='done'&&me?.hands.length&&old){if(me.net>0)me.hands.some(natural)?0:MUSIC.win();else if(me.net<0)MUSIC.lose(me.hands.every(h=>total(h.c).t>21));B.level();if(me.net>0){SFX.buzz(true);if(me.hands.some(natural)){const M=document.querySelector('#game main');MUSIC.hush(500);Anim.flash(M,()=>{MUSIC.drop(true);B.level();SFX.big();Stage.party(M);Anim.paint(M,'bj')})}else if(total(v.d).t>21)Anim.paint(document.querySelector('#game main'),'dbust')}else if(me.net<0&&me.hands.every(h=>total(h.c).t>21)){const M=document.querySelector('#game main');Stage.shake(M);Anim.paint(M,'bust')}B.round({hands:me.hands,d:v.d,net:me.net,online:true,own:me.own});BJ.amis?.round(me,v);BJ.moment?.(me.hands.map(h=>({c:[...h.c],bet:h.bet,res:h.res,dbl:!!h.dbl,pay:payout(h,v.d)})),v.d,me.net,1);if(me.own){const g=B.garnish(me.net);if(g&&B.S.debt)setTimeout(()=>B.toast(T('Prêt remboursé: {0}. Reste {1}.',B.fmt(g),B.fmt(B.S.debt)),true),1600);B.save()}}
    if(v.ph==='over'&&old&&!v.sp&&ranks(v)[0].i===v.me){SFX.big();if(v.ps.length>1){BJ.count(v.tour?.duel?'duo':'tour');BJ.xp(100);BJ.check()}}}
  if(old&&v.ps[v.host]&&old.ps[old.host]&&v.ps[v.host].tag!==old.ps[old.host].tag)B.toast(v.host===v.me&&!v.sp?'L\'hôte est parti. Tu tiens maintenant la table.':T('{0} tient maintenant la table.',v.ps[v.host].name),v.host!==v.me||v.sp);
  if(old&&v.ps.length>old.ps.length&&v.me!==v.ps.length-1)SFX.pop();
  const enters=!old||old.ph!==v.ph;dealing=!!old&&old.ph==='bet'&&v.d.length>0;
  if(enters&&v.ph==='bet'){C.mood();C.look();C.say('Faites vos jeux')}else if(dealing)C.say('Rien ne va plus');
  if(v.shuf&&!old?.shuf)Stage.shuffle($('n-scene'),C,{cut:false,host:$('n-rit')});
  Stage.rack($('n-scene'),v.deck||312,312);if(old&&old.ph==='done'&&v.ph==='bet')Stage.sweep($('n-scene'),[$('n-dealer'),$('n-seats'),$('n-me')]);if(old&&old.ph==='done'&&v.ph!=='done')Stage.stopPay();
  if(v.open&&old&&!old.open&&!v.sus)setTimeout(C.reveal,30);
  suspense(old,v);
  if(v.ph==='done'&&enters&&old){const t=total(v.d).t;setTimeout(()=>C.react(me?.hands.some(natural)&&me.net>0?'bj':t>21?'bust':me?.net>0?'win':me?.net<0?'lose':'nod'),120);C.look(0,.6);if(t>21){C.mood('joy',3000);C.say('Je dépasse!')}else C.say(bj(v.d)?'Blackjack!':t+' pour la banque')}
  if(v.ph==='play'){const q=(v.ps.length+v.cur.p-v.me)%v.ps.length;C.look(q?(v.cur.p<v.me?-1.8:1.8):0,1.6)}
  const my=myTurn(v),was=old&&old.ph==='play'&&old.cur.p===old.me;if(my&&!was){SFX.turn();SFX.buzz()}
  if(dealing)$('game').style.setProperty('--ld',(v.ps.length+1)*2*.23+.35+'s');
  if(old&&!v.tour)v.ps.forEach((p,i)=>{const q=old.ps.find(x=>x.tag===p.tag);if(p.debt>0&&q&&!q.debt&&(i!==v.me||v.sp))B.toast(T('{0} emprunte à Bakeneko.',p.name),true)});
  if(v.ph==='done'&&old&&old.ph!=='done'&&me?.fb&&me.fb.n!==undefined){const q=v.ps.find(p=>p.tag===me.fb.t);if(q)setTimeout(()=>B.toast(T('Pari sur {0}: {1}',q.name,me.fb.n>0?'+'+B.fmt(me.fb.n):me.fb.n<0?'−'+B.fmt(-me.fb.n):T('rendu')),true),2300)}
  if(!old||v.ph==='done'&&old.ph!=='done'||old.ps.length!==v.ps.length)gossip();keepSeat(!old||old.ph!==v.ph);if($('n-fb').open)fbDraw();
  busts(old,v);track();
  tip='';render();dealing=false;if(v.ph==='done'&&enters&&old)payAll(v)}
// Chaque mise part vers la banque ou revient payée devant son joueur.
function payAll(v){const L=[];v.ps.forEach((p,i)=>{const root=i===v.me?$('n-me'):$('n-seats').children[i-(i>v.me)];if(!root)return;const to=root.querySelector(i===v.me?'#n-say':'strong');[...root.querySelectorAll('.hand')].forEach((el,j)=>{const h=p.hands[j];if(h)L.push({el,bet:h.bet,res:h.res,pay:payout(h,v.d),to})})});Stage.pay($('n-scene'),L,h=>{const b=Stage.box(h.to);return b&&Stage.spot(b.x+b.w/2,b.y+b.h/2,24)})}
// À la donne, le croupier sert chaque joueur à tour de rôle, puis lui-même, deux fois.
const row=(c,k,seat=0)=>`<div class="row">${c.map((n,i)=>{const id=k+i+':'+n,isNew=!seen.has(id),fl=isNew&&seen.has(k+i+':-1');seen.add(id);
  const cls=fl?'flip':isNew?'new':'',d=dealing&&i<2?(i*(V.ps.length+1)+seat)*230*B.pace():0;return n<0?B.back(cls,d):B.cardSvg(n,cls,d)}).join('')}</div>`;
const RES=h=>T(h.res?{win:natural(h)?'Blackjack':'Gagné',push:'Égalité',lose:total(h.c).t>21?'Dépassé':'Perdu'}[h.res]:total(h.c).t>21?'Dépassé':'');
const over21=h=>total(h.c).t>21;
const hand=(h,p,j,big)=>{const act=V.ph==='play'&&V.cur.p===p&&V.cur.h===j,k='x'+p+'/'+j,bs=over21(h)&&!h.res,fresh=bs&&!seen.has(k);if(bs)seen.add(k);
  return `<div class="hand ${bs?'bust':act?'on':h.res==='win'?'win':''}">${bs?`<span class="bst${fresh?' new':''}">${T('Dépassé')}!</span>`:''}${row(h.c,p+'/',p)}<div class="tr"><div class="stake">${B.stake(h.bet)}</div><div class="tag ${dealing?'late':''}"><b>${B.show(h.c,h.done||h.res)}</b>${RES(h)||(big?' '+T('Mise '+B.fmt(h.bet)):'')}</div></div></div>`};
const btn=(a,l,c='a',d)=>`<button data-n="${a}" class="${c}"${d?' disabled':''}>${T(l)}</button>`;
const ranks=v=>v.ps.map((p,i)=>({i,p})).sort((a,b)=>b.p.on-a.p.on||b.p.bank-a.p.bank); // un joueur parti passe derrière
const bub=i=>bubs[i]?`<div class="bub">${T(REACT[bubs[i].k])}</div>`:'';
function render(){
  const v=V,me=v.ps[v.me],my=myTurn(v);if(!me)return;if(v.sp)bet=me.ready?me.bet:0;const mk=p=>YOKAI.mask(avOf(p));
  const alone=v.ps.length===1,tour=v.tour,over=v.ph==='over',LV=STAKES[v.stake]||STAKES[0],out=tour&&me.bank<LV.min;
  $('n-dealer').hidden=$('n-seats').hidden=over;$('game').classList.toggle('over',over);
  if(over){window.V3?.net({v,bet:0});$('n-time').textContent='';let last=0;const R=ranks(v);$('n-me').className='hand';$('n-me').innerHTML=`<ol class="rank">${R.map(({p,i},k)=>{if(!k||p.bank!==R[k-1].p.bank||p.on!==R[k-1].p.on)last=k+1;return`<li><b>${last}</b><span>${esc(p.name)}${i===v.me?' '+T('(toi)'):p.on?'':' '+T('(parti)')}</span><b>${B.fmt(p.bank)}</b></li>`}).join('')}</ol>`;
    $('n-msg').textContent=R[0].i===v.me?T('Tu gagnes le tournoi!'):T('{0} gagne le tournoi',R[0].p.name);$('n-foot').innerHTML=v.host===v.me?btn('again','Nouveau tournoi','p'):`<p style="text-align:center;margin:0">${T('L\'hôte peut lancer un nouveau tournoi.')}</p>`;return}
  $('n-dealer').innerHTML=v.d.length?`${row(v.d.map(n=>n===held?-1:n),'d/',v.ps.length)}<div class="tag ${dealing?'late':''}">${T('Croupier')} <b>${B.show(v.open?v.d.filter(n=>n!==veiled):v.d.slice(0,1),v.open&&veiled===null&&total(v.d).t>16)}</b></div>`:`<div class="row">${B.back('ph',0)}${B.back('ph',0)}</div><div class="tag">${T('Croupier')}</div>`;
  $('n-seats').innerHTML=v.ps.map((p,i)=>i===v.me?'':`<div class="seat ${v.ph==='play'&&v.cur.p===i?'act':''} ${p.on?'':'off'} ${p.hands.length>1?'many':''}">${bub(i)}<strong>${mk(p)}${esc(p.name)}</strong>${v.ps.filter(q=>q.fb?.t===p.tag).map(q=>`<em class="fb">${esc(q.name)}: ${B.fmt(q.fb.v)}</em>`).join('')}<span${p.hands.length?' class="bv"':''}>${p.hands.length?T('Mise '+B.fmt(p.hands.reduce((a,h)=>a+h.bet,0))):B.fmt(p.bank)}</span>${
    p.hands.length?`<div class="hs">${p.hands.map((h,j)=>hand(h,i,j)).join('')}</div>`:`<div class="tag">${T(p.bk?'Se reconnecte…':!p.on?'Déconnecté':tour&&p.bank<LV.min?'Éliminé':v.ph==='bet'?p.ready?'Prêt, '+B.fmt(p.bet):'Mise…':'Attend')}</div>${canFb(v)&&p.on&&p.bank>=LV.min?`<button data-fb="${i}">${T(me.fb?.t===p.tag?'Changer':'Parier')}</button>`:''}`}</div>`).join('')||`<div class="seat alone" style="max-width:320px;align-content:center;min-height:72px"><strong>${T('Personne d\'autre pour l\'instant')}</strong><span>${T('Touche Inviter pour partager la table')}</span></div>`;
  $('n-me').className='hand'+(me.hands.length>1?' many':'');
  $('n-me').innerHTML=(me.hands.length?`<div class="hs">${me.hands.map((h,j)=>hand(h,v.me,j,1)).join('')}</div>`:v.ph==='bet'&&!out&&!v.sp?`<button id="spot" style="width:118px;height:118px" data-n="undo" aria-label="${T(`Mise ${bet}, toucher pour retirer un jeton`)}"><div id="pile">${B.pile(bet)}</div><span>${bet?B.fmt(bet):T('Mise')}</span></button>`:'')+
    `<div id="n-say">${bub(v.me)||`<span>${mk(me)}${esc(me.name)}: <b id="n-bank">${B.fmt(me.bank-(v.ph==='bet'?bet+(me.fb?.v||0):0))}</b></span>`}${v.sp?'':v.ps.filter(q=>q!==me&&q.fb?.t===me.tag).map(q=>`<em class="fb">${esc(q.name)} ${T('mise sur toi')}: ${B.fmt(q.fb.v)}</em>`).join('')}${me.debt?`<span class="owe">${T('Dette')} ${B.fmt(me.debt)}</span>`:''}${v.spec?`<span class="sp" aria-label="${T(v.spec+' spectateurs')}">${ic('eye')}${v.spec}</span>`:''}${alone||v.sp?'':`<button class="ib" data-n="react" aria-label="${T('Réagir')}">${ic('smile')}</button>`}</div>`;
  $('n-msg').textContent=T(v.shuf?'Le croupier mélange':v.sp&&v.ph!=='play'?v.ph==='dealer'?'Le croupier joue':v.ph==='done'?'Manche terminée':'Tu regardes la partie':v.ph==='bet'&&tour?.duel&&alone?'En attente de ton adversaire':v.ph==='bet'?out?'Tu es éliminé':me.ready?'En attente des autres':tour?`Manche ${tour.r+1} sur ${tour.n}: ta mise`:'Place ta mise':v.ph==='ins'?me.asked?'Les autres décident':'Une assurance?':
    v.ph==='play'&&over21(v.ps[v.cur.p].hands[v.cur.h])?v.cur.p===v.me&&!v.sp?T('Tu dépasses: {0}',total(v.ps[v.cur.p].hands[v.cur.h].c).t):T('{0} dépasse: {1}',v.ps[v.cur.p].name,total(v.ps[v.cur.p].hands[v.cur.h].c).t):v.ph==='play'?my?me.hands.length>1?`À toi, main ${v.cur.h+1} sur ${me.hands.length}`:'À toi de jouer':T(v.ps[v.cur.p].bk?'{0} se reconnecte…':'Au tour de {0}',v.ps[v.cur.p].name):
    v.ph==='dealer'?'Le croupier joue':!me.hands.length?'Manche terminée':me.net>0?'Gagné! +'+B.fmt(me.net):me.net<0?'Perdu, −'+B.fmt(-me.net):'Égalité, mise rendue');
  let f='';
  if(v.sp)f=!tour?.r&&(v.ph==='bet'?v.ps.filter(p=>p.on):v.ps).length<(tour?.duel?2:5)?btn('sit','Prendre une place','p'):'';
  else if(v.ph==='bet')f=out?'':me.bank<LV.min?me.own?btn('broke','Se refaire','p'):btn('refill','Reprendre '+B.fmt(LV.bank)+' jetons','p'):me.ready?btn('ready','Changer ma mise'):
    `<div id="chips">${LV.chips.map(x=>`<button class="chip" data-chip="${x}" style="--c:${B.cc(x)}" aria-label="${T(`Ajouter ${x}`)}"${bet+x>me.bank-(me.fb?.v||0)?' disabled':''}>${B.lab(x)}</button>`).join('')}</div><div class="g">${btn('clear','Effacer','a',!bet)}${btn('ready',alone?tour&&!tour.r?'Commencer seul':'Jouer':'Prêt','p',bet<LV.min)}</div>`;
  else if(v.ph==='ins'&&!me.asked)f=`<div class="g">${btn('insNo','Non merci')}${btn('insYes','Assurer pour '+B.fmt(me.hands[0].bet/2),'p')}</div>`;
  else if(my){const h=me.hands[v.cur.h],two=h.c.length===2&&me.bank>=h.bet;
    f=`<div class="g">${btn('hit','Tirer','p')}${btn('stand','Rester','p')}</div><div class="g">${btn('double','Doubler','a',!two)}${btn('split','Séparer','a',!canSplit(h,me))}${btn('hint',tip||'Conseil',tip?'a tip':'a')}</div>`}
  if(v.shuf)f='';$('n-foot').innerHTML=f;clock();window.V3?.net({v:{...v,ps:v.ps.map(p=>({...p,av:avOf(p)}))},bet,dealing,held});if(!window.V3?.live('net'))C.launch([$('n-dealer'),$('n-seats'),$('n-me')]);
}
const myTurn=v=>v.ph==='play'&&!v.sp&&v.cur.p===v.me&&!v.ps[v.me].hands[v.cur.h]?.done;
const canSplit=(h,me)=>h.c.length===2&&me.bank>=h.bet&&val(h.c[0])===val(h.c[1])&&me.hands.length<4;
const clock=()=>{const s=until&&V&&['bet','ins','play'].includes(V.ph)&&!(V.ph==='play'&&V.ps[V.cur.p].hands[V.cur.h]?.done)?Math.ceil((until-Date.now())/1000):0;$('n-time').textContent=s>0?s+' s':''};
let weak=false;setInterval(()=>{if(V&&until)clock();track();keepSeat();const w=role==='guest'&&!!probe&&Date.now()-heard>9000;if(w!==weak){weak=w;if(w)BJ.toast('Connexion faible…')}},250);

$('n-pick').onclick=e=>{const k=e.target.dataset.re;if(k===undefined)return;$('n-rdlg').close();if(Date.now()-lastSay<1000)return;lastSay=Date.now();send({t:'re',k:+k})};
const setBet=x=>{bet=x;send({t:'bet',v:x});SFX.chip();SFX.buzz();render()};
function press(a){
  const me=V?.ps[V.me];if(!me)return;
  if(V.sp){if(a==='sit')send({t:'sit',w:wallet()});return}
  if(a==='undo'){if(V.ph==='bet'&&!me.ready&&bet)setBet(bet-([...(STAKES[V.stake]||STAKES[0]).chips].reverse().find(x=>x<=bet)||bet))}
  else if(a==='clear')setBet(0);
  else if(a==='again')send({t:a});
  else if(a==='react'){$('n-pick').innerHTML=REACT.map((t,k)=>`<button data-re="${k}">${T(t)}</button>`).join('');$('n-rdlg').showModal()}
  else if(a==='broke')BJ.brokeNet((STAKES[V.stake]||STAKES[0]).min,()=>{bet=Math.max(25,(STAKES[V.stake]||STAKES[0]).min);send({t:'bet',v:bet});track()});
  else if(a==='refill'){bet=Math.max(25,(STAKES[V.stake]||STAKES[0]).min);send({t:a})}
  else if(a==='ready')send({t:a});
  else if(a==='insYes'||a==='insNo')send({t:'ins',v:a==='insYes'});
  else if(myTurn(V)){
    if(a==='hint'){const h=me.hands[V.cur.h];tip=B.NAMES[advise(h.c,V.d[0],h.c.length===2&&me.bank>=h.bet,canSplit(h,me))]+'!';render()}
    else{send({t:'act',k:a})}}
}
$('game').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.disabled||!V)return;
  if(t.dataset.chip){const x=+t.dataset.chip;if(V.ph==='bet'&&bet+x<=V.ps[V.me].bank-(V.ps[V.me].fb?.v||0))setBet(bet+x)}else if(t.dataset.fb){fbP=+t.dataset.fb;fbV=V.ps[V.me].fb?.t===V.ps[fbP]?.tag?V.ps[V.me].fb.v:0;fbDraw();$('n-fb').showModal()}else if(t.dataset.n)press(t.dataset.n)});
addEventListener('keydown',e=>{if($('game').hidden||document.querySelector('dialog[open]')||$('net').hidden||e.ctrlKey||e.metaKey||e.repeat)return;
  const k={t:'hit',r:'stand',d:'double',s:'split',c:'hint'}[e.key.toLowerCase()];
  if(k)press(k);else if(e.key==='Enter'&&!e.target.closest('button')&&V?.ph==='bet'&&bet>=(STAKES[V.stake]||STAKES[0]).min)press('ready')});
BJ.dress(); // le croupier de cette table vient d'être créé: il prend l'habillage choisi
}
