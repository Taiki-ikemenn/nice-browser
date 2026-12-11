import { store, U, ENGINES, resolveInput, BANGS, IS_DESKTOP } from './core.js';
import { h, $, openUrl } from './ui.js';

export function go(text) {
  const eng = store.setting('engine');
  const r = resolveInput(text, eng === 'nice' ? 'google' : eng); if (!r) return;
  if (r.kind === 'page') { location.hash = '#' + r.route + '?q=' + encodeURIComponent(r.q); return; }
  if (r.kind === 'url') { openUrl(r.url, store.setting('openInNewTab')); return; }
  store.addSearch(r.q);
  if (eng === 'nice') { location.hash = '#/web?q=' + encodeURIComponent(r.q); return; }
  if (eng === 'google') { location.hash = '#/google?q=' + encodeURIComponent(r.q); return; }
  openUrl(r.url, store.setting('openInNewTab'));
}
let sr = null;
export function voice(cb) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { alert('このブラウザは音声入力に対応していません'); return; }
  if (sr) { try { sr.stop(); } catch { } } sr = new SR(); sr.lang = 'ja-JP'; sr.onresult = (e) => cb(e.results[0][0].transcript); sr.onerror = () => { }; sr.start();
}
export function makeOmni({ big = false, id } = {}) {
  const input = h('input', { id, type: 'search', placeholder: '検索 または URL を入力(！ai ！img ！v ！m ！n ！w ！tr ！wx)', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': '検索' });
  const sug = h('div', { class: 'sugg', style: { display: 'none' } });
  const eng = h('select', { 'aria-label': '検索エンジン', onchange: () => store.setSetting('engine', eng.value) }, [h('option', { value: 'nice', selected: store.setting('engine') === 'nice' }, 'このサイト'), ...Object.entries(ENGINES).map(([k, e]) => h('option', { value: k, selected: store.setting('engine') === k }, e.name))]);
  const mic = h('button', { class: 'mic', type: 'button', title: '音声検索', onclick: () => voice((t) => { input.value = t; go(t); }) }, '🎤');
  let items = [], sel = -1, tmr;
  const hide = () => { sug.style.display = 'none'; sel = -1; };
  const draw = () => { sug.replaceChildren(...items.map((it, i) => h('div', { class: i === sel ? 'sel' : '', onmousedown: (e) => { e.preventDefault(); pick(it); } }, h('span', it.icon), h('span', it.text), it.sub && h('small', it.sub)))); sug.style.display = items.length ? '' : 'none'; };
  const pick = (it) => { input.value = it.value || it.text; hide(); if (it.url) openUrl(it.url, store.setting('openInNewTab')); else go(input.value); };
  const update = () => {
    const q = input.value.trim(); clearTimeout(tmr); if (!q) { hide(); return; }
    const lq = q.toLowerCase(); items = [];
    const isBang = /^[!！]/.test(q);
    if (isBang) { const tok = q.slice(1).split(/[\s\u3000]/)[0].normalize('NFKC').toLowerCase(); Object.keys(BANGS).filter(k => k.startsWith(tok)).forEach(k => items.push({ icon: '！', text: '！' + k + ' ', sub: BANGS[k].slice(1), value: '！' + k + ' ' })); }
    store.live('bookmarks').filter(b => (b.title + b.url).toLowerCase().includes(lq)).slice(0, 3).forEach(b => items.push({ icon: '★', text: b.title || b.url, sub: U.host(b.url), url: b.url }));
    store.live('searches').filter(s => s.q.toLowerCase().includes(lq) && s.q !== q).sort((a, b) => b.ts - a.ts).slice(0, 4).forEach(s => items.push({ icon: '⏲', text: s.q }));
    store.liveHist().filter(x => (x.title + x.url).toLowerCase().includes(lq)).slice(-30).reverse().slice(0, 2).forEach(x => items.push({ icon: '↺', text: x.title || x.url, sub: U.host(x.url), url: x.url }));
    draw();
    if (store.setting('searchSuggest') && !isBang && q.length > 1) tmr = setTimeout(async () => {
      try { const r = await (await fetch('https://ja.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&limit=5&search=' + encodeURIComponent(q))).json(); if (input.value.trim() !== q) return; r[1].forEach(t => { if (!items.some(i => i.text === t)) items.push({ icon: '🔍', text: t }); }); draw(); } catch { }
    }, 250);
  };
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(-1, sel - 1); draw(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (sel >= 0) pick(items[sel]); else { hide(); go(input.value); } } else if (e.key === 'Escape') hide();
  });
  input.addEventListener('blur', () => setTimeout(hide, 120));
  const wrap = h('div', { class: 'omni' }, !big && eng, h('div', { class: 'in' }, input, mic, sug));
  return { el: wrap, input };
}
