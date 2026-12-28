// Des centaines de milliers d'actions au hasard: jamais de solde négatif, de blocage ni de jeton perdu, même quand l'hôte change.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),nc=require('crypto');
const src=['logic.js','table.js'].map(f=>fs.readFileSync(__dirname+'/../www/'+f,'utf8').replace("'use strict';",'')).join('\n');
const {Table,payout,bj,sha256,VERSION,newShoe,hilo}=vm.runInNewContext(src+';({Table,payout,bj,sha256,VERSION,newShoe,hilo})',{crypto,TextEncoder,Uint32Array,Math,Object,Infinity,JSON,Set});
for(const s of['','abc','é'.repeat(70),'x'.repeat(119)])assert.equal(sha256(s),nc.createHash('sha256').update(s).digest('hex'));
for(const f of['../package.json','../desktop/package.json'])assert.equal(require(f).version,VERSION,'versions différentes');
assert.equal(newShoe().reduce((a,n)=>a+hilo(n),0),0);
const R=n=>Math.floor(Math.random()*n),stat={rounds:0,ins:0,splits:0,reprises:0,tournois:0};
{ // table à mise élevée
  const t=new Table('ABCDE',0,3),p=t.join('a','A',1);assert.equal(p.bank,100000);assert.equal(p.bet,500);t.bet('a',100);t.ready('a',2);assert.equal(t.ph,'bet');t.bet('a',1000);t.ready('a',3);assert.notEqual(t.ph,'bet');const r=Table.restore(JSON.parse(JSON.stringify(t.view('a',4))),'ABCDE','a',5);assert.equal(r.min,500);assert.equal(new Table('X',0,9).stake,0);const u=new Table('ABCDE',0,3),q=u.join('b','B',1);q.bank=300;u.refill('b');assert.equal(q.bank,100000)}
{ // jetons du solo, bonus, mise en cours au retour
  const t=new Table('ABCDE'),p=t.join('a','A',1,0,{bank:7300.5,debt:0});assert.deepEqual([p.bank,p.own,p.bet],[7300.5,true,25]);t.join('b','B',1,0,{bank:3});assert.equal(t.find('b').bet,0);t.join('c','C',1);assert.equal(t.find('c').bank,1000);assert.equal(t.find('c').own,undefined);
  t.purse('a',500,0);t.purse('a',500,0);assert.equal(p.bank,7800.5);t.purse('a',200,1100);assert.deepEqual([p.bank,p.debt],[7500.5,1100]);t.refill('b');assert.equal(t.find('b').bank,3);t.purse('a',NaN,0);t.purse('c',900,0);assert.equal(t.find('c').bank,1000);
  t.bet('a',100);t.ready('a',2);t.ready('c',2);assert.notEqual(t.ph,'bet');assert.equal(p.bank,7400.5);t.ph='play';t.join('a','A',3,0,{bank:7500.5});assert.equal(p.bank,7400.5);t.join('a','A',3,0,{bank:7400.5,left:true});assert.equal(p.bank,7400.5);
  const u=new Table('ABCDE',10),q=u.join('a','A',1,0,{bank:9});assert.equal(q.bank,1000)}
{ // une main qui dépasse: pause, puis au suivant
  const t=new Table('ABCDE');for(const x of'ab'){t.join(x,x,1);t.ready(x,2)}t.d=[9,3];t.ph='play';t.players[0].hands=[{c:[9,22],bet:25}];t.players[1].hands=[{c:[9,20],bet:25}];t.cur={p:0,h:0};t.shoe.push(35);t.act('a','hit',10);assert.deepEqual([t.ph,t.cur.p,t.players[0].hands[0].done],['play',0,true]);t.act('a','hit',11);assert.equal(t.players[0].hands[0].c.length,3);t.tick(1000);assert.equal(t.cur.p,0);t.tick(2500);assert.equal(t.cur.p,1)}
{ // duel: deux places, rien ne commence seul, le vainqueur est classé premier
  const t=new Table('ABCDE',-7);t.join('a','A',1,3);t.bet('a',25);t.ready('a',2);assert.equal(t.ph,'bet');assert.equal(typeof t.join('b','B',3,99),'object');assert.equal(t.join('c','C',4),'full');t.ready('b',5);assert.notEqual(t.ph,'bet');const v=t.view('zzz',6);assert.equal(v.me,-1);assert.deepEqual([...v.ps].map(p=>p.av),[3,undefined]);
  const r=Table.restore(JSON.parse(JSON.stringify(t.view('b',7))),'ABCDE','b',8);assert(r.tour.duel&&r.players[0].av===3)}
