'use strict';
const { app, BrowserWindow, session, ipcMain, Menu, dialog, shell, clipboard, webContents } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { pathToFileURL } = require('url');

const PORT0 = 38417;
let PORT = PORT0, ORIGIN = '';
const SITE_DIR = path.join(__dirname, 'site');      // ブラウザ版サイト(ホームページ)
const SHELL_DIR = path.join(__dirname, 'shell');    // タブ・ツールバーのUI
const DATA = () => app.getPath('userData');
const CFG_FILE = () => path.join(DATA(), 'config.json');
const DL_FILE = () => path.join(DATA(), 'downloads.json');

const DEF = { downloadDir: '', askDownload: false, adblock: true, restoreTabs: true, forceDark: false, home: '', uaMobile: false, tabs: [], closedTabs: [], bounds: { width: 1360, height: 860 }, maximized: false };
let cfg = Object.assign({}, DEF);
try { cfg = Object.assign({}, DEF, JSON.parse(fs.readFileSync(CFG_FILE(), 'utf8'))); } catch { }
const saveCfg = () => { try { fs.mkdirSync(DATA(), { recursive: true }); fs.writeFileSync(CFG_FILE(), JSON.stringify(cfg, null, 1)); } catch (e) { console.error(e); } };

/* ---- ブラウザ版サイトを配信するローカルサーバー ---- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const WEB_ORIGIN = 'https://taiki-ikemenn.github.io';
let pendingAuth = null;
function startServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      try {
        if (req.url === '/__auth' || req.method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Origin', WEB_ORIGIN); res.setHeader('Access-Control-Allow-Headers', 'content-type');
          if (req.method !== 'POST') { res.writeHead(204).end(); return; }
          let body = ''; req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
          req.on('end', () => { try { const d = JSON.parse(body); if (pendingAuth && d.state === pendingAuth.state && d.idToken) { pendingAuth.done({ idToken: String(d.idToken), accessToken: String(d.accessToken || '') }); pendingAuth = null; res.writeHead(200).end('ok'); } else res.writeHead(403).end(); } catch { res.writeHead(400).end(); } });
          return;
        }
        let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
        let base = SITE_DIR; if (p.startsWith('/__shell/')) { base = SHELL_DIR; p = p.slice(8); }
        const f = path.normalize(path.join(base, p)); if (!f.startsWith(base)) { res.writeHead(403).end(); return; }
        fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end('not found'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(b); });
      } catch { res.writeHead(400).end(); }
    });
    let tries = 0;
    srv.on('error', (e) => { if (e.code === 'EADDRINUSE' && tries++ < 20) { PORT++; srv.listen(PORT, '127.0.0.1'); } else reject(e); });
    srv.listen(PORT, '127.0.0.1', () => { ORIGIN = 'http://localhost:' + PORT; resolve(); });
  });
}
const trusted = (e) => { try { return new URL(e.senderFrame?.url || e.sender.getURL()).origin === ORIGIN; } catch { return false; } };

/* ---- Googleでログイン: ふだんのブラウザで認証し、結果をこのアプリへ受け取る ---- */
ipcMain.handle('auth:google', (e) => {
  if (!trusted(e)) return Promise.reject(new Error('許可されていません'));
  const state = require('crypto').randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => { pendingAuth = null; reject(new Error('時間切れです。もう一度お試しください')); }, 5 * 60 * 1000);
    pendingAuth = { state, done: (v) => { clearTimeout(t); resolve(v); } };
    shell.openExternal(WEB_ORIGIN + '/nice-browser/login.html?port=' + PORT + '&state=' + state);
  });
});

