// Revoir un grand coup: la manche est rejouée au ralenti par la table 3D, et peut devenir une vidéo à partager.
'use strict';
{
const $=i=>document.getElementById(i),S=()=>BJ.S,fmt=n=>BJ.fmt(n);
const P=document.createElement('div');P.id='replay';P.hidden=true;P.dataset.raw='';document.body.append(P);
let fresh=false,busy=false,file=null,home=false;
// Un coup mérite d'être revu: blackjack payé, ou gain d'au moins trois fois la mise de départ, ou d'au moins 1 000 jetons.
BJ.moment=(h,d,net,on)=>{fresh=false;if(!h.length||net<=0||h.some(x=>x.c.some(n=>n<0))||d.some(n=>n<0))return;const nat=h.length===1&&bj(h[0].c)&&h[0].res==='win',put=h.reduce((a,x)=>a+x.bet,0);if(!nat&&net<3*Math.min(...h.map(x=>x.dbl?x.bet/2:x.bet))&&net<1000)return;
  S().mom={h,d:[...d],net,nat,put,on:on?1:0};fresh=!on};
const able=()=>!!S().mom&&!!window.V3?.on()&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
BJ.canReplay=any=>able()&&(any?$('net').hidden:fresh&&S().ph==='done'&&V3.live('solo'));
const MIME=typeof MediaRecorder==='function'?['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4;codecs=avc1.42E028,opus','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)):null;
const title=m=>T(m.nat?'Blackjack!':'Gros coup!'),gain=m=>`+${fmt(m.net)} ${T('jetons')}`;
// Chaque image de la 3D est recopiée sur une toile plus petite, avec le titre par-dessus.
function recorder(m){const W=innerWidth,H=innerHeight,up=Math.min(2,1280/Math.max(W,H)),w=Math.round(W*up/2)*2,h=Math.round(H*up/2)*2,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{alpha:false}),st=c.captureStream(30),a=SFX.stream?.();a?.getAudioTracks().forEach(t=>st.addTrack(t));
  const r=new MediaRecorder(st,{mimeType:MIME,videoBitsPerSecond:6e6}),B=[];r.ondataavailable=e=>e.data.size&&B.push(e.data);const fs=Math.round(Math.min(w*.085,h*.075));
  const draw=cv=>{x.drawImage(cv,0,0,w,h);const wide=w>h*1.1,X=wide?fs*.7:w/2;x.textAlign=wide?'left':'center';x.lineJoin='round';const y=fs*1.5;x.font=`${fs}px "Dela Gothic One",sans-serif`;x.lineWidth=fs*.22;x.strokeStyle='#0d0812';x.strokeText(title(m),X,y);x.fillStyle='#ff3d8b';x.fillText(title(m),X,y);x.font=`800 ${Math.round(fs*.72)}px sans-serif`;x.lineWidth=fs*.16;x.strokeText(gain(m),X,y+fs*1.05);x.fillStyle='#c8ff2e';x.fillText(gain(m),X,y+fs*1.05)};
  return{draw,start:()=>r.start(1000),stop:()=>new Promise(ok=>{r.onstop=()=>{st.getVideoTracks().forEach(t=>t.stop());ok(new Blob(B,{type:MIME.split(';')[0]}))};r.state==='inactive'?ok(null):r.stop()})}}
const show=(k,t='')=>{P.dataset.k=k;const m=S().mom;P.innerHTML=k==='play'||k==='rec'?`<div class="rt"><b>${title(m)}</b><span>${gain(m)}</span></div><div class="rb"><p role="status">${k==='rec'?`<i class="dot"></i>${T('Enregistrement…')}`:''}</p><button data-rv="stop">${T('Fermer')}</button></div>`:
  `<div class="rt"></div><div class="rb end"><p role="status">${t}</p>${k==='ready'?`<button class="p" data-rv="share">${T(cap||navigator.canShare?.({files:[file]})?'Partager la vidéo':'Enregistrer le fichier')}</button>`:MIME?`<button class="p" data-rv="rec">${T('En faire une vidéo')}</button>`:''}<button data-rv="again">${T('Revoir')}</button><button data-rv="stop">${T('Fermer')}</button></div>`};
const run=async rec=>{if(busy)return;busy=true;file=null;const m=S().mom;show(rec?'rec':'play');let R=null;try{R=rec?recorder(m):null}catch(e){R=null}R?.start();const ok=await V3.replay(m,R?.draw),b=await R?.stop();busy=false;if(P.hidden)return;if(!ok)return close();
  if(rec){if(b?.size>2e4){const x=/mp4/.test(b.type)?'mp4':'webm';file=new File([b],`blackjack.${x}`,{type:b.type});return show('ready',T('Vidéo prête: {0} Mo',Math.max(1,Math.round(b.size/1e6))))}return show('end',T('La vidéo n\'a pas pu être créée.'))}show('end')};
const close=()=>{V3.stopReplay();P.hidden=true;document.body.classList.remove('replay');file=null;if(home){home=false;Anim.doors(BJ.home)}else if($('home').hidden&&$('net').hidden)BJ.render()};
const open=()=>{P.hidden=false;document.body.classList.add('replay');run()};
BJ.replay=any=>{if(busy||!BJ.canReplay(any))return;home=!$('home').hidden;if(!home)return open();BJ.leaveHome();BJ.render();BJ.enter();const t0=Date.now(),go=()=>V3.live('solo')?setTimeout(open,250):Date.now()-t0<3000?setTimeout(go,80):(home=false);go()};
const cap=typeof capacitorExports!=='undefined'&&window.Capacitor?.getPlatform?.()==='android'?capacitorExports.registerPlugin('Partage'):null;
async function share(){if(!file)return;try{if(cap){const d=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(file)});return await cap.video({data:d,ext:file.name.split('.').pop()})}
    if(navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})}catch(e){if(e?.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
P.addEventListener('click',e=>{const k=e.target.closest('[data-rv]')?.dataset.rv;if(k==='stop')close();else if(k==='again')run();else if(k==='rec')run(true);else if(k==='share')share()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!P.hidden)close()});
}
