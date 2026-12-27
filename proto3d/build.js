// Assemble le prototype 3D dans dist/, en reprenant les règles, dessins et sons du jeu.
const fs=require('fs'),path=require('path'),W=path.join(__dirname,'../www'),D=path.join(__dirname,'dist');
fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D+'/lib',{recursive:true});
for(const f of['i18n','logic','samples','voices','sound','music','clans','yokai','art'])fs.copyFileSync(`${W}/${f}.js`,`${D}/${f}.js`);
fs.copyFileSync(W+'/lib/capacitor.js',D+'/lib/capacitor.js');fs.cpSync(W+'/fonts',D+'/fonts',{recursive:true});fs.copyFileSync(__dirname+'/index.html',D+'/index.html');
for(const[n,p]of[['three','three/LICENSE'],['rapier','@dimforge/rapier3d-compat/LICENSE']])if(fs.existsSync(`${__dirname}/node_modules/${p}`))fs.copyFileSync(`${__dirname}/node_modules/${p}`,`${D}/lib/LICENCE-${n}.txt`);
require('esbuild').buildSync({entryPoints:[__dirname+'/src/main.js'],bundle:true,minify:true,format:'iife',target:'es2022',outfile:D+'/app3d.js'});
console.log('app3d.js',(fs.statSync(D+'/app3d.js').size/1e6).toFixed(1),'Mo');