/* ---- 広告・トラッカーのブロック ---- */
const BLOCK = new Set(('doubleclick.net googlesyndication.com googleadservices.com adservice.google.com google-analytics.com analytics.google.com adnxs.com taboola.com outbrain.com criteo.com criteo.net scorecardresearch.com quantserve.com amazon-adsystem.com adsrvr.org pubmatic.com rubiconproject.com openx.net moatads.com adform.net advertising.com 2mdn.net smartadserver.com casalemedia.com yieldmo.com teads.tv media.net bidswitch.net contextweb.com lijit.com sharethrough.com 33across.com mathtag.com bluekai.com demdex.net krxd.net rlcdn.com adsafeprotected.com serving-sys.com zedo.com revcontent.com mgid.com popads.net popcash.net propellerads.com exoclick.com juicyads.com trafficjunky.net adcolony.com fastclick.net hotjar.com mouseflow.com fullstory.com i-mobile.co.jp microad.jp impact-ad.jp fout.jp adingo.jp yads.c.yimg.jp ads.yahoo.com ad-stir.com nend.net gssprt.jp socdm.com adlantis.jp zucks.net'.split(' ')));
const blockedCount = new Map();
function setupSession(ses) {
  if (ses.__nb) return; ses.__nb = true;
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
    if (!cfg.adblock || d.resourceType === 'mainFrame') return cb({});
    try {
      const h = new URL(d.url).hostname; if (h === 'localhost') return cb({});
      const parts = h.split('.'); for (let i = 0; i < parts.length - 1; i++) if (BLOCK.has(parts.slice(i).join('.'))) {
        const id = d.webContentsId; if (id) { blockedCount.set(id, (blockedCount.get(id) || 0) + 1); sendShell('blocked', id, blockedCount.get(id)); }
        return cb({ cancel: true });
      }
    } catch { }
    cb({});
  });
  const ok = new Set(['fullscreen', 'clipboard-sanitized-write', 'media', 'notifications', 'geolocation', 'pointerLock', 'clipboard-read', 'mediaKeySystem', 'speaker-selection', 'display-capture', 'idle-detection']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(ok.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => ok.has(perm));
  ses.on('will-download', onDownload);
}
/* ---- ダウンロード ---- */
let dls = []; let dlSeq = 0; const dlItems = new Map();
try { dls = JSON.parse(fs.readFileSync(DL_FILE(), 'utf8')).filter(d => d.state === 'completed').slice(-100); } catch { }
const saveDls = () => { try { fs.writeFileSync(DL_FILE(), JSON.stringify(dls.filter(d => d.state === 'completed').slice(-100))); } catch { } };
function uniquePath(dir, name) { const ext = path.extname(name), base = path.basename(name, ext); let p = path.join(dir, name), i = 1; while (fs.existsSync(p)) p = path.join(dir, `${base} (${i++})${ext}`); return p; }
function onDownload(e, item, wc) {
  const rec = { id: String(++dlSeq), name: item.getFilename(), url: item.getURL(), path: '', state: 'progressing', received: 0, total: item.getTotalBytes(), paused: false, ts: Date.now() };
  dls.unshift(rec); dlItems.set(rec.id, item);
  if (!cfg.askDownload) {
    const dir = cfg.downloadDir || app.getPath('downloads'); try { fs.mkdirSync(dir, { recursive: true }); } catch { }
    rec.path = uniquePath(dir, rec.name); item.setSavePath(rec.path);
  } else { item.setSaveDialogOptions({ defaultPath: path.join(cfg.downloadDir || app.getPath('downloads'), rec.name) }); }
  let last = 0;
  item.on('updated', (ev, st) => { rec.received = item.getReceivedBytes(); rec.total = item.getTotalBytes(); rec.paused = item.isPaused(); if (!rec.path) rec.path = item.getSavePath(); if (st === 'interrupted') rec.state = 'interrupted'; if (Date.now() - last > 400) { last = Date.now(); sendShell('dl', rec); } });
  item.once('done', (ev, st) => { rec.state = st; rec.path = item.getSavePath() || rec.path; rec.name = path.basename(rec.path || rec.name); rec.received = item.getReceivedBytes(); dlItems.delete(rec.id); saveDls(); sendShell('dl', rec); });
  sendShell('dl', rec);
}

