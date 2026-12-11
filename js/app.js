import { icon } from './icons.js';
import { store, account, sync, devices, onIncoming, vault, U, IS_DESKTOP, VERSION } from './core.js';
import { h, $, toast, favImg } from './ui.js';
import { makeOmni } from './omni.js';
import { pageHome } from './home.js';
import { pageImage, pageAI, pageWiki, pageWeather, pageTranslate } from './search.js';
import { pageWeb, pageMap, pageVideo, pageNews, pageGoogle } from './nice.js';
import { pageTools } from './tools.js';
import { pageBookmarks, pageHistory, pagePasswords, pageInbox, pageAccount, pageSettings, pageDownloads } from './manage.js';
import { pageAbout } from './about.js';
import { pageInstall } from './install.js';

const ROUTES = {
  '/desktop-login': ['PCアプリのログイン', pageDesktopLogin],
  '/': ['ホーム', pageHome], '/web': ['ナイス検索', pageWeb], '/image': ['画像', pageImage], '/ai': ['AI', pageAI], '/map': ['マップ', pageMap], '/video': ['動画', pageVideo], '/wiki': ['Wikipedia', pageWiki], '/news': ['ニュース', pageNews], '/weather': ['天気', pageWeather], '/translate': ['翻訳', pageTranslate], '/tools': ['ツール', pageTools],
  '/bookmarks': ['ブックマーク', pageBookmarks], '/history': ['履歴', pageHistory], '/passwords': ['パスワード', pagePasswords], '/inbox': ['端末へ送る', pageInbox], '/downloads': ['ダウンロード', pageDownloads], '/account': ['アカウント', pageAccount], '/settings': ['設定', pageSettings], '/google': ['Google検索', pageGoogle], '/install': ['アプリをインストール', pageInstall], '/about': ['このアプリ', pageAbout]
};
function pageDesktopLogin(view) {
  const q = new URLSearchParams((location.hash.split('?')[1]) || ''); const port = q.get('port'), state = q.get('state');
  const msg = h('p', { class: 'muted' }, 'PCアプリのログインを、Googleアカウントで行います。');
  const btn = h('button', { class: 'btn primary', onclick: async () => {
    try { msg.textContent = 'Googleのログイン画面を開いています…'; const t = await account.googleToken();
      await fetch('http://127.0.0.1:' + parseInt(port, 10) + '/__auth', { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ state, idToken: t.idToken, accessToken: t.accessToken }) });
      msg.textContent = 'ログインできました。PCアプリに戻ってください。このページは閉じて大丈夫です。'; btn.hidden = true;
    } catch (e) { msg.textContent = account.friendly(e); } } }, 'Googleでログイン');
  if (!port || !state) { msg.textContent = 'PCアプリの「Googleでログイン」ボタンから開いてください。'; btn.hidden = true; }
  view.append(h('section', { class: 'card' }, h('h2', 'PCアプリのログイン'), msg, btn));
}
const NAVIC = { '/': 'home', '/web': 'search', '/google': 'globe', '/image': 'image', '/ai': 'sparkle', '/map': 'map', '/video': 'video', '/wiki': 'book', '/news': 'news', '/weather': 'cloud-sun', '/translate': 'translate', '/tools': 'wrench', '/bookmarks': 'star', '/history': 'history', '/passwords': 'key', '/inbox': 'inbox', '/downloads': 'download', '/install': 'monitor', '/settings': 'settings' };
const NAV1 = ['/', '/web', '/google', '/image', '/ai', '/map', '/video', '/wiki', '/news', '/weather', '/translate', '/tools'];
const NAV2 = ['/bookmarks', '/history', '/passwords', '/inbox', ...(IS_DESKTOP ? ['/downloads'] : ['/install']), '/settings'];
const GRADS = { grad1: 'linear-gradient(135deg,#0f2027,#203a43 45%,#2c5364)', grad2: 'linear-gradient(135deg,#41295a,#c0392b 60%,#f39c12)', grad3: 'linear-gradient(160deg,#000428,#004e92)' };

function applyTheme() {
  const S = store.allSettings(); const r = document.documentElement;
  const light = S.theme === 'light' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  r.classList.toggle('light', light); r.style.setProperty('--ac', S.accent); r.style.setProperty('--acx', `color-mix(in srgb, ${S.accent} 16%, var(--bg))`); r.style.setProperty('--fs', S.fontSize + 'px');
  const wp = S.wallpaperKind === 'url' && S.wallpaper ? `url("${S.wallpaper.replace(/"/g, '%22')}")` : GRADS[S.wallpaperKind] || '';
  document.body.style.backgroundImage = wp; document.body.classList.toggle('wp', !!wp);
  document.body.classList.toggle('desktop', IS_DESKTOP);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#f4f4f1' : '#121214');
}
const app = $('#app');
const view = h('main', { id: 'view' });
const nav = h('nav', { class: 'main' });
const bmBar = h('div', { class: 'bmbar', style: { maxWidth: '1200px', margin: 'auto', padding: '0 1rem' } });
const omni = makeOmni({ id: 'omni' });
const chipAcc = h('a', { class: 'chip', href: '#/account' }, 'ログイン'); const chipSync = h('span', { class: 'chip', style: { display: 'none' } });
const header = h('header', { class: 'top' }, h('div', { class: 'bar' }, h('a', { class: 'brand', href: '#/', style: { textDecoration: 'none' } }, 'nice ', h('b', 'browser'), h('small', { style: { color: 'var(--tx2)', fontWeight: 400, marginLeft: '.4em', fontSize: '.6em' } }, 'v' + VERSION)), omni.el, chipSync, chipAcc), nav, bmBar);
app.append(header, view);

