// Mise à jour depuis le jeu, sur PC: télécharge le fichier de la Release officielle, vérifie son empreinte, puis l'installe.
const { app, ipcMain } = require('electron');
const { spawn } = require('child_process');
const crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path');

const BASE = process.env.BJ_MAJ_TEST && !app.isPackaged ? process.env.BJ_MAJ_TEST : 'https://github.com/Saroxh/blackjack/releases/download/v';
// La version portable et le jeu lancé depuis les sources passent par la page de téléchargement.
const kind = () => process.platform === 'win32' && app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE ? 'win' : process.platform === 'linux' && process.env.APPIMAGE ? 'appimage' : '';
let busy = false;

async function fetchTo(url, file, sha256, tell) {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw Error('network');
  const size = +r.headers.get('content-length') || 0, h = crypto.createHash('sha256'), out = fs.createWriteStream(file);
  let done = 0, last = -1;
  try {
    for await (const b of r.body) {
      h.update(b); done += b.length;
      if (!out.write(b)) await new Promise(ok => out.once('drain', ok));
      const p = size ? Math.floor(done * 100 / size) : 0;
      if (p !== last) tell(last = p);
    }
  } finally { await new Promise(ok => out.end(ok)); }
  if (h.digest('hex') !== sha256) { fs.rmSync(file, { force: true }); throw Error('hash'); }
}

ipcMain.handle('maj:can', () => !!kind());
ipcMain.handle('maj:install', async (e, version, sha256) => {
  const k = kind();
  if (!k || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version) || !/^[0-9a-f]{64}$/.test(sha256)) return 'installer';
  if (busy) return 'busy';
  busy = true;
  const tell = p => { if (!e.sender.isDestroyed()) e.sender.send('maj:progress', p); };
  let file;
  try {
    if (k === 'win') {
      file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'blackjack-')), 'Blackjack-Windows-Installateur.exe');
      await fetchTo(BASE + version + '/Blackjack-Windows-Installateur.exe', file, sha256, tell);
      spawn(file, ['/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); // l'installateur ferme le jeu, puis le rouvre
    } else {
      const to = process.env.APPIMAGE;
      file = to + '.nouveau'; // même dossier: le remplacement est immédiat et complet
      await fetchTo(BASE + version + '/Blackjack-Linux.AppImage', file, sha256, tell);
      fs.chmodSync(file, 0o755); fs.renameSync(file, to);
      app.relaunch({ execPath: to, args: [] });
    }
    setTimeout(() => app.quit(), 400);
    return 'ok';
  } catch (x) {
    busy = false; if (file) fs.rmSync(file, { force: true });
    return x.message === 'hash' ? 'hash' : x.code === 'EACCES' || x.code === 'EROFS' ? 'installer' : 'network';
  }
});
