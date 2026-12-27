// Point d'entrée: sans WebGL 2, ou si une page de test demande la 2D, rien n'est chargé et le jeu reste en 2D.
try{if(!window.BJ_2D&&document.createElement('canvas').getContext('webgl2'))require('./main.js')}catch(e){console.warn('3D indisponible',e)}
