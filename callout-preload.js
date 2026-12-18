const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('callout', {
  onCallout: (cb) => ipcRenderer.on('callout', (_, c) => cb(c)),
})
