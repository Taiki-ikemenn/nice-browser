/* 追加ツール(すべてこのサイトの中で動きます) */
import { toast, copy, h } from './ui.js';

const ta = (v = '', ph = '', rows = 6) => h('textarea', { rows, placeholder: ph }, v);
const row = (...k) => h('div', { class: 'row' }, k);
const btn = (l, f, c = '') => h('button', { class: 'btn ' + c, onclick: f }, l);
const num = (v, ph = '') => h('input', { type: 'number', value: v, step: 'any', placeholder: ph });
const lab = (t, el) => h('label', { class: 'col' }, h('span', { class: 'muted small' }, t), el);
const big = () => h('div', { style: { fontSize: '1.5rem', minHeight: '2rem', whiteSpace: 'pre-wrap' } });
const yen = (n) => Math.round(n).toLocaleString('ja-JP') + '円';

function tax(box) {
  const a = num(1000), r = h('select', [h('option', { value: 10 }, '10%'), h('option', { value: 8 }, '8%(軽減)')]), m = h('select', [h('option', { value: 'ex' }, '税抜 → 税込'), h('option', { value: 'in' }, '税込 → 税抜')]), o = big();
  const run = () => { const v = +a.value, t = +r.value / 100; o.textContent = m.value === 'ex' ? `税込 ${yen(v * (1 + t))}\n消費税 ${yen(v * t)}` : `税抜 ${yen(v / (1 + t))}\n消費税 ${yen(v - v / (1 + t))}`; };
  [a, r, m].forEach(e => e.addEventListener('input', run)); run(); box.append(row(a, r, m), o);
}
function bmi(box) {
  const hh = num(170, '身長 cm'), w = num(65, '体重 kg'), o = big();
  const run = () => { const m = hh.value / 100, b = w.value / (m * m); if (!isFinite(b)) return; const k = b < 18.5 ? '低体重' : b < 25 ? '普通体重' : b < 30 ? '肥満(1度)' : '肥満(2度以上)'; o.textContent = `BMI ${b.toFixed(1)}(${k})\n標準体重 ${(m * m * 22).toFixed(1)} kg`; };
  [hh, w].forEach(e => e.addEventListener('input', run)); run(); box.append(row(lab('身長(cm)', hh), lab('体重(kg)', w)), o, h('p', { class: 'muted small' }, '目安です。健康の判断は医師に相談してください。'));
}
function loan(box) {
  const p = num(30000000), r = num(1.2), y = num(35), o = big();
  const run = () => { const n = y.value * 12, i = r.value / 100 / 12, P = +p.value; const pay = i === 0 ? P / n : P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1); if (!isFinite(pay)) return; o.textContent = `毎月 ${yen(pay)}\n総返済額 ${yen(pay * n)}\n利息合計 ${yen(pay * n - P)}`; };
  [p, r, y].forEach(e => e.addEventListener('input', run)); run(); box.append(row(lab('借入額(円)', p), lab('年利(%)', r), lab('期間(年)', y)), o, h('p', { class: 'muted small' }, '元利均等返済・ボーナス払いなしの計算です。'));
}
function diff(box) {
  const a = ta('', '変更前', 8), b = ta('', '変更後', 8), o = h('div', { class: 'list' });
  const run = () => {
    const A = a.value.split('\n'), B = b.value.split('\n'); const n = A.length, m = B.length; const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const res = []; let i = 0, j = 0; while (i < n && j < m) { if (A[i] === B[j]) { res.push([' ', A[i]]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) res.push(['-', A[i++]]); else res.push(['+', B[j++]]); }
    while (i < n) res.push(['-', A[i++]]); while (j < m) res.push(['+', B[j++]]);
    o.replaceChildren(...res.map(([k, t]) => h('div', { style: { fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: k === '+' ? 'var(--ok)' : k === '-' ? 'var(--danger)' : 'var(--tx2)' } }, k + ' ' + t)));
  };
  box.append(h('div', { class: 'grid g2' }, a, b), row(btn('差分を見る', run, 'primary')), o);
}
function regex(box) {
  const p = h('input', { placeholder: '正規表現 例: \\d{3}-\\d{4}' }), f = h('input', { value: 'g', style: { width: '5em' } }), t = ta('', 'テスト文字列', 6), o = h('div', { class: 'list' });
  const run = () => { try { const re = new RegExp(p.value, f.value); const ms = []; if (f.value.includes('g')) { for (const m of t.value.matchAll(re)) { ms.push(m); if (ms.length > 200) break; } } else { const m = re.exec(t.value); if (m) ms.push(m); } o.replaceChildren(h('div', { class: 'muted' }, ms.length + ' 件一致'), ...ms.map(m => h('div', h('span', { class: 't' }, `[${m.index}] ${m[0]}` + (m.length > 1 ? '  ( ' + m.slice(1).join(' | ') + ' )' : ''))))); } catch (e) { o.replaceChildren(h('div', { class: 'err' }, e.message)); } };
  [p, f, t].forEach(e => e.addEventListener('input', run)); box.append(row(h('div', { style: { flex: 1 } }, p), lab('フラグ', f)), t, o);
}
function kana(box) {
  const t = ta('', '変換したい文字', 6);
  const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)), toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  box.append(t, row(btn('ひらがな → カタカナ', () => t.value = toKata(t.value)), btn('カタカナ → ひらがな', () => t.value = toHira(t.value)), btn('コピー', () => copy(t.value), 'primary')));
}
function imgconv(box) {
  const f = h('input', { type: 'file', accept: 'image/*' }), fmt = h('select', [['image/jpeg', 'JPEG'], ['image/png', 'PNG'], ['image/webp', 'WebP']].map(([v, l]) => h('option', { value: v }, l))), q = h('input', { type: 'range', min: 0.3, max: 1, step: 0.05, value: 0.8 }), w = num('', '幅 px(空欄で元のまま)'), o = h('div'), info = h('div', { class: 'muted small' });
  let img = null;
  f.addEventListener('change', () => { const file = f.files[0]; if (!file) return; const u = URL.createObjectURL(file); const i = new Image(); i.onload = () => { img = i; info.textContent = `${i.naturalWidth} x ${i.naturalHeight}px ・ ${(file.size / 1024).toFixed(0)} KB`; }; i.src = u; });
  const run = () => {
    if (!img) { toast('画像を選んでください'); return; } const W = +w.value > 0 ? Math.min(+w.value, 8000) : img.naturalWidth, H = Math.round(img.naturalHeight * W / img.naturalWidth);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (fmt.value === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); } x.drawImage(img, 0, 0, W, H);
    c.toBlob((b) => { if (!b) { toast('変換できませんでした'); return; } const u = URL.createObjectURL(b); const ext = fmt.value.split('/')[1].replace('jpeg', 'jpg'); o.replaceChildren(h('img', { src: u, style: { maxWidth: '100%', maxHeight: '40vh', borderRadius: '10px' } }), h('div', { class: 'small' }, `${W} x ${H}px ・ ${(b.size / 1024).toFixed(0)} KB`), h('a', { class: 'btn primary', href: u, download: 'converted.' + ext }, '保存')); }, fmt.value, +q.value);
  };
  box.append(f, info, row(lab('形式', fmt), lab('画質', q), lab('幅', w), btn('変換', run, 'primary')), o, h('p', { class: 'muted small' }, '画像は端末の中だけで処理され、送信されません。'));
}
function uuid(box) {
  const o = h('div', { class: 'list' }); const gen = () => { const l = []; for (let i = 0; i < 5; i++) l.push(crypto.randomUUID()); o.replaceChildren(...l.map(u => h('div', { onclick: () => copy(u) }, h('span', { class: 't', style: { fontFamily: 'monospace' } }, u)))); }; gen(); box.append(row(btn('もう一度作る', gen, 'primary')), o, h('p', { class: 'muted small' }, 'タップでコピー。'));
}
function stamp(box) {
  const a = num(Math.floor(Date.now() / 1000)), b = h('input', { type: 'datetime-local' }), o = big();
  const fmt = (d) => d.toLocaleString('ja-JP') + '\n' + d.toISOString();
  a.addEventListener('input', () => { const v = +a.value; const d = new Date(v > 1e11 ? v : v * 1000); o.textContent = isNaN(d) ? '' : fmt(d); });
  b.addEventListener('input', () => { const d = new Date(b.value); o.textContent = isNaN(d) ? '' : 'UNIX時間(秒) ' + Math.floor(d / 1000) + '\n(ミリ秒) ' + d.getTime(); });
  a.dispatchEvent(new Event('input')); box.append(lab('UNIX時間 → 日時', a), lab('日時 → UNIX時間', b), row(btn('いまの時刻', () => { a.value = Math.floor(Date.now() / 1000); a.dispatchEvent(new Event('input')); })), o);
}
function speech(box) {
  const t = ta('', '音声入力の結果や、読み上げたい文章', 8); let rec = null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const start = () => { if (!SR) { toast('このブラウザは音声入力に対応していません'); return; } if (rec) { rec.stop(); rec = null; return; } rec = new SR(); rec.lang = 'ja-JP'; rec.continuous = true; rec.interimResults = false; rec.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t.value += e.results[i][0].transcript + '\n'; }; rec.onend = () => { rec = null; mic.textContent = '音声入力を始める'; }; rec.start(); mic.textContent = '止める'; };
  const mic = btn('音声入力を始める', start, 'primary'); const rate = h('input', { type: 'range', min: 0.5, max: 2, step: 0.1, value: 1 });
  box.append(t, row(mic, btn('読み上げ', () => { const u = new SpeechSynthesisUtterance(t.value); u.lang = 'ja-JP'; u.rate = +rate.value; speechSynthesis.cancel(); speechSynthesis.speak(u); }), btn('止める', () => speechSynthesis.cancel()), lab('速さ', rate), btn('コピー', () => copy(t.value))));
}
function percent(box) {
  const a = num(200), b = num(15), c = num(30), d = num(50), o = big(), o2 = big();
  const run = () => { o.textContent = `${a.value} の ${b.value}% = ${+(a.value * b.value / 100).toPrecision(10)}`; o2.textContent = `${c.value} は ${d.value} の ${+(c.value / d.value * 100).toPrecision(8)}%`; };
  [a, b, c, d].forEach(e => e.addEventListener('input', run)); run(); box.append(row(a, 'の', b, '% は?'), o, row(c, 'は', d, 'の何%?'), o2);
}
function csv(box) {
  const t = ta('名前,年齢\n太郎,20\n花子,18', 'CSV または TSV', 8), o = h('div', { style: { overflowX: 'auto' } });
  const parse = (s) => { const d = s.includes('\t') ? '\t' : ','; const rows = []; let cur = [], f = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === d) { cur.push(f); f = ''; } else if (c === '\n') { cur.push(f); rows.push(cur); cur = []; f = ''; } else if (c !== '\r') f += c; } cur.push(f); rows.push(cur); return rows.filter(r => r.some(x => x !== '')); };
  const table = () => { const r = parse(t.value); o.replaceChildren(h('table', { style: { borderCollapse: 'collapse' } }, r.map((row, i) => h('tr', row.map(c => h(i ? 'td' : 'th', { style: { border: '1px solid var(--line)', padding: '.3rem .6rem' } }, c)))))); return r; };
  const json = () => { const r = parse(t.value); if (r.length < 2) return; const [hd, ...rest] = r; const out = JSON.stringify(rest.map(x => Object.fromEntries(hd.map((k, i) => [k, x[i] ?? '']))), null, 2); copy(out); o.replaceChildren(h('pre', out)); };
  box.append(t, row(btn('表にする', table, 'primary'), btn('JSONにしてコピー', json)), o); table();
}
function sleepcalc(box) {
  const t = h('input', { type: 'time', value: '07:00' }), o = h('div', { class: 'list' });
  const fmt = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const wake = () => { const [H, M] = t.value.split(':').map(Number); const w = new Date(); w.setHours(H, M, 0, 0); const l = [6, 5, 4].map(c => { const d = new Date(w - c * 90 * 60000 - 15 * 60000); return `${fmt(d)} に寝る → ${c * 1.5}時間睡眠`; }); o.replaceChildren(...l.map(x => h('div', h('span', { class: 't' }, x)))); };
  const sleep = () => { const l = [4, 5, 6].map(c => { const d = new Date(Date.now() + 15 * 60000 + c * 90 * 60000); return `${fmt(d)} に起きる → ${c * 1.5}時間睡眠`; }); o.replaceChildren(...l.map(x => h('div', h('span', { class: 't' }, x)))); };
  box.append(row(lab('起きたい時刻', t), btn('寝る時刻を出す', wake, 'primary'), btn('いま寝たら', sleep)), o, h('p', { class: 'muted small' }, '90分周期・寝つくまで15分で計算した目安です。'));
}
const KN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function toKanji(n) {
  if (n === 0) return '零'; const U1 = ['', '十', '百', '千'], U2 = ['', '万', '億', '兆']; let s = ''; let g = 0;
  while (n > 0) { const p = n % 10000; n = Math.floor(n / 10000); if (p) { let t = ''; for (let i = 0; i < 4; i++) { const d = Math.floor(p / 10 ** i) % 10; if (d) t = (d === 1 && i > 0 ? '' : KN[d]) + U1[i] + t; } s = t + U2[g] + s; } g++; }
  return s;
}
function kanji(box) {
  const a = num(12345), o = big(); const run = () => { const n = Math.floor(+a.value); o.textContent = n >= 0 && n < 1e16 ? toKanji(n) : '0〜9999兆の整数を入れてください'; }; a.addEventListener('input', run); run();
  box.append(a, o, row(btn('コピー', () => copy(o.textContent))));
}
function worktime(box) {
  const s = h('input', { type: 'time', value: '09:00' }), e = h('input', { type: 'time', value: '18:00' }), br = num(60, '休憩(分)'), wage = num(1200, '時給'), o = big();
  const run = () => { const [a, b] = s.value.split(':').map(Number), [c, d] = e.value.split(':').map(Number); let m = (c * 60 + d) - (a * 60 + b) - (+br.value || 0); if (m < 0) m += 1440; o.textContent = `${Math.floor(m / 60)}時間${m % 60}分(${(m / 60).toFixed(2)}時間)\n日給 ${yen(m / 60 * wage.value)}`; };
  [s, e, br, wage].forEach(x => x.addEventListener('input', run)); run(); box.append(row(lab('開始', s), lab('終了', e), lab('休憩(分)', br), lab('時給(円)', wage)), o);
}
function dispcheck(box) {
  const cols = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#808080'];
  const go = () => { let i = 0; const m = h('div', { style: { position: 'fixed', inset: 0, zIndex: 9999, cursor: 'pointer', background: cols[0] } }); m.onclick = () => { i++; if (i >= cols.length) { m.remove(); return; } m.style.background = cols[i]; }; document.body.append(m); m.requestFullscreen?.().catch(() => { }); };
  box.append(h('p', 'タップするたびに画面全体が単色に切り替わります。ドット抜けや焼き付きの確認に使えます(最後でもう一度タップすると戻ります)。'), row(btn('始める', go, 'primary')));
}


