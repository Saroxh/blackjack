// Plus de jetons: main de la rédemption et prêt. D3=1: en 3D. SHOTS: captures.
const{chromium}=require('playwright'),path=require('path'),assert=require('assert'),out=process.env.SHOTS,D3=!!process.env.D3;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:D3?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:[]});
for(const lang of(process.env.LANGS||'fr,en').split(',')){const errs=[],p=await(await b.newContext({viewport:{width:360,height:740},locale:lang+'-CA'})).newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>errs.push(e.stack));if(!D3)await p.addInitScript(()=>{window.BJ_2D=true});await p.route(/^https:/,r=>r.abort());
  await p.goto('file://'+path.join(__dirname,'../www/index.html'));D3?await p.waitForFunction(()=>window.V3?.on()):await p.waitForTimeout(800);
  const S=f=>p.evaluate(f),shot=async n=>{if(out){await p.waitForTimeout(D3?1500:500);await p.screenshot({path:`${out}/p-${lang}-${n}.png`})}},done=()=>p.waitForFunction(()=>BJ.S.ph==='done'),quiet=()=>p.waitForFunction(()=>!document.querySelector('.doors')),
    rig=L=>p.evaluate(L=>{BJ.S.shoe=[...newShoe(6).filter(n=>!L.includes(n)).slice(0,200),...L.reverse()];BJ.S.stop=0},L);
  // l'ordre de la donne: joueur, croupier visible, joueur, cachée
  const LOSE=[9,10,20,22],WIN=[9,5,22,20,48],PUSH=[9,10,22,23];const probe=async L=>{await rig(L);await p.click('#deal');await p.waitForFunction(()=>BJ.S.ph==='play');await p.click('#stand');await done()};
  await S(()=>{BJ.S.fast=true;BJ.S.fx='full';BJ.setLite();BJ.S.xp=967000;BJ.S.bank=50;BJ.S.mus=0;BJ.save()});await p.click('#h-solo');await p.click('[data-sit="0"]');await quiet();await p.click('#clear');await p.click('#c50');await S(()=>{BJ.S.bet=50;BJ.render()});
  const go=async(want,L)=>{for(let i=0;i<9;i++){const r=await S(()=>[BJ.S.mode,BJ.S.bank]);await rig(L);await p.click('#deal');await p.waitForFunction(()=>['play','done'].includes(BJ.S.ph));if(await S(()=>BJ.S.ph==='play'))await p.click('#stand');await done();return S(()=>BJ.S.hands[0].res)}};
  assert.equal(await go('lose',[...LOSE]),'lose');assert.equal(await S(()=>BJ.S.bank),0);await p.waitForTimeout(D3?2600:1200);await p.click('#change');await p.waitForSelector('#pret[open]');await shot('choix');
  // rédemption perdue, puis gagnée: la récompense baisse
  await p.click('[data-w=redeem]');await p.waitForFunction(()=>BJ.S.mode==='redemption');await shot('main');assert.deepEqual(await S(()=>[BJ.S.bank,BJ.S.bet,BJ.S.dealer]),[500,500,9]);
  assert.equal(await go('push',[...PUSH]),'push');await p.click('#again');await p.waitForFunction(()=>BJ.S.ph!=='bet');for(let i=0;i<80&&await S(()=>BJ.S.ph!=='done');i++){await S(()=>(document.querySelector('#insNo')||document.querySelector('#stand'))?.click());await p.waitForTimeout(150)}
  while(await S(()=>BJ.S.bank===500)){await p.click('#change');await go('lose',[...LOSE])}
  if(await S(()=>BJ.S.bank>0)){await p.click('#modeEnd');await p.waitForSelector('#duel[open]');await p.click('[data-w=back]');await S(()=>{BJ.S.bank=0;BJ.S.redeem.i=0;BJ.render()});await p.click('#broke');await p.click('[data-w=redeem]').catch(()=>{});await go('lose',[...LOSE])}
  await p.click('#modeEnd');await p.waitForSelector('#duel[open]');await shot('perdu');assert.deepEqual(await S(()=>[BJ.S.mode,BJ.S.bank,BJ.S.redeem.i]),['solo',0,1]);
  await p.click('[data-w=retry]');await p.waitForFunction(()=>BJ.S.mode==='redemption'&&BJ.S.bank===250);assert.equal(await go('win',[...WIN]),'win');await p.click('#modeEnd');await p.waitForSelector('#duel[open]');await shot('gagne');assert.deepEqual(await S(()=>[BJ.S.mode,BJ.S.bank,BJ.S.redeem.i,BJ.S.ach.includes('phenix')]),['solo',500,0,true]);await p.click('[data-w=back]');
  // prêt
  await S(()=>{BJ.S.bank=0;BJ.render()});await p.click('#broke');await shot('pret');await p.click('[data-loan="1000"]');await p.waitForSelector('#lend');assert.equal(await S(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>localStorage[k].includes('"debt"')))).debt),1100);await shot('animation');await p.waitForSelector('#lend',{state:'detached'});await p.waitForTimeout(100);assert.deepEqual(await S(()=>[BJ.S.bank,BJ.S.debt,document.querySelector('#hud').hidden]),[1000,1100,false]);
  await S(()=>{BJ.S.bet=100;BJ.S.streak=0;BJ.render()});assert.equal(await go('win',[...WIN]),'win');assert.deepEqual(await S(()=>[BJ.S.bank,BJ.S.debt]),[1075,1075]);await p.waitForTimeout(D3?2500:1200);await shot('rembourse');await p.waitForFunction(()=>document.querySelector('#bank').textContent.replace(/\D/g,'')==='1075');
  await S(()=>{const c=BJ.cleanSave({bank:5,debt:1075,redeem:{i:9}});if(c.debt!==1075||c.redeem.i!==0)throw Error('transfert')});
  await p.click('#change');await p.click('#hud');await p.waitForSelector('#pret[open]');await p.click('[data-w=pay]');assert.deepEqual(await S(()=>[BJ.S.bank,BJ.S.debt,document.querySelector('#hud').hidden,BJ.S.ach.includes('debt')]),[0,0,true,true]);
  assert.deepEqual(errs,[]);if(lang==='en')assert.deepEqual(await S(()=>[...T.miss]),[]);console.log(lang,'rédemption et prêt ok')}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
