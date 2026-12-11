/* nice browser 独自の検索(サイト内に結果を表示。Google等は使わない) */
import { store, U, LSX, IS_DESKTOP } from './core.js';
import { h, section, empty, tabs, toast } from './ui.js';
import { j, setQ, loading, pageVideo as ytVideo, pageImage } from './search.js';

const tgt = IS_DESKTOP ? '_self' : '_blank';
const strip = (s) => { const d = document.createElement('div'); d.innerHTML = String(s || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const withTimeout = (p, ms = 9000) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('時間切れ')), ms))]);
const enc = encodeURIComponent;

/* ---------- ウェブ検索の検索元 ---------- */
const SOURCES = [
  { id: 'wikipedia', name: 'Wikipedia', run: async (q) => (await j('https://ja.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=8&srsearch=' + enc(q))).query.search.map(i => ({ title: i.title, url: 'https://ja.wikipedia.org/wiki/' + enc(i.title.replace(/ /g, '_')), snip: strip(i.snippet) })) },
  { id: 'marginalia', name: 'Marginalia', run: async (q) => (await j('https://api.marginalia.nu/public/search/' + enc(q) + '?count=8')).results.map(i => ({ title: strip(i.title), url: i.url, snip: strip(i.description) })) },
  { id: 'qiita', name: 'Qiita', run: async (q) => (await j('https://qiita.com/api/v2/items?per_page=6&query=' + enc(q))).map(i => ({ title: i.title, url: i.url, snip: strip(i.body).slice(0, 140) })) },
  { id: 'stackoverflow', name: 'Stack Overflow', only: (q) => /[a-z]/i.test(q), run: async (q) => (await j('https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&site=stackoverflow&pagesize=5&q=' + enc(q))).items.map(i => ({ title: strip(i.title), url: i.link, snip: (i.tags || []).join(' / ') })) },
  { id: 'github', name: 'GitHub', only: (q) => /[a-z]/i.test(q), run: async (q) => (await j('https://api.github.com/search/repositories?per_page=5&q=' + enc(q))).items.map(i => ({ title: i.full_name, url: i.html_url, snip: i.description || '' })) },
  { id: 'hn', name: 'Hacker News', only: (q) => /[a-z]/i.test(q), run: async (q) => (await j('https://hn.algolia.com/api/v1/search?hitsPerPage=5&tags=story&query=' + enc(q))).hits.filter(i => i.url).map(i => ({ title: i.title, url: i.url, snip: i.points + ' points' })) },
  { id: 'archive', name: 'Internet Archive', run: async (q) => (await j('https://archive.org/advancedsearch.php?output=json&rows=5&fl[]=identifier&fl[]=title&fl[]=description&q=' + enc(q))).response.docs.map(i => ({ title: i.title, url: 'https://archive.org/details/' + i.identifier, snip: strip(Array.isArray(i.description) ? i.description[0] : i.description).slice(0, 140) })) }
];

/* あなたのデータ(ブックマーク・履歴・メモ)から探す */
function localResults(q) {
  const lq = q.toLowerCase(); const out = [];
  store.live('bookmarks').filter(b => !b.folder && (b.title + ' ' + b.url).toLowerCase().includes(lq)).slice(0, 5).forEach(b => out.push({ title: b.title || b.url, url: b.url, snip: 'ブックマーク', src: '自分' }));
  store.liveHist().filter(x => (x.title + ' ' + x.url).toLowerCase().includes(lq)).slice(-20).reverse().slice(0, 5).forEach(x => out.push({ title: x.title || x.url, url: x.url, snip: '履歴', src: '自分' }));
  const seen = new Set(); return out.filter(r => !seen.has(r.url) && seen.add(r.url));
}
const resultCard = (r) => h('div', { class: 'res', style: { padding: '.55rem 0', borderBottom: '1px solid var(--line)' } },
  h('div', { class: 'muted small' }, (r.src || host(r.url)) + ' ・ ' + host(r.url)),
  h('a', { href: r.url, target: tgt, rel: 'noopener', style: { fontSize: '1.05em', color: 'var(--ac)', fontWeight: 600 } }, r.title || r.url),
  r.snip && h('div', { class: 'small', style: { color: 'var(--tx2)' } }, r.snip.slice(0, 180)));

