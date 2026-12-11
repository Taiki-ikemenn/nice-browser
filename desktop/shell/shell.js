import '/js/icons.js';
import { store, account, devices, vault, sync, resolveInput, U, LSX, onIncoming, BANGS } from '/js/core.js';
import { gemini } from '/js/search.js';
import { h, $, toast, modal, promptBox, confirmBox, copy, favImg } from '/js/ui.js';

const NB = window.nbShell;
const ORIGIN = location.origin;
const PRIV = NB.priv;
const params = new URLSearchParams(location.search);
document.body.classList.toggle('priv', PRIV);
$('#privtag').hidden = !PRIV;

let cfg = await NB.cfg.get();
NB.cfg.onChange((c) => { cfg = c; for (const t of tabs) applyTabCfg(t); });
const sessionId = U.uid();
const home = () => cfg.home || ORIGIN + '/';

/* ---------- テーマ ---------- */
function applyTheme() {
  const S = store.allSettings(); const r = document.documentElement;
  const light = S.theme === 'light' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  r.classList.toggle('light', light); r.style.setProperty('--ac', S.accent); r.style.setProperty('--acx', `color-mix(in srgb, ${S.accent} 16%, var(--bg))`);
}
applyTheme(); store.on((w) => { if (['settings', 'sync', 'remote-tab', 'all'].includes(w)) applyTheme(); if (['bookmarks', 'sync', 'remote-tab', 'all', 'settings'].includes(w)) { drawBM(); updateStar(); } });
account.init();
account.onUser((u) => { $('#acct').textContent = u ? '👤' : '👤'; $('#acct').title = u ? (u.displayName || u.email) + ' でログイン中' : 'ログイン'; $('#acct').classList.toggle('on', !!u); });

/* ---------- タブ ---------- */
const tabs = []; let activeId = null; let seq = 0; const closed = Array.isArray(cfg.closedTabs) ? cfg.closedTabs.filter(x => x && x.url).slice(-30) : [];
const views = $('#views'); const tabsEl = $('#tabs');
const active = () => tabs.find(t => t.id === activeId);
const isHome = (u) => u && (u === ORIGIN || u.startsWith(ORIGIN + '/'));
const isTopHome = (u) => !u || u === home() || u === ORIGIN || u === ORIGIN + '/' || u === ORIGIN + '/#/' || u === ORIGIN + '/#';
const isErrPage = (u) => u && u.startsWith('data:text/html;charset=utf-8,%3C!--nberr--%3E');

