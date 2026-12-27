// Trois appareils simulés à la même table. LOCAL_BROKER=1 utilise un serveur PeerJS local au lieu du public.
const {chromium}=require('playwright'),path=require('path'),assert=require('assert');
const url='file://'+path.join(__dirname,'../www/index.html'),shots=process.env.SHOTS;
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
  const open=async(n,w=360,h=740)=>{const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();
    p.on('pageerror',e=>errs.push(n+': '+e));
    if(process.env.LOCAL_BROKER)await p.addInitScript(()=>window.BJ_PEER={host:'127.0.0.1',port:9000,path:'/',secure:false,config:{iceServers:[]}});
    await p.goto(url);await p.click('#netBtn');await p.fill('#n-name',n);return p};
  const joinT=async(p,c)=>{await p.fill('#n-code',c);await p.click('#n-join')};
  const A=await open('Romain'),B=await open('<b>Léa</b>',1000,800),C=await open('Sam');
  await A.click('#n-create');await A.waitForSelector('#game:not([hidden])',{timeout:30000});
  const code=(await A.innerText('#n-title')).split(' ')[1];console.log('table créée');
  await joinT(C,'ZZZZZ');await C.waitForFunction(()=>/Aucune table/.test(document.querySelector('#n-err').textContent),null,{timeout:30000});
  for(const p of[B,C]){await joinT(p,code.toLowerCase());await p.waitForSelector('#game:not([hidden])',{timeout:30000})}
  await A.waitForFunction(()=>document.querySelectorAll('.seat strong').length===2);
  assert.equal(await A.locator('.seat strong').first().innerText(),'<b>Léa</b>');console.log('3 joueurs connectés');
  if(shots)await A.screenshot({path:shots+'/n1.png'});
  const all=[A,B,C];let shot=0;
  for(let r=0;r<3;r++){
    for(const p of all)await p.click('#n-foot [data-n=ready]');
    for(let i=0;;i++){assert(i<400,'manche bloquée');
      for(const p of all)for(const s of['insNo','stand']){const l=p.locator(`#n-foot [data-n=${s}]`);
        if(await l.count()){if(s==='stand'&&!shot&&p===B){shot=1;await p.waitForTimeout(500);if(shots){await A.screenshot({path:shots+'/n2.png'});await B.screenshot({path:shots+'/n3.png'})}}await l.click({timeout:1500}).catch(()=>{})}}
      if(await A.evaluate(()=>/Gagné!|Perdu,|Égalité,/.test(document.querySelector('#n-msg').textContent)))break;await A.waitForTimeout(100)}
    const d=await Promise.all(all.map(p=>p.innerText('#n-dealer .tag')));assert(d[0]===d[1]&&d[1]===d[2],'croupier différent');
    if(r===0&&shots)await A.screenshot({path:shots+'/n4.png'});
    for(const p of all)await p.waitForSelector('#n-foot [data-n=ready]',{timeout:15000})}
  console.log('3 manches jouées, même croupier partout');
  const bank=await C.innerText('#n-me div:last-child b');await C.reload();await C.click('#netBtn');await joinT(C,code);
  await C.waitForSelector('#game:not([hidden])',{timeout:30000});assert.equal(await C.innerText('#n-me div:last-child b'),bank);console.log('retour à la table, jetons gardés');
  assert.equal(await A.evaluate(()=>document.documentElement.scrollWidth),360);
  const err=(p,re,ms)=>p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#n-err').textContent),re,{timeout:ms});
  await A.click('#n-quit');await Promise.all([err(B,'a fermé la table',5000),err(C,'a fermé la table',5000)]);console.log('départ de l\'hôte annoncé tout de suite');
  await B.click('#n-create');await B.waitForSelector('#game:not([hidden])',{timeout:30000});
  await joinT(C,(await B.innerText('#n-title')).split(' ')[1]);await C.waitForSelector('#game:not([hidden])',{timeout:30000});
  const t0=Date.now();await B.context().setOffline(true);await B.close({runBeforeUnload:false});await err(C,'hôte est parti',80000);console.log('hôte disparu: annoncé après',Math.round((Date.now()-t0)/1000),'s');
  assert.deepEqual(errs,[]);await b.close();console.log('OK');
})().catch(e=>{console.error(e);process.exit(1)});