/* ---- ウィンドウ ---- */
const shells = new Set();
function sendShell(ch, ...a) { for (const w of shells) if (!w.isDestroyed()) w.webContents.send(ch, ...a); }
function createWindow({ priv = false, url } = {}) {
  const b = cfg.bounds || {};
  const win = new BrowserWindow({ width: priv ? 1200 : b.width || 1360, height: priv ? 800 : b.height || 860, x: priv ? undefined : b.x, y: priv ? undefined : b.y, minWidth: 560, minHeight: 400, backgroundColor: priv ? '#1d1630' : '#121214', title: priv ? 'nice browser (プライベート)' : 'nice browser', autoHideMenuBar: true,
    icon: path.join(SITE_DIR, 'icons', 'icon-256.png'),
    webPreferences: { preload: path.join(__dirname, 'preload-shell.js'), webviewTag: true, contextIsolation: true, nodeIntegration: false, sandbox: false, additionalArguments: ['--nb-priv=' + (priv ? 1 : 0)] } });
  win.removeMenu(); shells.add(win);
  if (!priv && cfg.maximized) win.maximize();
  win.loadURL(ORIGIN + '/__shell/shell.html' + (priv ? '?private=1' : '') + (url ? (priv ? '&' : '?') + 'open=' + encodeURIComponent(url) : ''));
  win.webContents.setWindowOpenHandler(({ url }) => { win.webContents.send('open-url', url, 'new'); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(ORIGIN + '/__shell/')) e.preventDefault(); });
  const saveB = () => { if (priv || win.isDestroyed()) return; cfg.maximized = win.isMaximized(); if (!win.isMaximized() && !win.isFullScreen()) cfg.bounds = win.getBounds(); saveCfg(); };
  win.on('close', saveB); win.on('closed', () => shells.delete(win));
  win.on('enter-full-screen', () => win.webContents.send('fullscreen', true)); win.on('leave-full-screen', () => win.webContents.send('fullscreen', false));
  return win;
}

/* ---- webview(ページ)側の共通処理 ---- */
app.on('web-contents-created', (ev, wc) => {
  if (wc.getType() !== 'webview') return;
  const host = () => BrowserWindow.fromWebContents(wc.hostWebContents);
  wc.setWindowOpenHandler(({ url, disposition }) => { if (/^(https?|about|file):/i.test(url) || url.startsWith('data:')) wc.hostWebContents.send('open-url', url, disposition); return { action: 'deny' }; });
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    const k = input.key, c = input.control || input.meta, s = input.shift, a = input.alt;
    const hit = (c && ['t', 'w', 'l', 'r', 'd', 'f', 'p', 'n', 'j', 'h', 'u', '+', '=', '-', '0', 'Tab', 'PageUp', 'PageDown'].includes(k.length === 1 ? k.toLowerCase() : k)) || ['F5', 'F11', 'F12', 'F6'].includes(k) || (a && ['ArrowLeft', 'ArrowRight', 'Home'].includes(k)) || (c && /^[1-9]$/.test(k));
    if (hit) { e.preventDefault(); wc.hostWebContents.send('shortcut', { key: k, ctrl: !!c, shift: !!s, alt: !!a }); }
  });
  wc.on('context-menu', (e, p) => {
    const send = (type, extra = {}) => wc.hostWebContents.send('ctx', Object.assign({ type }, extra));
    const t = [];
    if (p.linkURL) t.push({ label: 'リンクを新しいタブで開く', click: () => send('newtab', { url: p.linkURL }) }, { label: 'リンクをプライベートウィンドウで開く', click: () => createWindow({ priv: true, url: p.linkURL }) }, { label: 'リンクのアドレスをコピー', click: () => clipboard.writeText(p.linkURL) }, { label: 'リンクを他の端末へ送る', click: () => send('send', { url: p.linkURL, title: p.linkText }) }, { label: 'リンク先を名前を付けて保存', click: () => wc.downloadURL(p.linkURL) }, { type: 'separator' });
    if (p.mediaType === 'image' && p.srcURL) t.push({ label: '画像を新しいタブで開く', click: () => send('newtab', { url: p.srcURL }) }, { label: '画像を保存', click: () => wc.downloadURL(p.srcURL) }, { label: '画像をコピー', click: () => wc.copyImageAt(p.x, p.y) }, { label: '画像のアドレスをコピー', click: () => clipboard.writeText(p.srcURL) }, { type: 'separator' });
    if ((p.mediaType === 'video' || p.mediaType === 'audio') && p.srcURL) t.push({ label: 'メディアを保存', click: () => wc.downloadURL(p.srcURL) }, { label: 'メディアのアドレスをコピー', click: () => clipboard.writeText(p.srcURL) }, { type: 'separator' });
    if (p.isEditable) t.push({ label: '元に戻す', role: 'undo' }, { type: 'separator' }, { label: '切り取り', role: 'cut', enabled: p.editFlags.canCut }, { label: 'コピー', role: 'copy', enabled: p.editFlags.canCopy }, { label: '貼り付け', role: 'paste', enabled: p.editFlags.canPaste }, { label: 'すべて選択', role: 'selectAll' }, { type: 'separator' });
    else if (p.selectionText) { const s = p.selectionText.trim(); t.push({ label: 'コピー', role: 'copy' }, { label: '「' + (s.length > 18 ? s.slice(0, 18) + '…' : s) + '」を検索', click: () => send('search', { text: s }) }, { label: '選択範囲をAIに質問', click: () => send('ai', { text: s }) }, { label: '選択範囲を翻訳', click: () => send('translate', { text: s }) }, { type: 'separator' }); }
    t.push({ label: '戻る', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() }, { label: '進む', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() }, { label: '再読み込み', click: () => wc.reload() }, { type: 'separator' },
      { label: 'このページをブックマーク', click: () => send('bookmark') }, { label: 'このページを他の端末へ送る', click: () => send('sendpage') }, { label: '名前を付けて保存(PDF)', click: () => send('pdf') }, { label: '印刷', click: () => wc.print() }, { type: 'separator' }, { label: '検証', click: () => wc.inspectElement(p.x, p.y) });
    Menu.buildFromTemplate(t).popup({ window: host() });
  });
  wc.on('did-start-navigation', (e, url, inPlace, isMain) => { if (isMain && !inPlace) blockedCount.set(wc.id, 0); });
});

