const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lily', {
  minimize: () => ipcRenderer.send('win:minimize'),
  maximize: () => ipcRenderer.send('win:maximize'),
  close: () => ipcRenderer.send('win:close'),
  info: () => ipcRenderer.invoke('app:info'),
  getBlocked: () => ipcRenderer.invoke('blocked:get'),
  clearPrivateData: () => ipcRenderer.invoke('private:clear'),
  onMenu: (callback) => {
    const handler = (_event, channel) => callback(channel);
    ipcRenderer.on('menu', handler);
    return () => ipcRenderer.removeListener('menu', handler);
  },
  onWinState: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('win-state', handler);
    return () => ipcRenderer.removeListener('win-state', handler);
  },
  onBlockedCount: (callback) => {
    const handler = (_event, count) => callback(count);
    ipcRenderer.on('blocked-count', handler);
    return () => ipcRenderer.removeListener('blocked-count', handler);
  },
  onOpenNewTab: (callback) => {
    const handler = (_event, url) => callback(url);
    ipcRenderer.on('open-new-tab', handler);
    return () => ipcRenderer.removeListener('open-new-tab', handler);
  },
});
