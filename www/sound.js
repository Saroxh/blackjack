// Sons: vrais enregistrements (samples.js), joués doucement, avec de légères variations.
'use strict';
const SFX=(()=>{
  let ac,out,ready;const buf={},api={on:()=>true,vib:()=>true,vol:()=>.5};
  const ctx=()=>{if(!api.on())return null;try{
    if(!ac){ac=new AudioContext();out=ac.createGain();const soft=ac.createBiquadFilter();soft.type='lowpass';soft.frequency.value=4200;out.connect(soft).connect(ac.destination);
      ready=Promise.all(Object.entries(SAMPLES).map(async([k,L])=>{buf[k]=(await Promise.all(L.map(b=>ac.decodeAudioData(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer).catch(()=>null)))).filter(Boolean)}))}
    out.gain.value=api.vol();if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}};
  const play=(k,g=1,rate=1)=>(at=0)=>{const a=ctx();if(!a)return;const t=a.currentTime+at;ready.then(()=>{const L=buf[k];if(!L?.length)return;
    const s=a.createBufferSource(),v=a.createGain();s.buffer=L[Math.random()*L.length|0];s.playbackRate.value=rate*(.95+Math.random()*.1);v.gain.value=g*(.85+Math.random()*.15);s.connect(v).connect(out);s.start(Math.max(t,a.currentTime))})};
  const note=(f,at)=>{const a=ctx();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.04);g.gain.exponentialRampToValueAtTime(.0004,t+.5);o.connect(g).connect(out);o.start(t);o.stop(t+.55)};
  api.card=play('slide');api.place=play('place',.8);api.flip=play('place',1);api.chip=play('chip',.9);api.win=play('win',.9);api.shuffle=play('shuffle',.9);
  api.big=()=>{play('win')();play('stack')(.35)};api.lose=()=>{};api.pop=play('chip',.5,.9);api.turn=()=>{note(392,0);note(523,.13)};
  const cap=typeof capacitorExports!=='undefined'&&window.Capacitor?.isNativePlatform?.()?capacitorExports.registerPlugin('Haptics'):null;
  api.buzz=(strong)=>{if(!api.vib())return;try{cap?cap.impact({style:strong?'MEDIUM':'LIGHT'}).catch(()=>{}):navigator.vibrate?.(strong?25:10)}catch(e){}};
  return api})();
