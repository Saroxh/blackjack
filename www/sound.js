// Sons: vrais enregistrements (samples.js), joués doucement, avec de légères variations.
'use strict';
const SFX=(()=>{
  let ac,out,vout,ready,soft,vf,dest;const buf={},api={on:()=>true,vib:()=>true,vol:()=>.5};
  const ctx=()=>{if(!api.on())return null;try{
    if(!ac){ac=new AudioContext();out=ac.createGain();soft=ac.createBiquadFilter();soft.type='lowpass';soft.frequency.value=4200;out.connect(soft).connect(ac.destination);
      vout=ac.createGain();vf=ac.createBiquadFilter();vf.type='lowpass';vf.frequency.value=8000;vout.connect(vf).connect(ac.destination);
      ready=Promise.all(Object.entries(SAMPLES).map(async([k,L])=>{buf[k]=(await Promise.all(L.map(b=>ac.decodeAudioData(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer).catch(()=>null)))).filter(Boolean)}))}
    out.gain.value=vout.gain.value=api.vol();return ac}catch(e){return null}};
  // Avant le premier toucher, le navigateur bloque le son: on n'empile rien, pour éviter une rafale.
  const awake=a=>a.state==='running'?Promise.resolve(true):Promise.race([a.resume().then(()=>a.state==='running'),new Promise(r=>setTimeout(r,350,false))]).catch(()=>false);
  // Les bruitages du jeu, pour la bande-son d'une vidéo du ralenti. La musique n'y passe pas.
  api.stream=()=>{const a=ctx();if(!a)return null;if(!dest){dest=a.createMediaStreamDestination();soft.connect(dest);vf.connect(dest)}return dest.stream};
  api.ctx=raw=>raw?ac:(()=>{const o=api.on;api.on=()=>true;const c=ctx();api.on=o;return c})();api.awake=a=>awake(a);
  const play=(k,g=1,rate=1)=>(at=0)=>{const a=ctx(),w=api.where;if(!a)return;const t0=performance.now();awake(a).then(ok=>ok&&ready).then(ok=>{if(!ok)return;const t=a.currentTime+Math.max(0,at-(performance.now()-t0)/1000),L=buf[k];if(!L?.length)return;
    const s=a.createBufferSource(),v=a.createGain();s.buffer=L[Math.random()*L.length|0];s.playbackRate.value=rate*(.95+Math.random()*.1);v.gain.value=g*(.85+Math.random()*.15);if(w){s.playbackRate.value*=w.rate||1;v.gain.value*=w.g||1}
    // Placé à gauche ou à droite, selon l'endroit de la table; une carte qui glisse se déplace aussi dans les écouteurs.
    if(w&&a.createStereoPanner){const p=a.createStereoPanner(),t1=Math.max(t,a.currentTime);p.pan.setValueAtTime(w.x,t1);if(w.to!==undefined)p.pan.linearRampToValueAtTime(w.to,t1+.45);s.connect(v).connect(p).connect(out)}else s.connect(v).connect(out);s.start(Math.max(t,a.currentTime))})};
  const note=(f,at)=>{const a=ctx();if(!a||a.state!=='running')return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.04);g.gain.exponentialRampToValueAtTime(.0004,t+.5);o.connect(g).connect(out);o.start(t);o.stop(t+.55)};
  api.card=play('slide');api.place=play('place',.8);api.flip=play('place',1);api.chip=play('chip',.9);api.win=play('win',.9);api.shuffle=play('shuffle',.9);
  api.thump=(f=62,g=.16,at=0)=>{const a=ctx();if(!a||a.state!=='running')return;for(const d of[0,.26]){const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+at+d;o.frequency.setValueAtTime(f*1.35,t);o.frequency.exponentialRampToValueAtTime(f,t+.07);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(d?g*.6:g,t+.015);v.gain.exponentialRampToValueAtTime(.0004,t+.24);o.connect(v).connect(out);o.start(t);o.stop(t+.26)}};
  api.big=()=>{play('win')();play('stack')(.35)};api.lose=()=>{};api.pop=play('chip',.5,.9);api.turn=()=>{note(392,0);note(523,.13)};
  const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,clips={};let cur=null,amb=null,ambOn=false;
  api.voice=()=>true;api.who=()=>0;api.amb=()=>true;
  // Une voix par croupier et par langue: voix/fr0.js … voix/en9.js, chargées à la demande (window.VOIX).
  const loads={},voix=id=>window.VOIX?.[id]?Promise.resolve(VOIX[id]):loads[id]??=new Promise((ok,no)=>{const e=document.createElement('script');e.src='voix/'+id+'.js';e.onload=()=>ok(window.VOIX?.[id]);e.onerror=()=>{delete loads[id];e.remove();no()};document.head.append(e)}),vid=()=>(LANG==='en'?'en':'fr')+(ART.DEALERS[api.who()]?.vo??api.who());
  api.preload=()=>{if(api.voice()&&api.on())voix(vid()).catch(()=>{})};
  api.speak=k=>{if(!api.voice()||k.startsWith('x-')&&api.who()>9)return;const a=ctx();if(!a)return;const v=vid(),id=v+k,t0=performance.now();
    awake(a).then(ok=>ok&&voix(v)).then(V=>{if(!V?.[k])return;return(clips[id]??=a.decodeAudioData(bytes(V[k]))).then(buf=>{if(performance.now()-t0>900)return;try{cur?.stop()}catch(e){}const s=cur=a.createBufferSource(),g=a.createGain();s.buffer=buf;g.gain.value=.85;s.connect(g).connect(vout);s.start()})}).catch(()=>{})};
  api.say=t=>{const m=/^J'ai (\d+)$/.exec(t)||/^(\d+) pour la banque$/.exec(t);api.speak(m?'d'+m[1]:t==='Blackjack, bravo!'?'Blackjack!':t)};
  api.total=n=>api.speak('p'+n);
  api.ambience=async on=>{ambOn=on=on&&api.amb()&&api.on();if(!on){if(amb){const x=amb;amb=null;x.g.gain.setTargetAtTime(0,ac.currentTime,.4);setTimeout(()=>x.s.stop(),1800)}return}
    if(amb)return;const a=ctx();if(!a||!await awake(a)||amb||!ambOn)return;try{const b=await(clips.amb??=a.decodeAudioData(bytes(AMBIANCE)));if(amb||!ambOn)return;const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.loop=true;s.loopStart=.06;s.loopEnd=b.duration-.06;g.gain.value=0;g.gain.setTargetAtTime(.11,a.currentTime,1.2);s.connect(g).connect(out);s.start(0,Math.random()*b.duration);amb={s,g}}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume()});
  const cap=typeof capacitorExports!=='undefined'&&window.Capacitor?.isNativePlatform?.()?capacitorExports.registerPlugin('Haptics'):null;
  api.buzz=(strong)=>{if(!api.vib())return;try{cap?cap.impact({style:strong?'MEDIUM':'LIGHT'}).catch(()=>{}):navigator.vibrate?.(strong?25:10)}catch(e){}};
  return api})();