function newTab(url, o = {}) {
  url = url || home();
  const t = { id: ++seq, url, title: '新しいタブ', icon: '', loading: false, canBack: false, canFwd: false, audible: false, muted: false, pinned: !!o.pinned, zoom: 0, ready: false, wv: null, errUrl: '' };
  const wv = document.createElement('webview');
  wv.setAttribute('src', url); wv.setAttribute('preload', NB.guestPreload); wv.setAttribute('allowpopups', '');
  wv.setAttribute('webpreferences', 'contextIsolation=yes');
  if (PRIV) wv.setAttribute('partition', 'nb-private-' + sessionId);
  wv.setAttribute('useragent', cfg.uaMobile ? MOBILE_UA : NB.chromeUA);
  t.wv = wv; wire(t, wv);
  const idx = o.after ? tabs.findIndex(x => x.id === o.after) + 1 : tabs.length;
  tabs.splice(idx, 0, t); views.append(wv);
  if (o.activate !== false) { activate(t.id); if (url === home()) setTimeout(() => { urlI.focus(); urlI.select(); }, 60); }
  renderTabs(); saveTabs();
  return t;
}
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
function applyTabCfg(t) { if (!t.ready) return; try { t.wv.setUserAgent(cfg.uaMobile ? MOBILE_UA : NB.chromeUA); } catch { } }
const DARK_CSS = 'html{filter:invert(1) hue-rotate(180deg)!important;background:#fff}img,video,canvas,picture,svg,iframe{filter:invert(1) hue-rotate(180deg)!important}';
function wire(t, wv) {
  const up = () => { try { t.canBack = wv.canGoBack(); t.canFwd = wv.canGoForward(); } catch { } if (t.id === activeId) updateToolbar(); renderTabs(); };
  wv.addEventListener('dom-ready', () => { t.ready = true; try { if (t.zoom) wv.setZoomLevel(t.zoom); if (cfg.forceDark && !isHome(wv.getURL())) wv.insertCSS(DARK_CSS); } catch { } applyAudio(t); up(); });
  wv.addEventListener('did-start-loading', () => { t.loading = true; up(); });
  wv.addEventListener('did-stop-loading', () => { t.loading = false; up(); });
  wv.addEventListener('page-title-updated', (e) => { t.title = e.title; if (!PRIV && !isHome(t.url) && /^https?:/.test(t.url)) store.setHistoryTitle(t.url, e.title); if (t.id === activeId) NB.win.title(e.title + ' - nice browser'); renderTabs(); });
  wv.addEventListener('page-favicon-updated', (e) => { t.icon = e.favicons[0] || ''; renderTabs(); });
  const nav = (url, main) => { if (!main || isErrPage(url)) return; t.url = url; t.errUrl = ''; if (t.id === activeId) { updateAddr(); updateStar(); updateKey(); } if (!PRIV && /^https?:/.test(url) && !isHome(url)) store.addHistory(url, t.title); up(); saveTabs(); };
  wv.addEventListener('did-navigate', (e) => { t.audible = false; nav(e.url, true); });
  wv.addEventListener('did-navigate-in-page', (e) => nav(e.url, e.isMainFrame));
  wv.addEventListener('did-fail-load', (e) => {
    if (!e.isMainFrame || e.errorCode === -3 || e.errorCode === 0) return;
    t.errUrl = e.validatedURL; t.title = '読み込めません';
    wv.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<!--nberr--><meta charset="utf-8"><style>body{font-family:system-ui,"Yu Gothic UI",sans-serif;background:#121214;color:#eee;display:grid;place-items:center;height:100vh;margin:0}div{max-width:560px;padding:2rem}h1{font-size:1.4rem}code{color:#ff9f2d;word-break:break-all}a,button{background:#ff9f2d;color:#1a1000;border:none;border-radius:10px;padding:.6rem 1.2rem;font-size:1rem;cursor:pointer;font-weight:700}p{color:#aaa}</style><div><h1>このページを開けません</h1><p><code>' + U.esc(e.validatedURL) + '</code></p><p>' + U.esc(e.errorDescription) + ' (' + e.errorCode + ')</p><button onclick="location.href=' + U.esc(JSON.stringify(e.validatedURL)) + '">もう一度試す</button></div>'));
  });
  wv.addEventListener('render-process-gone', () => { t.title = 'クラッシュしました'; renderTabs(); });
  wv.addEventListener('ipc-message', (e) => {
    if (e.channel === 'pw-submit') onPwSubmit(t, e.args[0]);
    if (e.channel === 'pw-need') onPwNeed(t, e.args[0]);
  });
  const au = () => { try { const a = wv.isCurrentlyAudible(); if (a !== t.audible) { t.audible = a; renderTabs(); } } catch { } };
  wv.addEventListener('media-started-playing', au); wv.addEventListener('media-paused', au);
  wv.addEventListener('update-target-url', (e) => { const s = $('#status'); s.textContent = e.url; s.hidden = !e.url; });
  wv.addEventListener('enter-html-full-screen', () => document.body.classList.add('fs')); wv.addEventListener('leave-html-full-screen', () => document.body.classList.remove('fs'));
  wv.addEventListener('found-in-page', (e) => { const r = e.result; $('#findc').textContent = r.matches ? r.activeMatchOrdinal + ' / ' + r.matches : '見つかりません'; });
  wv.addEventListener('focus', () => closePop());
}
setInterval(() => { for (const t of tabs) { try { if (t.ready) { const a = t.wv.isCurrentlyAudible(); if (a !== t.audible) { t.audible = a; renderTabs(); } } } catch { } } }, 1500);

function activate(id) {
  setTimeout(() => { if (!aiPanel.hidden) aiDraw(); }, 0);
  activeId = id; for (const t of tabs) t.wv.classList.toggle('on', t.id === id);
  const t = active(); if (!t) return; updateToolbar(); updateAddr(); updateStar(); updateKey(); renderTabs(); NB.win.title((t.title || 'nice browser') + ' - nice browser');
  setTimeout(() => { if (!(t.url === home())) try { t.wv.focus(); } catch { } }, 30); closeFind(); saveTabs(); updateBlk();
}
function closeTab(id, force) {
  const i = tabs.findIndex(t => t.id === id); if (i < 0) return; const t = tabs[i];
  if (!PRIV && t.url && !isErrPage(t.url) && !isTopHome(t.url)) { closed.push({ url: t.errUrl || t.url, title: t.title || '', pinned: t.pinned }); while (closed.length > 30) closed.shift(); saveClosed(); }
  t.wv.remove(); tabs.splice(i, 1); closeBannerFor(id, true);
  if (!tabs.length) { if (PRIV) { NB.win.close(); return; } newTab(); return; }
  if (activeId === id) activate((tabs[i] || tabs[i - 1]).id); renderTabs(); saveTabs();
}
const saveClosed = () => { if (!PRIV) try { NB.cfg.set({ closedTabs: closed.slice(-30) }); } catch { } };
function restoreClosed() { const c = closed.pop(); if (c) { newTab(c.url, { pinned: c.pinned }); saveClosed(); } else toast('復元できるタブがありません'); }
function closedMenu(el) {
  if (!closed.length) return toast('最近閉じたタブはありません');
  const items = closed.slice(-15).reverse().map((c) => ({ icon: '↩', label: (c.title || U.host(c.url) || c.url).slice(0, 48), r: U.host(c.url), fn: () => { const i = closed.lastIndexOf(c); if (i >= 0) closed.splice(i, 1); saveClosed(); newTab(c.url, { pinned: c.pinned }); } }));
  popup([{ head: '最近閉じたタブ(アプリを閉じても残ります)' }, ...items, { sep: 1 }, { label: '履歴を消す', fn: () => { closed.length = 0; saveClosed(); } }], { el: el || $('#menu') });
}
const saveTabs = U.debounce(() => { if (PRIV) return; NB.cfg.saveTabs(tabs.map(t => ({ url: t.errUrl || t.url, pinned: t.pinned, active: t.id === activeId })).filter(t => t.url && !isErrPage(t.url) && !isTopHome(t.url))); }, 250);
addEventListener('beforeunload', () => { if (!PRIV) try { NB.cfg.saveTabs(tabs.map(t => ({ url: t.errUrl || t.url, pinned: t.pinned, active: t.id === activeId })).filter(t => t.url && !isErrPage(t.url) && !isTopHome(t.url))); } catch { } });

function renderTabs() {
  tabsEl.replaceChildren(...tabs.map(t => {
    const el = h('div', { class: 'tab' + (t.id === activeId ? ' on' : '') + (t.pinned ? ' pin' : ''), draggable: 'true', title: t.title + '\n' + (t.errUrl || t.url),
      onmousedown: (e) => { if (e.button === 1) { e.preventDefault(); closeTab(t.id); } else if (e.button === 0 && !e.target.closest('.x')) activate(t.id); },
      oncontextmenu: (e) => { e.preventDefault(); tabMenu(t, e.clientX, e.clientY); },
      ondblclick: () => { }, ondragstart: (e) => { e.dataTransfer.setData('text/x-tab', String(t.id)); el.classList.add('drag'); }, ondragend: () => el.classList.remove('drag'),
      ondragover: (e) => { e.preventDefault(); el.classList.add('over'); }, ondragleave: () => el.classList.remove('over'),
      ondrop: (e) => { e.preventDefault(); const from = +e.dataTransfer.getData('text/x-tab'); const a = tabs.findIndex(x => x.id === from), b = tabs.findIndex(x => x.id === t.id); if (a < 0 || a === b) return; const [m] = tabs.splice(a, 1); tabs.splice(b, 0, m); renderTabs(); saveTabs(); } },
      t.loading ? h('div', { class: 'spin' }) : (t.icon ? h('img', { class: 'ic', src: t.icon, onerror: (e) => e.target.style.visibility = 'hidden' }) : h('span', { class: 'ic', style: { textAlign: 'center' } }, isHome(t.url) ? '★' : '◻')),
      h('span', { class: 'tt' }, t.title || t.url), (t.audible || t.muted) && h('span', { class: 'au', onmousedown: (e) => { e.stopPropagation(); toggleMute(t); } }, t.muted ? '🔇' : '🔊'),
      h('button', { class: 'x', onmousedown: (e) => { e.stopPropagation(); closeTab(t.id); } }, '×'));
    return el;
  }));
}


/* ---------- AIアシスタント(いま見ているページを読んで答える) ---------- */
const AI_PAGE_JS = `(()=>{const b=document.body;const full=b?b.innerText:'';const m=document.querySelector('meta[name=description]');return JSON.stringify({title:document.title,url:location.href,sel:String(getSelection()||'').slice(0,4000),desc:m?m.content:'',text:full.replace(/\\n{3,}/g,'\\n\\n').slice(0,14000),len:full.length})})()`;
const aiPanel = h('div', { id: 'aipanel', hidden: true });
document.body.append(aiPanel);
let aiShare = LSX.get('nb.aiShare', true); let aiBusy = false;
const aiMd = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/```([\s\S]*?)```/g, '<pre>$1</pre>').replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^[ \t]*[-*] (.+)$/gm, '<li>$1</li>').replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, '<ul>$1</ul>').replace(/\n/g, '<br>').replace(/<br>(<\/?(ul|li|pre))/g, '$1').replace(/(<\/(ul|li|pre)>)<br>/g, '$1');
function aiOpen(v) {
  const on = v === undefined ? aiPanel.hidden : v; aiPanel.hidden = !on; document.body.classList.toggle('ai', on);
  if (on) { document.documentElement.style.setProperty('--ct', $('#chrome').offsetHeight + 'px'); aiDraw(); }
}
function aiDraw() {
  const t = active(); if (!t) return; t.ai = t.ai || [];
  const log = h('div', { class: 'aiLog' }); const draw = () => { log.replaceChildren(...(t.ai.length ? t.ai.map(m => h('div', { class: 'aiMsg ' + (m.r === 'u' ? 'u' : 'a') }, m.r === 'u' ? h('span', m.t) : h('span', { html: aiMd(m.t) }))) : [h('p', { class: 'muted small', style: { padding: '.4rem' } }, 'いま開いているページの内容を読んで、質問に答えます。下のボタンか、自由な質問を入力してください。')])); log.scrollTop = log.scrollHeight; };
  const inp = h('textarea', { rows: 2, placeholder: 'このページについて質問(Enterで送信 / Shift+Enterで改行)' });
  const send = async (text) => {
    text = (text || inp.value).trim(); if (!text || aiBusy) return; inp.value = ''; aiBusy = true;
    t.ai.push({ r: 'u', t: text }); const wait = { r: 'a', t: '考え中…' }; t.ai.push(wait); draw();
    try {
      let ctx = ''; let pg = null;
      if (aiShare && /^https?:/.test(t.url)) { try { pg = JSON.parse(await t.wv.executeJavaScript(AI_PAGE_JS)); } catch { } }
      if (pg) ctx = '\n\n【いま見ているページ】\nタイトル: ' + pg.title + '\nURL: ' + pg.url + (pg.desc ? '\n説明: ' + pg.desc : '') + (pg.sel ? '\n\n【ユーザーが選択している文章】\n' + pg.sel : '') + '\n\n【ページの本文' + (pg.len > 14000 ? '(先頭14000文字まで)' : '') + '】\n' + pg.text;
      const sys = 'あなたはブラウザに組み込まれたAIアシスタントです。日本語で、分かりやすく簡潔に答えてください。ページの情報が与えられたときは、それを根拠に答え、ページに書かれていないことは推測だと明示してください。' + (aiShare ? '' : '(ユーザーはページの内容を共有していません。ページについて聞かれたら、共有をオンにするよう伝えてください。)') + ctx;
      const hist = t.ai.slice(0, -2).slice(-10);
      wait.t = await gemini(text, { sys, history: hist });
    } catch (e) { wait.t = 'エラー: ' + (e.message || e); }
    aiBusy = false; if (active() === t) draw();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  const chip = (l, q) => h('button', { class: 'btn sm', onclick: () => send(q) }, l);
  const share = h('input', { type: 'checkbox', checked: aiShare, onchange: () => { aiShare = share.checked; LSX.set('nb.aiShare', aiShare); } });
  aiPanel.replaceChildren(
    h('div', { class: 'aiHead' }, h('b', '✨ AIアシスタント'), h('span', { style: { flex: 1 } }), h('button', { class: 'tb sm', title: '会話を消す', onclick: () => { t.ai = []; draw(); } }, '↺'), h('button', { class: 'tb sm', title: '閉じる', onclick: () => aiOpen(false) }, '✕')),
    h('label', { class: 'aiShare' }, share, h('span', 'ページの内容をAIに共有する'), h('span', { class: 'muted small' }, ' (本文を外部のAIに送ります)')),
    h('div', { class: 'aiChips' }, chip('要約', 'このページを日本語で要約して。要点を箇条書きで。'), chip('要点を3つ', 'このページの大事なポイントを3つ教えて。'), chip('やさしく説明', 'このページの内容を、中学生にも分かるように説明して。'), chip('翻訳', 'このページの主要な内容を日本語に翻訳して。'), chip('選択部分を説明', '私が選択している文章を、分かりやすく説明して。')),
    log, h('div', { class: 'aiIn' }, inp, h('button', { class: 'btn primary', onclick: () => send() }, '送信')));
  draw(); setTimeout(() => inp.focus(), 50);
}

/* ---------- タブごとの音量・出力先 ---------- */
const AUDIO_JS = `(()=>{if(!window.__nbA){const A=window.__nbA={vol:1,sinkId:'',sinkLabel:'',store:new WeakMap(),ctxs:new Set()};
const P=HTMLMediaElement.prototype,D=Object.getOwnPropertyDescriptor(P,'volume');
Object.defineProperty(P,'volume',{configurable:true,get(){return A.store.has(this)?A.store.get(this):D.get.call(this)},set(v){A.store.set(this,v);D.set.call(this,Math.max(0,Math.min(1,v*A.vol)))}});
const AC=window.AudioContext||window.webkitAudioContext;
if(AC){const oc=AudioNode.prototype.connect;AudioNode.prototype.connect=function(t,...r){if(t instanceof AudioDestinationNode&&t.context.__nbG)t=t.context.__nbG;return oc.call(this,t,...r)};
const N=function(...a){const c=new AC(...a);try{const g=c.createGain();g.gain.value=A.vol;oc.call(g,c.destination);c.__nbG=g;A.ctxs.add(c);A.sinkCtx(c)}catch{}return c};N.prototype=AC.prototype;window.AudioContext=N;window.webkitAudioContext=N}
A.pick=async()=>{if(!A.sinkId&&!A.sinkLabel)return'';try{const l=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput');const m=l.find(d=>A.sinkLabel&&d.label===A.sinkLabel)||l.find(d=>d.deviceId===A.sinkId);return m?m.deviceId:''}catch{return''}};
A.sinkOne=async(e)=>{try{const id=await A.pick();if(e.setSinkId)await e.setSinkId(id)}catch{}};
A.sinkCtx=(c)=>A.sinkOne(c);
const pl=P.play;P.play=function(){A.sinkOne(this);return pl.apply(this,arguments)};
A.prev=1;
A.set=(vol,id,label)=>{const pv=A.prev||1;A.vol=vol;A.sinkId=id||'';A.sinkLabel=label||'';document.querySelectorAll('audio,video').forEach(e=>{if(!A.store.has(e))A.store.set(e,A.prev>0?Math.min(1,D.get.call(e)/pv):1);D.set.call(e,Math.max(0,Math.min(1,A.store.get(e)*vol)));A.sinkOne(e)});A.ctxs.forEach(c=>{try{c.__nbG.gain.value=vol;A.sinkCtx(c)}catch{}});A.prev=vol};
A.list=async()=>{try{return(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audiooutput').map(d=>({id:d.deviceId,label:d.label}))}catch{return[]}};}
return 1})()`;
function applyAudio(t) { try { if (!t || !t.wv || !t.ready || !/^https?:/.test(t.wv.getURL())) return; if ((t.vol === undefined || t.vol === 1) && !t.sinkId && !t.sinkLabel) return; t.wv.executeJavaScript(AUDIO_JS + ';__nbA.set(' + (t.vol === undefined ? 1 : t.vol) + ',' + JSON.stringify(t.sinkId || '') + ',' + JSON.stringify(t.sinkLabel || '') + ')').catch(() => { }); } catch { } }
async function audioDialog(t) {
  t = t || active(); if (!t || !t.wv || !/^https?:/.test(t.url)) return toast('このページでは音量を変えられません');
  let devs = []; try { await t.wv.executeJavaScript(AUDIO_JS); devs = await t.wv.executeJavaScript('__nbA.list()'); } catch { }
  const vol = Math.round((t.vol === undefined ? 1 : t.vol) * 100);
  const num = h('b', vol + '%'); const rng = h('input', { type: 'range', min: 0, max: 100, step: 1, value: vol, style: { width: '100%' } });
  rng.addEventListener('input', () => { t.vol = rng.value / 100; num.textContent = rng.value + '%'; applyAudio2(t); });
  const applyAudio2 = (x) => { try { x.wv.executeJavaScript(AUDIO_JS + ';__nbA.set(' + (x.vol === undefined ? 1 : x.vol) + ',' + JSON.stringify(x.sinkId || '') + ',' + JSON.stringify(x.sinkLabel || '') + ')').catch(() => { }); } catch { } };
  const list = h('div', { class: 'list' });
  const rows = [{ id: '', label: '既定のデバイス' }, ...devs.filter(d => d.id !== 'default' && d.id !== 'communications').map((d, i) => ({ id: d.id, label: d.label || ('出力デバイス ' + (i + 1)) }))];
  const draw = () => list.replaceChildren(...rows.map(d => h('label', { class: 'row', style: { gap: '.6rem', padding: '.35rem 0', cursor: 'pointer' } }, h('input', { type: 'radio', name: 'nbsink', checked: (t.sinkId || '') === d.id, onchange: () => { t.sinkId = d.id; t.sinkLabel = d.id ? d.label : ''; applyAudio2(t); draw(); } }), h('span', d.label))));
  draw();
  const mute = h('button', { class: 'btn sm', onclick: () => { toggleMute(t); mute.textContent = t.muted ? 'ミュート解除' : 'ミュート'; } }, t.muted ? 'ミュート解除' : 'ミュート');
  await modal('このタブの音量と出力先', h('div', {}, h('p', { class: 'muted small' }, (t.title || U.host(t.url)) + ' の音だけを変えます。他のタブには影響しません。'), h('div', { class: 'row sp' }, h('span', '音量'), num), rng, h('div', { class: 'row' }, mute), h('p', { style: { marginTop: '.8rem' } }, h('b', '音の出力先')), list, h('p', { class: 'muted small' }, 'ページを開き直しても、このタブでは設定が保たれます。')), [{ label: '閉じる', cls: 'primary' }]);
}
function toggleMute(t) { t = t || active(); if (!t) return; t.muted = !t.muted; try { t.wv.setAudioMuted(t.muted); } catch { } renderTabs(); }
function tabMenu(t, x, y) {
  popup([{ label: '新しいタブ', fn: () => newTab(null, { after: t.id }) }, { label: '再読み込み', fn: () => { try { t.wv.reload(); } catch { } } }, { label: 'タブを複製', fn: () => newTab(t.url, { after: t.id }) }, { label: t.pinned ? 'ピン留めを解除' : 'タブをピン留め', fn: () => { t.pinned = !t.pinned; if (t.pinned) { const i = tabs.indexOf(t); tabs.splice(i, 1); tabs.splice(tabs.filter(z => z.pinned).length, 0, t); } renderTabs(); saveTabs(); } },
  { label: t.muted ? 'タブのミュートを解除' : 'タブをミュート', fn: () => toggleMute(t) }, { label: '音量・出力先…', fn: () => audioDialog(t) }, { sep: 1 }, { label: 'このタブを他の端末へ送る', fn: () => sendTab(t) }, { label: 'ブックマークに追加', fn: () => toggleStar(t) }, { sep: 1 }, { label: 'ほかのタブを閉じる', fn: () => tabs.filter(z => z !== t && !z.pinned).forEach(z => closeTab(z.id)) }, { label: '右側のタブを閉じる', fn: () => tabs.slice(tabs.indexOf(t) + 1).forEach(z => closeTab(z.id)) }, { label: '閉じる', fn: () => closeTab(t.id) }], { x, y });
}

/* ---------- ツールバー・アドレス ---------- */
const urlI = $('#url');
function display(u) {
  if (!u) return ''; if (u.startsWith(ORIGIN)) { const m = u.match(/#\/([\w-]*)/); return m && m[1] ? 'nice://' + m[1] + (u.includes('?q=') ? '?q=' + decodeURIComponent(u.split('?q=')[1] || '') : '') : 'nice://home'; } return u;
}
function updateAddr() { const t = active(); if (!t) return; if (!urlI.dataset.dirty) urlI.value = display(t.errUrl || t.url); const u = t.errUrl || t.url; const s = $('#sec'); s.textContent = isHome(u) ? '★' : u.startsWith('https:') ? '🔒' : u.startsWith('http:') ? '⚠ 保護されていません' : ''; s.className = u.startsWith('http:') && !isHome(u) ? 'bad' : ''; s.title = u.startsWith('https:') ? '安全な接続' : ''; }
function updateToolbar() { const t = active(); if (!t) return; $('#back').disabled = !t.canBack; $('#fwd').disabled = !t.canFwd; $('#reload').textContent = t.loading ? '✕' : '⟳'; $('#reload').title = t.loading ? '読み込みを停止' : '再読み込み (Ctrl+R)'; }
function updateStar() { const t = active(); if (!t) return; const b = isBookmarked(t.url); $('#star').textContent = b ? '★' : '☆'; $('#star').classList.toggle('on', b); }
function updateBlk() { const t = active(); if (!t || !t.ready || !cfg.adblock) { $('#blk').hidden = true; return; } NB.blocked(t.wv.getWebContentsId()).then(n => { $('#blk').hidden = !n; $('#blk').textContent = '🛡 ' + n; }).catch(() => { }); }
NB.on.blocked((id, n) => { const t = active(); if (t && t.ready) { try { if (t.wv.getWebContentsId() === id) { $('#blk').hidden = false; $('#blk').textContent = '🛡 ' + n; } } catch { } } });
function nav(text) {
  text = (text || '').trim(); if (!text) return; const t = active(); let url;
  if (/^nice:\/\//i.test(text)) { const m = text.slice(7); url = ORIGIN + '/' + (m && m !== 'home' ? '#/' + m : ''); }
  else {
    const eng = store.setting('engine'); const r = resolveInput(text, eng === 'nice' ? 'google' : eng);
    if (r.kind === 'page') url = ORIGIN + '/#' + r.route + '?q=' + encodeURIComponent(r.q);
    else if (r.kind === 'url') url = r.url;
    else { store.addSearch(r.q); url = eng === 'nice' ? ORIGIN + '/#/web?q=' + encodeURIComponent(r.q) : r.url; }
  }
  if (!t) return newTab(url); load(t, url);
}
function load(t, url) { t.url = url; t.errUrl = ''; try { t.wv.loadURL(url); } catch { t.wv.setAttribute('src', url); } updateAddr(); setTimeout(() => { try { t.wv.focus(); } catch { } }, 50); }
function openInternal(route) { const url = ORIGIN + '/#/' + route; const t = tabs.find(x => isHome(x.url)); if (t) { load(t, url); activate(t.id); } else newTab(url); }

urlI.addEventListener('focus', () => urlI.select());
urlI.addEventListener('blur', () => { setTimeout(hideSug, 120); delete urlI.dataset.dirty; updateAddr(); });
urlI.addEventListener('input', () => { urlI.dataset.dirty = '1'; });
urlI.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { delete urlI.dataset.dirty; if (sel >= 0 && sugItems[sel]) { pickSug(sugItems[sel]); } else { hideSug(); nav(urlI.value); } } else if (e.key === 'Escape') { hideSug(); updateAddr(); urlI.blur(); }
  else if (e.key === 'ArrowDown') { sel = Math.min(sugItems.length - 1, sel + 1); drawSug(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(-1, sel - 1); drawSug(); e.preventDefault(); }
});
let sugItems = [], sel = -1; const sugEl = $('#sugg');
function hideSug() { sugEl.style.display = 'none'; sel = -1; }
function drawSug() { sugEl.replaceChildren(...sugItems.map((it, i) => h('div', { class: i === sel ? 'sel' : '', onmousedown: (e) => { e.preventDefault(); pickSug(it); } }, h('span', it.icon), h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it.text), it.sub && h('small', it.sub)))); sugEl.style.display = sugItems.length ? '' : 'none'; }
function pickSug(it) { hideSug(); delete urlI.dataset.dirty; urlI.value = it.url || it.text; nav(it.url || it.text); }
urlI.addEventListener('input', () => {
  const q = urlI.value.trim(); if (!q) { hideSug(); return; } const lq = q.toLowerCase(); sugItems = [];
  tabs.filter(t => (t.title + t.url).toLowerCase().includes(lq) && t.id !== activeId).slice(0, 2).forEach(t => sugItems.push({ icon: '⇥', text: t.title, sub: 'タブに切り替え', url: t.url, tab: t.id }));
  store.live('bookmarks').filter(b => (b.title + b.url).toLowerCase().includes(lq)).slice(0, 3).forEach(b => sugItems.push({ icon: '★', text: b.title, sub: U.host(b.url), url: b.url }));
  store.live('searches').filter(s => s.q.toLowerCase().includes(lq) && s.q !== q).sort((a, b) => b.ts - a.ts).slice(0, 3).forEach(s => sugItems.push({ icon: '⏲', text: s.q }));
  store.liveHist().filter(x => (x.title + x.url).toLowerCase().includes(lq)).slice(-40).reverse().slice(0, 3).forEach(x => sugItems.push({ icon: '↺', text: x.title || x.url, sub: U.host(x.url), url: x.url }));
  if (/^[!！]/.test(q)) { const tok = q.slice(1).split(/[\s\u3000]/)[0].normalize('NFKC').toLowerCase(); Object.keys(BANGS).filter(k => k.startsWith(tok)).forEach(k => sugItems.push({ icon: '！', text: '！' + k + ' ' })); }
  sel = -1; drawSug();
});
$('#back').onclick = () => { try { active().wv.goBack(); } catch { } };
$('#fwd').onclick = () => { try { active().wv.goForward(); } catch { } };
$('#reload').onclick = () => { const t = active(); try { t.loading ? t.wv.stop() : (t.errUrl ? load(t, t.errUrl) : t.wv.reload()); } catch { } };
$('#home').onclick = () => { const t = active(); if (t) load(t, home()); };
$('#newtab').onclick = () => newTab();
$('#star').onclick = () => toggleStar();
$('#tr').onclick = () => { const t = active(); if (t && /^https?:/.test(t.url) && !isHome(t.url)) load(t, 'https://translate.google.com/translate?sl=auto&tl=ja&u=' + encodeURIComponent(t.url)); else toast('このページは翻訳できません'); };
$('#qr').onclick = () => showQR();
$('#aibtn').onclick = () => aiOpen();
$('#send').onclick = () => sendTab();
$('#acct').onclick = () => openInternal('account');
$('#dlb').onclick = (e) => dlMenu(e.currentTarget);
$('#menu').onclick = (e) => mainMenu(e.currentTarget);
$('#key').onclick = (e) => keyMenu(e.currentTarget);

/* ---------- ブックマーク ---------- */
const normU = (u) => u.replace(/#.*$/, '').replace(/\/$/, '');
function isBookmarked(u) { return !!u && store.live('bookmarks').some(b => normU(b.url) === normU(u)); }
async function toggleStar(t) {
  t = t || active(); if (!t) return; const url = t.errUrl || t.url; if (isHome(url) && !url.includes('#/')) { toast('このページはブックマークできません'); return; }
  const ex = store.live('bookmarks').find(b => normU(b.url) === normU(url));
  if (ex) { store.delItem('bookmarks', ex.id); toast('ブックマークを削除しました'); }
  else { const b = store.addItem('bookmarks', { title: t.title || U.host(url), url, folder: '', tags: [] }); toast('ブックマークに追加しました', 3000, { label: '編集', fn: async () => { const r = await promptBox('ブックマークを編集', [{ name: 'title', label: 'タイトル', value: b.title }, { name: 'folder', label: 'フォルダ', value: '' }]); if (r) store.updItem('bookmarks', b.id, { title: r.title, folder: r.folder.trim() }); } }); }
  updateStar();
}
function drawBM() { const l = store.live('bookmarks').filter(b => !b.folder).sort((a, b) => b.u - a.u).slice(0, 18); $('#bmbar').style.display = store.setting('showBookmarkBar') && l.length ? '' : 'none'; $('#bmbar').replaceChildren(...l.map(b => h('a', { href: '#', title: b.url, onclick: (e) => { e.preventDefault(); const t = active(); t ? load(t, b.url) : newTab(b.url); }, onmousedown: (e) => { if (e.button === 1) { e.preventDefault(); newTab(b.url); } } }, favImg(b.url), b.title.slice(0, 20)))); }
drawBM();

/* ---------- ポップアップメニュー ---------- */
const popEl = $('#pop');
function closePop() { popEl.hidden = true; }
function popup(items, at) {
  popEl.replaceChildren(...items.map(it => it.sep ? h('hr') : it.head ? h('div', { class: 'hd' }, it.head) : it.node ? it.node : h('div', { class: 'mi' + (it.dis ? ' dis' : ''), onclick: () => { closePop(); it.fn && it.fn(); } }, it.icon && h('span', it.icon), h('span', it.label), it.r && h('span', { class: 'r' }, it.r))));
  popEl.hidden = false; const w = popEl.offsetWidth, hh = popEl.offsetHeight; let x = at.x, y = at.y; if (at.el) { const r = at.el.getBoundingClientRect(); x = r.right - w; y = r.bottom + 4; } x = Math.max(6, Math.min(x, innerWidth - w - 6)); y = Math.max(6, Math.min(y, innerHeight - hh - 6)); popEl.style.left = x + 'px'; popEl.style.top = y + 'px';
}
document.addEventListener('mousedown', (e) => { if (!popEl.hidden && !popEl.contains(e.target) && !e.target.closest('.tb')) closePop(); }, true);
const zoomPct = (t) => Math.round(Math.pow(1.2, t.zoom) * 100) + '%';
function zoom(d) { const t = active(); if (!t) return; t.zoom = d === 0 ? 0 : Math.max(-4, Math.min(5, t.zoom + d)); try { t.wv.setZoomLevel(t.zoom); } catch { } toast('ズーム ' + zoomPct(t), 900); }
function mainMenu(el) {
  const t = active(); const zrow = h('div', { class: 'ztools' }, h('span', 'ズーム'), h('span', { class: 'row', style: { gap: '.3rem' } }, h('button', { class: 'btn sm', onclick: () => { zoom(-1); zl.textContent = zoomPct(t); } }, '−'), (window.zl = h('span', { style: { minWidth: '3.2rem', textAlign: 'center' } }, zoomPct(t))), h('button', { class: 'btn sm', onclick: () => { zoom(1); zl.textContent = zoomPct(t); } }, '+'), h('button', { class: 'btn sm', onclick: () => { zoom(0); zl.textContent = zoomPct(t); } }, 'リセット')));
  const zl = window.zl;
  popup([
    { icon: '＋', label: '新しいタブ', r: 'Ctrl+T', fn: () => newTab() }, { icon: '🕶', label: '新しいプライベートウィンドウ', r: 'Ctrl+Shift+N', fn: () => NB.win.priv() }, { icon: '↩', label: '閉じたタブを開く', r: 'Ctrl+Shift+T', fn: restoreClosed, dis: !closed.length }, { icon: '⏲', label: '最近閉じたタブ…', fn: () => closedMenu(), dis: !closed.length }, { icon: '🔍', label: 'タブを検索', r: 'Ctrl+Shift+A', fn: tabSearch }, { icon: '✨', label: 'AIアシスタント', r: 'Ctrl+Shift+Y', fn: () => aiOpen() }, { sep: 1 },
    { icon: '★', label: 'ブックマーク', fn: () => openInternal('bookmarks') }, { icon: '⏲', label: '履歴', r: 'Ctrl+H', fn: () => openInternal('history') }, { icon: '🔑', label: 'パスワード', fn: () => openInternal('passwords') }, { icon: '⬇', label: 'ダウンロード', r: 'Ctrl+J', fn: () => openInternal('downloads') }, { icon: '📥', label: '他の端末から届いたページ', fn: () => openInternal('inbox') }, { sep: 1 },
    { node: zrow }, { sep: 1 },
    { icon: '🔎', label: 'ページ内を検索', r: 'Ctrl+F', fn: openFind }, { icon: '📖', label: 'リーダーモード', fn: readerMode }, { icon: '🌐', label: 'このページを翻訳', fn: () => $('#tr').click() }, { icon: '🖨', label: '印刷', r: 'Ctrl+P', fn: () => t && NB.page.print(t.wv.getWebContentsId()) }, { icon: '📄', label: 'PDFとして保存', fn: () => savePdf() }, { icon: '📷', label: 'スクリーンショットを保存', fn: () => shot() }, { icon: '📋', label: 'スクリーンショットをコピー', fn: async () => { t && await NB.page.copyshot(t.wv.getWebContentsId()); toast('コピーしました'); } },
    { icon: '🔇', label: t && t.muted ? 'タブのミュートを解除' : 'このタブをミュート', fn: () => toggleMute(t) }, { icon: '🔊', label: 'このタブの音量・出力先…', fn: () => audioDialog(t) }, { icon: '📱', label: cfg.uaMobile ? 'PC版サイトの表示に戻す' : 'スマホ版サイトで表示', fn: async () => { await NB.cfg.set({ uaMobile: !cfg.uaMobile }); t.wv.reload(); } }, { icon: '🌙', label: cfg.forceDark ? 'ダークモード(強制)をオフ' : 'ダークモード(強制)をオン', fn: async () => { await NB.cfg.set({ forceDark: !cfg.forceDark }); toast('再読み込みで反映されます'); } }, { icon: '🛡', label: cfg.adblock ? '広告ブロックをオフ' : '広告ブロックをオン', fn: async () => { await NB.cfg.set({ adblock: !cfg.adblock }); t.wv.reload(); } }, { sep: 1 },
    { icon: '</>', label: 'ページのソースを表示', r: 'Ctrl+U', fn: () => t && /^https?:/.test(t.url) && NB.page.source(t.url) }, { icon: '🛠', label: '開発者ツール', r: 'F12', fn: () => t && NB.page.devtools(t.wv.getWebContentsId()) }, { icon: '⛶', label: '全画面', r: 'F11', fn: () => NB.win.fullscreen() }, { sep: 1 },
    { icon: '⚙', label: '設定', fn: () => openInternal('settings') }, { icon: '⟳', label: 'アップデートを確認', fn: async () => { const ok = await NB.update.check(); banner('update', [h('span', ok ? '更新を確認しています…' : 'この版は自動更新に対応していません。サイトの「アプリをインストール」から最新版を入れてください。'), h('button', { class: 'tb', onclick: () => closeBannerFor('update', true) }, '閉じる')]); clearTimeout(banner._t); } }, { icon: 'ℹ', label: 'nice browser について', fn: () => openInternal('about') }, { icon: '✕', label: 'ウィンドウを閉じる', fn: () => NB.win.close() }
  ], { el });
}
function dlMenu(el) {
  NB.dl.list().then((l) => { const items = l.slice(0, 6).map(d => ({ icon: { completed: '✓', progressing: '⬇', cancelled: '✕', interrupted: '!' }[d.state], label: d.name + (d.state === 'progressing' && d.total ? ' ' + Math.round(d.received / d.total * 100) + '%' : ''), fn: () => d.state === 'completed' ? NB.dl.open(d.path) : openInternal('downloads'), r: d.state === 'completed' ? '開く' : '' })); popup([{ head: 'ダウンロード' }, ...(items.length ? items : [{ label: 'ダウンロードはありません', dis: 1 }]), { sep: 1 }, { label: 'すべて表示', fn: () => openInternal('downloads') }, { label: '保存先を変更', fn: () => openInternal('settings') }], { el }); });
}
NB.dl.on((rec) => { NB.dl.list().then(l => { const n = l.filter(d => d.state === 'progressing').length; const b = $('#dlbadge'); b.hidden = !n; b.textContent = n; }); if (rec && rec.state === 'completed' && !rec._n) { rec._n = 1; toast('ダウンロード完了: ' + rec.name, 6000, { label: '開く', fn: () => NB.dl.open(rec.path) }); } });
async function savePdf() { const t = active(); if (!t) return; const p = await NB.page.pdf(t.wv.getWebContentsId()); if (p) toast('保存しました: ' + p, 5000, { label: '開く', fn: () => NB.dl.open(p) }); }
async function shot() { const t = active(); if (!t) return; const p = await NB.page.capture(t.wv.getWebContentsId()); if (p) toast('保存しました: ' + p, 5000, { label: '開く', fn: () => NB.dl.open(p) }); }

/* ---------- ページ内検索 ---------- */
const findEl = $('#find'), findIn = $('#findin');
function openFind() { findEl.hidden = false; findIn.focus(); findIn.select(); }
function closeFind() { if (findEl.hidden) return; findEl.hidden = true; const t = active(); try { t && t.wv.stopFindInPage('clearSelection'); } catch { } }
findIn.addEventListener('input', () => { const t = active(); if (!t) return; if (findIn.value) t.wv.findInPage(findIn.value); else { t.wv.stopFindInPage('clearSelection'); $('#findc').textContent = ''; } });
findIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const t = active(); findIn.value && t.wv.findInPage(findIn.value, { forward: !e.shiftKey, findNext: true }); } else if (e.key === 'Escape') closeFind(); });
$('#findn').onclick = () => { const t = active(); findIn.value && t.wv.findInPage(findIn.value, { forward: true, findNext: true }); };
$('#findp').onclick = () => { const t = active(); findIn.value && t.wv.findInPage(findIn.value, { forward: false, findNext: true }); };
$('#findx').onclick = closeFind;

