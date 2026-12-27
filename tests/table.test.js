// Des milliers de manches au hasard: jamais de solde négatif, de blocage ni de jeton perdu.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=['logic.js','table.js'].map(f=>fs.readFileSync(__dirname+'/../www/'+f,'utf8').replace("'use strict';",'')).join('\n');
const {Table,payout,bj}=vm.runInNewContext(src+';({Table,payout,bj})',{crypto,Uint32Array,Math,Object,Infinity});
const R=n=>Math.floor(Math.random()*n),t=new Table();let now=1,rounds=0,ins=0,splits=0,start=null;
const total=()=>t.players.reduce((a,p)=>a+p.bank,0);
for(let i=0;i<400000;i++){
  now+=R(4000);const id='p'+R(6),k=R(20),ph=t.ph,before=JSON.stringify(t.players.map(p=>[p.id,p.bank]));
  if(k===0)t.join(id,id,now);else if(k===1)t.drop(id,now,R(2)===1);else if(k<4)t.bet(id,[R(300)*5,-5,7,NaN,'5',1e9][R(20)<15?0:R(6)]);
  else if(k<8)t.ready(id,now);else if(k===8)t.refill(id);else if(k<11){t.insure(id,R(2)===1,now)}
  else{t.act(t.cur&&R(3)?t.players[t.cur.p].id:id,['hit','stand','double','split','x'][R(5)],now)}
  const was=t.ph;
  if(was==='dealer'){const a=t.players.map(p=>p.bank);t.tick(now);if(t.ph==='done'){rounds++;t.players.forEach((p,j)=>{
      if(!p.hands.length)return;const w=p.hands.reduce((s,h)=>s+payout(h,t.d),0)+(p.ins&&bj(t.d)?p.ins*3:0);
      assert.equal(p.bank,a[j]+w);assert.equal(p.net,w-p.ins-p.hands.reduce((s,h)=>s+h.bet,0));if(p.ins)ins++;if(p.hands.length>1)splits++})}}
  else t.tick(now);
  assert(t.players.length<=5);for(const p of t.players)assert(p.bank>=0&&p.hands.length<=4,'solde');
  const v=t.view('p0',now);if(!v.open&&v.d.length)assert.equal(v.d[1],-1);assert(!JSON.stringify(v).includes('"id"'));
}
assert(rounds>2000);console.log('ok',{rounds,ins,splits});
