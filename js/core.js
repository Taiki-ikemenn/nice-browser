// nice browser core: store / account / sync / vault / devices
export const FB_CONFIG = {
  apiKey: "AIzaSyDNKPM8KCe6RGWuaQOUDorBtjCD3IGoe1E",
  authDomain: "tai-account.firebaseapp.com",
  projectId: "tai-account",
  storageBucket: "tai-account.firebasestorage.app",
  messagingSenderId: "579819210756",
  appId: "1:579819210756:web:7eba19a9d4c2ac7697cd51"
};
const FBV = '12.16.0';
export const VERSION = '1.2.0';
export const IS_DESKTOP = !!(window.niceDesktop);

/* ---------- utils ---------- */
export const U = {
  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
  host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u || ''; } },
  fav(u) { const h = U.host(u); return h ? 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=64' : ''; },
  b64(buf) { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); },
  unb64(s) { const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; },
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  fmtDate(ts) { const d = new Date(ts); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); },
  fmtTime(ts) { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
  debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; },
  deviceDefaultName() {
    if (IS_DESKTOP) return 'Windows PC';
    const ua = navigator.userAgent;
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/Android/.test(ua)) return 'Android';
    if (/Windows/.test(ua)) return 'PC (ブラウザ)';
    if (/Mac/.test(ua)) return 'Mac (ブラウザ)';
    return 'ブラウザ';
  }
};

/* ---------- search engines ---------- */
export const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=%s' },
  ddg: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  yahoo: { name: 'Yahoo! JAPAN', url: 'https://search.yahoo.co.jp/search?p=%s' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=%s' },
  ecosia: { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=%s' },
  startpage: { name: 'Startpage', url: 'https://www.startpage.com/do/search?q=%s' },
  wikipedia: { name: 'Wikipedia', url: 'https://ja.wikipedia.org/w/index.php?search=%s' }
};
export const BANGS = { // 内部ページ
  g: '/google', google: '/google', ai: '/ai', img: '/image', i: '/image', m: '/map', map: '/map', v: '/video', yt: '/video', w: '/wiki', n: '/news', tr: '/translate', wx: '/weather', web: '/web', t: '/tools'
};
export const BANG_EXT = {
  ddg: ENGINES.ddg.url, b: ENGINES.bing.url, y: ENGINES.yahoo.url,
  gh: 'https://github.com/search?q=%s', so: 'https://stackoverflow.com/search?q=%s',
  amz: 'https://www.amazon.co.jp/s?k=%s', rk: 'https://search.rakuten.co.jp/search/mall/%s/', maps: 'https://www.google.com/maps/search/%s'
};
/** 入力文字列を解決: {kind:'url',url} | {kind:'page',route,q} | {kind:'search',url,q} */
export function resolveInput(text, engineKey) {
  const t = (text || '').trim();
  if (!t) return null;
  // 先頭の「！」(全角)も「!」(半角)も同じ扱い。！の後ろの言葉は検索語になる
  const bm = t.match(/^[!！]\s*([^\s\u3000!！]+)[\s\u3000]*(.*)$/);
  if (bm) {
    const k = bm[1].normalize('NFKC').toLowerCase(); const rest = bm[2].trim();
    if (BANGS[k]) return { kind: 'page', route: BANGS[k], q: rest };
    if (BANG_EXT[k] && rest) return { kind: 'search', url: BANG_EXT[k].replace('%s', encodeURIComponent(rest)), q: rest };
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return { kind: 'url', url: t };
  if (/^(localhost|(\d{1,3}\.){3}\d{1,3})(:\d+)?(\/.*)?$/i.test(t)) return { kind: 'url', url: 'http://' + t };
  if (!/\s/.test(t) && /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(t)) return { kind: 'url', url: 'https://' + t };
  if (/^(about|nice|file):/i.test(t)) return { kind: 'url', url: t };
  const eng = ENGINES[engineKey] || ENGINES.google;
  return { kind: 'search', url: eng.url.replace('%s', encodeURIComponent(t)), q: t };
}

/* ---------- store ---------- */
export const DEFAULT_SETTINGS = {
  theme: 'dark', accent: '#ff9f2d', engine: 'nice', aiProvider: 'free', fontSize: 16, wallpaper: '', wallpaperKind: 'none',
  widgets: { clock: true, weather: true, news: true, notes: true, todo: true, calendar: true, frequent: true, bookmarks: true, inbox: true },
  historyOn: true, historyDays: 90, syncOn: true, deviceName: '', lang: 'ja', showBookmarkBar: true,
  weatherCity: '東京', newsQuery: '', vaultLockMin: 15, aiModel: 'gemini-2.5-flash', cx: '',
  compact: false, greetName: '', clock24: true, searchSuggest: true, openInNewTab: false,
  home: '', // desktop
  adblock: true, restoreTabs: true, forceDark: false, askDownload: false, downloadDir: '', uaMobile: false
};
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('LS full', e); } },
};
const listeners = new Set();
const emitChange = (what) => listeners.forEach(f => { try { f(what); } catch (e) { console.error(e); } });
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('nb-events') : null;