function drawNav(path) {
  const a = (p) => h('a', { href: '#' + p, class: p === path ? 'on' : '' }, icon(NAVIC[p] || 'square'), ROUTES[p][0], p === '/inbox' ? badge() : null);
  nav.replaceChildren(...NAV1.map(a), h('span', { class: 'sp' }), ...NAV2.map(a), h('a', { href: '#/about', class: path === '/about' ? 'on' : '' }, icon('info')));
}
function badge() { const n = devices.inbox().filter(x => !x.read).length; return n ? h('span', { class: 'badge' }, n) : null; }
function drawBM() {
  const l = store.live('bookmarks').filter(b => !b.folder).sort((a, b) => b.u - a.u).slice(0, 14);
  bmBar.style.display = store.setting('showBookmarkBar') && l.length ? '' : 'none';
  bmBar.replaceChildren(...l.map(b => h('a', { class: 'chip', href: b.url, title: b.url }, favImg(b.url), b.title.slice(0, 18))));
}
let cleanup = null;
function render() {
  const raw = location.hash.slice(1) || '/'; const [path, qs] = raw.split('?'); const q = new URLSearchParams(qs || '').get('q') || '';
  const r = ROUTES[path] || ROUTES['/']; const p = ROUTES[path] ? path : '/';
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  view.replaceChildren(); view._cleanup = null; drawNav(p);
  document.title = (p === '/' ? '' : r[0] + ' - ') + 'nice browser';
  document.body.dataset.route = p; const hd = $('header .omni'); if (hd) hd.style.visibility = p === '/' ? 'hidden' : '';
  try { r[1](view, q); } catch (e) { console.error(e); view.append(h('div', { class: 'card err' }, 'ページの表示でエラー: ' + e.message)); }
  cleanup = view._cleanup; window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
applyTheme(); drawBM(); render();
store.on((w) => { if (w === 'settings' || w === 'sync' || w === 'remote-tab' || w === 'all') { applyTheme(); } if (['bookmarks', 'settings', 'sync', 'remote-tab', 'all'].includes(w)) drawBM(); if (w === 'settings') { const eng = $('.omni select'); if (eng) eng.value = store.setting('engine'); } });
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
account.onUser((u) => { chipAcc.textContent = u ? '👤 ' + (u.displayName || u.email.split('@')[0]) : 'ログイン'; chipAcc.className = 'chip' + (u ? ' ok' : ''); chipSync.style.display = u ? '' : 'none'; });
sync.onState((s) => { chipSync.textContent = { ok: '同期済み', syncing: '同期中…', off: '同期オフ', error: '同期エラー' }[s.status] || ''; chipSync.className = 'chip' + (s.status === 'ok' ? ' ok' : s.status === 'error' ? ' err' : ''); chipSync.title = s.msg || ''; });
devices.onInbox(() => drawNav(document.body.dataset.route || '/'));
if (!IS_DESKTOP) onIncoming((x) => { toast('📨 ' + (x.fromName || '他の端末') + ' から: ' + x.title, 8000, { label: '開く', fn: () => { devices.markRead(x.id); location.href = x.url; } }); try { if (window.Notification && Notification.permission === 'granted') new Notification('nice browser', { body: (x.fromName || '') + ': ' + x.title }); } catch { } });
account.init();
// 初回のみ通知許可の準備(ユーザー操作時)
window.addEventListener('click', () => { if (window.Notification && Notification.permission === 'default' && account.user && !IS_DESKTOP) { try { Notification.requestPermission(); } catch { } } }, { once: true });
document.addEventListener('keydown', (e) => { const t = e.target; if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) { e.preventDefault(); ($('#omni-big') || $('#omni'))?.focus(); } });
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !IS_DESKTOP) navigator.serviceWorker.register('sw.js').catch(() => { });

/* PC版: 同期された設定(d_で始まるもの)を、このPCの設定へ反映 */
if (IS_DESKTOP && window.niceDesktop) {
  const applyDesk = async () => { try { const c = await window.niceDesktop.getConfig(); const st = store.allSettings(); const p = {}; for (const k of ['adblock', 'restoreTabs', 'forceDark', 'uaMobile', 'askDownload']) { const v = st['d_' + k]; if (v !== undefined && v !== c[k]) p[k] = v; } if (Object.keys(p).length) await window.niceDesktop.setConfig(p); } catch { } };
  store.on(() => { clearTimeout(applyDesk._t); applyDesk._t = setTimeout(applyDesk, 1500); });
}
