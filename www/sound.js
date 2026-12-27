// Sons fabriqués à la volée (aucun fichier): glissement de carte, jetons de céramique, petites notes.
'use strict';
const SFX=(()=>{
  let ac,out,noise;const api={on:()=>true,vib:()=>true};
  const ctx=()=>{if(!api.on())return null;try{
    if(!ac){ac=new AudioContext();const c=ac.createDynamicsCompressor();c.connect(ac.destination);out=ac.createGain();out.gain.value=.8;out.connect(c);
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}};
  const env=(t,peak,att,dec)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+att+dec);g.connect(out);return g};
  const hiss=(t,f0,f1,q,peak,att,dec)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+att+dec);s.connect(f).connect(env(t,peak,att,dec));s.start(t,Math.random()*.7);s.stop(t+att+dec+.02)};
  const tone=(t,f,peak,dec,type='sine')=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.connect(env(t,peak,.003,dec));o.start(t);o.stop(t+dec+.05)};
  const clack=(t,v)=>{const k=.94+Math.random()*.12;[[2350,.16,.045],[3720,.1,.03],[5480,.06,.02],[1180,.08,.03]].forEach(([f,p,d])=>tone(t,f*k,p*v,d));hiss(t,5200,3000,1.2,.18*v,.001,.018)};
  const play=f=>(at=0)=>{const a=ctx();if(a)f(a.currentTime+at+.005)};
  api.card=play(t=>{hiss(t,2600+Math.random()*700,900,.8,.42,.012,.085);hiss(t+.07,500,220,1,.5,.002,.04)});
  api.flip=play(t=>{hiss(t,1500,4200,1,.3,.02,.05);hiss(t+.075,900,400,1,.55,.001,.035)});
  api.chip=play(t=>{clack(t,1);clack(t+.045+Math.random()*.02,.55)});
  api.win=play(t=>{for(let i=0;i<5;i++)clack(t+i*.055+Math.random()*.012,.7);[523,659,784].forEach((f,i)=>tone(t+.05+i*.1,f,.13,.35,'triangle'))});
  api.big=play(t=>{for(let i=0;i<10;i++)clack(t+i*.05+Math.random()*.012,.7);[523,659,784,1047].forEach((f,i)=>tone(t+.05+i*.11,f,.15,.5,'triangle'))});
  api.lose=play(t=>{tone(t,196,.2,.22,'triangle');tone(t+.13,147,.2,.35,'triangle')});
  api.turn=play(t=>{tone(t,660,.13,.12,'triangle');tone(t+.11,880,.13,.2,'triangle')});
  api.pop=play(t=>{tone(t,520,.12,.06);tone(t+.05,780,.1,.09)});
  const cap=typeof capacitorExports!=='undefined'&&window.Capacitor?.isNativePlatform?.()?capacitorExports.registerPlugin('Haptics'):null;
  api.buzz=(strong)=>{if(!api.vib())return;try{cap?cap.impact({style:strong?'HEAVY':'LIGHT'}).catch(()=>{}):navigator.vibrate?.(strong?35:12)}catch(e){}};
  return api})();
