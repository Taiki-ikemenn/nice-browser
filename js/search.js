import { store, U, ENGINES, LSX, IS_DESKTOP } from './core.js';
import { h, $, toast, modal, promptBox, copy, favImg, section, empty, tabs, openUrl } from './ui.js';

/* ---------- APIキー (端末ごとに保存。ページを開いた時に必要なら尋ねる) ---------- */
export const keys = {
  get(n) { return (LSX.get('nb.keys', {}) || {})[n] || ''; },
  set(n, v) { const k = LSX.get('nb.keys', {}) || {}; if (v) k[n] = v; else delete k[n]; LSX.set('nb.keys', k); },
  async need(n, label, help) {
    let k = keys.get(n); if (k) return k;
    const r = await promptBox(label + 'が必要です', [{ name: 'k', label: help || label, ph: 'ここに貼り付け' }]);
    if (r && r.k.trim()) { keys.set(n, r.k.trim()); return r.k.trim(); }
    return '';
  }
};
export const j = async (url, opt) => { const r = await fetch(url, opt); if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(r.status + ' ' + t.slice(0, 160)); } return r.json(); };
export const setQ = (q) => { const i = $('#omni'); if (i) i.value = q || ''; };
export const loading = (el) => { el.replaceChildren(h('div', { class: 'empty' }, '読み込み中…')); };

/* ---------- ウェブ検索 ---------- */
export function pageWeb(root, q) {
  setQ(q);
  if (!q) { root.append(section('ウェブ検索', h('p', { class: 'muted' }, '上の検索ボックスに入力してください。'), engineButtons(''))); return; }
  store.addSearch(q);
  const cx = store.setting('cx');
  const box = h('div');
  root.append(section('「' + q + '」の検索結果', box));
  if (cx) {
    box.append(h('div', { class: 'gcse-searchresults-only', 'data-gname': 'nbw', 'data-queryParameterName': 'gq' }));
    loadCSE(cx).then(() => { const el = window.google?.search?.cse?.element?.getElement('nbw'); el && el.execute(q); });
  } else {
    box.append(h('p', { class: 'muted small' }, 'Google検索をこのサイト内に表示するには「設定」で検索エンジンID(cx)を入れます。ない間は下のボタンから各検索エンジンで開けます。'), engineButtons(q));
  }
  const wk = h('div'); root.append(section('Wikipedia', wk)); wikiBlock(wk, q);
  const im = h('div'); root.append(section('画像', im)); imageBlock(im, q, 8);
}
function engineButtons(q) {
  return h('div', { class: 'row' }, Object.entries(ENGINES).map(([k, e]) => h('a', { class: 'btn', href: e.url.replace('%s', encodeURIComponent(q)), target: IS_DESKTOP ? '_self' : '_blank', rel: 'noopener' }, e.name + 'で開く')));
}
let cseLoaded = '';
function loadCSE(cx) {
  if (cseLoaded === cx) return Promise.resolve();
  return new Promise((res) => { const s = h('script', { src: 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(cx), async: true }); window.__gcse = { parsetags: 'onload', callback: () => { cseLoaded = cx; res(); } }; s.onerror = res; document.head.append(s); setTimeout(res, 4000); });
}

