const { contextBridge, ipcRenderer } = require('electron');
const on = (ch) => (fn) => { const f = (e, ...a) => fn(...a); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };
contextBridge.exposeInMainWorld('nbShell', {
  priv: process.argv.some(a => a === '--nb-priv=1'),
  guestPreload: ipcRenderer.sendSync('guest-preload'),
  chromeUA: ipcRenderer.sendSync('chrome-ua'),
  cfg: { get: () => ipcRenderer.invoke('cfg:get'), set: (p) => ipcRenderer.invoke('cfg:set', p), saveTabs: (t) => ipcRenderer.invoke('cfg:tabs', t), onChange: on('cfg') },
  dl: { list: () => ipcRenderer.invoke('dl:list'), action: (id, a) => ipcRenderer.invoke('dl:action', id, a), on: on('dl'), open: (p) => ipcRenderer.invoke('dl:open', p), show: (p) => ipcRenderer.invoke('dl:show', p) },
  page: { capture: (id) => ipcRenderer.invoke('page:capture', id), copyshot: (id) => ipcRenderer.invoke('page:copyshot', id), pdf: (id) => ipcRenderer.invoke('page:pdf', id), print: (id) => ipcRenderer.invoke('page:print', id), devtools: (id) => ipcRenderer.invoke('page:devtools', id), source: (u) => ipcRenderer.invoke('page:source', u), setUA: (id, m) => ipcRenderer.invoke('page:setua', id, m) },
  win: { priv: (u) => ipcRenderer.invoke('win:private', u), fullscreen: (v) => ipcRenderer.invoke('win:fullscreen', v), title: (t) => ipcRenderer.invoke('win:title', t), close: () => ipcRenderer.invoke('win:close'), onFullscreen: on('fullscreen') },
  on: { shortcut: on('shortcut'), ctx: on('ctx'), openUrl: on('open-url'), blocked: on('blocked') },
  blocked: (id) => ipcRenderer.invoke('blocked:get', id),
  version: () => ipcRenderer.invoke('app:version'),
  update: { on: on('update'), check: () => ipcRenderer.invoke('update:check'), install: () => ipcRenderer.invoke('update:install') },
});
// 同じ仕組みをサイト側(ホームページ)の設定画面でも使えるよう、シェル自身にも niceDesktop を用意
contextBridge.exposeInMainWorld('niceDesktop', {
  defaultBrowser: () => ipcRenderer.invoke('default:register'), defaultStatus: () => ipcRenderer.invoke('default:status'), googleLogin: () => ipcRenderer.invoke('auth:google'), getConfig: () => ipcRenderer.invoke('cfg:get'), setConfig: (p) => ipcRenderer.invoke('cfg:set', p), chooseFolder: () => ipcRenderer.invoke('folder:choose'),
  listDownloads: () => ipcRenderer.invoke('dl:list'), dlAction: (id, a) => ipcRenderer.invoke('dl:action', id, a), openPath: (p) => ipcRenderer.invoke('dl:open', p), showItem: (p) => ipcRenderer.invoke('dl:show', p), clearData: () => ipcRenderer.invoke('data:clear')
});