/* ---------- リーダーモード・QR・タブ検索 ---------- */
function readerMode() {
  const t = active(); if (!t || !t.ready) return;
  t.wv.executeJavaScript(`(()=>{const id='__nbreader';const o=document.getElementById(id);if(o){o.remove();document.documentElement.style.overflow='';return 'off'}
const art=document.querySelector('article')||document.querySelector('main')||document.body;const els=[...art.querySelectorAll('h1,h2,h3,p,li,blockquote,pre,figure img')];
const d=document.createElement('div');d.id=id;d.style.cssText='position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#fbf8f1;color:#222;padding:5vh 0';
const w=document.createElement('div');w.style.cssText='max-width:720px;margin:0 auto;padding:0 22px;font:19px/1.9 "Yu Mincho","Hiragino Mincho ProN",serif';
const t=document.createElement('h1');t.textContent=document.title;t.style.cssText='font-size:1.7em;line-height:1.4';w.append(t);
els.forEach(e=>{if(e.tagName==='IMG'){const i=document.createElement('img');i.src=e.src;i.style.cssText='max-width:100%;display:block;margin:1em auto';w.append(i);return}const x=document.createElement(e.tagName.toLowerCase()==='li'?'p':e.tagName.toLowerCase());x.textContent=e.textContent.trim();if(x.textContent.length>(e.tagName[0]==='H'?0:20))w.append(x)});
const c=document.createElement('button');c.textContent='閉じる';c.style.cssText='position:fixed;top:14px;right:18px;padding:8px 16px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer';c.onclick=()=>d.remove();d.append(c,w);document.body.append(d);return 'on'})()`).catch(() => toast('このページではリーダーモードを使えません'));
}
async function showQR() {
  const t = active(); if (!t) return; const url = t.errUrl || t.url; if (!/^https?:/.test(url)) return toast('このページはQRコードにできません');
  if (!window.qrcode) await new Promise(r => { const s = h('script', { src: '/js/vendor/qrcode.js', onload: r, onerror: r }); document.head.append(s); });
  let img = h('div', 'QRを作成できませんでした'); try { window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; const q = window.qrcode(0, 'M'); q.addData(url); q.make(); img = h('img', { src: q.createDataURL(8, 8), style: { width: '260px', background: '#fff', padding: '10px', borderRadius: '10px', imageRendering: 'pixelated' } }); } catch { }
  modal('QRコードで共有', h('div', { style: { textAlign: 'center' } }, img, h('p', { class: 'muted small', style: { wordBreak: 'break-all' } }, url), h('p', { class: 'muted small' }, 'スマホのカメラで読み取ると同じページを開けます')), [{ label: '閉じる', val: true }]);
}
function tabSearch() {
  const inp = h('input', { placeholder: 'タブを検索' }); const list = h('div', { class: 'list', style: { maxHeight: '50vh', overflow: 'auto' } });
  const draw = () => { const q = inp.value.toLowerCase(); list.replaceChildren(...tabs.filter(t => !q || (t.title + t.url).toLowerCase().includes(q)).map(t => h('div', { style: { cursor: 'pointer' }, onclick: () => { m.remove(); activate(t.id); } }, h('div', { class: 't' }, h('b', t.title), h('div', { class: 's' }, t.url))))); };
  inp.oninput = draw; draw();
  const m = h('div', { class: 'modal', onclick: (e) => { if (e.target === m) m.remove(); } }, h('div', { class: 'sheet' }, inp, list)); document.body.append(m); inp.focus();
  inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') m.remove(); if (e.key === 'Enter') { const f = tabs.find(t => !inp.value || (t.title + t.url).toLowerCase().includes(inp.value.toLowerCase())); if (f) { m.remove(); activate(f.id); } } });
}

