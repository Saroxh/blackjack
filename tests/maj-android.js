// Dans un émulateur: télécharge la vraie Release 3.0.0, refuse une fausse empreinte, puis ouvre l'installateur d'Android.
const{_android}=require('playwright'),assert=require('assert'),PKG=process.env.PKG;
(async()=>{const[d]=await _android.devices();assert(d,'aucun appareil');const sh=async c=>(await d.shell(c)).toString();await sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES deny`);await sh(`monkey -p ${PKG} 1`);
const v=await d.webView({pkg:PKG},{timeout:90000}),p=await v.page();await p.waitForFunction(()=>window.BJ?.S,null,{timeout:60000});const sha=process.env.SHA;assert(/^[0-9a-f]{64}$/.test(sha));
const go=(ver,s)=>p.evaluate(async([ver,s])=>{window.P=[];const u=capacitorExports.registerPlugin('Updater');await u.addListener('progress',e=>P.push(e.p));try{await u.install({version:ver,sha256:s});return'ok'}catch(e){return e.message}},[ver,s]);
assert.equal(await go('3.0.0',sha),'permission');await new Promise(r=>setTimeout(r,2000));console.log('réglages:',/unknown|ManageExternal|AppInstall|Settings/i.test(await sh('dumpsys activity activities | grep -i ResumedActivity')));
await sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`);await sh('input keyevent 4');await new Promise(r=>setTimeout(r,2500));
let q=p;if(p.isClosed?.()){await sh(`monkey -p ${PKG} 1`);q=await(await d.webView({pkg:PKG})).page()}
assert.equal(await go('../3.0.0',sha),'version');assert.equal(await go('3.0.0','0'.repeat(64)),'hash');assert.equal(await go('0.0.1',sha),'network');const r=await go('3.0.0',sha);assert.equal(r,'ok');const P=await q.evaluate(()=>P);assert.equal(P.at(-1),100);
await new Promise(r=>setTimeout(r,4000));const top=await sh('dumpsys activity activities | grep -i ResumedActivity');console.log(top.trim());assert(/packageinstaller/i.test(top),'installateur absent');console.log('mise à jour Android ok');await d.close()})().catch(e=>{console.error(e);process.exit(1)});