function blank() { return { bookmarks: [], quick: [], searches: [], notes: { text: '', u: 0 }, todos: [], settings: {}, su: 0 }; }
let data = Object.assign(blank(), LS.get('nb.data', {}));
let hist = LS.get('nb.hist', []);

export const store = {
  get data() { return data; },
  get hist() { return hist; },
  on(f) { listeners.add(f); return () => listeners.delete(f); },
  setting(k) { const v = data.settings?.[k]; return v === undefined ? DEFAULT_SETTINGS[k] : v; },
  allSettings() { return Object.assign({}, DEFAULT_SETTINGS, data.settings || {}); },
  setSetting(k, v) { data.settings = Object.assign({}, data.settings, { [k]: v }); data.su = Date.now(); save('settings'); },
  setSettings(o) { data.settings = Object.assign({}, data.settings, o); data.su = Date.now(); save('settings'); },
  // generic list ops
  addItem(list, item) { item.id = item.id || U.uid(); item.u = Date.now(); data[list].push(item); save(list); return item; },
  updItem(list, id, patch) { const it = data[list].find(x => x.id === id); if (!it) return; Object.assign(it, patch, { u: Date.now() }); save(list); return it; },
  delItem(list, id) { const it = data[list].find(x => x.id === id); if (!it) return; it.del = true; it.u = Date.now(); save(list); },
  live(list) { return data[list].filter(x => !x.del); },
  setNotes(text) { data.notes = { text, u: Date.now() }; save('notes'); },
  addSearch(q) { q = q.trim(); if (!q || !store.setting('historyOn')) return; const ex = data.searches.find(s => s.q === q && !s.del); if (ex) { ex.u = Date.now(); ex.ts = Date.now(); } else data.searches.push({ id: U.uid(), q, ts: Date.now(), u: Date.now() }); save('searches'); },
  // history
  addHistory(url, title) {
    if (!store.setting('historyOn')) return;
    if (!/^https?:/i.test(url) || url.startsWith(location.origin + '/')) return;
    const last = hist[hist.length - 1];
    if (last && last.url === url && Date.now() - last.ts < 5000) { if (title) last.title = title; saveHist(); return; }
    hist.push({ id: U.uid(), url, title: title || url, ts: Date.now(), u: Date.now() });
    if (hist.length > 3000) hist = hist.slice(-3000);
    saveHist();
  },
  setHistoryTitle(url, title) { for (let i = hist.length - 1; i >= 0 && i > hist.length - 6; i--) if (hist[i].url === url) { hist[i].title = title; hist[i].u = Date.now(); saveHist(); break; } },
  delHistory(id) { const it = hist.find(x => x.id === id); if (it) { it.del = true; it.u = Date.now(); saveHist(); } },
  clearHistory(sinceTs = 0) { hist.forEach(x => { if (x.ts >= sinceTs && !x.del) { x.del = true; x.u = Date.now(); } }); saveHist(); },
  liveHist() { return hist.filter(x => !x.del); },
  frequent(n = 8) {
    const m = new Map();
    for (const h of hist) { if (h.del) continue; const k = U.host(h.url); const o = m.get(k) || { host: k, url: h.url, title: h.title, n: 0 }; o.n++; o.url = h.url; if (h.title && h.title !== h.url) o.title = h.title; m.set(k, o); }
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n);
  },
  exportAll() { return JSON.stringify({ app: 'nice-browser', v: VERSION, data, hist }, null, 1); },
  importAll(json) { const o = JSON.parse(json); if (o.app !== 'nice-browser') throw new Error('nice browserのデータではありません'); data = Object.assign(blank(), mergeData(data, o.data)); hist = mergeList(hist, o.hist || []); saveHist(); save('all'); },
  reset() { data = blank(); hist = []; LS.set('nb.data', data); LS.set('nb.hist', hist); emitChange('all'); }
};
function purge(list) { const lim = Date.now() - 30 * 864e5; return list.filter(x => !(x.del && x.u < lim)); }
function save(what) {
  for (const k of ['bookmarks', 'quick', 'searches', 'todos']) data[k] = purge(data[k]);
  if (data.searches.length > 300) data.searches = data.searches.sort((a, b) => b.ts - a.ts).slice(0, 300);
  LS.set('nb.data', data); emitChange(what); bc && bc.postMessage({ t: 'data' }); pushSoon();
}
function saveHist() { hist = purge(hist); LS.set('nb.hist', hist); emitChange('history'); bc && bc.postMessage({ t: 'hist' }); pushSoon(); }
function mergeList(a, b) { const m = new Map(); for (const x of [...a, ...b]) { const o = m.get(x.id); if (!o || (x.u || 0) > (o.u || 0)) m.set(x.id, x); } return [...m.values()]; }
function mergeData(a, b) {
  b = b || {};
  const r = Object.assign({}, a);
  for (const k of ['bookmarks', 'quick', 'searches', 'todos']) r[k] = mergeList(a[k] || [], b[k] || []);
  r.notes = (b.notes?.u || 0) > (a.notes?.u || 0) ? b.notes : a.notes;
  if ((b.su || 0) > (a.su || 0)) { r.settings = Object.assign({}, a.settings, b.settings); r.su = b.su; }
  return r;
}
window.addEventListener('storage', (e) => {
  if (e.key === 'nb.data') { data = Object.assign(blank(), LS.get('nb.data', {})); emitChange('remote-tab'); }
  if (e.key === 'nb.hist') { hist = LS.get('nb.hist', []); emitChange('history'); }
});
// 同じオリジン内(シェル/ホーム)での更新 (サンドボックス差を考慮してBroadcastChannelも併用)
bc && (bc.onmessage = (e) => {
  const m = e.data || {};
  if (m.t === 'data') { data = Object.assign(blank(), LS.get('nb.data', {})); emitChange('remote-tab'); }
  if (m.t === 'hist') { hist = LS.get('nb.hist', []); emitChange('history'); }
});

