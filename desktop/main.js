const { app, BrowserWindow, Menu, shell, screen } = require('electron');
const path = require('path');

require('./maj');
const page = path.join(__dirname, app.isPackaged ? 'www' : '../www', 'index.html');
let win;

function open() {
  const area = screen.getPrimaryDisplay().workAreaSize; // assez large pour montrer la salle autour de la table
  win = new BrowserWindow({
    width: Math.min(1480, Math.round(area.width * .92)), height: Math.min(900, Math.round(area.height * .92)), minWidth: 380, minHeight: 600,
    title: 'Blackjack', backgroundColor: '#0d0812', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  // Le jeu est entièrement local: aucune navigation.
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { // seule la page des versions peut s'ouvrir, dans le navigateur
    if (url.startsWith('https://github.com/Saroxh/blackjack/') || /^https:\/\/open\.spotify\.com\/(playlist|album|track|artist)\/[A-Za-z0-9]{22}$/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadFile(page);
}

// Une seule fenêtre à la fois, pour ne pas abîmer la sauvegarde.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { if (process.platform !== 'darwin') Menu.setApplicationMenu(null); open(); });
  app.on('window-all-closed', () => app.quit());
}
