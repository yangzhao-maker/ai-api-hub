const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('novelDesktop', {
  openDocument: () => ipcRenderer.invoke('document:open'),
  saveDocument: (payload) => ipcRenderer.invoke('document:save', payload),
  saveDocumentAs: (payload) => ipcRenderer.invoke('document:save-as', payload),
  importStyleSamples: () => ipcRenderer.invoke('style:import-samples'),
  platform: process.platform,
})