/* ---------- 画像 ---------- */
export function pageImage(root, q) {
  setQ(q); const box = h('div');
  root.append(section('画像検索' + (q ? '：' + q : ''), box));
  if (!q) { box.append(empty('検索ボックスに入力してください')); return; }
  store.addSearch(q); imageBlock(box, q, 36);
  if (store.setting('cx')) { const g = h('div', { class: 'gcse-searchresults-only', 'data-gname': 'nbi', 'data-defaultToImageSearch': 'true' }); root.append(section('Google画像(検索エンジンID)', g)); loadCSE(store.setting('cx')).then(() => window.google?.search?.cse?.element?.getElement('nbi')?.execute(q)); }
}
async function imageBlock(box, q, n) {
  loading(box);
  try {
    const d = await j('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&page_size=' + n);
    if (!d.results.length) { box.replaceChildren(empty('見つかりませんでした')); return; }
    box.replaceChildren(h('div', { class: 'imgs' }, d.results.map(r => h('a', { href: '#', onclick: (e) => { e.preventDefault(); viewImage(r); } }, h('img', { src: r.thumbnail || r.url, loading: 'lazy', alt: r.title || '' })))), h('p', { class: 'muted small' }, '画像: Openverse(クリエイティブ・コモンズ等)'));
  } catch (e) { box.replaceChildren(empty('画像を取得できませんでした: ' + e.message)); }
}
function viewImage(r) {
  const m = h('div', { class: 'modal', onclick: (e) => { if (e.target === m) m.remove(); } }, h('div', { class: 'sheet', style: { width: 'min(900px,100%)' } },
    h('img', { src: r.url, style: { maxWidth: '100%', maxHeight: '65vh', display: 'block', margin: 'auto', borderRadius: '10px' } }),
    h('p', h('b', r.title || '無題'), h('br'), h('span', { class: 'muted small' }, (r.creator || '作者不明') + ' / ' + (r.license || '').toUpperCase())),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: r.url, target: '_blank', rel: 'noopener' }, '元の画像'), r.foreign_landing_url && h('a', { class: 'btn', href: r.foreign_landing_url, target: '_blank', rel: 'noopener' }, '掲載ページ'),
      h('button', { class: 'btn', onclick: () => copy(r.url) }, '画像URLをコピー'),
      h('button', { class: 'btn', onclick: async () => { try { const b = await (await fetch(r.url)).blob(); const a = h('a', { href: URL.createObjectURL(b), download: (r.title || 'image').slice(0, 40) + '.jpg' }); document.body.append(a); a.click(); a.remove(); } catch { window.open(r.url, '_blank'); toast('保存できなかったので開きました'); } } }, '保存'),
      h('button', { class: 'btn', onclick: () => m.remove() }, '閉じる'))));
  document.body.append(m);
}

