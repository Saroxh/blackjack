// Clavier et manette. Les touches s'affichent sur les boutons; dans les menus, les flèches ou la croix passent d'un bouton à l'autre.
'use strict';
{
const $=i=>document.getElementById(i),shown=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden'};
const desk=matchMedia('(hover:hover) and (pointer:fine)');let pad=null,how=desk.matches?'k':''; // k: clavier, p: manette
// [sélecteur, touche affichée au clavier, touche affichée à la manette]
const EN=()=>LANG==='en',KEY=()=>[['#hit,[data-n=hit]','T','A'],['#stand,[data-n=stand]','R','B'],['#double,[data-n=double]','D','X'],['#split,[data-n=split]','S','Y'],['#hint,[data-n=hint]','C','LB'],
  ['#deal,#again,#modeEnd,#insYes,#undoHit,#spin3,[data-n=ready],[data-n=insYes],[data-n=sit],[data-n=again]',EN()?'Enter':'Entrée','A'],['#insNo,#noUndo,[data-n=insNo]','N','B'],['#clear,#change,[data-n=clear]',EN()?'Del':'Suppr','B']];
const paint=()=>{document.body.dataset.how=how;if(!how)return;const i=how==='p'?2:1;for(const L of KEY())document.querySelectorAll(L[0]).forEach(b=>{if(b.dataset.key!==L[i])b.dataset.key=L[i]});
  document.querySelectorAll('#chips,#fb-c').forEach(c=>[...c.children].forEach((b,j)=>{const k=how==='p'?'':String(j+1);if(b.dataset.key!==k)b.dataset.key=k}));aim()};
const mo=new MutationObserver(()=>paint());for(const i of['foot','n-foot','visit'])if($(i))mo.observe($(i),{childList:true,subtree:true});
const set=h=>{if(h===how)return;how=h;chip=0;paint()};
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!pad)set('')},true);

const root=()=>[...document.querySelectorAll('dialog[open]')].pop()||(!$('home').hidden?$('home'):!$('net').hidden?($('game').hidden?$('lobby'):$('game')):document.body.classList.contains('visit')?$('visit'):null);
const all=r=>[...r.querySelectorAll('button:not(:disabled),input,a[href]')].filter(shown);
// Bouton le plus proche dans la direction demandée.
const move=(dx,dy,r=root())=>{if(!r)return false;const L=all(r);if(!L.length)return false;const a=document.activeElement,cur=r.contains(a)&&a!==r?a.getBoundingClientRect():null;document.body.classList.add('nav');
  if(!cur){(L.find(b=>b.matches('.x,.p,.big'))||L[0]).focus();return true}const cx=cur.x+cur.width/2,cy=cur.y+cur.height/2;let best=null,sc=1e9;
  for(const b of L){if(b===a)continue;const q=b.getBoundingClientRect(),x=q.x+q.width/2-cx,y=q.y+q.height/2-cy,along=dx?x*dx:y*dy,side=Math.abs(dx?y:x);if(along<6)continue;const s=along+side*2.2;if(s<sc){sc=s;best=b}}
  if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'});SFX.pop()}else r.querySelector('.db')?.scrollBy({top:dy*90,behavior:'smooth'});return true};
addEventListener('pointerdown',()=>document.body.classList.remove('nav'),true);

const table=()=>!document.querySelector('dialog[open]')&&$('home').hidden&&($('net').hidden?!document.body.classList.contains('visit')&&'solo':!$('game').hidden&&'net');
const foot=()=>$(table()==='net'?'n-foot':'foot'),btn=s=>{const b=foot().querySelector(s);if(!b||b.disabled)return false;b.click();return true};
const cut=()=>{const b=$('cutb');if(!b||!shown(b))return false;b.click();return true};
const chips=()=>[...foot().querySelectorAll('.chip')];
const undo=()=>{const s=table()==='net'?$('n-me').querySelector('#spot'):$('hands').querySelector('#spot');if(!s)return false;s.click();return true};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea'))return;if(desk.matches||e.isTrusted)set('k');const k=e.key,arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k],t=table();
  if(arrow&&e.target.type!=='range'){if(t){if(move(...arrow,foot()))e.preventDefault()}else if(move(...arrow))e.preventDefault();return}
  if(e.repeat)return;if(k==='Enter'&&!e.target.closest?.('button')&&cut())return;if(k==='Escape'&&!document.querySelector('dialog[open]')&&document.body.classList.contains('visit'))return $('v-out').click();if(!t)return;
  if(/^[1-9]$/.test(k)){const b=chips()[+k-1];if(b&&!b.disabled)b.click()}else if(k==='Backspace')undo()&&e.preventDefault();else if(k==='Delete')btn('#clear,[data-n=clear]')||btn('#change');
  else if(k==='n'||k==='N')btn('#insNo,#noUndo,[data-n=insNo]');else if(k==='Enter'&&!e.target.closest?.('button'))btn('#insYes,#undoHit,#modeEnd,[data-n=insYes],[data-n=sit]')});

