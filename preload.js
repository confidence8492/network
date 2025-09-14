const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getNetworkStats: () => ipcRenderer.invoke('get-network-stats'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings)
});

// 監聽設定更新
ipcRenderer.on('settings-updated', (event, settings) => {
  window.postMessage({ type: 'settings-updated', settings }, '*');
});