/* ---------- 他の端末へ送る ---------- */
function sendTab(t) {
  t = t || active(); if (!t) return; const url = t.errUrl || t.url;
  if (!account.user) { toast('ログインすると他の端末へ送れます', 4000, { label: 'ログイン', fn: () => openInternal('account') }); return; }
  if (!/^https?:/.test(url)) return toast('このページは送れません');
  const others = devices.list().filter(d => d.id !== devices.id);
  const doSend = async (to, name) => { try { await devices.send(to, url, t.title); toast(name + ' へ送りました'); } catch (e) { toast('送れません: ' + account.friendly(e)); } };
  popup([{ head: '送り先' }, ...others.map(d => ({ icon: d.kind === 'desktop' ? '🖥' : '🌐', label: d.name, fn: () => doSend(d.id, d.name) })), { label: 'ほかのすべての端末', icon: '📡', fn: () => doSend('*', 'すべての端末') }, ...(others.length ? [] : [{ head: '他の端末はまだありません。iPadなどでこのアカウントにログインしてください' }])], { el: $('#send') });
}
export function onSendRequest(url, title) { sendTab({ url, title, errUrl: '' }); }
onIncoming((x) => { toast('📨 ' + (x.fromName || '他の端末') + ' から: ' + x.title, 10000, { label: '開く', fn: () => { devices.markRead(x.id); newTab(x.url); } }); NB.win.title('📨 ' + x.title); });

