// Seul lien entre le jeu et le système: installer une version publiée.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('BJ_MAJ', {
  can: () => ipcRenderer.invoke('maj:can'),
  install: (version, sha256) => ipcRenderer.invoke('maj:install', version, sha256),
  onProgress: f => ipcRenderer.on('maj:progress', (e, p) => f(p))
});