/* ---------- Firebase ---------- */
let fb = null;
async function loadFB() {
  if (fb) return fb;
  const base = `https://www.gstatic.com/firebasejs/${FBV}/`;
  const [appM, authM, fsM] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = appM.getApps().length ? appM.getApp() : appM.initializeApp(FB_CONFIG);
  fb = { app, auth: authM.getAuth(app), db: fsM.getFirestore(app), A: authM, F: fsM };
  return fb;
}
const userListeners = new Set();
export const account = {
  user: null, ready: false, error: '',
  onUser(f) { userListeners.add(f); if (account.ready) f(account.user); return () => userListeners.delete(f); },
  async init() {
    try {
      const f = await loadFB();
      f.A.onAuthStateChanged(f.auth, (u) => { account.user = u; account.ready = true; userListeners.forEach(fn => fn(u)); if (u) sync.start(u); else sync.stop(); });
    } catch (e) { account.error = String(e.message || e); account.ready = true; userListeners.forEach(fn => fn(null)); }
  },
  async signup(email, pw) { const f = await loadFB(); return f.A.createUserWithEmailAndPassword(f.auth, email, pw); },
  async login(email, pw) { const f = await loadFB(); return f.A.signInWithEmailAndPassword(f.auth, email, pw); },
  async google() { const f = await loadFB(); return f.A.signInWithPopup(f.auth, new f.A.GoogleAuthProvider()); },
  async googleToken() { const f = await loadFB(); const r = await f.A.signInWithPopup(f.auth, new f.A.GoogleAuthProvider()); const c = f.A.GoogleAuthProvider.credentialFromResult(r); return { idToken: c && c.idToken || '', accessToken: c && c.accessToken || '' }; },
  async googleCred(t) { const f = await loadFB(); return f.A.signInWithCredential(f.auth, f.A.GoogleAuthProvider.credential(t.idToken || null, t.accessToken || null)); },
  async logout() { const f = await loadFB(); await sync.stop(); vault.lock(); return f.A.signOut(f.auth); },
  async reset(email) { const f = await loadFB(); return f.A.sendPasswordResetEmail(f.auth, email); },
  async rename(name) { const f = await loadFB(); return f.A.updateProfile(f.auth.currentUser, { displayName: name }); },
  friendly(e) {
    const m = {
      'auth/invalid-email': 'メールアドレスの形が正しくありません', 'auth/user-not-found': 'そのメールアドレスは登録されていません',
      'auth/wrong-password': 'パスワードが違います', 'auth/invalid-credential': 'メールアドレスかパスワードが違います',
      'auth/email-already-in-use': 'このメールアドレスは既に登録されています', 'auth/weak-password': 'パスワードは6文字以上にしてください',
      'auth/popup-closed-by-user': 'ログインのウィンドウが閉じられました', 'auth/network-request-failed': 'ネットワークに接続できません',
      'auth/too-many-requests': '試行回数が多すぎます。少し待ってください', 'auth/operation-not-supported-in-this-environment': 'この環境ではこの方法でログインできません。メールでログインしてください',
      'auth/popup-blocked': 'ポップアップがブロックされました', 'permission-denied': 'Firestoreのルールで拒否されました(ルールの設定が必要です)'
    };
    return m[e.code] || e.message || String(e);
  }
};