/* ---------- パスワード ---------- */
const never = () => new Set(LSX.get('nb.pwnever', []));
function banner(tabId, nodes) { const b = $('#banner'); b.dataset.tab = tabId; b.replaceChildren(...nodes); b.hidden = false; clearTimeout(banner._t); banner._t = setTimeout(() => closeBannerFor(tabId, true), 90000); }
function closeBannerFor(tabId, force) { const b = $('#banner'); if (force && (b.dataset.tab == tabId || !tabId)) { b.hidden = true; b.replaceChildren(); } }
function onPwSubmit(t, d) {
  if (PRIV) return; const host = U.host(d.url); if (never().has(host)) return; if (!d.pass) return;
  const st = vault.state(); const ex = st === 'unlocked' ? vault.forSite(d.url).find(x => x.user === d.user) : null; if (ex && ex.pass === d.pass) return;
  const pin = h('input', { type: 'password', placeholder: st === 'none' ? 'マスターパスフレーズを決める(6文字以上)' : 'マスターパスフレーズ' });
  const save = async () => {
    try { if (st === 'none') await vault.setup(pin.value); else if (st === 'locked') await vault.unlock(pin.value); const ex2 = vault.forSite(d.url).find(x => x.user === d.user); await vault.upsert(Object.assign({}, ex2 || {}, { site: host, url: new URL(d.url).origin + '/', user: d.user, pass: d.pass })); closeBannerFor(t.id, true); toast(ex2 ? 'パスワードを更新しました' : 'パスワードを保存しました'); updateKey(); } catch (e) { toast(e.message); }
  };
  pin.addEventListener('keydown', (e) => e.key === 'Enter' && save());
  banner(t.id, [h('span', '🔑'), h('b', ex ? 'パスワードを更新しますか?' : 'パスワードを保存しますか?'), h('span', { class: 'muted' }, host + (d.user ? ' / ' + d.user : '')), st !== 'unlocked' ? pin : null, h('button', { class: 'btn sm primary', onclick: save }, ex ? '更新' : '保存'), h('button', { class: 'btn sm', onclick: () => closeBannerFor(t.id, true) }, '今はしない'), h('button', { class: 'btn sm', onclick: () => { const s = never(); s.add(host); LSX.set('nb.pwnever', [...s]); closeBannerFor(t.id, true); toast(host + ' では保存しません'); } }, 'このサイトでは保存しない')]);
  if (st !== 'unlocked') setTimeout(() => pin.focus(), 50);
}
function onPwNeed(t, d) { if (PRIV || vault.state() !== 'unlocked') { updateKey(); return; } const m = vault.forSite(d.url)[0]; if (m) { try { t.wv.send('pw-fill', { user: m.user, pass: m.pass }); } catch { } } updateKey(); }
vault.on(() => updateKey());
function updateKey() { const t = active(); if (!t) return; const st = vault.state(); const has = st === 'unlocked' && vault.forSite(t.url).length > 0; const k = $('#key'); k.textContent = st === 'locked' ? '🔒' : '🔑'; k.classList.toggle('on', has); k.title = st === 'none' ? 'パスワードを設定' : st === 'locked' ? 'ロック中(クリックで解除)' : has ? '保存済みのログイン情報があります' : 'パスワード'; k.hidden = !/^https?:/.test(t.url) || isHome(t.url); }
async function keyMenu(el) {
  const t = active(); const st = vault.state();
  if (st === 'none') return openInternal('passwords');
  if (st === 'locked') { const r = await promptBox('パスワードのロック解除', [{ name: 'p', label: 'マスターパスフレーズ', type: 'password' }]); if (!r) return; try { await vault.unlock(r.p); updateKey(); } catch (e) { return toast(e.message); } }
  const m = vault.forSite(t.url);
  popup([{ head: U.host(t.url) + ' のログイン情報' }, ...(m.length ? m.map(x => ({ icon: '👤', label: x.user || '(ユーザー名なし)', r: '入力', fn: () => { try { t.wv.send('pw-fill', { user: x.user, pass: x.pass }); } catch { } } })) : [{ label: '保存された情報はありません', dis: 1 }]), { sep: 1 }, { icon: '🔒', label: 'ロックする', fn: () => { vault.lock(); updateKey(); } }, { icon: '⚙', label: 'パスワードを管理', fn: () => openInternal('passwords') }], { el });
}

