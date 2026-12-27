// Le croupier: gestes, regard, humeur, et vol des cartes du sabot jusqu'à leur place.
'use strict';
const Croupier=(root,id)=>{
  root.innerHTML='<div class="live" aria-hidden="true"></div><div class="rack"><i></i></div><div class="say" hidden></div>';let svg,skin=-1;
  const dress=k=>{if(k===skin)return;skin=k;svg?.remove();root.querySelector('.live').insertAdjacentHTML('afterend',ART.dealer(id,k));svg=root.querySelector('.dealer')};dress(0);
  const q=c=>svg.querySelector(c),bub=root.querySelector('.say'),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gen=0,sayT,moodT;const air=new Set();
  const go=(el,frames,o)=>calm()?null:el.animate(frames,{fill:'none',...o});
  const rot=(...a)=>a.map(([d,offset,easing])=>({transform:`rotate(${d}deg)`,offset,...(easing?{easing}:{})}));
  const toss=()=>{go(q('.foreR'),rot([0,0],[-20,.22],[24,.62,'ease-out'],[0,1]),{duration:430,easing:'ease-in-out'});go(q('.armR'),rot([0,0],[-3,.22],[8,.62],[0,1]),{duration:430})};
  const look=(x=0,y=0)=>q('.eyes').style.transform=`translate(${x}px,${y}px)`;
  const mood=(m='',ms=0)=>{svg.dataset.mood=m;clearTimeout(moodT);if(ms)moodT=setTimeout(()=>svg.dataset.mood='',ms)};
  const say=(t,ms=1900)=>{clearTimeout(sayT);bub.textContent=t?T(t):'';bub.hidden=!t;if(!t)return;SFX.say(t);bub.style.animation='none';bub.offsetWidth;bub.style.animation='';if(!svg.dataset.mood)mood('talk',420);sayT=setTimeout(()=>bub.hidden=true,ms)};
  const stop=()=>{gen++;air.forEach(x=>x.remove());air.clear()};
  // Cartes marquées .new: elles partent face cachée du sabot, puis se retournent à l'arrivée.
  const launch=box=>{
    stop();const L=[...box].flatMap(b=>[...b.querySelectorAll('.new')]);if(!L.length)return;
    if(calm()||document.hidden){SFX.card();return}
    const g=gen,m=svg.getScreenCTM();if(!m)return;const p=new DOMPoint(180,182).matrixTransform(m);
    for(const el of L){const d=+el.dataset.d||0,hidden=el.dataset.back==='1';el.style.opacity=0;
      setTimeout(()=>{if(g!==gen||!el.isConnected)return;const r=el.getBoundingClientRect();if(!r.width)return el.style.opacity='';
        toss();SFX.card(.09);look(Math.max(-2.2,Math.min(2.2,(r.x+r.width/2-p.x)/90)),1.5);
        const f=document.createElement('div');f.className='fly';f.innerHTML=BJ.back('',0);Object.assign(f.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});f.firstChild.style.cssText='width:100%;height:100%;display:block';document.body.append(f);air.add(f);
        const x=p.x-r.x-r.width/2,y=p.y-r.y-r.height/2,s=Math.min(.7,34/r.width);
        const a=f.animate([{transform:`translate(${x}px,${y}px) rotate(-62deg) scale(${s})`,opacity:0},{opacity:1,offset:.08},{transform:`translate(${x*.25}px,${y*.22}px) rotate(-14deg) scale(1.06)`,offset:.68},{transform:'none',opacity:1}],{duration:430*BJ.pace(),delay:110*BJ.pace(),easing:'cubic-bezier(.25,.6,.35,1)',fill:'both'});
        a.onfinish=()=>{if(g!==gen)return;const end=()=>{f.remove();air.delete(f);el.style.opacity=''};if(hidden)return end();
          f.animate([{transform:'none'},{transform:'scaleX(0)'}],{duration:90*BJ.pace(),easing:'ease-in',fill:'both'}).onfinish=()=>{if(g!==gen)return;end();el.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:130,easing:'ease-out'})}}},d)}
  };
  const reveal=()=>{go(q('.foreL'),rot([0,0],[-16,.4],[7,.75],[0,1]),{duration:480,easing:'ease-in-out'});look(-.8,2);SFX.flip()};
  const shrug=()=>{for(const c of['.armL','.armR'])go(q(c),[{transform:'none'},{transform:'translateY(-9px)',offset:.35},{transform:'translateY(-9px)',offset:.65},{transform:'none'}],{duration:900,easing:'ease-in-out'});go(q('.head'),[{transform:'none'},{transform:'rotate(6deg) translateY(2px)',offset:.35},{transform:'rotate(6deg) translateY(2px)',offset:.65},{transform:'none'}],{duration:900})};
  const wink=()=>{svg.dataset.wink=1;setTimeout(()=>delete svg.dataset.wink,480)};
  const tap=()=>{go(q('.foreL'),rot([0,0],[-7,.17],[0,.33],[-7,.5],[0,.66],[-7,.83],[0,1]),{duration:900});go(q('.brows'),[{transform:'none'},{transform:'translateY(-4px)',offset:.3},{transform:'translateY(-4px)',offset:.8},{transform:'none'}],{duration:1300})};
  const nod=()=>go(q('.head'),[{transform:'none'},{transform:'translateY(4px) rotate(1.5deg)'},{transform:'none'}],{duration:420,easing:'ease-in-out'});
  Croupier.all.push(dress);
  return{launch,reveal,shrug,wink,tap,look,mood,say,nod,stop,toss}};
Croupier.all=[];
