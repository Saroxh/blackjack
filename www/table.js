// Table à plusieurs. Seul l'appareil de l'hôte exécute ce moteur; les autres reçoivent view().
// Si l'hôte part, un invité reprend la table avec Table.restore() à partir de sa dernière view().
'use strict';
const DELAY={bet:25000,ins:15000,turn:30000,dealer:1000,sus:3800,bust:2400,done:6000,away:120000,grace:20000,back:20000};
// Niveaux de mise: jetons de départ, mise minimum et jetons proposés. Le niveau 0 est celui des versions 3.0 et avant.
const STAKES=[{min:5,bank:1000,chips:[5,25,100,500,1000]},{min:25,bank:5000,chips:[25,50,100,500,1000]},{min:100,bank:20000,chips:[100,500,1000,5000,10000]},{min:500,bank:100000,chips:[500,1000,5000,10000,25000]}];
class Table{
  constructor(code,tour=0,stake=0){Object.assign(this,{code,stake:STAKES[stake]?stake:0,shuf:false,players:[],d:[],shoe:newShoe(),open:false,ph:'bet',at:0,cur:null,host:null,grace:0,tour:tour?{n:Math.abs(tour),r:0,...(tour<0?{duel:true}:{})}:null})} // tour négatif: duel à deux
  get min(){return STAKES[this.stake].min}
  get start(){return{bank:STAKES[this.stake].bank,bet:Math.max(25,this.min)}}
  get max(){return this.tour?.duel?2:5}
  tag(id){return sha256(this.code+':'+id).slice(0,24)}
  find(id){return this.players.find(p=>p.id===id)}
  present(p,now){return p.on||(!p.id&&now<this.grace)||p.off>0&&now-p.off<DELAY.back} // connexion perdue ou reprise de table: on laisse le temps de revenir. Parti pour de bon: off vaut -Infinity.
  join(id,name,now,av,w){
    let p=this.find(id);
    if(!p){const t=this.tag(id);p=this.players.find(x=>!x.id&&x.tag===t);if(p)p.id=id}
    if(!p){
      if(this.tour&&this.tour.r)return'tour';
      if(this.players.length>=this.max&&this.ph==='bet')this.players=this.players.filter(x=>x.on);
      if(this.players.length>=this.max)return'full';
      p={id,tag:this.tag(id),...this.start,ready:false,hands:[],ins:0,asked:true,net:0};this.players.push(p);
    }
    if(!this.tour&&w&&Number.isFinite(w.bank)&&w.bank>=0&&w.bank<=1e12){ // mise en cours: déjà sortie du porte-jetons, sauf si le joueur l'a abandonnée en partant
      // led: total gagné à cette table. got: ce que son appareil a déjà compté. La différence s'est jouée pendant son absence.
      const put=['ins','play','dealer'].includes(this.ph)&&!w.left?p.hands.reduce((a,h)=>a+h.bet,(p.ins||0)+(p.fb?.live?p.fb.v:0)):0,
        miss=Number.isFinite(w.got)&&!w.left?(p.led||0)-w.got:0;Object.assign(p,{own:true,sum:0,bank:Math.max(0,Math.round((w.bank+miss)*2)/2-put),debt:w.debt>0&&w.debt<1e6?Math.round(w.debt):0});p.bet=Math.min(Math.max(p.bet,this.min),Math.floor(p.bank/5)*5)}
    this.host??=id;p.name=name;if(Number.isInteger(av)&&av>=0&&av<12)p.av=av;p.on=true;p.off=0;return p;
  }
  drop(id,now,bye){const p=this.find(id);if(!p)return;p.on=false;p.off=bye?-Infinity:now;if(this.ph==='bet'){p.ready=false;this.check(now)}}
  bet(id,v){const p=this.find(id);if(!p||this.ph!=='bet'||p.ready||!Number.isInteger(v)||v<0||v%5||v>p.bank-(p.fb?.v||0))return;p.bet=v}
  // Pari sur la manche d'un ami: payé 1 pour 1 si l'ensemble de ses mains gagne, rendu en cas d'égalité.
  side(id,tag,v){const p=this.find(id),q=this.players.find(x=>x.tag===tag);if(!p||!q||p===q||this.tour||this.ph!=='bet'||!Number.isInteger(v)||v<0||v%5||v>p.bank-p.bet)return;p.fb=v?{t:tag,v}:null}
  refill(id){const p=this.find(id);if(p&&!p.own&&!this.tour&&this.ph==='bet'&&p.bank<this.min)Object.assign(p,this.start)}
  // En partie libre, chacun joue avec les jetons de son solo. Son appareil les annonce, puis envoie le total de ce qu'il gagne ou dépense ailleurs (bonus, prêt).
  purse(id,sum,debt){const p=this.find(id);if(!p?.own||!Number.isFinite(sum)||Math.abs(sum)>1e12)return;p.bank=Math.max(0,p.bank+sum-(p.sum||0));p.sum=sum;p.debt=debt>0&&debt<1e6?Math.round(debt):0;if(p.fb&&!p.fb.live&&p.bet+p.fb.v>p.bank)p.fb=null;if(p.bet>p.bank){p.bet=Math.floor(p.bank/5)*5;p.ready=false}}
  ready(id,now){const p=this.find(id);if(!p||this.shuf||this.ph!=='bet'||p.bet<this.min||p.bet>p.bank)return;p.ready=!p.ready;this.check(now)}
  check(now){ // départ quand tout le monde est prêt, sinon au bout du délai
    if(this.shuf)return;
    const on=this.players.filter(p=>p.on&&p.bank>=this.min),r=on.filter(p=>p.ready).length;
    if(this.tour?.duel&&!this.tour.r&&on.length<2)return;
    if(r&&r===on.length)this.deal(now);else if(!r&&!(this.tour&&this.tour.r))this.at=0;else if(!this.at)this.at=now+DELAY.bet;
  }
  deal(now){
    if(this.shoe.length<110&&!this.shuf){this.shuf=true;this.at=now+3000;return} // le croupier mélange, puis donne
    if(this.shuf){this.shuf=false;this.shoe=newShoe();this.shoe.pop()}
    const n=()=>this.shoe.pop();this.d=[n(),n()];this.open=false;if(this.tour)this.tour.r++;
    for(const p of this.players){p.ins=0;p.net=0;p.asked=true;p.hands=[];
      if(p.ready){p.bank-=p.bet;p.hands=[{c:[n(),n()],bet:p.bet}]}p.ready=false}
    for(const p of this.players){if(!p.fb)continue;const q=this.players.find(x=>x.tag===p.fb.t);if(q?.hands.length&&p.on&&p.bank>=p.fb.v){p.bank-=p.fb.v;p.fb.live=true}else p.fb=null} // l'ami ne joue pas: le pari n'a jamais été prélevé
    if(val(this.d[0])===1){this.ph='ins';this.at=now+DELAY.ins;for(const p of this.players)p.asked=!p.hands.length||!p.on||p.bank<p.bet/2;this.insCheck(now)}
    else this.peek(now);
  }
  insure(id,yes,now){const p=this.find(id);if(!p||this.ph!=='ins'||p.asked)return;p.asked=true;if(yes){p.ins=p.hands[0].bet/2;p.bank-=p.ins}this.insCheck(now)}
  insCheck(now){if(this.players.every(p=>p.asked||!this.present(p,now)))this.peek(now)}
  peek(now){
    for(const p of this.players)p.asked=true;
    if(bj(this.d)){this.cur=null;this.ph='dealer';this.sus=this.tense();this.at=now+3200}else{this.ph='play';this.advance(now)}
  }
  advance(now){
    for(let i=0;i<this.players.length;i++){const p=this.players[i];
      for(let j=0;j<p.hands.length;j++){const h=p.hands[j];
        if(h.c.length===1)h.c.push(this.shoe.pop());
        if(h.ace||!this.present(p,now)||total(h.c).t>=21)h.done=true;
        if(!h.done){this.cur={p:i,h:j};this.at=now+DELAY.turn;return}}}
    this.cur=null;this.ph='dealer';this.sus=this.tense();this.at=now+1400;
  }
  // Grosse mise encore en jeu: toute la table a droit au suspense, et l'hôte attend que chaque carte soit retournée.
  tense(){return this.players.some(p=>{const put=p.hands.reduce((a,h)=>a+h.bet,0);return put&&put>=.15*(p.bank+put)&&p.hands.some(h=>total(h.c).t<=21&&!natural(h))})}
  can(p,h){const two=h.c.length===2&&p.bank>=h.bet;return{double:two,split:two&&val(h.c[0])===val(h.c[1])&&p.hands.length<4}}
  act(id,k,now){
    if(this.ph!=='play')return;const p=this.players[this.cur.p];if(p.id!==id)return;
    const h=p.hands[this.cur.h],ok=this.can(p,h),n=()=>this.shoe.pop();if(h.done)return;
    if(k==='hit')h.c.push(n());
    else if(k==='stand')h.done=true;
    else if(k==='double'&&ok.double){p.bank-=h.bet;h.bet*=2;h.dbl=true;h.c.push(n());h.done=true}
    else if(k==='split'&&ok.split){p.bank-=h.bet;h.split=true;h.ace=val(h.c[0])===1;p.hands.splice(this.cur.h+1,0,{c:[h.c.pop()],bet:h.bet,split:true,ace:h.ace})}
    else return;
    if(total(h.c).t>21){h.done=true;this.at=now+DELAY.bust;return} // toute la table voit la main dépasser avant de passer à la suite
    this.advance(now);
  }
  settle(now){
    const dbj=bj(this.d);
    for(const p of this.players){if(!p.hands.length)continue;let back=p.ins&&dbj?p.ins*3:0,put=p.ins;
      for(const h of p.hands){const w=payout(h,this.d);back+=w;put+=h.bet;h.res=w>h.bet?'win':w===h.bet?'push':'lose'}
      p.bank+=back;p.net=back-put;p.led=(p.led||0)+p.net}
    for(const p of this.players){if(!p.fb?.live)continue;const n=this.players.find(x=>x.tag===p.fb.t)?.net||0,b=n>0?2*p.fb.v:n<0?0:p.fb.v;p.bank+=b;p.fb={...p.fb,live:false,n:b-p.fb.v};p.led=(p.led||0)+p.fb.n}
    this.ph='done';this.at=now+DELAY.done;
  }
  clear(now){
    this.at=0;this.d=[];this.open=false;this.cur=null;
    for(const p of this.players){p.hands=[];p.ins=0;p.net=0;p.fb=null;p.ready=false;p.bet=Math.min(p.bet,Math.floor(p.bank/5)*5)}
    const T=this.tour;
    if(T&&(T.r>=T.n||!this.players.some(p=>p.bank>=this.min&&(p.on||now-p.off<DELAY.away))))this.ph='over';
    else{this.ph='bet';if(T&&T.r)this.at=now+DELAY.bet}
  }
  again(id){ // nouveau tournoi, lancé par l'hôte
    if(this.ph!=='over'||id!==this.host)return;
    this.players=this.players.filter(p=>p.on);for(const p of this.players)Object.assign(p,this.start)
    this.tour.r=0;this.ph='bet';this.at=0}
  tick(now){ // renvoie true si la table a changé
    if(this.ph==='over')return false;
    if(this.ph==='bet'){const n=this.players.length;
      if(!this.tour||!this.tour.r)this.players=this.players.filter(p=>p.on||now-p.off<DELAY.away);
      if(!this.at||now<this.at)return n!==this.players.length;
      if(this.tour)for(const p of this.players)if(p.on&&p.bank>=this.min&&!p.ready){p.bet=Math.max(this.min,p.bet);p.ready=true} // en tournoi, personne ne saute une manche
      if(this.players.some(p=>p.ready)){this.deal(now);return true}this.shuf=false;if(this.tour&&this.players.some(p=>p.bank>=this.min&&now-p.off<DELAY.away))this.at=now+3000;else if(this.tour)this.ph='over';else this.at=0;
      return true}
    if(this.ph==='play'&&!this.present(this.players[this.cur.p],now)){this.advance(now);return true}
    if(now<this.at)return false;
    if(this.ph==='ins')this.peek(now);
    else if(this.ph==='play'){const c=this.cur;this.players[c.p].hands[c.h].done=true;this.advance(now)}
    else if(this.ph==='dealer'){
      const live=this.players.some(p=>p.hands.some(h=>total(h.c).t<=21&&!natural(h)));
      if(!this.open)this.open=true;else if(live&&total(this.d).t<17)this.d.push(this.shoe.pop());else{this.settle(now);return true}
      this.at=now+(this.sus?DELAY.sus:DELAY.dealer)}
    else this.clear(now);
    return true;
  }
  view(id,now){ // la carte cachée, le sabot et les identifiants ne quittent jamais l'hôte
    return{ph:this.ph,stake:this.stake,sus:!!this.sus&&this.ph==='dealer',left:this.at?Math.max(0,this.at-now):0,open:this.open,cur:this.cur,tour:this.tour,ver:VERSION,f:1,shuf:!!this.shuf,deck:this.shoe.length,
      me:this.players.findIndex(p=>p.id===id),host:this.players.findIndex(p=>p.id===this.host),
      d:this.d.map((n,i)=>i===1&&!this.open?-1:n),
      ps:this.players.map(({tag,name,bank,bet,ready,on,hands,ins,asked,net,av,debt,own,sum,led,fb,ver,off})=>({led:led||0,fb:fb?{...fb}:null,ver,bk:!on&&off>0&&now-off<DELAY.back,tag,name,av,debt:debt||0,own:!!own,sum:sum||0,bank,bet,ready,on,ins,asked,net,
        hands:hands.map(({c,bet,done,res,split,ace,dbl})=>({c,bet,done,res,split,ace,dbl}))}))}}
  static restore(v,code,id,now){
    v=JSON.parse(JSON.stringify(v));const t=new Table(code,0,v.stake);
    Object.assign(t,{ph:v.ph,sus:!!v.sus,open:v.open,cur:v.cur,tour:v.tour,d:v.d,host:id,grace:now+DELAY.grace});
    t.players=v.ps.map((p,i)=>({...p,ready:false,id:i===v.me?id:null,on:i===v.me,off:i===v.me?0:now}));
    const used=new Set([...v.d,...v.ps.flatMap(p=>p.hands.flatMap(h=>h.c))]);t.shoe=t.shoe.filter(n=>!used.has(n));
    // La carte cachée est retirée au hasard, en respectant ce que la table sait déjà.
    if(t.d[1]===-1){const undone=t.players.some(p=>p.hands.some(h=>!h.done)),want=t.ph==='ins'?null:t.ph==='dealer'&&undone;
      for(let i=t.shoe.length-1;i>=0;i--)if(want===null||bj([t.d[0],t.shoe[i]])===want){t.d[1]=t.shoe.splice(i,1)[0];break}}
    t.at={bet:t.tour&&t.tour.r?now+DELAY.bet:0,ins:now+DELAY.ins,play:now+(t.ph==='play'&&t.players[t.cur.p]?.hands[t.cur.h]?.done?500:DELAY.turn),dealer:now+1500,done:now+DELAY.done,over:0}[t.ph];
    return t}
}