const SECTION_TABS = [['/web', 'ナイス検索'], ['/google', 'Google'], ['/image', '画像'], ['/video', '動画'], ['/news', 'ニュース'], ['/map', '地図'], ['/ai', 'AI'], ['/wiki', '辞典']];
const subNav = (cur, q) => h('div', { class: 'row', style: { marginBottom: '.4rem' } }, SECTION_TABS.map(([r, l]) => h('a', { class: 'chip' + (r === cur ? ' ok' : ''), href: '#' + r + (q ? '?q=' + enc(q) : '') }, l)));

export function pageWeb(root, q) {
  setQ(q);
  if (!q) { root.append(section('ナイス検索', h('p', { class: 'muted' }, '上の検索ボックスに言葉を入れると、このサイトの中に結果が出ます。'), h('p', { class: 'muted small' }, '！ai / ！img / ！v / ！m / ！n / ！w / ！tr / ！wx でそれぞれのページへ移動できます。'))); return; }
  store.addSearch(q);
  root.append(subNav('/web', q));
  const answer = h('div'); const mine = h('div'); const list = h('div'); const status = h('p', { class: 'muted small' });
  const imgBox = h('div'); const vidBox = h('div'); const newsBox = h('div');
  root.append(answer, mine, section('ウェブの結果 「' + q + '」', list, status), section('画像', imgBox, h('a', { class: 'small', href: '#/image?q=' + enc(q) }, 'もっと見る')), section('動画', vidBox, h('a', { class: 'small', href: '#/video?q=' + enc(q) }, 'もっと見る')), section('ニュース', newsBox, h('a', { class: 'small', href: '#/news?q=' + enc(q) }, 'もっと見る')));
  // 自分のデータ
  const lr = localResults(q); if (lr.length) mine.append(section('自分のブックマーク・履歴', ...lr.map(resultCard)));
  // 答え (Wikipedia要約)
  j('https://ja.wikipedia.org/api/rest_v1/page/summary/' + enc(q)).then(s => {
    if (s && s.extract && s.type !== 'disambiguation') answer.append(section(s.title, h('div', { class: 'row', style: { alignItems: 'flex-start', flexWrap: 'nowrap' } }, s.thumbnail && h('img', { src: s.thumbnail.source, alt: '', style: { width: '110px', borderRadius: '10px' } }), h('div', h('p', s.extract), h('a', { class: 'small', href: s.content_urls?.desktop?.page, target: tgt, rel: 'noopener' }, 'Wikipediaで読む')))));
  }).catch(() => { });
  // 各検索元
  const active = SOURCES.filter(s => !s.only || s.only(q)); const results = {}; const failed = []; let done = 0;
  const redraw = () => {
    const lists = active.map(s => results[s.id] || []); const mix = []; const seen = new Set();
    for (let i = 0; mix.length < 40; i++) { let any = false; lists.forEach((l, k) => { const r = l[i]; if (r) { any = true; const key = r.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); if (!seen.has(key)) { seen.add(key); mix.push({ ...r, src: active[k].name }); } } }); if (!any) break; }
    list.replaceChildren(...(mix.length ? mix.map(resultCard) : [empty(done < active.length ? '探しています…' : '見つかりませんでした。言葉を変えてみてください。')]));
    status.textContent = done < active.length ? '検索中 ' + done + '/' + active.length : '検索元 ' + (active.length - failed.length) + '/' + active.length + (failed.length ? '(取得できなかった: ' + failed.join('、') + ')' : '');
  };
  redraw();
  active.forEach(s => withTimeout(s.run(q)).then(r => { results[s.id] = r.filter(x => x.url && x.title); }).catch(() => { failed.push(s.name); }).finally(() => { done++; redraw(); }));
  // 画像・動画・ニュースのプレビュー
  imageBlock(imgBox, q, 8); peertube(q, 6).then(v => vidBox.replaceChildren(vidGrid(v, (x) => { location.hash = '#/video?q=' + enc(q); }))).catch(e => vidBox.replaceChildren(empty('動画を取得できませんでした')));
  fetchNews(q, 'TOP', 5).then(n => newsBox.replaceChildren(n.length ? newsList(n) : empty('ニュースはありません'))).catch(() => newsBox.replaceChildren(empty('ニュースを取得できませんでした')));
}

