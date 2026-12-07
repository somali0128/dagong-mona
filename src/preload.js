const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('qq', {
  // shared
  getSettings: () => ipcRenderer.invoke('settings:get'),
  set: (key, value) => ipcRenderer.send('settings:set', key, value),
  onSettings: (cb) => ipcRenderer.on('settings:changed', (_e, s) => cb(s)),

  // pet window
  onInput: (cb) => ipcRenderer.on('pet:input', (_e, ev) => cb(ev)),
  onDragEnded: (cb) => ipcRenderer.on('pet:dragEnded', (_e, info) => cb(info || null)),
  setIgnoreMouse: (v) => ipcRenderer.send('pet:ignore', !!v),
  dragStart: () => ipcRenderer.send('pet:dragStart'),
  dragEnd: () => ipcRenderer.send('pet:dragEnd'),
  showMenu: () => ipcRenderer.send('pet:menu'),
  micReport: (s) => ipcRenderer.send('pet:mic', s),
  onMicRetry: (cb) => ipcRenderer.on('pet:micRetry', () => cb()),
  onHover: (cb) => ipcRenderer.on('pet:hover', (_e, p) => cb(p)),
  onDragBegan: (cb) => ipcRenderer.on('pet:dragBegan', () => cb()),

  // settings window
  getStatus: () => ipcRenderer.invoke('app:status'),
  onStatus: (cb) => ipcRenderer.on('status:changed', (_e, s) => cb(s)),
  recall: () => ipcRenderer.send('app:recall'),
  quit: () => ipcRenderer.send('app:quit'),
  open: (url) => ipcRenderer.send('app:open', url),
  checkUpdate: () => ipcRenderer.invoke('app:checkUpdate'),
  runningApps: () => ipcRenderer.invoke('app:runningApps'),
  pickExe: () => ipcRenderer.invoke('app:pickExe'),
  onMicLevel: (cb) => ipcRenderer.on('mic:level', (_e, s) => cb(s)),
  micRetry: () => ipcRenderer.send('app:micRetry'),
});