/* ---- IPC ---- */
ipcMain.on('home-origin', (e) => { e.returnValue = ORIGIN; });
ipcMain.handle('cfg:get', (e) => { if (!trusted(e)) return {}; return cfg; });
ipcMain.handle('cfg:set', (e, patch) => { if (!trusted(e)) return; const allowed = ['downloadDir', 'askDownload', 'adblock', 'restoreTabs', 'forceDark', 'home', 'uaMobile', 'closedTabs']; for (const k of allowed) if (k in patch) cfg[k] = patch[k]; saveCfg(); sendShell('cfg', cfg); return cfg; });
ipcMain.handle('cfg:tabs', (e, tabs) => { if (!trusted(e)) return; cfg.tabs = tabs; saveCfg(); });
ipcMain.handle('folder:choose', async (e) => { if (!trusted(e)) return ''; const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender) || undefined, { properties: ['openDirectory', 'createDirectory'], defaultPath: cfg.downloadDir || app.getPath('downloads') }); return r.canceled ? '' : r.filePaths[0]; });
ipcMain.handle('dl:list', (e) => trusted(e) ? dls : []);
ipcMain.handle('dl:action', (e, id, act) => {
  if (!trusted(e)) return; const it = dlItems.get(id);
  if (act === 'pause') it?.pause(); else if (act === 'resume') it?.resume(); else if (act === 'cancel') it?.cancel();
  else if (act === 'remove') { dls = dls.filter(d => d.id !== id); saveDls(); } else if (act === 'clear') { dls = dls.filter(d => d.state === 'progressing'); saveDls(); }
  sendShell('dl', null);
});
ipcMain.handle('dl:open', (e, p) => { if (trusted(e) && p) return shell.openPath(p); });
ipcMain.handle('dl:show', (e, p) => { if (trusted(e) && p) shell.showItemInFolder(p); });
ipcMain.handle('data:clear', async (e) => { if (!trusted(e)) return; await session.defaultSession.clearCache(); await session.defaultSession.clearStorageData({ storages: ['cookies', 'cachestorage', 'serviceworkers'] }); });
const wcOf = (id) => { const w = webContents.fromId(id); return w && !w.isDestroyed() ? w : null; };
ipcMain.handle('page:capture', async (e, id) => { if (!trusted(e)) return; const w = wcOf(id); if (!w) return; const img = await w.capturePage(); const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(cfg.downloadDir || app.getPath('pictures'), 'screenshot-' + Date.now() + '.png'), filters: [{ name: 'PNG', extensions: ['png'] }] }); if (!r.canceled) { fs.writeFileSync(r.filePath, img.toPNG()); return r.filePath; } });
ipcMain.handle('page:copyshot', async (e, id) => { if (!trusted(e)) return; const w = wcOf(id); if (!w) return; clipboard.writeImage(await w.capturePage()); return true; });
ipcMain.handle('page:pdf', async (e, id) => { if (!trusted(e)) return; const w = wcOf(id); if (!w) return; const data = await w.printToPDF({ printBackground: true }); const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(cfg.downloadDir || app.getPath('documents'), (w.getTitle() || 'page').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }] }); if (!r.canceled) { fs.writeFileSync(r.filePath, data); return r.filePath; } });
ipcMain.handle('page:print', (e, id) => { if (trusted(e)) wcOf(id)?.print(); });
ipcMain.handle('page:devtools', (e, id) => { if (!trusted(e)) return; const w = wcOf(id); if (!w) return; w.isDevToolsOpened() ? w.closeDevTools() : w.openDevTools({ mode: 'detach' }); });
ipcMain.handle('page:source', (e, url) => { if (!trusted(e) || !/^https?:/i.test(url)) return; const w = new BrowserWindow({ width: 1000, height: 800, autoHideMenuBar: true, title: 'ソース: ' + url }); w.removeMenu(); w.loadURL('view-source:' + url); });
ipcMain.handle('page:setua', (e, id, mobile) => { if (!trusted(e)) return; const w = wcOf(id); if (!w) return; w.setUserAgent(mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : chromeUA()); });
ipcMain.handle('win:private', (e, url) => { if (trusted(e)) createWindow({ priv: true, url }); });
ipcMain.handle('win:fullscreen', (e, on) => { if (!trusted(e)) return; const w = BrowserWindow.fromWebContents(e.sender.hostWebContents || e.sender); if (w) w.setFullScreen(on === undefined ? !w.isFullScreen() : on); });
ipcMain.handle('win:title', (e, t) => { if (!trusted(e)) return; const w = BrowserWindow.fromWebContents(e.sender); w && w.setTitle(t); });
ipcMain.handle('win:close', (e) => { if (trusted(e)) BrowserWindow.fromWebContents(e.sender)?.close(); });
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('blocked:get', (e, id) => blockedCount.get(id) || 0);
let chromeUAcache = ''; function chromeUA() { return chromeUAcache || (chromeUAcache = session.defaultSession.getUserAgent().replace(/ Electron\/\S+/, '').replace(/ nice-browser\/\S+/, '')); }
ipcMain.on('chrome-ua', (e) => { e.returnValue = chromeUA(); });
ipcMain.on('guest-preload', (e) => { e.returnValue = pathToFileURL(path.join(__dirname, 'preload-guest.js')).href; });