/* ---------- AI (Gemini) ---------- */
const chat = [];
export async function gemini(userText, { sys = '', history = [], json = false } = {}) {
  if (store.setting('aiProvider') !== 'gemini') {
    const msgs = [...(sys ? [{ role: 'system', content: sys }] : []), ...history.map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t })), { role: 'user', content: userText }];
    const d = await j('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai', messages: msgs }) });
    const t = d.choices?.[0]?.message?.content || '';
    if (!t) throw new Error('回答が空でした');
    return t;
  }
  const key = await keys.need('gemini', 'Gemini APIキー', 'Google AI Studioで作ったAPIキー');
  if (!key) throw new Error('APIキーが未設定です');
  const model = store.setting('aiModel');
  const body = { contents: [...history.map(m => ({ role: m.r === 'u' ? 'user' : 'model', parts: [{ text: m.t }] })), { role: 'user', parts: [{ text: userText }] }] };
  if (sys) body.systemInstruction = { parts: [{ text: sys }] };
  const d = await j(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const t = d.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  if (!t) throw new Error(d.promptFeedback?.blockReason || '回答が空でした');
  return t;
}
export function pageAI(root, q) {
  setQ(''); const log = h('div', { class: 'msgs' });
  const inp = h('textarea', { rows: 2, placeholder: 'メッセージを入力(Ctrl+Enterで送信)' });
  const modes = { chat: ['会話', 'あなたは親切で簡潔な日本語のアシスタントです。'], sum: ['要約', '次の文章を日本語で要点を箇条書きにして要約してください。'], fix: ['文章を直す', '次の日本語の文章を自然に校正し、直した文章のみ出力してください。'], tr: ['翻訳', '次の文章を、日本語なら英語に、それ以外なら日本語に翻訳し、翻訳文のみ出力してください。'], code: ['コード', 'あなたはプログラミングの先生です。コードは短く分かりやすく説明してください。'], idea: ['アイデア', '次のテーマについてユニークなアイデアを10個、短く日本語で出してください。'] };
  let mode = 'chat';
  const modeBox = h('div'); const drawModes = () => modeBox.replaceChildren(tabs(Object.entries(modes).map(([k, v]) => [k, v[0]]), mode, (k) => { mode = k; drawModes(); }));
  drawModes();
  const add = (cls, t) => { const m = h('div', { class: 'msg ' + cls }, t); log.append(m); log.scrollTop = 1e9; return m; };
  const send = async () => {
    const t = inp.value.trim(); if (!t) return; inp.value = ''; add('u', t); store.addSearch(t);
    const w = add('a', '考え中…');
    try { const a = await gemini(t, { sys: modes[mode][1], history: mode === 'chat' ? chat : [] }); if (mode === 'chat') { chat.push({ r: 'u', t }, { r: 'a', t: a }); } w.textContent = a; w.append(h('div', { style: { marginTop: '.4rem' } }, h('button', { class: 'btn sm', onclick: () => copy(a) }, 'コピー'))); }
    catch (e) { w.textContent = 'エラー: ' + e.message; w.classList.add('err'); }
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); });
  root.append(section('AI', h('div', { class: 'row sp' }, modeBox, h('button', { class: 'btn sm', onclick: () => { chat.length = 0; log.replaceChildren(); } }, '会話をリセット')), log,
    h('div', { class: 'row', style: { marginTop: '.6rem', alignItems: 'stretch' } }, h('div', { style: { flex: 1 } }, inp), h('button', { class: 'btn primary', onclick: send }, '送信'))),
    h('p', { class: 'muted small' }, '既定は無料AI(キー不要)です。Geminiを使う場合は「設定」で切り替え、APIキーを入れます。'));
  if (q) { inp.value = q; send(); } else if (store.setting('aiProvider') === 'gemini' && !keys.get('gemini')) keys.need('gemini', 'Gemini APIキー', 'Google AI Studioで作ったAPIキー');
}

