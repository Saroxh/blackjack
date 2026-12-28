// Mes fichiers: la musique du joueur, gardée sur son appareil (IndexedDB) et jouée dans le jeu. Rien n'est envoyé ni publié.
'use strict';
{
const $=i=>document.getElementById(i);let L=[],el=null,node=null,an=null,buf=null,url='',at=-1,avg=0,last=0,want=false,bad=0;
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('bj-musique',1);r.onupgradeneeded=()=>r.result.createObjectStore('m',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('m',mode),q=f(t.objectStore('m'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}};
const load=async()=>{try{const a=await tx('readonly',s=>s.getAll());L=a.map(({id,name})=>({id,name}))}catch(e){L=[]}};
const say=t=>$('mz-msg').textContent=T(t),HELP='Choisis des fichiers audio sur ton appareil. Ils restent chez toi: rien n\'est envoyé.';
const next=async()=>{if(!L.length||!want)return;at=(at+1)%L.length;const t=L[at],r=await tx('readonly',s=>s.get(t.id)).catch(()=>null);if(!want||L[at]!==t)return;if(!r)return;
  URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([r.data],{type:r.type||'audio/mpeg'}));el.src=url;draw();el.play().catch(()=>{})};
const make=(ac,out)=>{if(el)return;el=new Audio();el.preload='auto';node=ac.createMediaElementSource(el);an=ac.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.2;buf=new Uint8Array(an.frequencyBinCount);node.connect(an);node.connect(out);
  el.onended=next;el.onplaying=()=>{bad=0};el.onerror=()=>{if(el.src&&++bad<=L.length){say('Un fichier n\'a pas pu être lu.');next()}}};
MUSIC.deck={ready:()=>BJ.S.src==='fichiers'&&L.length>0,
  play(ac,out){make(ac,out);want=true;if(url&&L[at])el.play().catch(()=>{});else{at=Math.floor(Math.random()*L.length)-1;next()}},pause(){want=false;el?.pause()},
  // Le battement: un pic dans les basses, nettement au-dessus de leur moyenne.
  tick(){if(!an||el.paused)return;an.getByteFrequencyData(buf);const e=(buf[0]+buf[1]+buf[2])/3,t=performance.now();if(e>90&&e>avg*1.12&&t-last>260){last=t;MUSIC.beat(0)}avg=avg*.93+e*.07},
  peek:()=>({n:L.length,at,t:el?.currentTime||0,paused:!el||el.paused,name:L[at]?.name})};
document.addEventListener('visibilitychange',()=>{if(!el||!want)return;document.hidden?el.pause():el.play().catch(()=>{})});
function draw(){const u=$('mz-list');u.textContent='';for(const t of L){const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.textContent=t.name;b.textContent='×';b.className='ib';b.dataset.del=t.id;b.setAttribute('aria-label',T('Retirer')+' '+t.name);if(want&&L[at]===t)li.className='on';li.append(s,b);u.append(li)}$('mz-next').disabled=L.length<2}
BJ.files=()=>{const on=BJ.S.src==='fichiers';$('o-file').hidden=!on;if(on)draw()};
$('mz-add').onclick=()=>$('mz-in').click();$('mz-next').onclick=()=>{if(want)next();else MUSIC.start()};
$('mz-in').onchange=async e=>{const F=[...e.target.files];e.target.value='';if(!F.length)return;say('Ajout en cours…');let ok=0;for(const f of F){if(f.size>150e6||!(/^audio\//.test(f.type)||/\.(mp3|m4a|aac|flac|wav|ogg|opus)$/i.test(f.name)))continue;
    try{const data=await f.arrayBuffer();await tx('readwrite',s=>s.add({name:f.name.replace(/\.[^.]+$/,'').slice(0,80),type:f.type,data}));ok++}catch(x){say('Plus assez de place sur l\'appareil.');break}}
  navigator.storage?.persist?.().catch(()=>{});await load();draw();if(ok===F.length)say(HELP);else if(!ok&&$('mz-msg').textContent===T('Ajout en cours…'))say('Ces fichiers ne sont pas de la musique.');else if(ok)say(HELP);if(ok)MUSIC.deck.ready()&&!want&&(MUSIC.playing?MUSIC.swap():MUSIC.start())};
$('mz-list').onclick=async e=>{const id=+e.target.closest('[data-del]')?.dataset.del;if(!id)return;const cur=L[at]?.id;await tx('readwrite',s=>s.delete(id)).catch(()=>{});await load();if(!L.length){at=-1;URL.revokeObjectURL(url);url='';el?.pause();MUSIC.swap()}else if(cur===id){at=-1;next()}else at=L.findIndex(t=>t.id===cur);draw()};
load().then(()=>{if(BJ.S?.src==='fichiers')BJ.files()});
}
