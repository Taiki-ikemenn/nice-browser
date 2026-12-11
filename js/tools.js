import { store, U, vault } from './core.js';
import { h, $, toast, copy, section, empty, tabs } from './ui.js';
import { gemini, keys } from './search.js';
import { EXTRA } from './tools2.js';

const ta = (v = '', ph = '', rows = 6) => h('textarea', { rows, placeholder: ph }, v);
const row = (...k) => h('div', { class: 'row' }, k);
const btn = (l, f, c = '') => h('button', { class: 'btn ' + c, onclick: f }, l);
const j = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); };
const num = (v) => h('input', { type: 'number', value: v, step: 'any' });

function calc(box) {
  const inp = h('input', { placeholder: '例: 12*(3+4)  sqrt(2)  sin(pi/6)  2^10', autofocus: true }); const out = h('div', { style: { fontSize: '1.8rem', minHeight: '2.4rem' } }); const hist = h('div', { class: 'list' });
  const run = () => {
    const s = inp.value.trim(); if (!s) return;
    try {
      if (!/^[\d\s+\-*/().%,^a-z]*$/i.test(s)) throw 0; const ids = s.match(/[a-z]+/gi) || []; if (ids.some(i => !['sqrt', 'sin', 'cos', 'tan', 'log', 'ln', 'abs', 'pow', 'pi', 'e', 'floor', 'ceil', 'round', 'exp'].includes(i.toLowerCase()))) throw 0;
      const ex = s.replace(/\^/g, '**').replace(/\bpi\b/gi, 'PI').replace(/\bln\b/gi, 'log').replace(/\blog\b/gi, 'log10').replace(/\be\b/g, 'E').replace(/%/g, '/100');
      const v = Function('"use strict";const {sqrt,sin,cos,tan,log,log10,abs,pow,floor,ceil,round,exp,PI,E}=Math;return (' + ex.replace(/\blog10\b/g, 'log10') + ')')();
      const r = Number.isFinite(v) ? +v.toPrecision(14) : '計算できません'; out.textContent = '= ' + r; hist.prepend(h('div', { onclick: () => { inp.value = String(r); } }, h('span', { class: 't' }, s + ' = ' + r), h('button', { class: 'btn sm', onclick: (e) => { e.stopPropagation(); copy(String(r)); } }, 'コピー')));
    } catch { out.textContent = '式が正しくありません'; }
  };
  inp.addEventListener('keydown', (e) => e.key === 'Enter' && run());
  box.append(inp, row(btn('計算', run, 'primary')), out, hist);
}
const UNITS = { '長さ': { m: 1, km: 1000, cm: .01, mm: .001, inch: .0254, ft: .3048, yd: .9144, mile: 1609.344 }, '重さ': { kg: 1, g: .001, mg: 1e-6, t: 1000, lb: .45359237, oz: .0283495 }, '面積': { 'm²': 1, 'km²': 1e6, 'ha': 1e4, 'a': 100, '坪': 3.305785, '畳': 1.62, 'acre': 4046.856 }, '体積': { L: 1, mL: .001, 'm³': 1000, 'gal(US)': 3.785412, cup: .2365882, '合': .18039 }, '速度': { 'km/h': 1, 'm/s': 3.6, mph: 1.609344, knot: 1.852 }, 'データ': { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }, '時間': { 秒: 1, 分: 60, 時間: 3600, 日: 86400, 週: 604800 } };
function unit(box) {
  let cat = '長さ'; const body = h('div', { class: 'tool' }); const draw = () => {
    const us = Object.keys(UNITS[cat]); const a = num(1), A = h('select', us.map((u, i) => h('option', { selected: i === 0 }, u))), B = h('select', us.map((u, i) => h('option', { selected: i === 1 }, u))), out = h('div', { style: { fontSize: '1.6rem' } });
    const run = () => { const v = +a.value * UNITS[cat][A.value] / UNITS[cat][B.value]; out.textContent = a.value + ' ' + A.value + ' = ' + +v.toPrecision(10) + ' ' + B.value; }; [a, A, B].forEach(e => e.addEventListener('input', run)); run();
    body.replaceChildren(row(a, A, '→', B), out);
    if (cat === '長さ') { }
  };
  const tmp = h('div', { class: 'tool', style: { marginTop: '1rem' } }); const c = num(20), t = h('div'); c.oninput = () => { t.textContent = c.value + '℃ = ' + (c.value * 9 / 5 + 32).toFixed(1) + '℉ = ' + (+c.value + 273.15).toFixed(2) + 'K'; }; c.oninput();
  const tb = h('div'); const dt = () => tb.replaceChildren(tabs(Object.keys(UNITS).map(k => [k, k]), cat, (k) => { cat = k; dt(); draw(); })); dt(); draw();
  tmp.append(h('b', '温度'), row(c, '℃'), t); box.append(tb, body, tmp);
}
let qrLib; function qr(box) {
  const inp = h('input', { placeholder: 'URLや文字', value: location.href }); const out = h('div', { style: { textAlign: 'center' } });
  const gen = async () => { if (!window.qrcode) await new Promise((r) => { const s = h('script', { src: 'js/vendor/qrcode.js', onload: r, onerror: r }); document.head.append(s); }); if (!window.qrcode) { out.textContent = 'QRライブラリを読み込めませんでした'; return; } if (window.qrcode.stringToBytesFuncs) window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; const q = window.qrcode(0, 'M'); q.addData(inp.value); q.make(); const img = h('img', { src: q.createDataURL(8, 8), style: { width: '240px', imageRendering: 'pixelated', background: '#fff', padding: '8px', borderRadius: '8px' } }); out.replaceChildren(img, h('div', btn('画像を保存', () => { const a = h('a', { href: img.src, download: 'qr.png' }); a.click(); }))); };
  inp.addEventListener('keydown', e => e.key === 'Enter' && gen()); box.append(inp, row(btn('作成', gen, 'primary')), out); gen();
}
function passgen(box) {
  const len = h('input', { type: 'range', min: 8, max: 64, value: 16 }), ll = h('span', '16'); const o = { lower: true, upper: true, digit: true, sym: true }; const out = h('input', { readonly: true }); const m = h('div', { class: 'bar-meter' }, h('i')); const lab = h('span', { class: 'muted small' });
  const gen = () => { out.value = vault.gen(+len.value, o); const s = vault.strength(out.value); m.firstChild.style.width = (s.score + 1) * 20 + '%'; lab.textContent = s.label; ll.textContent = len.value; };
  len.oninput = gen; box.append(row('長さ', len, ll), row(Object.entries({ lower: '小文字', upper: '大文字', digit: '数字', sym: '記号' }).map(([k, l]) => h('label', { class: 'chip' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { o[k] = e.target.checked; gen(); } }), l))), out, m, lab, row(btn('再生成', gen), btn('コピー', () => copy(out.value), 'primary'))); gen();
}
function counter(box) {
  const t = ta('', '文章を入力'); const o = h('div', { class: 'row muted' }); const run = () => { const s = t.value; o.replaceChildren(...[['文字数', [...s].length], ['空白除く', s.replace(/\s/g, '').length], ['行数', s ? s.split('\n').length : 0], ['単語', (s.match(/\S+/g) || []).length], ['バイト(UTF-8)', new Blob([s]).size], ['原稿用紙(400字)', Math.ceil([...s].length / 400)]].map(([a, b]) => h('span', { class: 'chip' }, a + ': ' + b))); }; t.oninput = run; run(); box.append(t, o);
}
function jsonfmt(box) { const t = ta('', '{"a":1}', 10), o = h('div', { class: 'err' }); box.append(t, row(btn('整形', () => { try { t.value = JSON.stringify(JSON.parse(t.value), null, 2); o.textContent = ''; } catch (e) { o.textContent = e.message; } }, 'primary'), btn('圧縮', () => { try { t.value = JSON.stringify(JSON.parse(t.value)); o.textContent = ''; } catch (e) { o.textContent = e.message; } }), btn('コピー', () => copy(t.value))), o); }
function b64(box) { const t = ta('', 'テキスト', 5), r = ta('', '結果', 5); const e = (s) => U.b64(new TextEncoder().encode(s)); box.append(t, row(btn('Base64へ', () => r.value = e(t.value), 'primary'), btn('Base64から', () => { try { r.value = new TextDecoder().decode(U.unb64(t.value.trim())); } catch { r.value = '変換できません'; } }), btn('コピー', () => copy(r.value))), r); }
function urlenc(box) { const t = ta('', 'テキストまたはURL', 4), r = ta('', '結果', 4); box.append(t, row(btn('エンコード', () => r.value = encodeURIComponent(t.value), 'primary'), btn('デコード', () => { try { r.value = decodeURIComponent(t.value); } catch { r.value = '変換できません'; } }), btn('コピー', () => copy(r.value))), r); }
function color(box) {
  const c = h('input', { type: 'color', value: '#ff9f2d' }), o = h('div', { class: 'col' }); const run = () => { const v = c.value; const r = parseInt(v.slice(1, 3), 16), g = parseInt(v.slice(3, 5), 16), b = parseInt(v.slice(5, 7), 16); const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2; let H = 0, S = 0; if (mx !== mn) { const d = mx - mn; S = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r / 255 ? (g - b) / 255 / d + (g < b ? 6 : 0) : mx === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4; H *= 60; } o.replaceChildren(...[v, `rgb(${r}, ${g}, ${b})`, `hsl(${Math.round(H)}, ${Math.round(S * 100)}%, ${Math.round(l * 100)}%)`].map(x => row(h('code', x), btn('コピー', () => copy(x))))); }; c.oninput = run; run();
  const eye = 'EyeDropper' in window ? btn('スポイト', async () => { try { c.value = (await new EyeDropper().open()).sRGBHex; run(); } catch { } }) : null; box.append(row(c, eye), o);
}
function stopwatch(box) {
  let t0 = 0, acc = 0, run = false, id; const d = h('div', { style: { fontSize: '3rem', fontWeight: 300 } }, '00:00.00'), laps = h('div', { class: 'list' }); const f = (ms) => { const m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000), c = Math.floor(ms % 1000 / 10); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0'); }; const cur = () => acc + (run ? Date.now() - t0 : 0);
  const tick = () => { d.textContent = f(cur()); }; const b1 = btn('スタート', () => { if (run) { acc = cur(); run = false; clearInterval(id); b1.textContent = '再開'; } else { t0 = Date.now(); run = true; id = setInterval(tick, 30); b1.textContent = '停止'; } }, 'primary');
  box.append(d, row(b1, btn('ラップ', () => laps.prepend(h('div', h('span', { class: 't' }, f(cur()))))), btn('リセット', () => { clearInterval(id); run = false; acc = 0; tick(); laps.replaceChildren(); b1.textContent = 'スタート'; })), laps);
  box._cleanup = () => clearInterval(id);
}
function timer(box) {
  const m = num(3), s = num(0); let end = 0, id; const d = h('div', { style: { fontSize: '3rem', fontWeight: 300 } }, '03:00'); const beep = () => { try { const a = new AudioContext(), o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); setTimeout(() => o.stop(), 800); } catch { } toast('タイマー終了'); };
  const tick = () => { const left = Math.max(0, end - Date.now()); d.textContent = String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left % 60000 / 1000)).padStart(2, '0'); if (!left) { clearInterval(id); beep(); } };
  box.append(row(m, '分', s, '秒'), d, row(btn('スタート', () => { end = Date.now() + (+m.value * 60 + +s.value) * 1000; clearInterval(id); id = setInterval(tick, 200); tick(); }, 'primary'), btn('止める', () => clearInterval(id)), ...[1, 3, 5, 10].map(x => btn(x + '分', () => { m.value = x; s.value = 0; end = Date.now() + x * 60000; clearInterval(id); id = setInterval(tick, 200); tick(); })))); box._cleanup = () => clearInterval(id);
}
function pomodoro(box) {
  let phase = 'work', end = 0, id, n = 0; const d = h('div', { style: { fontSize: '3rem', fontWeight: 300 } }, '25:00'), lab = h('div', { class: 'muted' }, '作業'); const dur = { work: 25, rest: 5, long: 15 };
  const start = () => { end = Date.now() + dur[phase] * 60000; clearInterval(id); id = setInterval(tick, 300); lab.textContent = { work: '作業', rest: '休憩', long: '長い休憩' }[phase] + '(' + n + '回完了)'; tick(); };
  const tick = () => { const l = Math.max(0, end - Date.now()); d.textContent = String(Math.floor(l / 60000)).padStart(2, '0') + ':' + String(Math.floor(l % 60000 / 1000)).padStart(2, '0'); if (!l) { clearInterval(id); if (phase === 'work') { n++; phase = n % 4 ? 'rest' : 'long'; } else phase = 'work'; toast('切り替え: ' + phase); start(); } };
  box.append(lab, d, row(btn('開始', start, 'primary'), btn('停止', () => clearInterval(id)))); box._cleanup = () => clearInterval(id);
}
function dice(box) {
  const o = h('div', { style: { fontSize: '2.4rem' } }, '-'); const n = num(1), lo = num(1), hi = num(100); const roll = (sides, cnt = 1) => { const r = []; for (let i = 0; i < cnt; i++) r.push(1 + crypto.getRandomValues(new Uint32Array(1))[0] % sides); o.textContent = r.join(' + ') + (cnt > 1 ? ' = ' + r.reduce((a, b) => a + b) : ''); };
  box.append(row([4, 6, 8, 10, 12, 20, 100].map(s => btn('d' + s, () => roll(s, +n.value || 1)))), row('個数', n), o, h('hr'), row(lo, '〜', hi, btn('乱数', () => { const a = Math.ceil(+lo.value), b = Math.floor(+hi.value); o.textContent = a + crypto.getRandomValues(new Uint32Array(1))[0] % (b - a + 1); })), row(btn('コイン', () => o.textContent = crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? '表' : '裏')));
}
function datecalc(box) {
  const a = h('input', { type: 'date', value: new Date().toISOString().slice(0, 10) }), b = h('input', { type: 'date' }), n = num(100), o = h('div'), o2 = h('div'); const run = () => { if (a.value && b.value) o.textContent = '差: ' + Math.round((new Date(b.value) - new Date(a.value)) / 864e5) + '日'; const d = new Date(a.value); d.setDate(d.getDate() + +n.value); o2.textContent = a.value + ' の ' + n.value + '日後 = ' + d.toISOString().slice(0, 10) + '(' + '日月火水木金土'[d.getDay()] + ')'; }; [a, b, n].forEach(e => e.oninput = run); run(); box.append(row('日付', a, '〜', b), o, row(n, '日後'), o2);
}
function markdown(box) {
  const t = ta('# 見出し\n- 箇条書き\n**太字** *斜体* `code`\n[リンク](https://example.com)', '', 8), p = h('div', { class: 'card', style: { background: 'var(--bg3)' } });
  const md = (s) => U.esc(s).replace(/^### (.*)$/gm, '<h4>$1</h4>').replace(/^## (.*)$/gm, '<h3>$1</h3>').replace(/^# (.*)$/gm, '<h2>$1</h2>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/^- (.*)$/gm, '• $1').replace(/\n/g, '<br>');
  const run = () => p.innerHTML = md(t.value); t.oninput = run; run(); box.append(t, p);
}
function hash(box) { const t = ta('', 'テキスト', 4), o = h('code', { style: { wordBreak: 'break-all' } }); box.append(t, row(...['SHA-256', 'SHA-1', 'SHA-512'].map(a => btn(a, async () => { o.textContent = [...new Uint8Array(await crypto.subtle.digest(a, new TextEncoder().encode(t.value)))].map(x => x.toString(16).padStart(2, '0')).join(''); }))), o, btn('コピー', () => copy(o.textContent))); }
function zip(box) { const i = h('input', { placeholder: '郵便番号 (例 1000001)', maxlength: 8 }), o = h('div', { class: 'list' }); const go = async () => { try { const d = await j('https://zipcloud.ibsnet.co.jp/api/search?zipcode=' + i.value.replace(/\D/g, '')); o.replaceChildren(...(d.results || [{ address1: d.message || '見つかりません', address2: '', address3: '' }]).map(r => h('div', h('span', { class: 't' }, r.address1 + r.address2 + r.address3), r.zipcode && btn('コピー', () => copy(r.address1 + r.address2 + r.address3), 'sm')))); } catch (e) { o.textContent = '取得できません: ' + e.message; } }; i.onkeydown = e => e.key === 'Enter' && go(); box.append(i, row(btn('検索', go, 'primary')), o); }
function worldclock(box) {
  const zs = [['東京', 'Asia/Tokyo'], ['ソウル', 'Asia/Seoul'], ['北京', 'Asia/Shanghai'], ['シンガポール', 'Asia/Singapore'], ['ドバイ', 'Asia/Dubai'], ['ロンドン', 'Europe/London'], ['パリ', 'Europe/Paris'], ['ニューヨーク', 'America/New_York'], ['シカゴ', 'America/Chicago'], ['ロサンゼルス', 'America/Los_Angeles'], ['ホノルル', 'Pacific/Honolulu'], ['シドニー', 'Australia/Sydney']];
  const l = h('div', { class: 'list' }); const run = () => l.replaceChildren(...zs.map(([n, z]) => h('div', h('span', { class: 't' }, h('b', n)), h('span', new Date().toLocaleString('ja-JP', { timeZone: z, month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }))))); run(); const id = setInterval(run, 1000); box._cleanup = () => clearInterval(id); box.append(l);
}
function fx(box) {
  const C = ['JPY', 'USD', 'EUR', 'GBP', 'CNY', 'KRW', 'AUD', 'CAD', 'CHF', 'THB', 'SGD', 'HKD']; const a = num(1), A = h('select', C.map(c => h('option', { selected: c === 'USD' }, c))), B = h('select', C.map(c => h('option', { selected: c === 'JPY' }, c))), o = h('div', { style: { fontSize: '1.6rem' } });
  const run = async () => { if (A.value === B.value) { o.textContent = a.value; return; } try { const d = await j(`https://api.frankfurter.app/latest?amount=${a.value || 1}&from=${A.value}&to=${B.value}`); o.textContent = a.value + ' ' + A.value + ' = ' + d.rates[B.value].toLocaleString() + ' ' + B.value + '  (' + d.date + ')'; } catch (e) { o.textContent = '取得できません'; } };
  [a, A, B].forEach(e => e.oninput = run); box.append(row(a, A, '→', B), o); run();
}
function dict(box) { const i = h('input', { placeholder: '英単語' }), o = h('div', { class: 'col' }); const go = async () => { o.textContent = '検索中…'; try { const d = await j('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(i.value.trim())); o.replaceChildren(...d[0].meanings.map(m => h('div', h('b', m.partOfSpeech), h('ul', m.definitions.slice(0, 3).map(x => h('li', x.definition)))))); if (d[0].phonetic) o.prepend(h('div', { class: 'muted' }, d[0].phonetic)); } catch { o.textContent = '見つかりません'; } }; i.onkeydown = e => e.key === 'Enter' && go(); box.append(i, row(btn('調べる', go, 'primary')), o); }
function sysinfo(box) { const rows = [['ブラウザ', navigator.userAgent], ['画面', screen.width + '×' + screen.height + ' (DPR ' + devicePixelRatio + ')'], ['ウィンドウ', innerWidth + '×' + innerHeight], ['言語', navigator.language], ['オンライン', navigator.onLine ? 'はい' : 'いいえ'], ['CPUコア', navigator.hardwareConcurrency], ['メモリ(GB)', navigator.deviceMemory || '-'], ['タイムゾーン', Intl.DateTimeFormat().resolvedOptions().timeZone], ['Cookie', navigator.cookieEnabled ? '有効' : '無効'], ['タッチ点数', navigator.maxTouchPoints]]; box.append(h('div', { class: 'list' }, rows.map(([a, b]) => h('div', h('b', { style: { width: '8rem' } }, a), h('span', { class: 't' }, String(b)))))); }
function textutil(box) {
  const t = ta('', 'テキスト', 8); const ops = { '大文字': s => s.toUpperCase(), '小文字': s => s.toLowerCase(), '全角→半角': s => s.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, ' '), '半角→全角': s => s.replace(/[!-~]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)), '行をソート': s => s.split('\n').sort().join('\n'), '重複行を削除': s => [...new Set(s.split('\n'))].join('\n'), '空行を削除': s => s.split('\n').filter(x => x.trim()).join('\n'), '前後の空白削除': s => s.split('\n').map(x => x.trim()).join('\n'), 'ひらがな→カタカナ': s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)), 'カタカナ→ひらがな': s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)) };
  box.append(t, row(Object.entries(ops).map(([k, f]) => btn(k, () => t.value = f(t.value)))), row(btn('コピー', () => copy(t.value), 'primary')));
}
function split(box) { const a = num(12000), n = num(4), o = h('div', { style: { fontSize: '1.5rem' } }); const run = () => { const per = Math.ceil(a.value / n.value / 10) * 10; o.textContent = '1人 ' + Math.ceil(a.value / n.value).toLocaleString() + '円 (10円単位切り上げ ' + per.toLocaleString() + '円)'; }; [a, n].forEach(e => e.oninput = run); run(); box.append(row('合計', a, '円'), row('人数', n, '人'), o); }
function picker(box) { const t = ta('A\nB\nC', '1行に1つ', 6), o = h('div', { style: { fontSize: '2rem' } }); box.append(t, row(btn('1つ選ぶ', () => { const l = t.value.split('\n').filter(x => x.trim()); o.textContent = l.length ? l[crypto.getRandomValues(new Uint32Array(1))[0] % l.length] : ''; }, 'primary'), btn('シャッフル', () => { const l = t.value.split('\n').filter(x => x.trim()); for (let i = l.length - 1; i > 0; i--) { const k = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);[l[i], l[k]] = [l[k], l[i]]; } o.textContent = l.map((x, i) => (i + 1) + '. ' + x).join('  '); })), o); }
function countdown(box) {
  const d = h('input', { type: 'date' }), nm = h('input', { placeholder: 'イベント名' }), o = h('div', { style: { fontSize: '1.8rem' } }); const saved = JSON.parse(localStorage.getItem('nb.cd') || 'null'); if (saved) { d.value = saved.d; nm.value = saved.n; }
  const run = () => { if (!d.value) return; const n = Math.ceil((new Date(d.value + 'T00:00') - Date.now()) / 864e5); o.textContent = (nm.value || '指定日') + (n >= 0 ? 'まであと ' + n + '日' : 'から ' + (-n) + '日経過'); localStorage.setItem('nb.cd', JSON.stringify({ d: d.value, n: nm.value })); }; [d, nm].forEach(e => e.oninput = run); box.append(nm, d, o); run();
}
function wareki(box) {
  const y = num(new Date().getFullYear()), o = h('div', { style: { fontSize: '1.5rem' } }); const run = () => { const v = +y.value; const e = v >= 2019 ? ['令和', v - 2018] : v >= 1989 ? ['平成', v - 1988] : v >= 1926 ? ['昭和', v - 1925] : v >= 1912 ? ['大正', v - 1911] : ['明治', v - 1867]; const age = new Date().getFullYear() - v; o.textContent = v + '年 = ' + e[0] + (e[1] === 1 ? '元' : e[1]) + '年 / 今年で' + age + '歳(誕生日後)'; }; y.oninput = run; run(); box.append(row('西暦', y, '年'), o);
}
function aisum(box) {
  const t = ta('', '要約したい文章やURLの本文を貼り付け', 8), o = h('div', { class: 'msg a', style: { display: 'none' } }); box.append(t, row(btn('AIで要約', async () => { o.style.display = ''; o.textContent = '考え中…'; try { o.textContent = await gemini(t.value, { sys: '次の文章を日本語で3〜5個の箇条書きに要約してください。' }); } catch (e) { o.textContent = 'エラー: ' + e.message; } }, 'primary'), btn('文章を直す', async () => { o.style.display = ''; o.textContent = '考え中…'; try { o.textContent = await gemini(t.value, { sys: '次の日本語を自然に校正し、直した文章のみ出力してください。' }); } catch (e) { o.textContent = 'エラー: ' + e.message; } })), o);
}
function notepad(box) { const t = ta(store.data.notes?.text || '', 'メモ(アカウントで同期されます)', 12); t.oninput = U.debounce(() => store.setNotes(t.value), 600); box.append(t, h('p', { class: 'muted small' }, 'ホームのメモと同じ内容です。')); }

