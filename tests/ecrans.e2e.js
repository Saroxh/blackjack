// Parcours de tous les écrans dans les deux langues: aucune erreur, aucun texte sans traduction, jetons exacts.
const {chromium}=require('playwright'),path=require('path'),assert=require('assert'),shots=process.env.SHOTS;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
for(const lang of['fr','en']){const errs=[],p=await(await b.newContext({viewport:{width:360,height:740},locale:lang==='fr'?'fr-CA':'en-US'})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.stack));await p.route('https://**',r=>r.abort());
const s=async n=>{if(shots)await p.screenshot({path:`${shots}/${lang}-${n}.png`})},bank=()=>p.evaluate(()=>BJ.S.bank),out=()=>p.innerText('#a-out');
await p.goto('file://'+path.join(__dirname,'../www/index.html'));await p.waitForTimeout(1900);await s('accueil');
// jetons gratuits
await p.click('#freeBtn');let a=await bank();await p.click('#f-spin');await p.waitForFunction(()=>/^\+/.test(document.querySelector('#f-msg').textContent));let c=await bank();const got=await p.innerText('#f-msg');assert.equal(c-a,+got.replace(/\D/g,''));
const ang=await p.evaluate(()=>{const m=new DOMMatrix(getComputedStyle(document.querySelector('#f-rot')).transform);const d=(360-Math.atan2(m.b,m.a)*180/Math.PI)%360;return Math.round(d/45)%8});assert.equal([50,300,100,500,75,200,150,1000][ang],c-a,'la roue montre un autre montant');
await p.click('#f-day');await p.click('#f-take');assert.equal(await bank(),c+400);for(const x of['#f-spin','#f-day','#f-take'])assert(await p.locator(x).isDisabled());await p.click('#free [data-x]');
// boutique
await p.evaluate(()=>{BJ.S.bank=400000;BJ.S.stars=60});await p.click('#shopBtn');
for(const[t,n]of[['c',6],['d',6],['t',5],['j',5],['b',5],['f',5]]){await p.click(`[data-tab=${t}]`);for(let i=n-1;i>=0;i--)await p.click(`[data-buy=${t}${i}]`);await p.locator('#shop').evaluate(e=>e.scrollTop=0);await s("boutique-"+t)}
assert.equal(await bank(),400000-(2500+4000+6000+9000+15000)-(3000+6000+10000+14000+20000)-(4000+8000+12000+18000)-(3000+7000+11000+16000));assert.equal(await p.evaluate(()=>BJ.S.stars),60-15-12);await p.click('#shop [data-x]');
// salle de jeux
const rtp=await p.evaluate(()=>BJ.slotRTP());assert(rtp>.96&&rtp<.98,'retour '+rtp);await p.click('#arcBtn');
for(let i=0;i<4;i++){a=await bank();await p.click('#a-spin');await p.waitForFunction(()=>document.querySelector('#a-out').textContent);const o=await out();assert.equal(await bank(),a-25+(/^\+/.test(o)?+o.replace(/\D/g,''):0))}await s('machine');
await p.click('[data-t=g]');a=await bank();await p.click('#a-new');for(let i=0;i<9;i++)await p.evaluate(i=>{const x=document.querySelector(`[data-s="${i}"]`);if(x&&!x.classList.contains('o'))x.click()},i);assert.equal(await bank(),a+ +(await out()).replace(/\D/g,''));await s('gratter');assert(await p.locator('#a-new').isDisabled());
await p.click('[data-t=h]');for(let i=0;i<12;i++){await p.click('#a-go');for(let k=0;k<3;k++){const h=p.locator('[data-hl]:not(:disabled)').first();if(!await h.count())break;await h.click()}if(i===0)await s('plus');if(await p.locator('#a-cash').count()){if(await p.locator('#a-cash').isDisabled())await p.locator('[data-hl]:not(:disabled)').first().click();if(await p.locator('#a-cash:not(:disabled)').count())await p.click('#a-cash');else i--}if(!await p.locator('#a-go').count()){await p.evaluate(()=>{});break}}
await p.click('#arcade [data-x]');
for(const[o,d]of[['goalsBtn','goals'],['statsBtn','stats'],['rulesBtn','rules'],['setBtn','settings']]){await p.click('#'+o);if(d==='settings')await p.click('[data-set=coach]');await p.click(`#${d} [data-x]`)}
await p.click('#countBtn');await p.click('[data-ms="650"]');await p.click('[data-c=go]');await p.waitForSelector('[data-c=ok]',{timeout:30000});await p.click('[data-c=ok]');await p.click('#cbody [data-x]');
// chaque habillage à la table
const wear=o=>p.evaluate(o=>{Object.assign(BJ.S,o);BJ.dress();BJ.render()},o);await p.click('#h-solo');
for(let k=0;k<12;k++){await wear({card:k%6,dealer:k%6,table:k%5,chips:k%5,felt:k%5,back:k%5});if(k<6)await s('mise'+k);await p.click('#deal');let shot=0;
  for(let i=0;i<120;i++){const ph=await p.evaluate(()=>{const S=BJ.S;if(S.ph==='done')return'x';const q=S.ph==='ins'?'insYes':S.ph==='play'?(document.querySelector('#split:not(:disabled)')?'split':/!/.test(document.querySelector('#hint').textContent)?advise(S.hands[S.cur].c,S.d[0],0,0):Math.random()<.5?'hint':'hit'):'';if(q)document.getElementById(q)?.click();return S.ph});if(ph==='x')break;assert(i<119,'manche bloquée');await p.waitForTimeout(150)}
  await p.waitForTimeout(500);if(k<6)await s('table'+k);await p.click('#change')}
await p.click('#menuBtn');await p.click('#netBtn');await s('lobby');await p.click('#n-join');await p.click('#n-back');
assert.deepEqual(await p.evaluate(()=>[...T.miss]),[],'textes sans traduction');assert.deepEqual(errs,[]);
if(lang==='en'){await p.click('[data-lang=fr]');assert.match(await p.innerText('#h-solo'),/Jouer seul/)}
for(const[w,h]of[[360,740],[320,568],[884,820],[1280,720]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)}
await p.setViewportSize({width:884,height:820});await p.reload();await p.waitForTimeout(1900);await s('large');console.log(lang,'ok, retour machine',(rtp*100).toFixed(1)+' %');await p.close()}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
