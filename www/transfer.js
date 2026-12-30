// Transfert de sauvegarde d'un appareil à l'autre, directement (WebRTC), avec un code à usage unique valable 5 minutes.
'use strict';
{
const $=i=>document.getElementById(i),PRE='saroxh-blackjack-save-v1-',ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',opt=()=>window.BJ_PEER||{};
let peer=null,timer=0,got=null;
const stop=()=>{clearTimeout(timer);peer?.destroy();peer=null;got=null};
const num=(v,min,max,d)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:d,int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
const LIM={c:ART.CARDS,d:ART.DEALERS,t:null,j:null,b:null,f:null},KEYS={card:'c',dealer:'d',table:'t',chips:'j',back:'b',felt:'f'};
const CNT='rounds wins bj dbl split4 five risk online tour duo cur streakTop bigTop bankTop perfect trio stage daily dailyTop powers powTop phenix debt jackpot boss'.split(' ');
const size=k=>(LIM[k]||{t:BJ.TABLES,j:BJ.CHIPS,b:BJ.BACKS,f:BJ.FELTS}[k]).length;
// Rien de ce qui arrive n'est cru sur parole: seuls ces champs, bornés, sont repris.
const clean=o=>{if(!o||typeof o!=='object')return null;const bank=num(o.bank,0,1e12,null);if(bank===null)return null;
  const own=[...new Set((Array.isArray(o.own)?o.own:[]).slice(0,200).filter(x=>typeof x==='string'&&/^[cdtjbf]\d{1,2}$/.test(x)&&+x.slice(1)<size(x[0])))],s={bank:Math.round(bank*2)/2,stars:int(o.stars,0,1e6,0),own,cs:int(o.cs,0,1e6,0),csTop:int(o.csTop,0,1e6,0)};
  for(const[k,l]of Object.entries(KEYS)){const v=int(o[k],0,size(l)-1,0);s[k]=own.includes(l+v)?v:0}
  s.theme=o.theme==='casino'?'casino':'yokai';s.st={};for(const k of['n','w','l','p','bj','cn','cok'])s.st[k]=int(o.st?.[k],0,1e9,0);s.st.top=num(o.st?.top,0,1e12,s.bank);
  const f=o.free;if(f&&typeof f==='object')s.free={n:int(f.n,0,1e6,0),last:/^\d{4}-\d{1,2}-\d{1,2}$/.test(f.last)?f.last:'',spin:num(f.spin,0,Date.now(),0),pig:num(f.pig,0,Date.now(),Date.now())};s.scratch=num(o.scratch,0,Date.now(),0);
  s.ach=BJ.ACH.map(a=>a[0]).filter(i=>Array.isArray(o.ach)&&o.ach.includes(i));s.xp=int(o.xp,0,1e8,0);s.cnt={};for(const k of CNT){const v=num(o.cnt?.[k],0,1e12,0);if(v)s.cnt[k]=v}
  const c=o.career;s.career={i:int(c?.i,0,CAREER.length-1,0),from:num(c?.from,0,1e9,500),won:int(c?.won,0,1e6,0),done:c?.done===true};if(s.career.won)s.career.end=num(c.end,0,1e9,500);
  const L={b:BJ.BACKS,f:BJ.FELTS,j:BJ.CHIPS,d:ART.DEALERS.map(d=>[d.n,d.p])};s.own=s.own.filter(k=>{const a=L[k[0]]?.[+k.slice(1)][1]?.a;return!a||s.ach.includes(a)});for(const[k,l]of Object.entries(KEYS))if(!s.own.includes(l+s[k]))s[k]=0; // un skin exclusif demande son succès
  s.boss={k:int(o.boss?.k,0,99,0)};s.power={top:num(o.power?.top,1000,1e12,1000)};
  s.jack=num(o.jack,1000,1e9,1000);s.debt=int(o.debt,0,27500,0);s.redeem={i:int(o.redeem?.i,0,2,0),v:500};
  const y=o.daily;s.daily=y&&typeof y.d==='string'&&/^[\d-]{8,10}$/.test(y.d)?{d:y.d,f:[],...(num(y.s,0,1e9,null)===null?{}:{s:y.s})}:{};
  s.hist=(Array.isArray(o.hist)?o.hist:[]).slice(-240).filter(v=>num(v,0,1e12,null)!==null);
  s.best=(Array.isArray(o.best)?o.best:[]).slice(0,8).filter(b=>b&&num(b.n,0,1e12,null)!==null).map(b=>({n:b.n,b:num(b.b,0,1e12,0),t:num(b.t,0,Date.now(),0),p:(Array.isArray(b.p)?b.p:[]).slice(0,4).map(v=>int(v,0,40,0)),d:int(b.d,0,40,0),m:['solo','online','career','daily','power','boss'].includes(b.m)?b.m:'solo'}));return s};
BJ.cleanSave=clean;
const pack=()=>{const S=BJ.S,o={};for(const k of['bank','stars','own','cs','csTop','theme','st','free','scratch','ach','xp','cnt','career','daily','power','boss','debt','redeem','jack','hist','best',...Object.keys(KEYS)])o[k]=S[k];if(['play','ins','dealer'].includes(S.ph))o.bank+=S.ins+S.hands.reduce((a,h)=>a+h.bet,0);return o};
const msg=t=>$('x-msg').textContent=T(t);
const view=(send,code)=>{$('x-body').innerHTML=send?`<div id="x-qr"></div><p class="code">${code}</p><p>${T('Sur l\'autre appareil: Réglages, Transférer, puis Recevoir. Garde cet écran ouvert.')}</p>`:''};
const home=()=>{stop();$('x-body').innerHTML=`<p>${T('Copie tes jetons, tes étoiles, tes skins et tes statistiques d\'un appareil à l\'autre. Il faut Internet sur les deux.')}</p><button class="x full" data-xf="send" style="text-align:center">${T('Envoyer depuis cet appareil')}</button><h3>${T('Recevoir ici')}</h3><input id="x-code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${T('Code de transfert')}"><div class="g"><button data-xf="scan">${T('Scanner un code')}</button><button class="x" data-xf="get">${T('Recevoir')}</button></div>`;msg('')};
const err=e=>msg(e.type==='peer-unavailable'?'Aucun transfert avec ce code.':['network','server-error','socket-error','socket-closed'].includes(e.type)?'Pas de connexion au service en ligne. Vérifie ton Internet.':'Connexion impossible. Essaie un autre réseau.');
function send(){stop();const code=[...crypto.getRandomValues(new Uint8Array(8))].map(b=>ABC[b%ABC.length]).join('');msg('Connexion…');const p=peer=new Peer(PRE+code,opt());let used=false;
  p.on('open',()=>{if(p!==peer)return;view(true,code);$('x-qr').innerHTML=BJ.qr('blackjack://save/'+code);msg('En attente de l\'autre appareil…');timer=setTimeout(()=>{stop();home();msg('Le code a expiré.')},3e5)});
  p.on('connection',c=>{if(used)return c.close();used=true;c.on('open',()=>c.send({t:'save',s:pack()}));c.on('data',m=>{if(m?.t==='ok'){msg('Sauvegarde envoyée. Tu peux continuer sur l\'autre appareil.');clearTimeout(timer);setTimeout(()=>{if(p===peer)stop()},500)}else if(m?.t==='no'){used=false;msg('En attente de l\'autre appareil…')}});c.on('close',()=>{if(p===peer&&!p.destroyed&&!/✓/.test($('x-msg').textContent))used=false})});
  p.on('error',e=>{if(p===peer){stop();home();err(e)}})}
function get(code){code=String(code).toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)return msg('Le code a 8 caractères.');stop();msg('Connexion…');const p=peer=new Peer(opt());
  timer=setTimeout(()=>{if(p===peer&&!got){stop();msg('Connexion impossible. Essaie un autre réseau.')}},20000);
  p.on('open',()=>{const c=p.connect(PRE+code,{reliable:true});c.on('data',m=>{if(p!==peer||m?.t!=='save')return;const s=clean(m.s);if(!s){stop();return msg('Sauvegarde illisible.')}got={s,c};clearTimeout(timer);
    $('x-body').innerHTML=`<p><b>${T(BJ.fmt(s.bank)+' jetons')}</b>, <b>${BJ.pl(s.stars,'étoile')}</b>, <b>${T(s.own.length+' objets débloqués')}</b>.</p><p>${T('Remplacer ce qui est sur cet appareil?')} ${T('Ici, tu as')} <b>${T(BJ.fmt(BJ.S.bank)+' jetons')}</b>.</p><div class="g"><button data-xf="no">${T('Garder l\'ancien')}</button><button class="x" data-xf="yes">${T('Remplacer')}</button></div>`;msg('')})});
  p.on('error',e=>{if(p===peer){stop();err(e)}})}
const act={send,get:()=>get($('x-code').value),scan:()=>BJ.scan(t=>{const m=/^blackjack:\/\/save\/([A-Z0-9]{8})$/.exec(t);if(!m)return false;$('x-code').value=m[1];get(m[1]);return true}),
  yes(){const{s,c}=got;c.send({t:'ok'});BJ.adopt(s);setTimeout(stop,600);got=null;$('x-body').innerHTML='';msg('C\'est fait. Ta partie est ici maintenant.')},no(){got.c.send({t:'no'});setTimeout(home,300)}};
$('transfer').addEventListener('click',e=>{const k=e.target.closest('[data-xf]')?.dataset.xf;if(k)act[k]()});$('transfer').addEventListener('close',stop);
$('xferBtn').onclick=()=>{$('settings').close();home();$('transfer').showModal()};if(!BJ.online||typeof Peer!=='function')$('xferBtn').hidden=true;
}
