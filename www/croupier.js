// Le croupier: gestes, regard, humeur, et vol des cartes du sabot jusqu'à leur place.
'use strict';
const Croupier=(root,id)=>{
  root.innerHTML='<div class="live" aria-hidden="true"></div><div class="rack"><i></i></div><div class="say" hidden></div>';let svg,skin=-1;
  const dress=k=>{if(k===skin)return;skin=k;svg?.remove();root.querySelector('.live').insertAdjacentHTML('afterend',ART.dealer(id,k));svg=root.querySelector('.dealer')};dress(0);
  const q=c=>svg.querySelector(c),bub=root.querySelector('.say'),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gen=0,sayT,moodT;const air=new Set();
  const go=(el,frames,o)=>calm()||!el?null:el.animate(frames,{fill:'none',...o});
  const rot=(...a)=>a.map(([d,offset,easing])=>({transform:`rotate(${d}deg)`,offset,...(easing?{easing}:{})}));
  const toss=()=>{go(q('.foreR'),rot([0,0],[-20,.22],[24,.62,'ease-out'],[0,1]),{duration:430,easing:'ease-in-out'});go(q('.armR'),rot([0,0],[-3,.22],[8,.62],[0,1]),{duration:430})};
  const look=(x=0,y=0)=>{const e=q('.eyes');if(e)e.style.transform=`translate(${x}px,${y}px)`}; // certains masques n'ont pas de regard mobile
  const mood=(m='',ms=0)=>{svg.dataset.mood=m;clearTimeout(moodT);if(ms)moodT=setTimeout(()=>svg.dataset.mood='',ms)};
  const say=(t,ms=1900)=>{clearTimeout(sayT);bub.textContent=t?T(t):'';bub.hidden=!t;if(!t)return;SFX.say(t);bub.style.animation='none';bub.offsetWidth;bub.style.animation='';if(!svg.dataset.mood)mood('talk',420);sayT=setTimeout(()=>bub.hidden=true,ms)};
  // Réplique propre au croupier (repliques.js), avec sa voix.
  const line=(k,ms=2300)=>{const L=REPLIQUES[Math.max(0,skin)]?.[k];if(!L)return;clearTimeout(sayT);bub.textContent=L[LANG==='en'?1:0];bub.hidden=false;SFX.speak('x-'+k);bub.style.animation='none';bub.offsetWidth;bub.style.animation='';if(!svg.dataset.mood)mood('talk',420);sayT=setTimeout(()=>bub.hidden=true,ms)};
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
  // Réactions: chaque yōkai a les siennes; les croupiers du casino applaudissent.
  const both=(l,r,ms,n=1)=>{go(q('.foreL'),rot(...l),{duration:ms,iterations:n,easing:'ease-in-out'});go(q('.foreR'),rot(...r),{duration:ms,iterations:n,easing:'ease-in-out'})};
  const head=(d,ms,n=1)=>go(q('.head'),rot([0,0],[d,.25],[-d,.75],[0,1]),{duration:ms,iterations:n,easing:'ease-in-out'});
  const droop=()=>go(q('.head'),[{transform:'none'},{transform:'translateY(5px) rotate(-5deg)',offset:.3},{transform:'translateY(5px) rotate(-5deg)',offset:.75},{transform:'none'}],{duration:1300,easing:'ease-in-out'});
  const spin=(ms,n)=>svg.querySelectorAll('.vinyl').forEach(v=>go(v,rot([0,0],[-70,.3],[40,.6],[0,1]),{duration:ms,iterations:n,easing:'ease-in-out'}));
  const all=(f,o)=>svg.querySelectorAll('.body,.armL,.armR').forEach(e=>go(e,f,o));
  const REACT={
    6:{win:()=>{go(q('.foreL'),rot([0,0],[-6,.25],[5,.5],[-6,.75],[0,1]),{duration:420,iterations:3});go(q('.armR'),[{transform:'none'},{transform:'translateY(-9px) rotate(-4deg)',offset:.2},{transform:'translateY(-9px) rotate(-4deg)',offset:.8},{transform:'none'}],{duration:1260});spin(420,3);head(5,420,3)},lose:droop,bust:()=>{head(8,260,3);spin(900,1)}},
    7:{win:()=>{both([[0,0],[-52,.2],[-40,.35],[-52,.5],[-40,.65],[-52,.8],[0,1]],[[0,0],[42,.2],[54,.35],[42,.5],[54,.65],[42,.8],[0,1]],1300);[.33,.6,.86].forEach(t=>SFX.thump(84,.11,t));go(q('.body'),[0,.35,.5,.65,.8,1].map((o,i)=>({offset:o,transform:i%2?'scale(1.025,.985)':'none'})),{duration:1300})},lose:droop,bust:()=>{go(q('.feuille'),[{transform:'none'},{transform:'translateY(-46px) rotate(200deg)',offset:.45},{transform:'rotate(360deg)'}],{duration:950,easing:'ease-out'});head(6,300,2)}},
    8:{win:()=>{go(q('.tailL'),rot([0,0],[13,.25],[-9,.6],[0,1]),{duration:460,iterations:3,easing:'ease-in-out'});go(q('.tailR'),rot([0,0],[-13,.25],[9,.6],[0,1]),{duration:460,iterations:3,easing:'ease-in-out'});head(4,690,2)},lose:()=>{for(const[c,d]of[['.tailL',-24],['.tailR',24]])go(q(c),rot([0,0],[d,.3],[d,.75],[0,1]),{duration:1500,easing:'ease-in-out'});droop()},bust:()=>{for(const c of['.tailL','.tailR'])go(q(c),[{transform:'none'},{transform:'scale(1.12,1.16)',offset:.2},{transform:'scale(1.12,1.16)',offset:.7},{transform:'none'}],{duration:1000});head(5,240,3)}},
    9:{win:()=>all([{transform:'none'},{transform:'translateY(-13px)',offset:.45},{transform:'none'}],{duration:1700,easing:'ease-in-out'}),lose:droop,bust:()=>{all([{opacity:1},{opacity:.12,offset:.3},{opacity:.12,offset:.65},{opacity:1}],{duration:2300,easing:'ease-in-out'});head(3,1100,2)}}};
  const CLAP={win:()=>both([[0,0],[-24,.3],[-12,.5],[-24,.7],[0,1]],[[0,0],[26,.3],[14,.5],[26,.7],[0,1]],760),lose:nod,bust:shrug};
  const react=k=>{const R=REACT[skin]||CLAP;if(k==='bj'){R.win();setTimeout(()=>svg.isConnected&&R.win(),1350)}else(R[k]||nod)()};
  Croupier.all.push(dress);
  return{react,launch,reveal,shrug,wink,tap,look,mood,say,line,nod,stop,toss}};
Croupier.all=[];