/* ---------- ショートカット ---------- */
function handleKey(k) {
  const c = k.ctrl, s = k.shift, a = k.alt, key = k.key.length === 1 ? k.key.toLowerCase() : k.key;
  if (c && key === 't' && !s) newTab(); else if (c && key === 't' && s) restoreClosed();
  else if (c && key === 'w') { const t = active(); t && closeTab(t.id); } else if (c && key === 'l' || key === 'F6') { urlI.focus(); urlI.select(); }
  else if ((c && key === 'r') || key === 'F5') { $('#reload').click(); } else if (c && s && key === 'y') aiOpen(); else if (c && key === 'd') toggleStar(); else if (c && key === 'f') openFind(); else if (c && key === 'p') { const t = active(); t && NB.page.print(t.wv.getWebContentsId()); }
  else if (c && key === 'n' && s) NB.win.priv(); else if (c && key === 'j') openInternal('downloads'); else if (c && key === 'h') openInternal('history'); else if (c && key === 'u') { const t = active(); t && /^https?:/.test(t.url) && NB.page.source(t.url); }
  else if (c && (key === '+' || key === '=')) zoom(1); else if (c && key === '-') zoom(-1); else if (c && key === '0') zoom(0);
  else if (key === 'F11') NB.win.fullscreen(); else if (key === 'F12') { const t = active(); t && NB.page.devtools(t.wv.getWebContentsId()); }
  else if (a && key === 'ArrowLeft') $('#back').click(); else if (a && key === 'ArrowRight') $('#fwd').click(); else if (a && key === 'Home') $('#home').click();
  else if (c && key === 'Tab') { const i = tabs.findIndex(t => t.id === activeId); const n = tabs[(i + (s ? -1 : 1) + tabs.length) % tabs.length]; n && activate(n.id); }
  else if (c && key === 'PageDown') { const i = tabs.findIndex(t => t.id === activeId); activate(tabs[(i + 1) % tabs.length].id); } else if (c && key === 'PageUp') { const i = tabs.findIndex(t => t.id === activeId); activate(tabs[(i - 1 + tabs.length) % tabs.length].id); }
  else if (c && s && key === 'a') tabSearch();
  else if (c && /^[1-9]$/.test(key)) { const n = key === '9' ? tabs[tabs.length - 1] : tabs[+key - 1]; n && activate(n.id); }
  else if (key === 'Escape') { closeFind(); closePop(); }
}
const SHORT = ['t', 'w', 'l', 'r', 'd', 'f', 'p', 'n', 'j', 'h', 'u', '+', '=', '-', '0', 'Tab', 'PageUp', 'PageDown'];
window.addEventListener('keydown', (e) => {
  const ctrl = e.ctrlKey || e.metaKey; const lk = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const hit = (ctrl && (SHORT.includes(lk) || (e.shiftKey && lk === 'a') || /^[1-9]$/.test(e.key))) || ['F5', 'F11', 'F12', 'F6'].includes(e.key) || (e.altKey && ['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) || (e.key === 'Escape' && (!findEl.hidden || !popEl.hidden));
  if (!hit) return; e.preventDefault(); handleKey({ key: e.key, ctrl, shift: e.shiftKey, alt: e.altKey });
});
NB.on.shortcut(handleKey);
NB.on.openUrl((url, disp) => { const bg = disp === 'background-tab'; newTab(url, { activate: !bg, after: activeId }); });
NB.on.ctx((c) => {
  const t = active();
  if (c.type === 'newtab') newTab(c.url, { after: activeId }); else if (c.type === 'search') nav(c.text) ; else if (c.type === 'ai') newTab(ORIGIN + '/#/ai?q=' + encodeURIComponent(c.text), { after: activeId }); else if (c.type === 'translate') newTab(ORIGIN + '/#/translate?q=' + encodeURIComponent(c.text), { after: activeId });
  else if (c.type === 'send') sendTab({ url: c.url, title: c.title || c.url, errUrl: '' }); else if (c.type === 'sendpage') sendTab(); else if (c.type === 'bookmark') toggleStar(); else if (c.type === 'pdf') savePdf();
});
NB.win.onFullscreen(() => { });

/* ---------- 起動 ---------- */
const openArg = params.get('open');
if (PRIV) { newTab(openArg || home()); }
else {
  let restored = false;
  if (cfg.restoreTabs !== false && Array.isArray(cfg.tabs) && cfg.tabs.length && !openArg) { cfg.tabs.forEach(s => newTab(s.url, { pinned: s.pinned, activate: false })); const a = tabs[Math.max(0, cfg.tabs.findIndex(s => s.active))]; if (a) activate(a.id); restored = true; }
  if (openArg) { if (!restored) { } newTab(openArg); }
  if (!tabs.length) newTab();
}
window.__nb = { tabs, newTab, activate, nav, handleKey, popup, active, closeTab, sendTab, onPwSubmit, restoreClosed };

/* ---------- 自動アップデートの表示 ---------- */
NB.update.on((s) => {
  const close = h('button', { class: 'tb', onclick: () => closeBannerFor('update', true) }, '閉じる');
  if (s.state === 'ready') { banner('update', [h('span', '新しい版 ' + s.version + ' の準備ができました。'), h('button', { class: 'tb', onclick: () => NB.update.install() }, '再起動して更新'), close]); clearTimeout(banner._t); }
  else if (s.state === 'downloading') { banner('update', [h('span', '新しい版をダウンロード中 ' + s.percent + '%')]); clearTimeout(banner._t); }
  else if (s.state === 'none') { if ($('#banner').dataset.tab === 'update') { banner('update', [h('span', '最新の版です。'), close]); } }
  else if (s.state === 'error') { if ($('#banner').dataset.tab === 'update') banner('update', [h('span', '更新を確認できませんでした: ' + s.message), close]); }
});