function audioout(box) {
  const note = h('p', { class: 'muted small' }, 'ブラウザの仕様で、他のタブの音は変えられません。このサイト(と、PCアプリの各タブ)の音量・出力先を試せます。PCアプリでは、タブの右クリック「音量・出力先」で、タブごとに変えられます。');
  const vol = h('input', { type: 'range', min: 0, max: 100, value: 60 }); const vn = h('b', '60%');
  const sel = h('select'); const a = new Audio(); a.loop = true;
  const AC = window.AudioContext || window.webkitAudioContext; let ctx = null, osc = null, g = null;
  const set = () => { vn.textContent = vol.value + '%'; if (g) g.gain.value = vol.value / 100 * 0.3; };
  vol.oninput = set;
  const load = async () => { try { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(t => t.stop()); } catch { } const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); sel.replaceChildren(...l.map((d, i) => h('option', { value: d.deviceId }, d.label || '出力デバイス ' + (i + 1)))); if (!l.length) sel.replaceChildren(h('option', '見つかりません')); } catch (e) { toast('デバイスを取得できません'); } };
  sel.onchange = async () => { try { if (ctx && ctx.setSinkId) await ctx.setSinkId(sel.value); toast('出力先を変えました'); } catch (e) { toast('このブラウザでは出力先を変えられません'); } };
  const stop = () => { try { osc && osc.stop(); } catch { } osc = null; };
  const play = async () => { if (!AC) return toast('音を出せません'); stop(); if (!ctx) { ctx = new AC(); g = ctx.createGain(); g.connect(ctx.destination); } if (sel.value && ctx.setSinkId) { try { await ctx.setSinkId(sel.value); } catch { } } await ctx.resume(); osc = ctx.createOscillator(); osc.frequency.value = 440; osc.connect(g); set(); osc.start(); setTimeout(stop, 1500); };
  box.append(note, lab('出力先', sel), btn('デバイスを読み込む', load), lab('音量', h('div', { class: 'row' }, vol, vn)), row(btn('テスト音を鳴らす', play, 'primary'), btn('止める', stop)));
  load();
}
export const EXTRA = [
  ['tax', '消費税', tax], ['bmi', 'BMI', bmi], ['loan', 'ローン計算', loan], ['percent', '割合計算', percent], ['worktime', '勤務時間・日給', worktime], ['sleep', '睡眠時刻', sleepcalc], ['kanji', '漢数字変換', kanji],
  ['diff', 'テキスト差分', diff], ['regex', '正規表現テスト', regex], ['kana', 'ひらがな⇔カタカナ', kana], ['csv', 'CSV表・JSON', csv], ['uuid', 'UUID生成', uuid], ['stamp', 'UNIX時間', stamp],
  ['imgconv', '画像変換・圧縮', imgconv], ['speech', '音声入力・読み上げ', speech], ['disp', 'ディスプレイ確認', dispcheck], ['audioout', '音量・出力先', audioout]
];