/* ---- 自動アップデート (インストーラー版のみ) ---- */
let updater = null;
function setupUpdater() {
  if (!app.isPackaged) return;
  try { updater = require('electron-updater').autoUpdater; } catch { return; }
  const send = (s) => shells.forEach(w => { try { w.webContents.send('update', s); } catch { } });
  updater.autoDownload = true; updater.autoInstallOnAppQuit = true;
  updater.on('update-available', (i) => send({ state: 'available', version: i.version }));
  updater.on('download-progress', (p) => send({ state: 'downloading', percent: Math.round(p.percent) }));
  updater.on('update-downloaded', (i) => send({ state: 'ready', version: i.version }));
  updater.on('update-not-available', () => send({ state: 'none' }));
  updater.on('error', (e) => send({ state: 'error', message: String(e && e.message || e).slice(0, 120) }));
  const chk = () => updater.checkForUpdates().catch(() => { });
  setTimeout(chk, 5000); setInterval(chk, 6 * 3600 * 1000);
}
ipcMain.handle('update:check', (e) => { if (!trusted(e)) return false; if (!updater) return false; updater.checkForUpdates().catch(() => { }); return true; });
ipcMain.handle('update:install', (e) => { if (trusted(e) && updater) updater.quitAndInstall(); });

/* ---- 既定のブラウザ(Windows) ---- */
function argUrl(args) {
  for (const a of args) {
    if (/^https?:\/\//i.test(a)) return a;
    if (/\.(html?|xhtml|svg|pdf)$/i.test(a)) { try { if (fs.existsSync(a)) return pathToFileURL(path.resolve(a)).href; } catch { } }
  }
  return '';
}
const { execFile } = require('child_process');
const regAdd = (key, name, val) => new Promise((res, rej) => { const a = ['add', key, name ? '/v' : '/ve']; if (name) a.push(name); a.push('/d', val, '/f'); execFile('reg', a, { windowsHide: true }, (e) => e ? rej(e) : res()); });
async function registerBrowser() {
  if (process.platform !== 'win32') throw new Error('Windowsのみ対応しています');
  if (/electron(\.exe)?$/i.test(path.basename(process.execPath))) throw new Error('展開済みのアプリ(nice-browser.exe)から実行してください');
  const exe = process.execPath; const cmd = '"' + exe + '" "%1"'; const C = 'HKCU\\Software\\Classes\\'; const S = 'HKCU\\Software\\Clients\\StartMenuInternet\\nice-browser';
  for (const [id, desc] of [['NiceBrowserURL', 'nice browser URL'], ['NiceBrowserHTML', 'nice browser HTML Document']]) {
    await regAdd(C + id, '', desc); if (id === 'NiceBrowserURL') await regAdd(C + id, 'URL Protocol', '');
    await regAdd(C + id + '\\DefaultIcon', '', exe + ',0'); await regAdd(C + id + '\\shell\\open\\command', '', cmd);
  }
  await regAdd(S, '', 'nice browser'); await regAdd(S + '\\DefaultIcon', '', exe + ',0'); await regAdd(S + '\\shell\\open\\command', '', '"' + exe + '"');
  const K = S + '\\Capabilities';
  await regAdd(K, 'ApplicationName', 'nice browser'); await regAdd(K, 'ApplicationDescription', 'nice browser - シンプルで便利なブラウザ'); await regAdd(K, 'ApplicationIcon', exe + ',0');
  await regAdd(K + '\\URLAssociations', 'http', 'NiceBrowserURL'); await regAdd(K + '\\URLAssociations', 'https', 'NiceBrowserURL');
  for (const x of ['.htm', '.html', '.xhtml']) await regAdd(K + '\\FileAssociations', x, 'NiceBrowserHTML');
  await regAdd(K + '\\StartMenu', 'StartMenuInternet', 'nice-browser');
  await regAdd('HKCU\\Software\\RegisteredApplications', 'nice browser', 'Software\\Clients\\StartMenuInternet\\nice-browser\\Capabilities');
  try { app.setAsDefaultProtocolClient('http'); app.setAsDefaultProtocolClient('https'); } catch { }
}
ipcMain.handle('default:register', async (e) => { if (!trusted(e)) return { ok: false, msg: '許可されていません' }; try { await registerBrowser(); await shell.openExternal('ms-settings:defaultapps'); return { ok: true }; } catch (err) { return { ok: false, msg: String(err.message || err) }; } });
ipcMain.handle('default:status', (e) => { if (!trusted(e)) return false; try { return app.isDefaultProtocolClient('https') || app.isDefaultProtocolClient('http'); } catch { return false; } });

/* ---- 起動 ---- */
const lock = app.requestSingleInstanceLock();
if (!lock) { app.quit(); } else {
  app.on('second-instance', (e, argv) => { const w = [...shells][0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); const u = argUrl(argv.slice(1)); if (u) w.webContents.send('open-url', u, 'new'); } else createWindow(); });
  app.whenReady().then(async () => {
    await startServer();
    app.userAgentFallback = app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ nice-browser\/\S+/, '');
    setupSession(session.defaultSession);
    app.on('session-created', setupSession);
    Menu.setApplicationMenu(null);
    const u = argUrl(process.argv.slice(1));
    createWindow({ url: u });
    setupUpdater();
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('activate', () => { if (!shells.size) createWindow(); });
  app.on('login', (e, wc, req, auth, cb) => { e.preventDefault(); cb(); });
  app.on('certificate-error', (e, wc, url, err, cert, cb) => { cb(false); });
}
