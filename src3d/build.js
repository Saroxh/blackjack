// Assemble la table 3D en un seul fichier: www/lib/table3d.js (non versionné). Sans lui, le jeu reste en 2D.
const path=require('path'),fs=require('fs'),R=path.join(__dirname,'..'),out=R+'/www/lib/table3d.js';
require('esbuild').buildSync({entryPoints:[__dirname+'/index.js'],bundle:true,minify:true,format:'iife',target:'es2022',outfile:out});
for(const[n,p]of[['three','three/LICENSE'],['rapier','@dimforge/rapier3d-compat/LICENSE']]){const f=`${R}/node_modules/${p}`;if(fs.existsSync(f))fs.copyFileSync(f,`${R}/www/lib/LICENCE-${n}.txt`)}
console.log('table3d.js',(fs.statSync(out).size/1e6).toFixed(1),'Mo');
