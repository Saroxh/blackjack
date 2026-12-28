// Musique de la rave, jouée en direct (aucun fichier). Elle gagne une couche à chaque victoire, se voile quand tu dépasses, s'ouvre sur un blackjack.
// Volontairement ronde: attaques douces, rien au-dessus de 5 kHz.
'use strict';
const MUSIC=(()=>{
  const BPM=112,S16=60/BPM/4,HZ=n=>440*2**((n-69)/12);
  const ROOT=[45,45,41,40],SCALE=[69,71,72,76,77,81,83,84]; // la, si, do, mi, fa: couleur japonaise
  const PLUCK=[[0,3,5,3, 4,3,1,0],[0,3,5,6, 5,3,4,3],[2,4,5,4, 7,5,4,2],[1,3,4,3, 6,4,3,1]],LEAD=[[5,-1,-1,4,3,-1,-1,-1],[3,-1,4,-1,3,-1,1,-1],[4,-1,-1,5,7,-1,5,-1],[3,-1,-1,-1,1,-1,-1,-1]];
  let nz=null;const noise=ac=>{if(nz?.rate===ac.sampleRate)return nz.b;const b=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;nz={rate:ac.sampleRate,b};return b};
  const env=(ac,out,t,peak,att,dec)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0004,t+att+dec);g.connect(out);return g};
  const osc=(ac,o,type,f,t,d,f2,bend)=>{const x=ac.createOscillator();x.type=type;x.frequency.setValueAtTime(f,t);if(f2)x.frequency.exponentialRampToValueAtTime(f2,t+bend);x.connect(o);x.start(t);x.stop(t+d);return x};
  const V={
    kick:(ac,o,t,v=1)=>osc(ac,env(ac,o,t,.5*v,.004,.24),'sine',118,t,.3,46,.09),
    clap:(ac,o,t)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise(ac);f.type='bandpass';f.frequency.value=1250;f.Q.value=.9;s.connect(f).connect(env(ac,o,t,.11,.006,.13));s.start(t);s.stop(t+.2)},
    hat:(ac,o,t,v)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise(ac);f.type='bandpass';f.frequency.value=3600;f.Q.value=1.1;s.connect(f).connect(env(ac,o,t,.03*v,.004,.045));s.start(t,Math.random()*.3);s.stop(t+.08)},
    bass:(ac,o,t,n,d)=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(520,t);f.frequency.exponentialRampToValueAtTime(190,t+d);f.connect(env(ac,o,t,.3,.012,d));osc(ac,f,'triangle',HZ(n),t,d+.1);osc(ac,f,'sine',HZ(n-12),t,d+.1)},
    pad:(ac,o,t,n,d)=>{for(const[k,x]of[[12,-5],[19,4],[24,7]]){const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.032,t+d*.35);g.gain.linearRampToValueAtTime(0,t+d*1.15);const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;g.connect(o);f.connect(g);osc(ac,f,'triangle',HZ(n+k),t,d*1.2).detune.value=x}},
    koto:(ac,o,t,n,v=1)=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(600,t+.28);f.connect(env(ac,o,t,.12*v,.004,.42));osc(ac,f,'triangle',HZ(n)*1.012,t,.5,HZ(n),.03);osc(ac,f,'sine',HZ(n+12),t,.2)},
    flute:(ac,o,t,n,d)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.07);g.gain.setValueAtTime(.05,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);g.connect(o);const x=osc(ac,g,'sine',HZ(n)*.985,t,d+.05,HZ(n),.09),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5;lg.gain.value=4;l.connect(lg).connect(x.frequency);l.start(t+.15);l.stop(t+d)}};
  // Une double-croche. level: 0 nappe et pouls, 1 basse, 2 percussions, 3 koto, 4 flûte.
  const step=(ac,o,t,i,level,drop)=>{const bar=(i>>4)%4,s=i%16,sw=s%2?S16*.12:0;
    if(s===0)V.pad(ac,o,t,ROOT[bar],S16*16);
    if(s%4===0)V.kick(ac,o,t,drop?1.1:level?.9:.55);
    if(level>=1&&(drop?s%4===2||s%8===7:[2,6,7,10,14].includes(s)))V.bass(ac,o,t+sw,ROOT[bar]+(s===14||s===7?12:0),S16*1.7);
    if(level>=2){if(s%8===4)V.clap(ac,o,t);if(s%2===0)V.hat(ac,o,t,s%4===2?1.2:.6);else if(drop)V.hat(ac,o,t+sw,.5)}
    if(level>=3&&s%2===0)V.koto(ac,o,t,SCALE[PLUCK[bar][s/2]]-(s%4?12:0),s%8?.75:1);
    if(level>=4&&s%2===0){const n=LEAD[bar][s/2];if(n>=0)V.flute(ac,o,t,SCALE[n]+(drop?0:0),S16*3.4)}};
  const api={vol:()=>0,step,S16,beat:()=>{}};let bus,lp,timer=0,next=0,i=0,level=0,drop=0,on=false,deck=null;
  const pump=()=>{const ac=SFX.ctx();if(!ac||ac.state!=='running')return;if(next<ac.currentTime)next=ac.currentTime+.06;
    while(next<ac.currentTime+.22){step(ac,bus,next,i,drop>0?4:level,drop>0);if(i%4===0){const d=(next-ac.currentTime)*1000;setTimeout(()=>on&&api.beat(i),Math.max(0,d))}if(i%16===15&&drop>0)drop--;i++;next+=S16}};
  api.start=async()=>{on=true;if(timer||!api.vol())return;const ac=SFX.ctx();if(!ac||!await SFX.awake(ac)||timer||!on)return;
    if(!bus){bus=ac.createGain();lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5000;const c=ac.createDynamicsCompressor();c.threshold.value=-20;c.ratio.value=4;bus.connect(lp).connect(c).connect(ac.destination)}
    bus.gain.cancelScheduledValues(0);bus.gain.setValueAtTime(0,ac.currentTime);bus.gain.linearRampToValueAtTime(api.vol()*.5,ac.currentTime+2);next=0;i=0;deck=api.deck?.ready()?api.deck:null;deck?.play(ac,bus);timer=setInterval(deck?()=>deck?.tick():pump,60)};
  api.stop=()=>{on=false;if(!timer)return;const ac=SFX.ctx(1);bus.gain.cancelScheduledValues(0);bus.gain.setTargetAtTime(0,ac.currentTime,.25);const t=timer,d=deck;timer=0;deck=null;setTimeout(()=>{clearInterval(t);if(!deck)d?.pause()},900)};
  api.swap=()=>{const again=on;api.stop();if(again)setTimeout(api.start,950)};Object.defineProperty(api,'playing',{get:()=>!!timer});
  api.setVol=()=>{if(!api.vol())return api.stop();if(!timer){on=true;return api.start()}bus.gain.setTargetAtTime(api.vol()*.5,SFX.ctx(1).currentTime,.15)};
  const veil=(f,ms)=>{if(!timer)return;const t=SFX.ctx(1).currentTime;lp.frequency.cancelScheduledValues(t);lp.frequency.setTargetAtTime(f,t,.08);lp.frequency.setTargetAtTime(5000,t+ms/1000,.5)};
  api.win=()=>{level=Math.min(4,level+1)};api.lose=bust=>{level=Math.max(0,level-(bust?2:1));drop=0;if(bust)veil(260,2400)};
  api.drop=now=>{level=Math.max(level,3);if(now){drop=8;if(timer){const t=SFX.ctx(1).currentTime;lp.frequency.cancelScheduledValues(t);lp.frequency.setTargetAtTime(5000,t,.12)}return}veil(320,900);setTimeout(()=>drop=8,900)};api.hush=ms=>veil(240,ms);api.reset=()=>{level=0;drop=0};Object.defineProperty(api,'level',{get:()=>drop>0?5:level});
  return api})();
