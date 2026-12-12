const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gg', {
  platform: process.platform,
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: s => ipcRenderer.invoke('settings:set', s),
  setHotkey: k => ipcRenderer.invoke('hotkey:set', k),
  saveClip: (bytes, ext, reason) => ipcRenderer.invoke('clip:save', { bytes, ext, reason }),
  listClips: () => ipcRenderer.invoke('clip:list'),
  showClip: name => ipcRenderer.invoke('clip:show', name),
  openGGLab: () => ipcRenderer.invoke('open:gglab'),
  onHotkey: fn => ipcRenderer.on('hotkey', fn)
});
