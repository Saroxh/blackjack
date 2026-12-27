// Voix des croupiers: chaque fichier se charge, chaque réplique se décode, au bon croupier et dans la bonne langue.
const{chromium}=require('playwright'),path=require('path'),assert=require('assert');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--autoplay-policy=no-user-gesture-required']});
for(const lang of['fr','en']){const p=await(await b.newContext({viewport:{width:360,height:740},locale:lang+'-CA'})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.stack));
  await p.addInitScript(()=>{window.BJ_2D=true;window.played=[];const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){played.push(this.buffer?.duration);return st.apply(this,a)}});
  await p.route('https://**',r=>r.abort());await p.goto('file://'+path.join(__dirname,'../www/index.html'));await p.waitForTimeout(800);
  const r=await p.evaluate(async lang=>{const o=[];BJ.S.voice=true;BJ.S.vol=.5;const keys=['Faites vos jeux','Rien ne va plus','Une assurance?','Blackjack!','Bien joué!','Dommage','Égalité','Je dépasse!','Bienvenue!','Je mélange','À vous de couper',...[...Array(18)].flatMap((_,i)=>['p'+(i+4),'d'+(i+4)]),...['serie','courage','gros','tapis','split','double','lent','defi','battu','gagne'].map(k=>'x-'+k)],ac=SFX.ctx();
    for(let d=0;d<10;d++){BJ.S.dealer=d;BJ.save();const V=await new Promise(ok=>{const t=setInterval(()=>{const v=window.VOIX?.[lang+d];if(v){clearInterval(t);ok(v)}},20)});
      const miss=keys.filter(k=>!V[k]),bad=[];let min=9,max=0;for(const k in V){const x=await ac.decodeAudioData(Uint8Array.from(atob(V[k]),c=>c.charCodeAt(0)).buffer).catch(()=>0);if(!x)bad.push(k);else{min=Math.min(min,x.duration);max=Math.max(max,x.duration)}}
      played.length=0;SFX.say(d%2?"J'ai 17":'Faites vos jeux');await new Promise(r=>setTimeout(r,250));const one=played.length;SFX.total(20);await new Promise(r=>setTimeout(r,250));o.push([d,miss.length,bad.length,min,max,one,played.length])}return o},lang);
  for(const[d,miss,bad,min,max,one,two]of r){assert(!miss&&!bad&&min>.3&&max<3.2,`${lang}${d}: ${[miss,bad,min,max]}`);assert(one===1&&two===2,`${lang}${d}: répliques jouées ${one}, ${two}`)}
  assert(!errs.length,errs.join('\n'));console.log(lang,'10 croupiers, 57 répliques chacun: OK')}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
