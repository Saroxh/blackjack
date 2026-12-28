const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

require('./maj');
const page = path.join(__dirname, app.isPackaged ? 'www' : '../www', 'index.html');
let win;

function open() {
  win = new BrowserWindow({
    width: 1000, height: 820, minWidth: 380, minHeight: 600,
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
