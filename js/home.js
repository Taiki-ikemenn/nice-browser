import { store, U, devices, account, IS_DESKTOP } from './core.js';
import { h, toast, promptBox, favImg, section, empty, openUrl } from './ui.js';
import { fetchWeather, wxView } from './search.js';
import { fetchNews, newsList } from './nice.js';
import { makeOmni } from './omni.js';

const SEED = [['YouTube', 'https://www.youtube.com/'], ['Google', 'https://www.google.com/'], ['Gmail', 'https://mail.google.com/'], ['GitHub', 'https://github.com/'], ['Wikipedia', 'https://ja.wikipedia.org/'], ['Amazon', 'https://www.amazon.co.jp/'], ['Yahoo!ニュース', 'https://news.yahoo.co.jp/'], ['Googleマップ', 'https://www.google.com/maps']];
const WD = '日月火水木金土';
function wareki(d) { const y = d.getFullYear(); const e = y >= 2019 ? '令和' + (y - 2018) : y >= 1989 ? '平成' + (y - 1988) : '昭和' + (y - 1925); return e.replace(/(\D)1$/, '$1元') + '年'; }

export function pageHome(root) {
  const S = store.allSettings(), W = S.widgets;
  if (!S.qInit && store.live('quick').length === 0) { SEED.forEach(([title, url]) => store.addItem('quick', { title, url })); store.setSetting('qInit', true); }
  const clock = h('div', { class: 'clock' }), date = h('div', { class: 'date' }), greet = h('div', { class: 'greet' });
  const tick = () => { const d = new Date(); const hh = d.getHours(); clock.textContent = S.clock24 ? String(hh).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : ((hh % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + (hh < 12 ? ' AM' : ' PM'); date.textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日(' + WD[d.getDay()] + ') ' + wareki(d); greet.textContent = (hh < 5 ? 'こんばんは' : hh < 11 ? 'おはようございます' : hh < 18 ? 'こんにちは' : 'こんばんは') + (S.greetName ? '、' + S.greetName + 'さん' : ''); };
  tick(); const id = setInterval(tick, 10000); root._cleanup = () => clearInterval(id);
  const om = makeOmni({ big: true, id: 'omni-big' }); om.el.classList.add('bigsearch');
  root.append(h('div', { class: 'hero' }, W.clock && h('div', clock, date, greet), om.el));
  // quick links
  let edit = false; const qbox = h('div', { class: 'card' });
  const drawQ = () => {
    const list = store.live('quick');
    qbox.replaceChildren(h('div', { class: 'row sp' }, h('h2', 'クイックリンク'), h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { edit = !edit; drawQ(); } }, edit ? '完了' : '編集'))),
      h('div', { class: 'quick' }, list.map((q, i) => h('a', { class: 'qi', href: q.url, target: IS_DESKTOP ? '_self' : (S.openInNewTab ? '_blank' : '_self'), rel: 'noopener', onclick: (e) => { if (edit) e.preventDefault(); } }, favImg(q.url), h('span', q.title || U.host(q.url)),
        edit && h('div', { class: 'row', style: { gap: '.2rem' } }, h('button', { class: 'btn sm', onclick: (e) => { e.preventDefault(); moveQ(q.id, -1); } }, '◀'), h('button', { class: 'btn sm', onclick: (e) => { e.preventDefault(); moveQ(q.id, 1); } }, '▶'), h('button', { class: 'btn sm', onclick: async (e) => { e.preventDefault(); const r = await promptBox('編集', [{ name: 'title', label: '名前', value: q.title }, { name: 'url', label: 'URL', value: q.url }]); if (r) store.updItem('quick', q.id, { title: r.title, url: r.url }); } }, '✎'), h('button', { class: 'btn sm danger', onclick: (e) => { e.preventDefault(); store.delItem('quick', q.id); } }, '×')))),
        h('a', { class: 'qi', href: '#', onclick: async (e) => { e.preventDefault(); const r = await promptBox('クイックリンクを追加', [{ name: 'title', label: '名前' }, { name: 'url', label: 'URL', ph: 'https://' }]); if (r && r.url) { const u = /^https?:/i.test(r.url) ? r.url : 'https://' + r.url; store.addItem('quick', { title: r.title || U.host(u), url: u }); } } }, h('div', { class: 'fav', style: { width: '34px', height: '34px', display: 'grid', placeItems: 'center', fontSize: '1.4rem' } }, '+'), h('span', '追加'))));
  };
  const moveQ = (id, d) => { const arr = store.data.quick; const live = arr.filter(x => !x.del); const i = live.findIndex(x => x.id === id), j = i + d; if (j < 0 || j >= live.length) return; const a = arr.indexOf(live[i]), b = arr.indexOf(live[j]);[arr[a], arr[b]] = [arr[b], arr[a]]; store.updItem('quick', id, {}); };
  drawQ(); root.append(qbox);
  { const oq = store.on((w) => { if (w === 'quick' || w === 'sync' || w === 'remote-tab' || w === 'all') drawQ(); }); const oc = root._cleanup; root._cleanup = () => { oc(); oq(); }; }
  const grid = h('div', { class: 'grid g2' }); root.append(grid);
  // inbox
  if (W.inbox) { const ib = h('div'); const card = section('他の端末から届いたページ', ib); card.style.display = 'none'; grid.append(card); const off = devices.onInbox((items) => { const un = items.filter(x => !x.read); card.style.display = un.length ? '' : 'none'; ib.replaceChildren(h('div', { class: 'list' }, un.slice(0, 5).map(x => h('a', { href: x.url, onclick: () => devices.markRead(x.id) }, favImg(x.url), h('div', { class: 't' }, h('b', x.title), h('div', { class: 's' }, x.fromName || '')))))); }); const o = root._cleanup; root._cleanup = () => { o(); off(); }; }
  // weather
  if (W.weather) { const b = h('div', { class: 'muted' }, '読み込み中…'); grid.append(section('天気', b, h('a', { href: '#/weather', class: 'small' }, '週間予報'))); fetchWeather(S.weatherCity).then(w => b.replaceChildren(wxView(w))).catch(e => b.textContent = '取得できません(' + e.message + ')'); }
  // news
  if (W.news) { const b = h('div', { class: 'muted' }, '読み込み中…'); grid.append(section('ニュース', b, h('a', { href: '#/news', class: 'small' }, 'もっと見る'))); fetchNews(S.newsQuery, 'TOP', 6).then(i => b.replaceChildren(newsList(i))).catch(() => b.textContent = '取得できません'); }
  // frequent
  if (W.frequent) { const f = store.frequent(8); grid.append(section('よく見るサイト', f.length ? h('div', { class: 'list' }, f.map(x => h('a', { href: x.url, style: { color: 'var(--tx)' } }, favImg(x.url), h('div', { class: 't' }, h('b', x.title), h('div', { class: 's' }, x.host)), h('span', { class: 'tag' }, x.n + '回')))) : empty('履歴がたまるとここに表示されます'))); }
  // bookmarks
  if (W.bookmarks) { const bm = store.live('bookmarks').sort((a, b) => b.u - a.u).slice(0, 7); grid.append(section('最近のブックマーク', bm.length ? h('div', { class: 'list' }, bm.map(x => h('a', { href: x.url, style: { color: 'var(--tx)' } }, favImg(x.url), h('div', { class: 't' }, h('b', x.title), h('div', { class: 's' }, U.host(x.url)))))) : empty('★を押して保存したページが並びます'), h('a', { href: '#/bookmarks', class: 'small' }, 'すべて見る'))); }
  // notes
  if (W.notes) { const t = h('textarea', { rows: 6, placeholder: 'メモ(アカウントで同期)' }, store.data.notes?.text || ''); t.addEventListener('input', U.debounce(() => store.setNotes(t.value), 700)); grid.append(section('メモ', t)); }
  // todo
  if (W.todo) {
    const box = h('div'); const draw = () => { const list = store.live('todos'); const inp = h('input', { placeholder: 'やること(Enterで追加)', onkeydown: (e) => { if (e.key === 'Enter' && inp.value.trim()) { store.addItem('todos', { text: inp.value.trim(), done: false }); } } }); box.replaceChildren(inp, ...list.map(t => h('div', { class: 'todo' + (t.done ? ' done' : '') }, h('input', { type: 'checkbox', checked: t.done, onchange: (e) => store.updItem('todos', t.id, { done: e.target.checked }) }), h('span', t.text), h('button', { class: 'btn sm ghost', onclick: () => store.delItem('todos', t.id) }, '×'))), list.some(t => t.done) && h('button', { class: 'btn sm', style: { marginTop: '.5rem' }, onclick: () => list.filter(t => t.done).forEach(t => store.delItem('todos', t.id)) }, '完了を削除')); };
    draw(); grid.append(section('ToDo', box)); const o = store.on((w) => { if (w === 'todos' || w === 'sync' || w === 'remote-tab') draw(); }); const oc = root._cleanup; root._cleanup = () => { oc(); o(); };
  }
  // calendar
  if (W.calendar) {
    let ym = new Date(); ym.setDate(1); const box = h('div'); const draw = () => { const y = ym.getFullYear(), m = ym.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(); const now = new Date(); const cells = []; for (let i = 0; i < first; i++) cells.push(h('td')); for (let d = 1; d <= days; d++) cells.push(h('td', { class: (now.getFullYear() === y && now.getMonth() === m && now.getDate() === d) ? 'td' : '' }, d)); const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(h('tr', cells.slice(i, i + 7))); box.replaceChildren(h('div', { class: 'row sp' }, h('button', { class: 'btn sm', onclick: () => { ym.setMonth(m - 1); draw(); } }, '◀'), h('b', y + '年' + (m + 1) + '月'), h('button', { class: 'btn sm', onclick: () => { ym.setMonth(m + 1); draw(); } }, '▶')), h('table', { class: 'cal' }, h('tr', [...WD].map(w => h('th', w))), rows)); }; draw(); grid.append(section('カレンダー', box));
  }
}