export const TOOLS = [
  ['calc', '電卓', calc], ['unit', '単位換算', unit], ['qr', 'QRコード', qr], ['pass', 'パスワード生成', passgen], ['count', '文字数カウント', counter], ['json', 'JSON整形', jsonfmt], ['b64', 'Base64', b64], ['url', 'URLエンコード', urlenc], ['color', 'カラー', color],
  ['sw', 'ストップウォッチ', stopwatch], ['timer', 'タイマー', timer], ['pomo', 'ポモドーロ', pomodoro], ['dice', 'サイコロ・乱数', dice], ['date', '日付計算', datecalc], ['md', 'Markdown', markdown], ['hash', 'ハッシュ', hash], ['zip', '郵便番号', zip], ['wc', '世界時計', worldclock],
  ['fx', '為替', fx], ['dict', '英英辞書', dict], ['sys', 'この端末の情報', sysinfo], ['text', 'テキスト変換', textutil], ['split', '割り勘', split], ['pick', '抽選', picker], ['cd', 'カウントダウン', countdown], ['wareki', '和暦・年齢', wareki], ['ai', 'AI要約・校正', aisum], ['memo', 'メモ帳', notepad]
];
TOOLS.push(...EXTRA);
export function pageTools(root, q) {
  const cur = TOOLS.find(t => t[0] === q) || TOOLS[0]; const nav = h('div', { class: 'tools-nav' }, TOOLS.map(t => h('a', { class: 'chip' + (t[0] === cur[0] ? ' ok' : ''), href: '#/tools?q=' + t[0] }, t[1])));
  const box = h('div', { class: 'tool' }); root.append(section('ツール', nav), section(cur[1], box)); cur[2](box); root._cleanup = box._cleanup;
}
