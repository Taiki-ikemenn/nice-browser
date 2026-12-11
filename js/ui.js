import { U } from './core.js';
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs && typeof attrs === 'object' && !(attrs instanceof Node) && !Array.isArray(attrs)) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  } else if (attrs != null) kids.unshift(attrs);
  const add = (c) => { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function toast(msg, ms = 2600, action) {
  let box = $('#toasts'); if (!box) { box = h('div', { id: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, msg, action && h('button', { class: 'btn sm', onclick: () => { action.fn(); t.remove(); } }, action.label));
  box.append(t); setTimeout(() => t.remove(), action ? ms * 2.5 : ms);
}
export function modal(title, body, buttons = []) {
  return new Promise((res) => {
    const close = (v) => { m.remove(); res(v); };
    const m = h('div', { class: 'modal', onclick: (e) => { if (e.target === m) close(null); } },
      h('div', { class: 'sheet' }, h('h3', title), h('div', { class: 'sheet-body' }, body),
        h('div', { class: 'row end' }, buttons.map(b => h('button', { class: 'btn ' + (b.cls || ''), onclick: () => close(typeof b.val === 'function' ? b.val() : b.val) }, b.label)))));
    document.body.append(m);
    const f = m.querySelector('input,textarea,select'); f && f.focus();
  });
}
export const confirmBox = async (msg, ok = 'OK') => (await modal('確認', h('p', msg), [{ label: 'キャンセル', val: false }, { label: ok, cls: 'primary', val: true }])) === true;
export async function promptBox(title, fields) {
  const inputs = fields.map(f => f.type === 'select'
    ? h('label', f.label, h('select', { name: f.name }, f.options.map(o => h('option', { value: o[0], selected: o[0] === f.value }, o[1]))))
    : h('label', f.label, h(f.multi ? 'textarea' : 'input', { name: f.name, type: f.type || 'text', value: f.value || '', placeholder: f.ph || '', rows: 4 })));
  const body = h('div', { class: 'form' }, inputs);
  const r = await modal(title, body, [{ label: 'キャンセル', val: null }, { label: 'OK', cls: 'primary', val: () => Object.fromEntries([...body.querySelectorAll('[name]')].map(i => [i.name, i.value])) }]);
  return r;
}
export function copy(text) { navigator.clipboard?.writeText(text).then(() => toast('コピーしました')).catch(() => { const t = h('textarea', { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); toast('コピーしました'); }); }
export function download(name, text, type = 'text/plain') { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
export function pickFile(accept) { return new Promise(res => { const i = h('input', { type: 'file', accept, onchange: () => res(i.files[0] || null) }); i.click(); }); }
export const favImg = (url, cls = 'fav') => h('img', { class: cls, src: U.fav(url), loading: 'lazy', alt: '', onerror: (e) => { const t = U.host(url)[0]?.toUpperCase() || '?'; const s = h('span', { class: cls, style: { display: 'inline-grid', placeItems: 'center', fontSize: '.7rem', fontWeight: 700, color: 'var(--tx2)' } }, t); e.target.replaceWith(s); } });
export function openUrl(url, newTab) { if (window.niceDesktop || !newTab) { location.href = url; } else window.open(url, '_blank', 'noopener'); }
export const section = (title, ...kids) => h('section', { class: 'card' }, title && h('h2', title), kids);
export const empty = (msg) => h('div', { class: 'empty' }, msg);
export function tabs(items, active, onSel) { return h('div', { class: 'seg' }, items.map(([k, l]) => h('button', { class: k === active ? 'on' : '', onclick: () => onSel(k) }, l))); }