/* ---------- sync ---------- */
const syncState = { status: 'off', last: 0, msg: '' };
let applying = false, unsubs = [], pushTimer = null, uidNow = null;
const syncListeners = new Set();
const setSync = (s, msg = '') => { syncState.status = s; syncState.msg = msg; if (s === 'ok') syncState.last = Date.now(); syncListeners.forEach(f => f(syncState)); };
function pushSoon() { if (applying || !uidNow) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => sync.push(), 1500); }
export const sync = {
  state: syncState,
  onState(f) { syncListeners.add(f); f(syncState); return () => syncListeners.delete(f); },
  ref(name) { return fb.F.doc(fb.db, 'users', uidNow, 'nb', name); },
  async start(user) {
    uidNow = user.uid; sync.stop(true);
    if (!store.setting('syncOn')) { setSync('off', '同期はオフです'); uidNow = user.uid; devices.start(); return; }
    try {
      setSync('syncing');
      const snap = await fb.F.getDoc(sync.ref('data'));
      if (snap.exists()) applyRemote(snap.data());
      await sync.push(true);
      unsubs.push(fb.F.onSnapshot(sync.ref('data'), (s) => { if (s.exists() && s.data().by !== devices.id) applyRemote(s.data()); }, (e) => setSync('error', account.friendly(e))));
      await vault.syncStart();
      devices.start();
      setSync('ok');
    } catch (e) { setSync('error', account.friendly(e)); }
  },
  async stop(keepUid) { unsubs.forEach(u => { try { u(); } catch { } }); unsubs = []; vault.syncStop(); devices.stop(); if (!keepUid) { uidNow = null; setSync('off'); } },
  async push(initial) {
    if (!uidNow || !fb || !store.setting('syncOn')) return;
    try {
      const body = { data: Object.assign({}, data, { settings: syncableSettings() }), hist: hist.filter(x => !x.del).slice(-300).concat(hist.filter(x => x.del).slice(-100)) };
      const json = JSON.stringify(body);
      if (json.length > 900000) { setSync('error', 'データが大きすぎます(履歴を整理してください)'); return; }
      await fb.F.setDoc(sync.ref('data'), { json, u: Date.now(), by: devices.id });
      setSync('ok');
    } catch (e) { setSync('error', account.friendly(e)); }
  }
};
export const backup = {
  ready() { return !!(uidNow && fb); },
  async save(desk) { if (!backup.ready()) throw new Error('先にログインしてください'); const st = Object.assign({}, data.settings); delete st.deviceName; delete st.downloadDir; const t = Date.now(); await fb.F.setDoc(sync.ref('settingsbackup'), { json: JSON.stringify({ s: st, desk: desk || {}, v: VERSION, from: devices.name }), t }); return t; },
  async info() { if (!backup.ready()) return null; const x = await fb.F.getDoc(sync.ref('settingsbackup')); if (!x.exists()) return null; const d = x.data(); let j = {}; try { j = JSON.parse(d.json); } catch { } return { t: d.t, from: j.from || '', v: j.v || '' }; },
  async restore() { if (!backup.ready()) throw new Error('先にログインしてください'); const x = await fb.F.getDoc(sync.ref('settingsbackup')); if (!x.exists()) throw new Error('バックアップがまだありません'); const j = JSON.parse(x.data().json); store.setSettings(j.s || {}); return j; }
};
function syncableSettings() { const s = Object.assign({}, data.settings); delete s.deviceName; delete s.downloadDir; delete s.cx; return s; }
function applyRemote(doc) {
  try {
    const r = JSON.parse(doc.json); applying = true;
    const before = JSON.stringify([data, hist]);
    data = Object.assign(blank(), mergeData(data, r.data));
    hist = mergeList(hist, r.hist || []);
    if (JSON.stringify([data, hist]) !== before) { LS.set('nb.data', data); LS.set('nb.hist', hist); emitChange('sync'); bc && bc.postMessage({ t: 'data' }); }
  } catch (e) { console.error(e); } finally { applying = false; }
}