for(const tour of[0,10]){
  let t=new Table('ABCDE',tour),now=1,stuck=0;t.join('p0','p0',now);
  for(let i=0;i<300000;i++){
    now+=R(4000);const id='p'+R(6),k=R(20),r0=t.tour&&t.tour.r;
    if(k===0)t.join(id,id,now);else if(k===1&&R(3)===0&&id!==t.host)t.drop(id,now,R(2)===1);else if(k<4)t.bet(id,[R(300)*5,-5,7,NaN,'5',1e9][R(20)<15?0:R(6)]);
    else if(k<8)t.ready(id,now);else if(k===8){t.refill(id);if(R(4)===0){if(t.ph==='over')stat.tournois++;t.again(id)}}else if(k<11)t.insure(id,R(2)===1,now);
    else t.act(t.cur&&R(3)?t.players[t.cur.p].id:id,['hit','stand','double','split','x'][R(5)],now);
    if(R(400)===0){const g=t.players.filter(p=>p.on&&p.id&&p.id!==t.host);
      if(g.length){const h=g[R(g.length)],v=JSON.parse(JSON.stringify(t.view(h.id,now))),banks=t.players.map(p=>p.bank);
        const n=Table.restore(v,'ABCDE',h.id,now);stat.reprises++;
        assert.deepEqual(n.players.map(p=>p.bank),banks);if(n.ph==='play')assert(!bj(n.d));
        const all=[...n.d,...n.shoe,...n.players.flatMap(p=>p.hands.flatMap(x=>x.c))];assert.equal(all.length,312);assert.equal(new Set(all).size,312);
        for(const p of g)if(p!==h&&R(4)){const q=n.join(p.id,p.name,now+50);assert.equal(q.bank,p.bank)}
        const len=n.players.length;if(n.tour&&n.tour.r)assert.equal(n.join('intrus','x',now),'tour');else if(len===5&&n.ph!=='bet')assert.equal(n.join('intrus','x',now),'full');
        t=n}}
    if(t.ph==='dealer'){const a=t.players.map(p=>p.bank);t.tick(now);if(t.ph==='done'){stat.rounds++;t.players.forEach((p,j)=>{
        if(!p.hands.length)return;const w=p.hands.reduce((s,h)=>s+payout(h,t.d),0)+(p.ins&&bj(t.d)?p.ins*3:0);
        assert.equal(p.bank,a[j]+w);assert.equal(p.net,w-p.ins-p.hands.reduce((s,h)=>s+h.bet,0));if(p.ins)stat.ins++;if(p.hands.length>1)stat.splits++})}}
    else t.tick(now);
    if(t.tour)assert(t.tour.r<=tour);
    stuck=t.tour&&t.tour.r===r0&&t.ph!=='over'?stuck+1:0;assert(stuck<3000,'tournoi bloqué');
    assert(t.players.length<=5);for(const p of t.players)assert(p.bank>=0&&p.hands.length<=4,'solde');
    const v=t.view('p0',now);if(!v.open&&v.d.length)assert.equal(v.d[1],-1);assert(!/"id"|"shoe"/.test(JSON.stringify(v)));
  }
}
assert(stat.rounds>2000&&stat.reprises>300&&stat.tournois>50);console.log('ok',stat);
