// Table à plusieurs. Seul l'appareil de l'hôte exécute ce moteur; les autres reçoivent view().
'use strict';
const DELAY={bet:25000,ins:15000,turn:30000,dealer:800,done:6000,away:120000};
class Table{
  constructor(){Object.assign(this,{players:[],d:[],shoe:newShoe(),open:false,ph:'bet',at:0,cur:null})}
  find(id){return this.players.find(p=>p.id===id)}
  join(id,name,now){
    let p=this.find(id);
    if(!p){
      if(this.players.length>=5&&this.ph==='bet')this.players=this.players.filter(x=>x.on);
      if(this.players.length>=5)return null;
      p={id,bank:1000,bet:25,ready:false,hands:[],ins:0,asked:true,net:0};this.players.push(p);
    }
    p.name=name;p.on=true;p.off=0;return p;
  }
  drop(id,now,bye){const p=this.find(id);if(!p)return;p.on=false;p.off=bye?-Infinity:now;if(this.ph==='bet'){p.ready=false;this.check(now)}}
  bet(id,v){const p=this.find(id);if(!p||this.ph!=='bet'||p.ready||!Number.isInteger(v)||v<0||v%5||v>p.bank)return;p.bet=v}
  refill(id){const p=this.find(id);if(p&&this.ph==='bet'&&p.bank<5){p.bank=1000;p.bet=25}}
  ready(id,now){const p=this.find(id);if(!p||this.ph!=='bet'||p.bet<5||p.bet>p.bank)return;p.ready=!p.ready;this.check(now)}
  check(now){ // départ quand tout le monde est prêt, sinon au bout du délai
    const on=this.players.filter(p=>p.on),r=on.filter(p=>p.ready).length;
    if(!r)this.at=0;else if(r===on.length)this.deal(now);else if(!this.at)this.at=now+DELAY.bet;
  }
  deal(now){
    if(this.shoe.length<110)this.shoe=newShoe();
    const n=()=>this.shoe.pop();this.d=[n(),n()];this.open=false;
    for(const p of this.players){p.ins=0;p.net=0;p.asked=true;p.hands=[];
      if(p.ready){p.bank-=p.bet;p.hands=[{c:[n(),n()],bet:p.bet}]}p.ready=false}
    if(val(this.d[0])===1){this.ph='ins';this.at=now+DELAY.ins;for(const p of this.players)p.asked=!p.hands.length||!p.on||p.bank<p.bet/2;this.insCheck(now)}
    else this.peek(now);
  }
  insure(id,yes,now){const p=this.find(id);if(!p||this.ph!=='ins'||p.asked)return;p.asked=true;if(yes){p.ins=p.hands[0].bet/2;p.bank-=p.ins}this.insCheck(now)}
  insCheck(now){if(this.players.every(p=>p.asked||!p.on))this.peek(now)}
  peek(now){
    for(const p of this.players)p.asked=true;
    if(bj(this.d)){this.cur=null;this.ph='dealer';this.at=now+1600}else{this.ph='play';this.advance(now)}
  }
  advance(now){
    for(let i=0;i<this.players.length;i++){const p=this.players[i];
      for(let j=0;j<p.hands.length;j++){const h=p.hands[j];
        if(h.c.length===1)h.c.push(this.shoe.pop());
        if(h.ace||!p.on||total(h.c).t>=21)h.done=true;
        if(!h.done){this.cur={p:i,h:j};this.at=now+DELAY.turn;return}}}
    this.cur=null;this.ph='dealer';this.at=now+1200;
  }
  can(p,h){const two=h.c.length===2&&p.bank>=h.bet;return{double:two,split:two&&val(h.c[0])===val(h.c[1])&&p.hands.length<4}}
  act(id,k,now){
    if(this.ph!=='play')return;const p=this.players[this.cur.p];if(p.id!==id)return;
    const h=p.hands[this.cur.h],ok=this.can(p,h),n=()=>this.shoe.pop();
    if(k==='hit')h.c.push(n());
    else if(k==='stand')h.done=true;
    else if(k==='double'&&ok.double){p.bank-=h.bet;h.bet*=2;h.c.push(n());h.done=true}
    else if(k==='split'&&ok.split){p.bank-=h.bet;h.split=true;h.ace=val(h.c[0])===1;p.hands.splice(this.cur.h+1,0,{c:[h.c.pop()],bet:h.bet,split:true,ace:h.ace})}
    else return;
    this.advance(now);
  }
  settle(now){
    const dbj=bj(this.d);
    for(const p of this.players){if(!p.hands.length)continue;let back=p.ins&&dbj?p.ins*3:0,put=p.ins;
      for(const h of p.hands){const w=payout(h,this.d);back+=w;put+=h.bet;h.res=w>h.bet?'win':w===h.bet?'push':'lose'}
      p.bank+=back;p.net=back-put}
    this.ph='done';this.at=now+DELAY.done;
  }
  tick(now){ // renvoie true si la table a changé
    if(this.ph==='bet'){const n=this.players.length;this.players=this.players.filter(p=>p.on||now-p.off<DELAY.away);
      if(this.at&&now>=this.at){this.deal(now);return true}return n!==this.players.length}
    if(this.ph==='play'&&!this.players[this.cur.p].on){this.advance(now);return true}
    if(now<this.at)return false;
    if(this.ph==='ins')this.peek(now);
    else if(this.ph==='play'){const c=this.cur;this.players[c.p].hands[c.h].done=true;this.advance(now)}
    else if(this.ph==='dealer'){
      const live=this.players.some(p=>p.hands.some(h=>total(h.c).t<=21&&!natural(h)));
      if(!this.open)this.open=true;else if(live&&total(this.d).t<17)this.d.push(this.shoe.pop());else{this.settle(now);return true}
      this.at=now+DELAY.dealer}
    else{this.ph='bet';this.at=0;this.d=[];this.open=false;for(const p of this.players){p.hands=[];p.ins=0;p.net=0;p.bet=Math.min(p.bet,Math.floor(p.bank/5)*5)}}
    return true;
  }
  view(id,now){ // la carte cachée et les identifiants ne quittent jamais l'hôte
    return{ph:this.ph,left:this.at?Math.max(0,this.at-now):0,open:this.open,cur:this.cur,me:this.players.findIndex(p=>p.id===id),
      d:this.d.map((n,i)=>i===1&&!this.open?-1:n),
      ps:this.players.map(({name,bank,bet,ready,on,hands,ins,asked,net})=>({name,bank,bet,ready,on,ins,asked,net,hands:hands.map(({c,bet,done,res,split})=>({c,bet,done,res,split}))}))}}
}