/* ---------- vault (暗号化パスワード保存) ---------- */
const VK = 'nb.vault';
let vkey = null, lockTimer = null;
const vaultListeners = new Set();
const vemit = () => vaultListeners.forEach(f => f(vault.state()));
const enc = new TextEncoder(), dec = new TextDecoder();
async function derive(pass, salt) {
  const km = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function aesEnc(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))); return { iv: U.b64(iv), ct: U.b64(ct) }; }
async function aesDec(key, o) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: U.unb64(o.iv) }, key, U.unb64(o.ct)); return JSON.parse(dec.decode(pt)); }
const vaultRaw = () => LS.get(VK, null);
let vcache = []; // 復号済み(メモリのみ)
export const vault = {
  state() { if (!vaultRaw()) return 'none'; return vkey ? 'unlocked' : 'locked'; },
  on(f) { vaultListeners.add(f); return () => vaultListeners.delete(f); },
  async setup(pass) {
    if (pass.length < 6) throw new Error('マスターパスフレーズは6文字以上にしてください');
    const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await derive(pass, salt);
    LS.set(VK, { salt: U.b64(salt), check: await aesEnc(key, 'nice-ok'), items: [], u: Date.now() });
    vkey = key; vcache = []; vault.touch(); vemit(); bcKey(key); vault.pushSoon();
  },
  async unlock(pass) {
    const raw = vaultRaw(); if (!raw) throw new Error('未設定です');
    const key = await derive(pass, U.unb64(raw.salt));
    try { await aesDec(key, raw.check); } catch { throw new Error('パスフレーズが違います'); }
    vkey = key; await vault.decryptAll(); vault.touch(); vemit(); bcKey(key);
  },
  lock() { vkey = null; vcache = []; clearTimeout(lockTimer); vemit(); bc && bc.postMessage({ t: 'vlock' }); },
  touch() { clearTimeout(lockTimer); const m = Number(store.setting('vaultLockMin')) || 0; if (vkey && m > 0) lockTimer = setTimeout(() => vault.lock(), m * 60000); },
  async decryptAll() {
    const raw = vaultRaw(); vcache = [];
    for (const it of raw.items) { if (it.del) continue; try { const o = await aesDec(vkey, it.enc); vcache.push(Object.assign({ id: it.id, u: it.u }, o)); } catch { } }
  },
  items() { return vcache.slice(); },
  async add(o) { return vault.upsert(Object.assign({ id: U.uid() }, o)); },
  async upsert(o) {
    if (!vkey) throw new Error('ロックされています');
    const raw = vaultRaw(); const id = o.id || U.uid(); const body = Object.assign({}, o); delete body.id; delete body.u;
    const item = { id, u: Date.now(), enc: await aesEnc(vkey, body) };
    const i = raw.items.findIndex(x => x.id === id); if (i >= 0) raw.items[i] = item; else raw.items.push(item);
    raw.u = Date.now(); LS.set(VK, raw); await vault.decryptAll(); vault.touch(); vemit(); bc && bc.postMessage({ t: 'vdata' }); vault.pushSoon(); return id;
  },
  async remove(id) {
    const raw = vaultRaw(); const i = raw.items.findIndex(x => x.id === id); if (i < 0) return;
    raw.items[i] = { id, u: Date.now(), del: true }; raw.u = Date.now(); LS.set(VK, raw); await vault.decryptAll(); vemit(); bc && bc.postMessage({ t: 'vdata' }); vault.pushSoon();
  },
  forSite(url) { const h = U.host(url); return vcache.filter(x => x.kind !== 'apikey' && x.url && (U.host(x.url) === h || h.endsWith('.' + U.host(x.url)))); },
  async reset() { LS.set(VK, null); vkey = null; vcache = []; vemit(); if (uidNow && fb) { try { await fb.F.deleteDoc(sync.ref('vault')); } catch { } } },
  async changePass(oldPass, newPass) {
    await vault.unlock(oldPass); const items = vault.items(); const raw = vaultRaw();
    const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await derive(newPass, salt);
    const out = { salt: U.b64(salt), check: await aesEnc(key, 'nice-ok'), items: [], u: Date.now() };
    for (const it of items) { const b = Object.assign({}, it); delete b.id; delete b.u; out.items.push({ id: it.id, u: Date.now(), enc: await aesEnc(key, b) }); }
    for (const it of raw.items) if (it.del) out.items.push(it);
    LS.set(VK, out); vkey = key; await vault.decryptAll(); vemit(); bcKey(key); vault.pushSoon();
  },
  exportCSV() { const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"'; return 'name,url,username,password,note\n' + vcache.filter(x => x.kind !== 'apikey').map(x => [x.site || U.host(x.url), x.url, x.user, x.pass, x.note].map(q).join(',')).join('\n'); },
  async importCSV(text) {
    const rows = parseCSV(text); if (rows.length < 2) return 0; const head = rows[0].map(s => s.toLowerCase()); const ix = (n) => head.indexOf(n);
    let n = 0;
    for (const r of rows.slice(1)) { const url = r[ix('url')], user = r[ix('username')], pass = r[ix('password')]; if (!url && !pass) continue; await vault.add({ site: r[ix('name')] || U.host(url), url, user, pass, note: r[ix('note')] || '' }); n++; }
    return n;
  },
  async syncStart() {
    if (!fb || !uidNow) return;
    const s = await fb.F.getDoc(sync.ref('vault')); const local = vaultRaw();
    if (s.exists()) {
      const r = JSON.parse(s.data().json);
      if (!local || (local.items.length === 0 && local.salt !== r.salt)) { LS.set(VK, r); vemit(); }
      else if (local.salt === r.salt) { const m = mergeList(local.items, r.items); const merged = Object.assign({}, local, { items: m, u: Date.now() }); LS.set(VK, merged); if (vkey) await vault.decryptAll(); vemit(); }
      else { vault.conflict = true; vemit(); return; }
    }
    vault.conflict = false; await vault.pushNow();
    unsubs.push(fb.F.onSnapshot(sync.ref('vault'), async (snap) => {
      if (!snap.exists() || snap.data().by === devices.id) return; const r = JSON.parse(snap.data().json); const l = vaultRaw();
      if (l && l.salt === r.salt) { LS.set(VK, Object.assign({}, l, { items: mergeList(l.items, r.items) })); if (vkey) await vault.decryptAll(); vemit(); }
    }));
  },
  syncStop() { }, conflict: false,
  async pushNow() { const raw = vaultRaw(); if (!raw || !uidNow || !fb || vault.conflict || !store.setting('syncOn')) return; try { await fb.F.setDoc(sync.ref('vault'), { json: JSON.stringify(raw), u: Date.now(), by: devices.id }); } catch (e) { setSync('error', account.friendly(e)); } },
  pushSoon: U.debounce(() => vault.pushNow(), 1200),
  gen(len = 16, opts = {}) {
    const o = Object.assign({ lower: true, upper: true, digit: true, sym: true }, opts);
    let set = ''; if (o.lower) set += 'abcdefghijkmnopqrstuvwxyz'; if (o.upper) set += 'ABCDEFGHJKLMNPQRSTUVWXYZ'; if (o.digit) set += '23456789'; if (o.sym) set += '!@#$%^&*-_=+?';
    if (!set) set = 'abcdefghijkmnopqrstuvwxyz'; const a = new Uint32Array(len); crypto.getRandomValues(a); return [...a].map(n => set[n % set.length]).join('');
  },
  strength(p) {
    if (!p) return { score: 0, label: '-' }; let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (p.length >= 16) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    if (/^(.)\1+$/.test(p) || /^(password|123456|qwerty|abc123|iloveyou|admin)/i.test(p)) s = 0;
    const score = Math.min(4, Math.round(s * 4 / 6)); return { score, label: ['とても弱い', '弱い', 'ふつう', '強い', 'とても強い'][score] };
  }
};
function bcKey(key) { try { bc && bc.postMessage({ t: 'vkey', key }); } catch { } }
bc && bc.addEventListener('message', async (e) => {
  const m = e.data || {};
  if (m.t === 'vkey' && !vkey && vaultRaw()) { vkey = m.key; await vault.decryptAll(); vault.touch(); vemit(); }
  if (m.t === 'vlock' && vkey) { vkey = null; vcache = []; vemit(); }
  if (m.t === 'vdata') { LS.get(VK); if (vkey) { await vault.decryptAll(); } vemit(); }
  if (m.t === 'vneed' && vkey) bcKey(vkey);
});
bc && bc.postMessage({ t: 'vneed' });
['click', 'keydown'].forEach(ev => window.addEventListener(ev, () => vault.touch(), { passive: true }));
function parseCSV(t) { const rows = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); c = ''; if (r.length > 1 || r[0] !== '') rows.push(r); r = []; } else c += ch; } if (c || r.length) { r.push(c); rows.push(r); } return rows; }

