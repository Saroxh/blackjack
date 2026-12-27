// Mise à jour depuis le jeu. Android et PC: téléchargement, vérification, installation. iPhone et version portable: la page officielle.
'use strict';
{
const $=i=>document.getElementById(i),PAGE='https://github.com/Saroxh/blackjack/releases/latest',API='https://api.github.com/repos/Saroxh/blackjack/releases/latest';
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false},ok=v=>/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v);
const cap=typeof capacitorExports!=='undefined'&&window.Capacitor?.getPlatform?.()==='android'?capacitorExports.registerPlugin('Updater'):null;
let rel=null,seen=null,state='',bar=0,can=!!cap;
window.BJ_MAJ?.can().then(v=>{can=!!v});
// Chaque plateforme a son fichier; GitHub en donne l'empreinte.
const asset=j=>{const n=cap?'Blackjack.apk':/Windows/.test(navigator.userAgent)?'Blackjack-Windows-Installateur.exe':'Blackjack-Linux.AppImage',a=(j.assets||[]).find(a=>a.name===n),m=/^sha256:([0-9a-f]{64})$/.exec(a?.digest||'');return m?{sha:m[1],mb:Math.max(1,Math.round(a.size/1048576))}:null};
async function look(){try{const r=await fetch(API);if(!r.ok)return;const j=await r.json(),v=String(j.tag_name).replace(/^v/,'');if(!ok(v)||!newer(v,VERSION))return;rel={v,a:asset(j),notes:String(j.body||'').split('\n').filter(l=>/^- /.test(l)).slice(0,12).map(l=>l.slice(2).replace(/[*_`]/g,''))};BJ.outdated(v)}catch(e){}}
BJ.outdated=v=>{if(!ok(v)||!newer(v,VERSION)||seen===v)return;seen=v;paint();BJ.toast(`La version ${v} est disponible.`);if(!rel)look()};
const paint=()=>{$('ver').textContent=T('Version '+VERSION);const b=$('majBtn');b.hidden=!seen;if(seen)b.textContent=T('Mettre à jour: '+seen)};
const WHY={permission:'Autorise l\'installation depuis Blackjack, puis reviens ici et touche encore Installer.',network:'Le téléchargement n\'a pas abouti. Vérifie ton Internet et réessaie.',hash:'Le fichier reçu ne correspond pas à la version officielle. Il a été supprimé.',installer:'L\'installation ne peut pas démarrer ici. Passe par la page de téléchargement.',busy:'Le téléchargement est déjà en cours.'};
function draw(){const go=can&&rel?.a;$('maj-t').textContent=T('Version '+(rel?.v||seen));
  $('maj-b').innerHTML=`<ul class="news"></ul><div class="jar" ${state==='run'?'':'hidden'}><i style="width:${bar}%"></i></div><p id="maj-m" role="status">${T(state==='run'?bar<100?`Téléchargement: ${bar} %`:'Vérification…':state==='done'?cap?'Touche Installer dans la fenêtre d\'Android. Ta progression est gardée.':'Le jeu se ferme, puis se rouvre à jour.':WHY[state]||(go?'Ta progression est gardée.':'Le fichier s\'installe depuis la page de téléchargement.'))}</p>${go?`<button class="x full" data-maj="go"${state==='run'?' disabled':''}>${T(`Installer, ${rel.a.mb} Mo`)}</button>`:''}<a class="full lnk" href="${PAGE}" target="_blank" rel="noopener">${T('Ouvrir la page de téléchargement')}</a>`;
  const u=$('maj-b').querySelector('ul');for(const n of rel?.notes||[]){const li=document.createElement('li');li.textContent=n;u.append(li)}}
const prog=p=>{bar=Math.max(0,Math.min(100,+p||0));if(state==='run'&&$('maj').open)draw()};
cap?.addListener('progress',e=>prog(e.p));window.BJ_MAJ?.onProgress(prog);
async function install(){if(state==='run'||!rel?.a)return;state='run';bar=0;draw();BJ.save();let r;
  try{r=cap?(await cap.install({version:rel.v,sha256:rel.a.sha}),'ok'):await window.BJ_MAJ.install(rel.v,rel.a.sha)}catch(e){r=String(e?.message||'network')}
  state=r==='ok'?'done':WHY[r]?r:'network';draw()}
$('majBtn').onclick=async()=>{if(state!=='run')state='';if(!rel)await look();draw();$('maj').showModal()};
$('maj').addEventListener('click',e=>{if(e.target.closest('[data-maj]'))install()});
const lg=$('lg').onclick;$('lg').onclick=e=>{lg(e);paint()};
BJ.boot=()=>{paint();BJ.home();look()};
}
