// Musique Spotify: le jeu coupe la sienne et ouvre la playlist dans l'app Spotify, qui joue derrière. Aucun morceau n'est copié.
'use strict';
{
const $=i=>document.getElementById(i),DEF='https://open.spotify.com/playlist/3GR2rUakSYrIkiYvBgEGrx';
// Seuls les liens open.spotify.com vers une playlist, un album ou un titre sont acceptés, sans leurs paramètres de suivi.
const clean=t=>{const m=/^\s*(?:https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2,3}\/)?|spotify:)(playlist|album|track|artist)[/:]([A-Za-z0-9]{22})(?:[?#]\S*)?\s*$/.exec(t);return m?`https://open.spotify.com/${m[1]}/${m[2]}`:''};
BJ.spotClean=clean;
const link=()=>clean(BJ.S.spot||'')||DEF;
// iPhone: sans ce mode, les sons du jeu mettraient Spotify en pause.
BJ.mix=()=>{try{if(navigator.audioSession)navigator.audioSession.type=BJ.S.src==='spotify'?'ambient':'auto'}catch(e){}};
BJ.spot=()=>{const on=BJ.S.src==='spotify';$('o-spot').hidden=!on;$('o-mus').hidden=on;if(document.activeElement!==$('spotUrl'))$('spotUrl').value=link()};
const say=t=>$('spotMsg').textContent=T(t),HELP='Lance la lecture dans Spotify, puis reviens au jeu: la musique continue derrière.';
$('spotUrl').onchange=()=>{const v=$('spotUrl').value.trim(),c=clean(v);if(v&&!c)return say('Ce lien ne vient pas de Spotify.');BJ.S.spot=c;BJ.save();$('spotUrl').value=link();say(HELP)};
$('spotGo').onclick=()=>{MUSIC.stop();BJ.mix();window.open(link(),'_blank','noopener')};
const boot=BJ.boot;BJ.boot=()=>{boot();BJ.mix()};
}
