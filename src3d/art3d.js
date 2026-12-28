// Transforme les dessins SVG du jeu en textures.
import * as THREE from 'three';
const NS='xmlns="http://www.w3.org/2000/svg"';
const vars=s=>s.replaceAll('var(--lampA)','#c8ff2e').replaceAll('var(--lampB)','#ff3d8b');
export const raster=async(svg,w,h,after)=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(vars(svg));await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(i,0,0,w,h);after?.(x);return c};
export const tex=(c,aniso=8)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t};
export const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};

/* cartes: les lettres sont dessinées à part, car une image SVG n'a pas accès aux polices de la page */
const cache=new Map(),K=4;let skinNow='';
export const cardTex=(n,skin)=>{const k=n%52,set=skin+LANG;if(set!==skinNow){skinNow=set;const old=[...cache.values()];cache.clear();setTimeout(()=>old.forEach(p=>p.then(t=>t.dispose())),4000)}
  if(!cache.has(k))cache.set(k,(async()=>{const s=ART.card(k,skin),T=[...s.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)];
  const c=await raster(`<svg ${NS} viewBox="0 0 100 140" width="${100*K}" height="${140*K}">${s.replace(/<text[\s\S]*?<\/text>/g,'').replace(/<rect [^>]*url\(#sh-[^>]*>/g,'')}</svg>`,100*K,140*K,x=>{x.scale(K,K);for(const[,a,t]of T){const g=n=>(new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(a)||[])[1];x.font=`${g('font-size')}px ${g('font-family').replaceAll("'",'"')}`;x.textAlign='center';x.fillStyle=g('fill');x.globalAlpha=+(g('opacity')||1);x.letterSpacing=(g('letter-spacing')||0)+'px';x.fillText(t,+g('x'),+g('y'))}});return tex(c)})());return cache.get(k)};
export const backTex=async k=>{const B=BJ.BACKS[k];return tex(await raster(`<svg ${NS} viewBox="0 0 100 140" width="400" height="560"><rect width="100" height="140" rx="9" fill="#fffdf8"/><rect x="7" y="7" width="86" height="126" rx="5" fill="${B[2]}"/>${B[3]()}</svg>`,400,560))};

/* croupier: buste, tête (4 humeurs) et bras sur des panneaux séparés */
export const VB=[-20,-20,300,220];
const part_=(k,css)=>{const D=ART.dealer('d3',k).replace(/<svg [^>]*>/,`<svg ${NS} viewBox="${VB.join(' ')}" width="1200" height="880"><style>.edge,.shoe,.wink,.joy,.sad,.talk,svg>ellipse{display:none}${css}</style>`);return raster(D,1200,880).then(c=>tex(c,4))};
// Les queues de Bakeneko et la feuille de Tanuki bougent seules: elles ont leur propre panneau.
export const dealerTex=async k=>{const part=c=>part_(k,'.tailL,.tailR,.feuille{display:none}'+c),lone=c=>part_(k,`svg *{visibility:hidden}${c},${c} *{visibility:visible}`);const extra=k===8?await Promise.all([lone('.tailL'),lone('.tailR')]):k===7?[await lone('.feuille')]:[];const only='.body>:not(.head),.armL,.armR{display:none}',no='.body{display:none}';
  const[body,calm,joy,sad,blink,talk,wink,armL,armR]=await Promise.all([part('.head,.armL,.armR{display:none}'),part(only),part(only+'.calm{display:none}.joy{display:inline}'),part(only+'.calm{display:none}.sad{display:inline}'),part(only+'.lids{transform:scaleY(.08)}'),part(only+'.calm{display:none}.talk{display:inline}'),part(only+'.wink{display:inline}'),part(no+'.armR{display:none}'),part(no+'.armL{display:none}')]);return{body,head:{calm,joy,sad,blink,talk,wink},armL,armR,extra}};

/* décor du temple: on reprend le portique, le reste est en volume */
export const DV=[-205,-60,800,220];
export const decorTex=async n=>{const L=YOKAI.DECOR[n]().match(/<svg class="yk"[\s\S]*?<\/svg>/g).map(s=>s.replace(/<svg [^>]*>/,`<svg ${NS} viewBox="${DV.join(' ')}" width="1600" height="440">`));return Promise.all(L.slice(0,3).map(s=>raster(s,1600,440).then(c=>tex(c,4))))};

/* jetons: vinyles pour la rave, bandes claires pour les autres séries */
// Relief des jetons: rainures de la tranche, anneau et bord surélevés.
const reliefs={};const relief=vin=>reliefs[vin]??={top:canvas(256,256,x=>{x.fillStyle='#888';x.fillRect(0,0,256,256);x.translate(128,128);const r=(a,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.arc(0,0,a,0,7);x.stroke()};r(120,14,'#fff');r(109,5,'#333');if(vin){for(let a=102;a>66;a-=6)r(a,2.4,'#555');r(62,4,'#ddd')}else{r(88,5,'#eee');r(80,4,'#333')}}),side:canvas(256,16,x=>{x.fillStyle='#999';x.fillRect(0,0,256,16);for(let i=0;i<64;i++){x.fillStyle=i%2?'#444':'#ddd';x.fillRect(i*4,3,3,10)}x.fillStyle='#fff';x.fillRect(0,0,256,2);x.fillRect(0,14,256,2)})};
const bump=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
export const chipTex=(col,label,skin,ink)=>{const vin=skin===5,re=relief(vin),dark='#0b0610',edge=vin?dark:skin===2?'#f0cf7a':skin===3?'#0c0a18':'#ffffff';return{bt:bump(re.top),bs:bump(re.side),
  top:tex(canvas(256,256,x=>{x.translate(128,128);const d=(r,f)=>{x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=f;x.fill()};d(128,col);
    if(vin){d(117,dark);x.strokeStyle='#38244c';x.lineWidth=1.6;for(let r=112;r>66;r-=5){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}x.globalAlpha=.16;x.fillStyle='#fff';for(const a of[.5,3.6]){x.beginPath();x.moveTo(0,0);x.arc(0,0,116,a,a+.5);x.fill()}x.globalAlpha=1;d(62,col)}
    else{x.fillStyle=edge;for(let i=0;i<8;i++){x.beginPath();x.moveTo(0,0);x.arc(0,0,128,i*PI4,i*PI4+.32);x.fill()}d(92,col);d(80,edge);d(75,col)}
    x.fillStyle=vin?'#0d0812':ink;x.font=`900 ${label.length>2?label.length>3?38:46:56}px ${vin?'"Dela Gothic One"':'Zen, Figtree, sans-serif'}`;x.textAlign='center';x.textBaseline='middle';x.fillText(label,0,3)})),
  side:tex(canvas(256,16,x=>{x.fillStyle=col;x.fillRect(0,0,256,16);x.fillStyle=edge;for(let i=0;i<8;i++)x.fillRect(i*32+8,0,16,16)}))}};
const PI4=Math.PI/4;

/* masques des joueurs en ligne */
const masks={};export const maskTex=i=>masks[i]??=raster(YOKAI.mask(i).replace(/<svg [^>]*>/,`<svg ${NS} viewBox="104 78 182 200" width="364" height="400"><style>.wink{display:none}</style>`),364,400).then(c=>tex(c,4));
