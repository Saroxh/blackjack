// Dessins: cartes et croupier. Tout est en SVG.
'use strict';
const ART=(()=>{
const SUIT=['M10 1C16 6 19 9 19 12.5a4.3 4.3 0 0 1-7.6 2.7L13 19H7l1.6-3.8A4.3 4.3 0 0 1 1 12.5C1 9 4 6 10 1z','M10 18.5C4 13 1 10 1 6a4.6 4.6 0 0 1 9-1.5A4.6 4.6 0 0 1 19 6c0 4-3 7-9 12.5z','M10 1a4.3 4.3 0 0 1 3.6 6.7A4.3 4.3 0 1 1 11.2 14L13 19H7l1.8-5A4.3 4.3 0 1 1 6.4 7.7 4.3 4.3 0 0 1 10 1z','M10 0 17.5 10 10 20 2.5 10z'];
const SN=['pique','cœur','trèfle','carreau'],RN=['as',2,3,4,5,6,7,8,9,10,'valet','dame','roi'],L=['A',2,3,4,5,6,7,8,9,10,'V','D','R'];
const INK=['#1b2238','#c4162f','#1b2238','#c4162f'];
// robe, ombre de la robe, fond du portrait
const ROBE=[['#2b3f73','#1d2c55','#dfe5f3'],['#b81d36','#8a1226','#fbe0dc'],['#23694f','#154735','#dcebe1'],['#c96a16','#984c0b','#fcead2']];
const at=(s,x,y,z,c,o='')=>`<path d="${SUIT[s]}" fill="${c}" transform="translate(${x} ${y}) scale(${z/20}) translate(-10 -10)" ${o}/>`;
const GOLD='#f0b93a',GOLD2='#c98a16',SKIN='#f2c6a0',SK2='#dfa67c';
const face=(eyes,mouth)=>`<path d="M57 72h18v18q-9 8-18 0z" fill="${SK2}"/><path d="M50 50q0-14 16-14t16 14v10q0 19-16 21-16-2-16-21z" fill="${SKIN}"/><path d="M66 36q16 0 16 14v10q0 19-16 21 9-6 9-24 0-14-9-21z" fill="${SK2}" opacity=".45"/>
<path d="M54.500 51.500q4-2.500 7 0M70.500 51.500q4-2.500 7 0" stroke="#4a2a1a" stroke-width="1.600" fill="none" stroke-linecap="round"/><circle cx="58.500" cy="56.500" r="1.900" fill="#2a1712"/><circle cx="73.500" cy="56.500" r="1.900" fill="#2a1712"/>${eyes}<path d="M66 57v7.500h-2.500" stroke="#c48a62" stroke-width="1.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${mouth}`;
const who=[
 // valet
 (s,[a,b])=>`<path d="M43 50q-2-20 23-20t23 20l2 27q-8 6-14 0V52H55v25q-6 6-14 0z" fill="#8a5226"/>${face('','<path d="M61 70q5 3 9.500-.5" stroke="#a3402f" stroke-width="1.800" fill="none" stroke-linecap="round"/>')}<path d="M50 50q4-10 16-9 12-1 16 9l1-9q-6-8-17-8t-17 8z" fill="#a4652f"/>
  <path d="M41 37q-3-15 24-17 27 0 28 14-10 5-27 4-16-1-25-1z" fill="${a}"/><path d="M42 36q24-4 50-2l-1 5q-24-3-48 1z" fill="${GOLD}"/><path d="M82 30q18-7 15-24-15 4-19 19z" fill="#fff"/><path d="M82 30q8-12 14-22" stroke="#cfd3dc" stroke-width="1.500" fill="none"/>
  <path d="M28 140q0-42 26-48h24q26 6 26 48z" fill="${a}"/><path d="M66 100v40h38q0-42-26-48z" fill="${b}" opacity=".6"/><path d="M48 93l18 17 18-17-6-7H54z" fill="#fff"/><path d="M48 93l18 17-8 9-15-22zM84 93l-18 17 8 9 15-22z" fill="${GOLD}"/>`,
 // dame
 (s,[a,b])=>`<path d="M40 60q-3-32 26-32t26 32q0 26 9 40-14 10-26 2H57q-12 8-26-2 9-14 9-40z" fill="#5a2318"/>${face('<path d="M54.500 54l-2-1.500M77.500 54l2-1.500" stroke="#2a1712" stroke-width="1.500" stroke-linecap="round"/>','<path d="M61 69.500q5-3 10 0-5 6-10 0z" fill="#c4263c"/>')}<path d="M49 56q0-14 17-18 17 4 17 18l4-12q-5-13-21-13t-21 13z" fill="#6e2d1e"/>
  <path d="M46 34l-3-17 12 9 11-14 11 14 12-9-3 17q-20-6-40 0z" fill="${GOLD}"/><path d="M46 34q20-6 40 0l-.8 4q-19-5-38.400 0z" fill="${GOLD2}"/><circle cx="66" cy="12" r="3" fill="#fff"/><circle cx="43" cy="17" r="2.500" fill="#fff"/><circle cx="89" cy="17" r="2.500" fill="#fff"/><circle cx="66" cy="27" r="3" fill="${a}"/>
  <circle cx="48.500" cy="69" r="2.600" fill="${GOLD}"/><circle cx="83.500" cy="69" r="2.600" fill="${GOLD}"/>
  <path d="M28 140q0-40 24-46 6 14 14 14t14-14q24 6 24 46z" fill="${a}"/><path d="M80 94q24 6 24 46H76q8-24 4-46z" fill="${b}" opacity=".6"/><path d="M54 90q12 20 24 0" stroke="${GOLD}" stroke-width="3" fill="none" stroke-dasharray=".5 4.500" stroke-linecap="round"/><path d="M52 94q5 15 14 15t14-15l5 4q-6 18-19 18T47 98z" fill="#fff"/>`,
 // roi
 (s,[a,b])=>`<path d="M42 48q-1-18 24-18t24 18v22H42z" fill="#b9b2ab"/>${face('','')}<path d="M49 58q3 6 10 5 7-4 14 0 7 1 10-5 3 34-17 42-20-8-17-42z" fill="#efeae4"/><path d="M83 58q3 34-17 42 10-14 8-37 6 1 9-5z" fill="#d3cbc2"/><path d="M57 67q5-4 9-1 4-3 9 1-4 5-9 2-5 3-9-2z" fill="#fff"/><path d="M62.500 72q3.500 2 7 0" stroke="#a3402f" stroke-width="1.800" fill="none" stroke-linecap="round"/>
  <path d="M43 40V16l12 10L66 9l11 17 12-10v24q-23-7-46 0z" fill="${GOLD}"/><path d="M43 40q23-7 46 0v5q-23-7-46 0z" fill="${GOLD2}"/><circle cx="66" cy="29" r="3.600" fill="${a}"/><circle cx="52" cy="32.500" r="2.400" fill="#fff"/><circle cx="80" cy="32.500" r="2.400" fill="#fff"/><circle cx="66" cy="8" r="3" fill="${GOLD}"/><circle cx="43" cy="15" r="2.600" fill="${GOLD}"/><circle cx="89" cy="15" r="2.600" fill="${GOLD}"/>
  <path d="M26 140q0-40 24-46l16 10 16-10q24 6 24 46z" fill="${a}"/><path d="M82 94q24 6 24 46H74z" fill="${b}" opacity=".6"/><path d="M50 92q-15 4-20 18l12 6q6-12 24-12t24 12l12-6q-5-14-20-18-8 10-16 10t-16-10z" fill="#fff"/>${[[38,108],[48,102],[84,102],[94,108],[58,106],[74,106]].map(([x,y])=>`<path d="M${x} ${y}l1.500 4-1.500 1.500-1.500-1.500z" fill="#2a1712"/>`).join('')}<circle cx="66" cy="116" r="6" fill="${GOLD}"/><circle cx="66" cy="116" r="3" fill="${a}"/>`];
const ace=(s,c)=>`<circle cx="60" cy="84" r="33" fill="none" stroke="${GOLD}" stroke-width="1.500"/><circle cx="60" cy="84" r="29.500" fill="none" stroke="${GOLD}" stroke-width=".8"/>${[...Array(12).keys()].map(i=>`<path d="M60 47l2.200 4-2.200 4-2.200-4z" fill="${GOLD}" transform="rotate(${i*30} 60 84)"/>`).join('')}${at(s,60,84,42,c)}`;
let uid=0;
const card=n=>{const r=n%13,s=Math.floor(n/13)%4,c=INK[s],ten=r===9,id='p'+(uid=(uid+1)%9999);
  const body=r>9?`<clipPath id="${id}"><rect x="33" y="8" width="60" height="124" rx="6"/></clipPath><g clip-path="url(#${id})"><rect x="33" y="8" width="60" height="124" fill="${ROBE[s][2]}"/><g transform="translate(-2 1) scale(.98)">${who[r-10](s,ROBE[s])}</g></g><rect x="33" y="8" width="60" height="124" rx="6" fill="none" stroke="${GOLD}" stroke-width="1.600"/>`:r===0?ace(s,c):at(s,62,88,58,c)+at(s,62,88,58,'#fff','opacity=".07" clip-path="inset(0 0 50% 0)"');
  return `<rect width="100" height="140" rx="9" fill="#fffdf7"/><rect x=".6" y=".6" width="98.800" height="138.800" rx="8.500" fill="none" stroke="#1b223822" stroke-width="1.200"/>${body}<text x="${ten?17.5:16.5}" y="31" text-anchor="middle" font-family="'Yeseva One',Georgia,serif" font-size="${ten?26:31}" ${ten?'letter-spacing="-2.500"':''} fill="${c}">${L[r]}</text>${at(s,16.5,46,17,c)}`};
const name=n=>`${RN[n%13]} de ${SN[Math.floor(n/13)%4]}`;

/* Le croupier: corps derrière la table, bras devant. Le sabot est à sa gauche (à droite de l'écran). */
const dealer=`<svg id="ID" class="dealer" viewBox="0 0 260 200" aria-hidden="true">
<defs><linearGradient id="IDv" x1="0" x2="1"><stop offset="0" stop-color="#2a2633"/><stop offset="1" stop-color="#15131c"/></linearGradient><radialGradient id="IDl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf9e" stop-opacity=".4"/><stop offset="1" stop-color="#ffdf9e" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="130" cy="70" rx="150" ry="110" fill="url(#IDl)"/>
<g class="body">
 <path d="M112 84h36v24q-18 12-36 0z" fill="#c98e66"/>
 <path d="M66 176q-4-54 24-64l26-9h28l26 9q28 10 24 64z" fill="#f7f5f2"/><path d="M144 103l26 9q28 10 24 64h-34q10-40-16-73z" fill="#d8d6de"/>
 <path d="M90 176q-2-40 12-68l28 34 28-34q14 28 12 68z" fill="url(#IDv)"/><path d="M130 142l28-34q6 12 9 26l-26 42h-11z" fill="#0f0d15" opacity=".5"/>
 <path d="M113 103l17 20 17-20 6 8-15 22-8-10-8 10-15-22z" fill="#fff"/>
 <path d="M130 121l-15-8v16zM130 121l15-8v16z" fill="#c4162f"/><path d="M130 121l15-8v16z" fill="#8a1226"/><rect x="126" y="116.500" width="8" height="9" rx="2.500" fill="#e0304a"/>
 <circle cx="130" cy="152" r="2.600" fill="#f0b93a"/><circle cx="130" cy="167" r="2.600" fill="#f0b93a"/><path d="M98 146h14l-2 7h-11z" fill="#c4162f"/>
 <g class="head"><ellipse cx="100" cy="62" rx="6" ry="9" fill="#dda077"/><ellipse cx="160" cy="62" rx="6" ry="9" fill="#c98e66"/>
  <path d="M101 48q0-28 29-28t29 28v18q0 30-29 34-29-4-29-34z" fill="#f0bf97"/><path d="M130 20q29 0 29 28v18q0 30-29 34 17-12 17-44 0-24-17-36z" fill="#d99c72" opacity=".45"/>
  <path d="M98 56q-6-42 32-44 40 0 33 44-4-4-5-14-14 2-26-8-14 10-29 9-2 9-5 13z" fill="#33201a"/><path d="M130 12q40 0 33 44-4-4-5-14-14 2-26-8 14-2 12-14-8-6-14-8z" fill="#1f120e" opacity=".55"/><path d="M106 34q8-14 24-14" stroke="#5c3a2c" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g class="brows"><path d="M110 50q7-5 14-1M136 49q7-4 14 1" stroke="#33201a" stroke-width="3.400" fill="none" stroke-linecap="round"/></g>
  <g class="lids"><ellipse cx="117" cy="59" rx="6" ry="4.600" fill="#fff"/><ellipse cx="143" cy="59" rx="6" ry="4.600" fill="#fff"/><g class="eyes"><circle cx="117" cy="59" r="3.500" fill="#4a2c1c"/><circle cx="143" cy="59" r="3.500" fill="#4a2c1c"/><circle cx="118.300" cy="57.700" r="1.100" fill="#fff"/><circle cx="144.300" cy="57.700" r="1.100" fill="#fff"/></g><path d="M110.500 57.500q6.500-5.500 13 0M136.500 57.500q6.500-5.500 13 0" stroke="#33201a" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>
  <path d="M131 60l3.500 13q-3 3-7 1.500" stroke="#b9764c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M115 79q7-6 15-2.500 8-3.500 15 2.500-7 3-15 .5-8 2.500-15-.5z" fill="#33201a"/>
  <path class="mouth calm" d="M122 85.500q8 4 16 0" stroke="#9c4a35" stroke-width="2.600" fill="none" stroke-linecap="round"/><path class="mouth joy" d="M119 84h22q-3 9.500-11 9.500T119 84z" fill="#fff" stroke="#9c4a35" stroke-width="1.800" stroke-linejoin="round"/><path class="mouth sad" d="M123 88q7-4.500 14 0" stroke="#9c4a35" stroke-width="2.600" fill="none" stroke-linecap="round"/><ellipse class="mouth talk" cx="130" cy="87" rx="6" ry="4" fill="#7a2a20"/></g>
</g>
<g class="edge"><rect x="-2000" y="160" width="4260" height="12" fill="#6b3a1c"/><rect x="-2000" y="160" width="4260" height="4" fill="#a3642f"/><rect x="-2000" y="172" width="4260" height="5" fill="#00000040"/></g>
<g class="armL"><path d="M78 124q-20 22-14 44" stroke="#f7f5f2" stroke-width="27" fill="none" stroke-linecap="round"/><path d="M59 143l24 8" stroke="#c4162f" stroke-width="5"/><g class="foreL"><path d="M64 170l34 10" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M96 169.500l9 3-5 19-9-3z" fill="#e6e3ea"/><path d="M103 173q14-4 24 4 6 5 2 9-3 3-8 1 1 4-4 5-9 2-19-3z" fill="#f0bf97"/><path d="M114 182l13 4M110 187l9 4" stroke="#c98e66" stroke-width="1.600" stroke-linecap="round"/></g></g>
<g class="shoe"><path d="M196 152h48q8 0 8 8v30h-64z" fill="#1c1922"/><path d="M188 190l10-38h46q8 0 8 8v30z" fill="#2c2836"/><path d="M188 190l10-38h9l-9 38z" fill="#c4162f"/><path d="M181 187l5-15h12l-4 15z" fill="#fffdf7"/><path d="M181 187l5-15h12l-4 15z" fill="none" stroke="#1b223855"/><circle cx="228" cy="172" r="8" fill="none" stroke="#f0b93a" stroke-width="2"/><path d="M228 166l4 6-4 6-4-6z" fill="#f0b93a"/></g>
<g class="armR"><path d="M182 124q17 14 18 32" stroke="#e4e1e8" stroke-width="27" fill="none" stroke-linecap="round"/><path d="M178 145l26-4" stroke="#8a1226" stroke-width="5"/><g class="foreR"><path d="M200 157l-20 17" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M185 159l9 13-8 7-10-13z" fill="#e6e3ea"/><path d="M178 169q-12 1-18 9-3 6 1 8 3 1 6-1-1 5 3 6 9 2 17-8z" fill="#f0bf97"/><path d="M166 181l8-6M172 187l7-7" stroke="#c98e66" stroke-width="1.600" stroke-linecap="round"/></g></g>
</svg>`;
const fix=s=>s.replace(/(\d+\.\d*?[1-9])0+(?=[^\d])/g,'$1');
return{SUIT,card:n=>fix(card(n)),name,dealer:id=>fix(dealer.replace(/ID/g,id))}})();