/* ---------- 画像 (Openverse) ---------- */
async function imageBlock(box, q, n) {
  loading(box);
  try {
    const d = await j('https://api.openverse.org/v1/images/?q=' + enc(q) + '&page_size=' + n);
    if (!d.results.length) { box.replaceChildren(empty('見つかりませんでした')); return; }
    box.replaceChildren(h('div', { class: 'imgs' }, d.results.map(r => h('a', { href: r.foreign_landing_url || r.url, target: tgt, rel: 'noopener' }, h('img', { src: r.thumbnail || r.url, loading: 'lazy', alt: r.title || '' })))));
  } catch (e) { box.replaceChildren(empty('画像を取得できませんでした')); }
}

/* ---------- ニュース (Yahoo!ニュース / NHK / GDELT) ---------- */
const YT = { TOP: 'top-picks', NATION: 'domestic', WORLD: 'world', BUSINESS: 'business', TECHNOLOGY: 'it', ENTERTAINMENT: 'entertainment', SPORTS: 'sports', SCIENCE: 'science', HEALTH: 'life' };
const NHK = { TOP: 'cat0', NATION: 'cat1', WORLD: 'cat6', BUSINESS: 'cat5', TECHNOLOGY: 'cat3', ENTERTAINMENT: 'cat2', SPORTS: 'cat7', SCIENCE: 'cat3', HEALTH: 'cat0' };
async function rss(url, srcName, n) {
  try { const d = await j('https://api.rss2json.com/v1/api.json?rss_url=' + enc(url)); if (d.items?.length) return d.items.slice(0, n).map(i => ({ title: i.title, link: i.link, date: i.pubDate, src: srcName })); } catch { }
  const t = await (await fetch('https://api.allorigins.win/raw?url=' + enc(url))).text(); const x = new DOMParser().parseFromString(t, 'text/xml');
  return [...x.querySelectorAll('item')].slice(0, n).map(i => ({ title: i.querySelector('title')?.textContent, link: i.querySelector('link')?.textContent, date: (i.querySelector('pubDate')?.textContent || '') && new Date(i.querySelector('pubDate').textContent).toISOString().slice(0, 19).replace('T', ' '), src: srcName }));
}
export async function fetchNews(q, topic, n = 15) {
  if (q) {
    const d = await j('https://api.gdeltproject.org/api/v2/doc/doc?mode=artlist&format=json&sort=datedesc&maxrecords=' + Math.max(n, 20) + '&query=' + enc(q + ' sourcelang:jpn'));
    return (d.articles || []).slice(0, n).map(a => { const s = a.seendate || ''; return { title: a.title, link: a.url, src: a.domain, date: s.length >= 15 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}` : '' }; });
  }
  const jobs = [rss('https://news.yahoo.co.jp/rss/topics/' + (YT[topic] || 'top-picks') + '.xml', 'Yahoo!ニュース', n), rss('https://www3.nhk.or.jp/rss/news/' + (NHK[topic] || 'cat0') + '.xml', 'NHK', n)];
  const rs = await Promise.allSettled(jobs); const lists = rs.filter(r => r.status === 'fulfilled').map(r => r.value);
  if (!lists.length) throw new Error('ニュースを取得できませんでした');
  const out = []; for (let i = 0; out.length < n; i++) { let any = false; lists.forEach(l => { if (l[i] && out.length < n) { out.push(l[i]); any = true; } }); if (!any) break; }
  return out;
}
export function newsList(items) { return h('div', { class: 'list' }, items.map(i => h('a', { href: i.link, target: tgt, rel: 'noopener', style: { color: 'var(--tx)' } }, h('div', { class: 't' }, h('b', { style: { whiteSpace: 'normal' } }, i.title), h('div', { class: 's' }, (i.src || '') + ' ' + (i.date ? U.fmtDate(i.date.replace(' ', 'T') + (i.date.includes('T') ? '' : 'Z')) : '')))))); }
export function pageNews(root, q) {
  setQ(q); const topics = [['TOP', 'トップ'], ['NATION', '国内'], ['WORLD', '国際'], ['BUSINESS', '経済'], ['TECHNOLOGY', 'IT'], ['ENTERTAINMENT', 'エンタメ'], ['SPORTS', 'スポーツ'], ['SCIENCE', '科学']];
  let topic = 'TOP'; const out = h('div'); const tb = h('div', { class: 'row' });
  const load = async () => { loading(out); tb.replaceChildren(...topics.map(([k, l]) => h('button', { class: 'chip' + (k === topic && !q ? ' ok' : ''), onclick: () => { q = ''; inp.value = ''; topic = k; load(); } }, l))); try { const n = await fetchNews(q, topic, 30); out.replaceChildren(n.length ? newsList(n) : empty('ニュースがありません')); } catch (e) { out.replaceChildren(empty(e.message)); } };
  const inp = h('input', { value: q || '', placeholder: 'ニュースを検索', onkeydown: (e) => { if (e.key === 'Enter') { q = inp.value.trim(); if (q) store.addSearch(q); load(); } } });
  root.append(subNav('/news', q), section('ニュース', h('div', { class: 'col' }, inp, tb), h('p', { class: 'muted small' }, '出典: Yahoo!ニュース / NHK(トップ・分野別)、GDELT(キーワード検索)')), section('', out)); load();
}

/* ---------- 動画 (PeerTube / Internet Archive / YouTube) ---------- */
async function peertube(q, n = 24) {
  const d = await j('https://sepiasearch.org/api/v1/search/videos?count=' + n + '&search=' + enc(q));
  return (d.data || []).map(v => ({ title: v.name, thumb: v.thumbnailUrl || (v.previewPath && new URL(v.previewPath, v.url).href), embed: v.embedUrl, url: v.url, by: v.channel?.displayName || v.account?.displayName || '', dur: v.duration }));
}
async function archiveVideos(q, n = 24) {
  const d = await j('https://archive.org/advancedsearch.php?output=json&rows=' + n + '&fl[]=identifier&fl[]=title&q=' + enc('(' + q + ') AND mediatype:movies'));
  return d.response.docs.map(v => ({ title: v.title, thumb: 'https://archive.org/services/img/' + v.identifier, embed: 'https://archive.org/embed/' + v.identifier, url: 'https://archive.org/details/' + v.identifier, by: 'Internet Archive' }));
}
const fmtDur = (s) => s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '';
function vidGrid(list, onPick) {
  if (!list.length) return empty('見つかりませんでした');
  return h('div', { class: 'vids' }, list.map(v => h('div', { class: 'vid', onclick: () => onPick(v) }, h('img', { src: v.thumb, alt: '', loading: 'lazy' }), h('div', { class: 'vt' }, h('b', v.title), h('div', { class: 'muted small' }, (v.by || '') + ' ' + fmtDur(v.dur))))));
}
export function pageVideo(root, q) {
  setQ(q); let mode = 'p'; const body = h('div'); const player = h('div'); const out = h('div'); const tabBox = h('div');
  const inp = h('input', { value: q || '', placeholder: 'キーワード', onkeydown: (e) => e.key === 'Enter' && go() });
  const play = (v) => { player.replaceChildren(h('iframe', { class: 'player', src: v.embed, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'no-referrer' }), h('p', h('b', v.title), h('br'), h('a', { class: 'small', href: v.url, target: tgt, rel: 'noopener' }, '元のページで開く'))); player.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  const go = async () => {
    const s = inp.value.trim(); if (!s) { out.replaceChildren(empty('キーワードを入力してください')); return; } store.addSearch(s);
    loading(out); try { const l = mode === 'p' ? await peertube(s) : await archiveVideos(s); out.replaceChildren(vidGrid(l, play)); } catch (e) { out.replaceChildren(empty('取得できませんでした: ' + e.message)); }
  };
  const draw = () => { tabBox.replaceChildren(tabs([['p', 'PeerTube'], ['a', 'Internet Archive'], ['y', 'YouTube']], mode, (k) => { mode = k; draw(); show(); })); };
  const show = () => { body.replaceChildren(); if (mode === 'y') { player.replaceChildren(); out.replaceChildren(); ytVideo(body, inp.value.trim()); } else { body.append(section('動画', h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '220px' } }, inp), h('button', { class: 'btn primary', onclick: go }, '検索')), h('p', { class: 'muted small' }, mode === 'p' ? 'PeerTube(分散型の動画サイト)をまとめて検索します。' : 'Internet Archiveの動画を検索します。')), player, out); if (inp.value.trim()) go(); else out.replaceChildren(empty('キーワードを入力してください')); } };
  root.append(subNav('/video', q), tabBox, body); draw(); show();
}

/* ---------- 地図 (OpenStreetMap + Leaflet、経路はOSRM) ---------- */
let leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletP) return leafletP;
  leafletP = new Promise((res, rej) => {
    const base = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
    const c = h('link', { rel: 'stylesheet', href: base + 'leaflet.min.css' }); document.head.append(c);
    const s = h('script', { src: base + 'leaflet.min.js' }); s.onload = () => res(window.L); s.onerror = () => { leafletP = null; rej(new Error('地図の部品を読み込めませんでした')); }; document.head.append(s);
  });
  return leafletP;
}
const geocode = async (q, bounds) => j('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ja&q=' + enc(q) + (bounds ? '&bounded=1&viewbox=' + bounds : ''));
const ROUTE = { driving: ['routed-car', '車'], foot: ['routed-foot', '徒歩'], bike: ['routed-bike', '自転車'] };
export function pageMap(root, q) {
  setQ(q); const mapEl = h('div', { style: { height: '62vh', borderRadius: '14px', border: '1px solid var(--line)' } }); const info = h('div', { class: 'small', style: { marginTop: '.5rem' } }); const listEl = h('div', { class: 'list' });
  let L, map, layer, routeLayer; let mode = 'search'; let prof = 'driving'; let dest = null;
  const inp = h('input', { value: q || '', placeholder: '場所・住所・お店', onkeydown: (e) => e.key === 'Enter' && search(inp.value) });
  const fromI = h('input', { placeholder: '出発地(空欄で現在地)', style: { display: 'none' } });
  const ready = loadLeaflet().then(l => { L = l; map = L.map(mapEl).setView([35.68, 139.76], 11); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map); layer = L.layerGroup().addTo(map); }).catch(e => { mapEl.replaceChildren(empty(e.message)); throw e; });
  ready.catch(() => { });
  const mark = (r) => { layer.clearLayers(); const m = L.marker([+r.lat, +r.lon]).addTo(layer).bindPopup(r.display_name || r.name || ''); map.setView([+r.lat, +r.lon], 16); m.openPopup(); dest = r; info.textContent = r.display_name; };
  const search = async (text, near) => {
    text = (text || '').trim(); if (!text) return; store.addSearch(text); await ready; info.textContent = '探しています…';
    try {
      let b = ''; if (near) { const bb = map.getBounds(); b = [bb.getWest(), bb.getNorth(), bb.getEast(), bb.getSouth()].join(','); }
      const r = await geocode(text, b); listEl.replaceChildren();
      if (!r.length) { info.textContent = '見つかりませんでした'; return; }
      layer.clearLayers(); r.forEach(x => L.marker([+x.lat, +x.lon]).addTo(layer).bindPopup(x.display_name));
      if (r.length === 1) mark(r[0]); else { map.fitBounds(L.latLngBounds(r.map(x => [+x.lat, +x.lon])).pad(0.2)); info.textContent = r.length + ' 件'; }
      listEl.replaceChildren(...r.map(x => h('a', { href: '#', onclick: (e) => { e.preventDefault(); mark(x); } }, h('div', { class: 't' }, h('b', x.name || x.display_name.split(',')[0]), h('div', { class: 's' }, x.display_name)))));
    } catch (e) { info.textContent = '検索できませんでした: ' + e.message; }
  };
  const here = () => new Promise((res, rej) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => rej(new Error('現在地を取得できませんでした'))) : rej(new Error('現在地に対応していません')));
  const route = async () => {
    await ready; const to = inp.value.trim(); if (!to) { info.textContent = '目的地を入力してください'; return; } info.textContent = '経路を探しています…';
    try {
      const a = fromI.value.trim() ? (await geocode(fromI.value.trim()))[0] : await here(); const b = (await geocode(to))[0];
      if (!a || !b) { info.textContent = '場所が見つかりません'; return; }
      const d = await j(`https://routing.openstreetmap.de/${ROUTE[prof][0]}/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`);
      const rt = d.routes?.[0]; if (!rt) throw new Error('経路がありません');
      layer.clearLayers(); if (routeLayer) routeLayer.remove(); routeLayer = L.geoJSON(rt.geometry, { style: { color: '#ff9f2d', weight: 6 } }).addTo(map); L.marker([+a.lat, +a.lon]).addTo(layer); L.marker([+b.lat, +b.lon]).addTo(layer); map.fitBounds(routeLayer.getBounds().pad(0.15));
      info.textContent = ROUTE[prof][1] + ' ・ ' + (rt.distance / 1000).toFixed(1) + ' km ・ 約 ' + Math.round(rt.duration / 60) + ' 分';
    } catch (e) { info.textContent = '経路を出せませんでした: ' + e.message; }
  };
  const modeBox = h('div'); const dm = () => modeBox.replaceChildren(tabs([['search', '場所を探す'], ['route', '経路']], mode, (k) => { mode = k; fromI.style.display = k === 'route' ? '' : 'none'; goBtn.textContent = k === 'route' ? '経路を出す' : '探す'; routeProf.style.display = k === 'route' ? '' : 'none'; dm(); }));
  const routeProf = h('div', { class: 'row', style: { display: 'none' } }, Object.entries(ROUTE).map(([k, v]) => h('button', { class: 'chip', onclick: () => { prof = k; if (mode === 'route') route(); } }, v[1])));
  const goBtn = h('button', { class: 'btn primary', onclick: () => mode === 'route' ? route() : search(inp.value) }, '探す');
  const near = ['コンビニ', '駅', 'カフェ', 'ATM', '駐車場', 'ガソリンスタンド', '病院', 'トイレ'];
  root.append(subNav('/map', q), section('地図(OpenStreetMap)', h('div', { class: 'col' }, modeBox, h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '200px' } }, inp), fromI, goBtn,
    h('button', { class: 'btn', onclick: async () => { try { const p = await here(); await ready; map.setView([p.lat, p.lon], 16); layer.clearLayers(); L.marker([p.lat, p.lon]).addTo(layer).bindPopup('現在地').openPopup(); } catch (e) { toast(e.message); } } }, '現在地')), routeProf,
    h('div', { class: 'row' }, near.map(n => h('button', { class: 'chip', onclick: () => { inp.value = n; mode = 'search'; dm(); search(n, true); } }, n)))), mapEl, info), listEl);
  dm(); if (q) search(q);
}