/* ---------- マップ ---------- */
export function pageMap(root, q) {
  setQ(q); let mode = 'g'; let from = '';
  const out = h('div'); const draw = async (query) => {
    query = (query || '').trim(); if (!query) { out.replaceChildren(empty('場所を入力してください')); return; }
    store.addSearch(query);
    if (mode === 'g') out.replaceChildren(h('iframe', { class: 'frame', style: { height: '68vh' }, src: 'https://www.google.com/maps?q=' + encodeURIComponent(query) + '&output=embed&hl=ja', allow: 'geolocation' }), link('https://www.google.com/maps/search/' + encodeURIComponent(query)));
    else if (mode === 'r') out.replaceChildren(h('iframe', { class: 'frame', style: { height: '68vh' }, src: 'https://www.google.com/maps?saddr=' + encodeURIComponent(from || '現在地') + '&daddr=' + encodeURIComponent(query) + '&output=embed&hl=ja' }), link('https://www.google.com/maps/dir/' + encodeURIComponent(from || '') + '/' + encodeURIComponent(query)));
    else {
      loading(out);
      try { const r = await j('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ja&q=' + encodeURIComponent(query)); if (!r[0]) { out.replaceChildren(empty('場所が見つかりません')); return; } const { lat, lon, display_name } = r[0]; const d = 0.01; out.replaceChildren(h('p', { class: 'muted small' }, display_name), h('iframe', { class: 'frame', style: { height: '66vh' }, src: `https://www.openstreetmap.org/export/embed.html?bbox=${+lon - d},${+lat - d},${+lon + d},${+lat + d}&layer=mapnik&marker=${lat},${lon}` }), link(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`)); } catch (e) { out.replaceChildren(empty('取得できませんでした: ' + e.message)); }
    }
  };
  const link = (u) => h('p', h('a', { href: u, target: IS_DESKTOP ? '_self' : '_blank', rel: 'noopener' }, '地図アプリで開く'));
  const inp = h('input', { value: q || '', placeholder: '場所・住所・お店', onkeydown: (e) => e.key === 'Enter' && draw(inp.value) });
  const fromI = h('input', { placeholder: '出発地(空欄で現在地)', style: { display: 'none' }, oninput: () => from = fromI.value });
  const modeBox = h('div'); const dm = () => { modeBox.replaceChildren(tabs([['g', 'Googleマップ'], ['o', 'OpenStreetMap'], ['r', '経路']], mode, (k) => { mode = k; fromI.style.display = k === 'r' ? '' : 'none'; dm(); draw(inp.value); })); }; dm();
  const near = ['コンビニ', '駅', 'カフェ', 'ATM', '駐車場', 'ガソリンスタンド', '病院', 'トイレ'];
  root.append(section('マップ', h('div', { class: 'col' }, modeBox, h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '200px' } }, inp), fromI, h('button', { class: 'btn primary', onclick: () => draw(inp.value) }, '表示'),
    h('button', { class: 'btn', onclick: () => navigator.geolocation?.getCurrentPosition(p => { inp.value = p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5); draw(inp.value); }, () => toast('現在地を取得できませんでした')) }, '現在地')),
    h('div', { class: 'row' }, near.map(n => h('button', { class: 'chip', onclick: () => { inp.value = n; draw(n + ' 近く'); } }, n)))), out));
  draw(q);
}

/* ---------- 動画 (YouTube) ---------- */
export function pageVideo(root, q) {
  setQ(q); const out = h('div'); const player = h('div');
  const play = (id, list) => {
    const hist = LSX.get('nb.vhist', []).filter(x => x.id !== id); hist.unshift({ id, ts: Date.now() }); LSX.set('nb.vhist', hist.slice(0, 20));
    const src = list ? `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&enablejsapi=1` : `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0&autoplay=1${loopOn ? '&loop=1&playlist=' + id : ''}`;
    const f = h('iframe', { class: 'player', src, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true });
    const cmd = (func, args = []) => f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    player.replaceChildren(f, h('div', { class: 'row', style: { marginTop: '.6rem' } }, h('span', { class: 'muted small' }, '速度'), [0.5, 0.75, 1, 1.25, 1.5, 2].map(s => h('button', { class: 'chip', onclick: () => cmd('setPlaybackRate', [s]) }, s + 'x')),
      h('label', { class: 'chip' }, h('input', { type: 'checkbox', checked: loopOn, onchange: (e) => { loopOn = e.target.checked; play(id, list); } }), 'ループ'), id && h('button', { class: 'chip', onclick: () => copy('https://youtu.be/' + id) }, 'URLコピー'), id && h('a', { class: 'chip', href: 'https://www.youtube.com/watch?v=' + id, target: IS_DESKTOP ? '_self' : '_blank' }, 'YouTubeで開く')));
    player.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  let loopOn = false;
  const parse = (s) => { s = s.trim(); const pl = s.match(/[?&]list=([\w-]+)/); if (pl && !/[?&]v=/.test(s)) return { list: pl[1] }; const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/); return m ? { id: m[1] } : null; };
  const search = async (query) => {
    const p = parse(query); if (p) { p.id ? play(p.id) : play('', p.list); return; }
    store.addSearch(query);
    const key = await keys.need('youtube', 'YouTube Data APIキー', 'Google Cloudで作ったYouTube Data API v3のキー');
    if (!key) { out.replaceChildren(empty('APIキーなしでも、動画のURLを貼り付ければ再生できます')); return; }
    loading(out);
    try {
      const d = await j('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=24&q=' + encodeURIComponent(query) + '&key=' + key);
      out.replaceChildren(h('div', { class: 'vids' }, d.items.map(it => h('div', { class: 'vid', onclick: () => play(it.id.videoId) }, h('img', { src: it.snippet.thumbnails.medium.url, alt: '' }), h('b', { html: it.snippet.title }), h('span', { class: 'muted small' }, it.snippet.channelTitle)))));
    } catch (e) { out.replaceChildren(empty('検索できませんでした: ' + e.message)); if (/API key|400|403/.test(e.message)) keys.set('youtube', ''); }
  };
  const inp = h('input', { value: q || '', placeholder: 'キーワード、または YouTubeのURL', onkeydown: (e) => e.key === 'Enter' && search(inp.value) });
  const rec = LSX.get('nb.vhist', []);
  root.append(section('動画', h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '220px' } }, inp), h('button', { class: 'btn primary', onclick: () => search(inp.value) }, '検索 / 再生'))), player, out,
    rec.length ? section('最近見た動画', h('div', { class: 'vids' }, rec.slice(0, 8).map(r => h('div', { class: 'vid', onclick: () => play(r.id) }, h('img', { src: `https://i.ytimg.com/vi/${r.id}/mqdefault.jpg`, alt: '' }))))) : null);
  if (q) search(q);
}

/* ---------- Wikipedia ---------- */
async function wikiBlock(box, q) {
  loading(box);
  try {
    const d = await j('https://ja.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=' + encodeURIComponent(q));
    const items = d.query.search; if (!items.length) { box.replaceChildren(empty('記事が見つかりません')); return; }
    const s = await j('https://ja.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(items[0].title)).catch(() => null);
    box.replaceChildren(
      s && h('div', { class: 'row', style: { alignItems: 'flex-start', flexWrap: 'nowrap' } }, s.thumbnail && h('img', { src: s.thumbnail.source, style: { width: '110px', borderRadius: '10px' }, alt: '' }), h('div', h('b', s.title), h('p', s.extract), h('a', { href: s.content_urls.desktop.page, target: IS_DESKTOP ? '_self' : '_blank', rel: 'noopener' }, '記事を開く'))),
      h('div', { class: 'list' }, items.slice(1).map(i => h('a', { href: 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(i.title), target: IS_DESKTOP ? '_self' : '_blank', rel: 'noopener' }, h('div', { class: 't' }, h('b', i.title), h('div', { class: 's', html: i.snippet.replace(/<(?!\/?span)[^>]*>/g, '') }))))));
  } catch (e) { box.replaceChildren(empty('取得できませんでした: ' + e.message)); }
}
export function pageWiki(root, q) {
  setQ(q); const box = h('div'); const inp = h('input', { value: q || '', placeholder: '調べたい言葉', onkeydown: (e) => { if (e.key === 'Enter') { store.addSearch(inp.value); wikiBlock(box, inp.value); } } });
  root.append(section('Wikipedia', h('div', { class: 'row' }, h('div', { style: { flex: 1 } }, inp), h('button', { class: 'btn primary', onclick: () => wikiBlock(box, inp.value) }, '検索'), h('button', { class: 'btn', onclick: async () => { const r = await j('https://ja.wikipedia.org/api/rest_v1/page/random/summary'); inp.value = r.title; wikiBlock(box, r.title); } }, 'ランダム'))), section('', box));
  if (q) wikiBlock(box, q); else box.replaceChildren(empty('言葉を入力してください'));
}

/* ---------- ニュース ---------- */
export async function fetchNews(q, topic, n = 15) {
  const base = q ? 'https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=ja&gl=JP&ceid=JP:ja' : (topic && topic !== 'TOP' ? `https://news.google.com/rss/headlines/section/topic/${topic}?hl=ja&gl=JP&ceid=JP:ja` : 'https://news.google.com/rss?hl=ja&gl=JP&ceid=JP:ja');
  try { const d = await j('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(base)); if (d.items?.length) return d.items.slice(0, n).map(i => ({ title: i.title, link: i.link, date: i.pubDate, src: i.author || '' })); } catch { }
  const t = await (await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(base))).text();
  const x = new DOMParser().parseFromString(t, 'text/xml');
  return [...x.querySelectorAll('item')].slice(0, n).map(i => ({ title: i.querySelector('title')?.textContent, link: i.querySelector('link')?.textContent, date: i.querySelector('pubDate')?.textContent, src: i.querySelector('source')?.textContent || '' }));
}
export function newsList(items) { return h('div', { class: 'list' }, items.map(i => h('a', { href: i.link, target: IS_DESKTOP ? '_self' : '_blank', rel: 'noopener', style: { color: 'var(--tx)' } }, h('div', { class: 't' }, h('b', { style: { whiteSpace: 'normal' } }, i.title), h('div', { class: 's' }, (i.src || '') + ' ' + (i.date ? U.fmtDate(i.date.replace(' ', 'T') + (i.date.includes('T') ? '' : 'Z')) : '')))))); }
export function pageNews(root, q) {
  setQ(q); const topics = [['TOP', 'トップ'], ['NATION', '国内'], ['WORLD', '国際'], ['BUSINESS', '経済'], ['TECHNOLOGY', 'テクノロジー'], ['ENTERTAINMENT', 'エンタメ'], ['SPORTS', 'スポーツ'], ['SCIENCE', '科学'], ['HEALTH', '健康']];
  let topic = 'TOP'; const out = h('div'); const tb = h('div', { class: 'row' });
  const load = async () => { loading(out); tb.replaceChildren(...topics.map(([k, l]) => h('button', { class: 'chip' + (k === topic && !q ? ' ok' : ''), onclick: () => { q = ''; topic = k; load(); } }, l))); try { out.replaceChildren(newsList(await fetchNews(q, topic, 30))); } catch (e) { out.replaceChildren(empty('ニュースを取得できませんでした: ' + e.message)); } };
  const inp = h('input', { value: q || '', placeholder: 'ニュースを検索', onkeydown: (e) => { if (e.key === 'Enter') { q = inp.value; load(); } } });
  root.append(section('ニュース', h('div', { class: 'col' }, inp, tb)), section('', out)); load();
}

/* ---------- 天気 ---------- */
const WC = { 0: '快晴', 1: '晴れ', 2: 'くもり時々晴れ', 3: 'くもり', 45: '霧', 48: '霧', 51: '弱い霧雨', 53: '霧雨', 55: '強い霧雨', 61: '小雨', 63: '雨', 65: '大雨', 71: '小雪', 73: '雪', 75: '大雪', 80: 'にわか雨', 81: 'にわか雨', 82: '激しいにわか雨', 95: '雷雨', 96: '雷雨(ひょう)', 99: '雷雨(ひょう)' };
const WI = (c) => c === 0 || c === 1 ? '☀' : c === 2 ? '⛅' : c === 3 ? '☁' : c >= 45 && c < 50 ? '🌫' : c >= 51 && c < 70 || c >= 80 && c < 90 ? '☂' : c >= 70 && c < 80 ? '❄' : c >= 95 ? '⚡' : '·';
export async function fetchWeather(city) {
  let lat, lon, name = city;
  const m = city.match(/^(-?\d+\.?\d*),\s*(-?\d+\.?\d*)$/);
  if (m) { lat = +m[1]; lon = +m[2]; name = '現在地'; }
  else { const g = await j('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ja&name=' + encodeURIComponent(city)); if (!g.results?.[0]) throw new Error('場所が見つかりません'); ({ latitude: lat, longitude: lon, name } = g.results[0]); }
  const d = await j(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`);
  return { name, d };
}
export function wxView(w, full) {
  const c = w.d.current; const el = h('div', h('div', { class: 'wx' }, h('div', { class: 'big' }, WI(c.weather_code) + ' ' + Math.round(c.temperature_2m) + '°'), h('div', h('b', w.name), h('div', { class: 'muted small' }, (WC[c.weather_code] || '') + ' / 体感' + Math.round(c.apparent_temperature) + '° / 湿度' + c.relative_humidity_2m + '% / 風' + c.wind_speed_10m + 'km/h'))));
  if (full) el.append(h('div', { class: 'days' }, w.d.daily.time.map((t, i) => h('div', h('div', { class: 'muted' }, t.slice(5).replace('-', '/')), h('div', { style: { fontSize: '1.5rem' } }, WI(w.d.daily.weather_code[i])), h('div', Math.round(w.d.daily.temperature_2m_max[i]) + '° / ' + Math.round(w.d.daily.temperature_2m_min[i]) + '°'), h('div', { class: 'muted' }, '☂' + (w.d.daily.precipitation_probability_max[i] ?? '-') + '%')))));
  return el;
}
export function pageWeather(root, q) {
  setQ(''); const out = h('div'); const inp = h('input', { value: q || store.setting('weatherCity'), placeholder: '都市名', onkeydown: (e) => e.key === 'Enter' && go(inp.value) });
  const go = async (c) => { loading(out); try { out.replaceChildren(wxView(await fetchWeather(c), true)); } catch (e) { out.replaceChildren(empty(e.message)); } };
  root.append(section('天気', h('div', { class: 'row' }, h('div', { style: { flex: 1 } }, inp), h('button', { class: 'btn primary', onclick: () => go(inp.value) }, '表示'), h('button', { class: 'btn', onclick: () => navigator.geolocation?.getCurrentPosition(p => go(p.coords.latitude + ',' + p.coords.longitude), () => toast('現在地を取得できません')) }, '現在地'), h('button', { class: 'btn', onclick: () => { store.setSetting('weatherCity', inp.value); toast('ホームの天気に設定しました'); } }, 'ホームに設定'))), section('', out)); go(inp.value);
}

/* ---------- 翻訳 ---------- */
export function pageTranslate(root, q) {
  setQ(''); const L = [['ja', '日本語'], ['en', '英語'], ['zh-CN', '中国語'], ['ko', '韓国語'], ['fr', 'フランス語'], ['de', 'ドイツ語'], ['es', 'スペイン語'], ['it', 'イタリア語'], ['pt', 'ポルトガル語'], ['ru', 'ロシア語']];
  const opt = (v) => L.map(([k, n]) => h('option', { value: k, selected: k === v }, n));
  const from = h('select', opt('ja')), to = h('select', opt('en')); const src = h('textarea', { rows: 6, placeholder: '翻訳したい文章' }, q || ''); const dst = h('textarea', { rows: 6, readonly: true });
  const run = async (viaAI) => {
    const t = src.value.trim(); if (!t) return; dst.value = '翻訳中…';
    try {
      if (viaAI) dst.value = await gemini(t, { sys: `次の文章を${L.find(x => x[0] === to.value)[1]}に翻訳し、翻訳文だけを出力してください。` });
      else { const d = await j(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t.slice(0, 480))}&langpair=${from.value}|${to.value}`); dst.value = d.responseData.translatedText; }
    } catch (e) { dst.value = 'エラー: ' + e.message; }
  };
  root.append(section('翻訳', h('div', { class: 'grid g2' }, h('div', { class: 'col' }, from, src), h('div', { class: 'col' }, to, dst)),
    h('div', { class: 'row', style: { marginTop: '.7rem' } }, h('button', { class: 'btn primary', onclick: () => run(false) }, '翻訳'), h('button', { class: 'btn', onclick: () => run(true) }, 'AIで翻訳'),
      h('button', { class: 'btn', onclick: () => { const a = from.value; from.value = to.value; to.value = a; const t = src.value; src.value = dst.value; dst.value = t; } }, '入れ替え'),
      h('button', { class: 'btn', onclick: () => copy(dst.value) }, 'コピー'),
      h('button', { class: 'btn', onclick: () => { const u = new SpeechSynthesisUtterance(dst.value); u.lang = to.value; speechSynthesis.speak(u); } }, '読み上げ'))));
  if (q) run(false);
}
