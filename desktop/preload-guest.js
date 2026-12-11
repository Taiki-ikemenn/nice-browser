// 各タブ(webview)に注入される。パスワード検出・自動入力と、ホーム(nice browserサイト)用のAPI。
const { contextBridge, ipcRenderer } = require('electron');
let HOME = ''; try { HOME = ipcRenderer.sendSync('home-origin'); } catch { }
if (HOME && location.origin === HOME) {
  contextBridge.exposeInMainWorld('niceDesktop', {
    defaultBrowser: () => ipcRenderer.invoke('default:register'), defaultStatus: () => ipcRenderer.invoke('default:status'), googleLogin: () => ipcRenderer.invoke('auth:google'), getConfig: () => ipcRenderer.invoke('cfg:get'), setConfig: (p) => ipcRenderer.invoke('cfg:set', p), chooseFolder: () => ipcRenderer.invoke('folder:choose'),
    listDownloads: () => ipcRenderer.invoke('dl:list'), dlAction: (id, a) => ipcRenderer.invoke('dl:action', id, a), openPath: (p) => ipcRenderer.invoke('dl:open', p), showItem: (p) => ipcRenderer.invoke('dl:show', p), clearData: () => ipcRenderer.invoke('data:clear')
  });
}
if (/^https?:/.test(location.protocol)) {
  const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const pwFields = (root = document) => [...root.querySelectorAll('input[type=password]')].filter(vis);
  const userField = (pw) => {
    const form = pw.form || document; const c = [...form.querySelectorAll('input')].filter(i => vis(i) && /^(text|email|tel|)$/i.test(i.type || '') && !i.disabled);
    let best = null; for (const i of c) { if (i.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING) best = i; } return best || c[0] || null;
  };
  let lastSent = '';
  const report = (pw) => {
    if (!pw || !pw.value) return; const u = userField(pw); const key = location.href + '|' + (u ? u.value : '') + '|' + pw.value; if (key === lastSent) return; lastSent = key;
    ipcRenderer.sendToHost('pw-submit', { url: location.href, user: u ? u.value : '', pass: pw.value });
  };
  document.addEventListener('submit', (e) => { const f = e.target; const pw = f && f.querySelector && pwFields(f)[0]; if (pw) report(pw); }, true);
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button,input[type=submit],[role=button]'); if (!b) return; const f = b.form || b.closest('form') || document; const pw = pwFields(f)[0]; if (pw && pw.value) setTimeout(() => report(pw), 0); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const f = e.target.form || document; const pw = pwFields(f)[0]; if (pw && pw.value) report(pw); } }, true);
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  ipcRenderer.on('pw-fill', (e, d) => { const pw = pwFields()[0]; if (!pw) return; const u = userField(pw); if (u && d.user && !u.value) setVal(u, d.user); if (!pw.value) setVal(pw, d.pass); });
  let asked = false, t = null;
  const ask = () => { clearTimeout(t); t = setTimeout(() => { const pw = pwFields()[0]; if (pw && !pw.value) { ipcRenderer.sendToHost('pw-need', { url: location.href }); } }, 400); };
  window.addEventListener('DOMContentLoaded', () => { ask(); new MutationObserver(() => { if (!asked || !pwFields().length) { asked = pwFields().length > 0; if (asked) ask(); } }).observe(document.documentElement, { childList: true, subtree: true }); });
}