export { pageImage };

/* ---------- Google検索モード ---------- */
let cseLoaded = '';
function loadCSE(cx) {
  if (cseLoaded === cx && window.google?.search?.cse) return Promise.resolve();
  return new Promise((res, rej) => {
    window.__gcse = { parsetags: 'onload', callback: () => { cseLoaded = cx; res(); } };
    const s = h('script', { src: 'https://cse.google.com/cse.js?cx=' + enc(cx), async: true }); s.onerror = () => rej(new Error('Google検索を読み込めませんでした')); document.head.append(s);
  });
}
export function pageGoogle(root, q) {
  setQ(q); const cx = store.setting('cx'); const gurl = 'https://www.google.com/search?q=' + enc(q || '');
  root.append(subNav('/google', q));
  if (q) store.addSearch(q);
  const open = h('a', { class: 'btn primary', href: q ? gurl : 'https://www.google.com/', target: tgt, rel: 'noopener' }, 'Googleで開く');
  if (!cx) {
    root.append(section('Google検索モード', h('p', q ? '「' + q + '」をGoogleで検索します。' : '上の検索ボックスに言葉を入れてください。'), h('div', { class: 'row' }, open, h('a', { class: 'btn', href: 'https://www.google.com/search?tbm=isch&q=' + enc(q || ''), target: tgt, rel: 'noopener' }, 'Google画像')),
      h('p', { class: 'muted small' }, 'Googleの検索結果をこのサイトの中に表示するには、無料の「検索エンジンID(cx)」が必要です。programmablesearchengine.google.com で検索エンジンを作り(検索対象は「ウェブ全体」)、IDを「設定 → 検索」に入れてください。')));
    if (q && !IS_DESKTOP) { /* 自動では開かない(ポップアップブロック対策) */ }
    return;
  }
  if (!q) { root.append(section('Google検索モード', h('p', { class: 'muted' }, '上の検索ボックスに言葉を入れると、Googleの結果がこのサイトの中に出ます。'))); return; }
  const web = h('div', { class: 'gcse-searchresults-only', 'data-gname': 'nbg' });
  root.append(section('Googleの結果 「' + q + '」', web, h('div', { class: 'row' }, open)));
  loadCSE(cx).then(() => { const el = window.google?.search?.cse?.element?.getElement('nbg'); el && el.execute(q); }).catch(e => web.replaceChildren(empty(e.message)));
}
