const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  scan: () => ipcRenderer.invoke('scan'),
  choose: () => ipcRenderer.invoke('choose'),
  read: (id) => ipcRenderer.invoke('texture', id),
  listen: (fn) => ipcRenderer.on('progress', (_, msg) => fn(msg)),
  copy: (text) => ipcRenderer.invoke('copy', text),
  paste: () => ipcRenderer.invoke('paste'),
})