/* manette: croix ou manche pour choisir, A pour valider, B pour revenir. À la table, A tire, B reste, X double, Y sépare. */
let chip=0,was=[],raf=0,rep=0;const aim=()=>{if(how!=='p'||!table())return;chips().forEach((b,i)=>b.classList.toggle('aim',i===chip))};
const back=()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();if(d){if(d.id!=='duel')d.close();return}if(document.body.classList.contains('visit'))return $('v-out').click();if($('home').hidden&&!$('net').hidden&&!$('lobby').hidden)$('n-back').click()};
const press=b=>{const t=table(),v=document.body.classList.contains('visit');
  if(!t){if(b===0){const a=document.activeElement,r=root();if(r?.contains(a)&&a.click)a.click();else if(v)$('spin3')?.click();else move(0,1)}else if(b===1)back();else if(b===9&&v)$('spin3')?.click();return}
  if(b===9)return(t==='net'?$('n-quit'):$('menuBtn')).focus();if(b===0&&cut())return;const L=chips();
  if(b===4||b===5){if(L.length){chip=Math.max(0,Math.min(L.length-1,chip+(b===4?-1:1)));SFX.pop();return aim()}if(b===4)btn('#hint,[data-n=hint]');return}
  if(b===0){const a=document.activeElement;if(document.body.classList.contains('nav')&&foot().contains(a)&&a.matches('button'))return a.click();return btn('#hit,#deal,#again,#insYes,#undoHit,#modeEnd,[data-n=hit],[data-n=insYes],[data-n=ready],[data-n=sit]')||btn('#change')}
  if(b===1)return btn('#stand,#insNo,#noUndo,[data-n=stand],[data-n=insNo]')||undo()||btn('#change');if(b===2)return btn('#double,[data-n=double]')||btn('#change');if(b===3)return btn('#split,[data-n=split]')||btn('#clear,[data-n=clear]')};
const dir=(dx,dy)=>{const t=table();if(!t)return move(dx,dy);const L=chips();if(!L.length)return move(dx,dy,foot());document.body.classList.remove('nav');if(dx){chip=Math.max(0,Math.min(L.length-1,chip+dx));SFX.pop();aim()}else if(dy<0){const b=L[chip];if(b&&!b.disabled)b.click()}else undo()};
const loop=t=>{raf=0;const g=[...navigator.getGamepads?.()||[]].find(Boolean);if(!g){pad=null;if(how==='p')set(desk.matches?'k':'');return}raf=requestAnimationFrame(loop);
  const B=g.buttons.map(b=>b.pressed),ax=g.axes[0]||0,ay=g.axes[1]||0,D=[B[14]||ax<-.6,B[15]||ax>.6,B[12]||ay<-.6,B[13]||ay>.6];if((B.some(Boolean)||D.some(Boolean))&&how!=='p')set('p');
  [0,1,2,3,4,5,9].forEach(i=>{if(B[i]&&!was[i])press(i)});const i=D.indexOf(true);if(i<0)rep=0;else if(!rep||t>rep){rep=t+(rep?130:380);dir(...[[-1,0],[1,0],[0,-1],[0,1]][i])}was=B};
const start=()=>{pad=true;if(!raf)raf=requestAnimationFrame(loop)};addEventListener('gamepadconnected',()=>{start();BJ.toast('Manette connectée')});addEventListener('gamepaddisconnected',()=>{if(!raf)loop(0)});
BJ.pad={press,dir,set};paint();const lg=$('lg').onclick;$('lg').onclick=e=>{lg(e);paint()};
}