/* ---------- devices & inbox ---------- */
let devId = LS.get('nb.devid', null); if (!devId) { devId = U.uid(); LS.set('nb.devid', devId); }
const inboxListeners = new Set(); let inboxItems = [], devList = [];
export const devices = {
  id: devId,
  get name() { return store.setting('deviceName') || U.deviceDefaultName(); },
  list: () => devList, inbox: () => inboxItems,
  onInbox(f) { inboxListeners.add(f); f(inboxItems); return () => inboxListeners.delete(f); },
  async start() {
    if (!fb || !uidNow) return;
    const dref = fb.F.doc(fb.db, 'users', uidNow, 'nb', 'devices', 'list', devId);
    const reg = () => fb.F.setDoc(dref, { name: devices.name, kind: IS_DESKTOP ? 'desktop' : 'web', seen: Date.now(), ua: navigator.userAgent.slice(0, 120) }).catch(() => { });
    reg(); devices._hb = setInterval(reg, 120000);
    unsubs.push(fb.F.onSnapshot(fb.F.collection(fb.db, 'users', uidNow, 'nb', 'devices', 'list'), (s) => { devList = s.docs.map(d => Object.assign({ id: d.id }, d.data())); inboxListeners.forEach(f => f(inboxItems)); }, () => { }));
    const q = fb.F.query(fb.F.collection(fb.db, 'users', uidNow, 'nb', 'inbox', 'items'), fb.F.orderBy('ts', 'desc'), fb.F.limit(40));
    let first = true;
    unsubs.push(fb.F.onSnapshot(q, (s) => {
      inboxItems = s.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(x => (x.to === '*' && x.from !== devId) || x.to === devId);
      if (!first) s.docChanges().forEach(c => { if (c.type === 'added') { const x = Object.assign({ id: c.doc.id }, c.doc.data()); if (((x.to === '*' && x.from !== devId) || x.to === devId) && !x.read && Date.now() - x.ts < 60000) incomingListeners.forEach(f => f(x)); } });
      first = false; inboxListeners.forEach(f => f(inboxItems));
    }, () => { }));
  },
  stop() { clearInterval(devices._hb); devList = []; inboxItems = []; inboxListeners.forEach(f => f([])); },
  async send(to, url, title) { if (!fb || !uidNow) throw new Error('ログインしてください'); await fb.F.addDoc(fb.F.collection(fb.db, 'users', uidNow, 'nb', 'inbox', 'items'), { to, from: devId, fromName: devices.name, url, title: title || url, ts: Date.now(), read: false }); },
  async markRead(id) { try { await fb.F.updateDoc(fb.F.doc(fb.db, 'users', uidNow, 'nb', 'inbox', 'items', id), { read: true }); } catch { } },
  async remove(id) { try { await fb.F.deleteDoc(fb.F.doc(fb.db, 'users', uidNow, 'nb', 'inbox', 'items', id)); } catch { } },
  async removeDevice(id) { try { await fb.F.deleteDoc(fb.F.doc(fb.db, 'users', uidNow, 'nb', 'devices', 'list', id)); } catch { } },
  async rename() { if (fb && uidNow) await fb.F.setDoc(fb.F.doc(fb.db, 'users', uidNow, 'nb', 'devices', 'list', devId), { name: devices.name }, { merge: true }).catch(() => { }); }
};
const incomingListeners = new Set();
export const onIncoming = (f) => { incomingListeners.add(f); return () => incomingListeners.delete(f); };
export const LSX = LS;
