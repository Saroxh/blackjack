// Plusieurs appareils simulés. LOCAL_BROKER=1: serveur PeerJS local. SLOW=1: ajoute l'hôte figé puis réveillé.
const {chromium}=require('playwright'),path=require('path'),assert=require('assert'),fs=require('fs'),os=require('os');
const url='file://'+path.join(__dirname,'../www/index.html'),shots=process.env.SHOTS,D3=process.env.D3,exe={executablePath:process.env.CHROME||undefined,args:D3?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:[]}; // D3=nom: ce joueur est en 3D
const step=(m,t)=>console.log(m,t?`(${Math.round((Date.now()-t)/100)/10} s)`:'');
(async()=>{
  const b=await chromium.launch(exe),errs=[];
  const open=async(n,w=360,h=740,br=b)=>{const p=await(await br.newContext({locale:'fr-CA',viewport:{width:w,height:h},permissions:br===b?[]:['camera']})).newPage();if(!D3||!n.includes(D3))await p.addInitScript(()=>{window.BJ_2D=true});
    p.on('pageerror',e=>errs.push(n+': '+e.stack));p.nom=n;
    await p.addInitScript(l=>{window.BJ_MOBILE=true;const f=window.fetch;window.fetch=(u,...a)=>/api\.github/.test(u)?Promise.reject(0):f(u,...a);if(l)window.BJ_PEER={host:'127.0.0.1',port:9000,path:'/',secure:false,config:{iceServers:[]}}},!!process.env.LOCAL_BROKER);
    await p.goto(url);if(D3&&n.includes(D3))await p.waitForFunction(()=>window.V3?.on());await p.click('#netBtn');await p.fill('#n-name',n);return p};
  const shot=(p,n)=>shots?p.screenshot({path:`${shots}/${n}.png`}):0;
  const joinT=async(p,c)=>{await p.fill('#n-code',c);await p.click('#n-join')},inGame=p=>p.waitForSelector('#game:not([hidden])',{timeout:30000});
  const create=async(p,m=0)=>{await p.click(`[data-mode="${m}"]`);await p.click('#n-create');await inGame(p);return(await p.innerText('#n-title')).split(' ')[1]};
  const has=(p,sel,re,ms=30000)=>p.waitForFunction(([s,r])=>[...document.querySelectorAll(s)].some(e=>new RegExp(r).test(e.textContent)),[sel,re],{timeout:ms}).catch(()=>{throw new Error(`${p.nom}: « ${re} » absent de ${sel}`)});
  const click=(p,a)=>p.evaluate(a=>{const x=document.querySelector(`#n-foot [data-n=${a}]`);if(x&&!x.disabled){x.click();return true}},a);
  const bank=async p=>{const x=await p.evaluate(()=>document.querySelector('#n-bank')?.textContent);return x};
  const until=async(ps,test,acts=['insNo','stand'])=>{for(let i=0;i<900;i++){if(await test())return;for(const p of ps)for(const a of acts)await click(p,a);await new Promise(r=>setTimeout(r,100))}throw new Error('manche bloquée: '+await ps[0].innerText('#n-msg'))};
  const msg=p=>p.innerText('#n-msg');

  let A=await open('Romain'),B=await open('<b>Léa</b>',884,820),C=await open('Sam');
  const code=await create(A);step('table créée');
  await joinT(C,'ZZZZZ');await has(C,'#n-err','Aucune table');
  for(const p of[B,C]){await joinT(p,code.toLowerCase());await inGame(p)}
  await A.waitForFunction(()=>document.querySelectorAll('.seat strong').length===2);
  assert.equal(await A.locator('.seat strong').first().innerText(),'<b>Léa</b>');step('3 joueurs connectés');assert(await B.evaluate(()=>document.querySelector('#n-scene .folk')),'décor absent en ligne');
  await A.click('[data-n=react]');await A.click('[data-re="0"]');await has(B,'.bub','Bien joué');step('réaction reçue');await shot(B,'react');

  await A.click('#n-invite');await A.waitForTimeout(200);await shot(A,'qr');
  const f=path.join(os.tmpdir(),'qr.mjpeg'),cam=await b.newPage({viewport:{width:640,height:480}});await cam.setContent('<body style="margin:0;background:#555;display:grid;place-items:center;height:480px"><div style="width:300px;transform:rotate(7deg)">'+await A.locator('#n-qr').innerHTML()+'</div>');const im=await cam.screenshot({type:'jpeg',quality:90});fs.writeFileSync(f,Buffer.concat(Array(30).fill(im)));await A.click('#n-dlg [data-x]');
  const b2=await chromium.launch({...exe,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+f]}),D=await open('Olivier',360,740,b2);
  await D.click('#n-scan');await inGame(D);assert.equal((await D.innerText('#n-title')).split(' ')[1],code);step('code QR lu par la caméra, 4e joueur assis');
  await D.click('#n-quit');await b2.close();await A.waitForFunction(()=>document.querySelectorAll('.seat strong').length===2);

  for(let r=0;r<2;r++){for(const p of[A,B,C])await p.click('#n-foot [data-n=ready]');
    await until([A,B,C],async()=>/Gagné!|Perdu,|Égalité,/.test(await msg(A)));const d=await Promise.all([A,B,C].map(p=>p.innerText('#n-dealer .tag')));assert(d[0]===d[1]&&d[1]===d[2]);
    for(const p of[A,B,C])await p.waitForSelector('#n-foot [data-n=ready]',{timeout:15000})}
  step('2 manches jouées, même croupier partout');
  const was=await bank(C);await C.reload();await C.click('#netBtn');await joinT(C,code);await inGame(C);assert.equal(await bank(C),was);step('retour à la table, jetons gardés');

  // l'hôte quitte pendant le tour de Sam
  for(let k=0;;k++){assert(k<30);for(const p of[A,B,C])await p.click('#n-foot [data-n=ready]');
    let ok=false;await until([A,B],async()=>{const m=await msg(C);if(/^À toi/.test(m))ok=true;return ok||/Gagné!|Perdu,|Égalité,/.test(m)});if(ok)break;
    for(const p of[A,B,C])await p.waitForSelector('#n-foot [data-n=ready]',{timeout:15000})}
  await shot(B,'large');const hand=await C.innerText('#n-me .hs');let t=Date.now();await A.click('#n-quit');
  await has(B,'#toast','Tu tiens maintenant la table',60000);await has(C,'#n-msg','^À toi',60000);assert.equal(await C.innerText('#n-me .hs'),hand);step('hôte parti en pleine manche: Léa reprend, Sam garde sa main',t);
  await until([B,C],async()=>/Gagné!|Perdu,|Égalité,/.test(await msg(C)));for(const p of[B,C])await p.waitForSelector('#n-foot [data-n=ready]',{timeout:15000});step('la manche se termine normalement');
  await joinT(A,code);await inGame(A);step('l\'ancien hôte peut revenir avec le même code');

  // l'app de l'hôte plante
  t=Date.now();await B.context().close();await has(A,'#toast','tient maintenant|Tu tiens',100000);await Promise.all([A,C].map(p=>p.waitForSelector('#n-foot [data-n=ready]',{timeout:60000})));
  await A.waitForFunction(()=>[...document.querySelectorAll('.seat:not(.off) strong')].some(e=>e.textContent==='Sam'),null,{timeout:60000});step('hôte planté: un invité reprend, l\'autre se rassoit',t);

  const hostOf=async()=>await A.evaluate(()=>document.querySelector('#game').dataset.role)==='host'?[A,C]:[C,A];
  const isRole=(p,r,ms)=>p.waitForFunction(r=>document.querySelector('#game').dataset.role===r,r,{timeout:ms});
  const seated=p=>p.waitForFunction(()=>document.querySelectorAll('.seat:not(.off):not(.alone)').length===1,null,{timeout:60000});
  { // téléphone de l'hôte: autre app à l'écran, puis retour
    const[H,G]=await hostOf(),hide=h=>H.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))},h);
    const x=await bank(H);t=Date.now();await hide(true);await isRole(G,'host',60000);step('hôte en arrière-plan: table passée à l\'invité',t);
    await H.waitForTimeout(3000);t=Date.now();await hide(false);await seated(G);await H.waitForSelector('#n-foot [data-n=ready]');assert.equal(await bank(H),x);assert.deepEqual([await H.evaluate(()=>document.querySelector('#game').dataset.role),await G.evaluate(()=>document.querySelector('#game').dataset.role)],['guest','host']);step('retour: rassis avec ses jetons',t)}
  if(process.env.SLOW){ // hôte complètement figé, puis réveillé
    const[H,G]=await hostOf(),cdp=await H.context().newCDPSession(H);await cdp.send('Debugger.enable');cdp.send('Debugger.pause').catch(()=>{});t=Date.now();
    await isRole(G,'host',125000);step('hôte figé: l\'invité reprend',t);await cdp.send('Debugger.resume').catch(()=>{});await cdp.send('Debugger.disable').catch(()=>{});t=Date.now();
    await isRole(H,'guest',60000);await seated(G);await H.waitForSelector('#n-foot [data-n=ready]',{timeout:30000});step('hôte réveillé: redevenu invité',t)}
  for(const p of[A,C])await p.click('#n-quit');

  // tournoi complet, avec départ de l'hôte au milieu
  const T=await create(A,10);await joinT(C,T);await inGame(C);await A.waitForFunction(()=>document.querySelectorAll('.seat strong').length===1&&!document.querySelector('.alone'));
  const L=await open('Tard');let gone=false;t=Date.now();
  for(let i=0;;i++){assert(i<4000,'tournoi bloqué: '+await msg(C));
    if(!gone&&/Manche 4/.test(await msg(C))){await joinT(L,T);await has(L,'#toast','déjà commencé: tu regardes');assert.equal(await L.locator('#n-foot button').count(),0);await L.click('#n-quit');await A.click('#n-quit');gone=true}
    for(const p of gone?[C]:[A,C])for(const a of['ready_','insNo','stand']){
      if(a==='ready_')await p.evaluate(()=>{const x=document.querySelector('#n-foot [data-n=ready]');if(x&&/Prêt|Jouer|Commencer/.test(x.textContent)){for(let k=0;k<4;k++)document.querySelector('[data-chip="25"]:not(:disabled)')?.click();document.querySelector('#n-foot [data-n=ready]')?.click()}});else await click(p,a)}
    const m=await msg(C);if(/gagne/.test(m))break;
    await new Promise(r=>setTimeout(r,80))}
  assert.equal(await msg(C),'Tu gagnes le tournoi!');step('tournoi de 10 manches terminé, l\'absent classé dernier',t);await shot(C,'rang');assert(gone,'hôte jamais parti');await C.click('[data-n=again]');await has(C,'#n-msg','Manche 1 sur 10');step('nouveau tournoi lancé');
  { // transfert de sauvegarde
    for(const p of[A,L]){if(await p.isVisible('#n-back'))await p.click('#n-back')}await A.evaluate(()=>{BJ.S.bank=98765;BJ.S.own.push('d8','b99','f'+BJ.FELTS.findIndex(x=>x[1]?.a==='c3'),'b'+BJ.BACKS.findIndex(x=>x[1]?.a==='c5'));BJ.S.dealer=8;Object.assign(BJ.S,{ach:['first','c3','<b>'],xp:4321,career:{i:3,from:900,won:0,done:false},hist:[1000,1100,'x'],best:[{n:100,b:50,t:5,p:[21],d:20,m:'<i>'}]});BJ.S.cnt.stage=3;BJ.S.cnt['<b>']=1});
    for(const p of[A,L]){await p.click('#setBtn');await p.click('#xferBtn')}await A.click('[data-xf=send]');const c=(await A.locator('#x-body .code').innerText({timeout:30000})).trim();await L.fill('#x-code',c);await L.click('[data-xf=get]');await L.click('[data-xf=yes]',{timeout:30000});
    assert.deepEqual(await L.evaluate(()=>[BJ.S.bank,BJ.S.dealer,BJ.S.own.includes('d8')]),[98765,8,true]);assert.deepEqual(await L.evaluate(()=>[BJ.S.ach,BJ.S.xp,BJ.S.career.i,BJ.S.career.from,BJ.S.hist,BJ.S.best[0].m,BJ.S.cnt.stage,BJ.S.cnt['<b>']??0,BJ.S.own.includes('f'+BJ.FELTS.findIndex(x=>x[1]?.a==='c3')),BJ.S.own.includes('b'+BJ.BACKS.findIndex(x=>x[1]?.a==='c5'))]),[['first','c3'],4321,3,900,[1000,1100],'solo',3,0,true,false]);await has(A,'#x-msg','Sauvegarde envoyée');step('sauvegarde transférée d\'un appareil à l\'autre')}
  assert.deepEqual(errs,[]);await b.close();console.log('OK');
})().catch(e=>{console.error(e);process.exit(1)});
