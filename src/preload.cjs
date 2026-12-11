const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('water', {
  stats: () => ipcRenderer.invoke('stats'),
  action: (a) => ipcRenderer.send('action', a),
  save: (url) => ipcRenderer.invoke('save', url),
})
