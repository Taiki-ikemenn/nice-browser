/* nice browser のアイコン(24x24の線画)。絵文字の代わりに使います */
const P = (s) => s; // 見やすさのための目印
export const ICONS = {
  home: P('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'),
  back: P('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  forward: P('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
  up: P('<path d="M5.5 14.5 12 8l6.5 6.5"/>'),
  down: P('<path d="M5.5 9.5 12 16l6.5-6.5"/>'),
  reload: P('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.5 4.5v4h-4"/>'),
  star: P('<path d="M12 4.2l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z"/>'),
  'star-fill': P('<path d="M12 4.2l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z" fill="currentColor"/>'),
  user: P('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>'),
  users: P('<circle cx="8" cy="9" r="2.5"/><circle cx="16" cy="9" r="2.5"/><path d="M3.5 19c.5-3 2.2-4.5 4.5-4.5s4 1.5 4.5 4.5M11.5 19c.5-3 2.2-4.5 4.5-4.5s4 1.5 4.5 4.5"/>'),
  key: P('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5M14 9l2 2"/>'),
  lock: P('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  shield: P('<path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>'),
  send: P('<path d="M12 15V4.5M8 8.2l4-4 4 4"/><path d="M5 13v5.5h14V13"/>'),
  download: P('<path d="M12 4v10.5M8 11l4 4 4-4M5 19.5h14"/>'),
  inbox: P('<path d="M4 13l2.2-7.5h11.6L20 13"/><path d="M4 13v5.5h16V13h-5l-1 2h-4l-1-2z"/>'),
  settings: P('<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.4" stroke-dasharray="3.2 2.3"/>'),
  search: P('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),
  mic: P('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>'),
  folder: P('<path d="M3.5 7v11a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 19 8h-7l-2-2.5H5A1.5 1.5 0 0 0 3.5 7z"/>'),
  bookmark: P('<path d="M7 4h10v16l-5-3.5L7 20z"/>'),
  history: P('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4M12 8v4.5l3 1.5"/>'),
  clock: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>'),
  globe: P('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-3 3-3 14 0 17M12 3.5c3 3 3 14 0 17"/>'),
  map: P('<path d="M4 6.5 9 4.5l6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>'),
  pin: P('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  image: P('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4.5 3.5"/>'),
  video: P('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.5 9.5v5l4.2-2.5z"/>'),
  news: P('<rect x="4" y="4.5" width="16" height="15" rx="2"/><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5"/>'),
  cloud: P('<path d="M7 18.5a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9.5a4.5 4.5 0 0 1 .5 9z"/>'),
  sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5"/>'),
  'cloud-sun': P('<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 2.8V4M2.8 8.5H4M4.5 4.5l.9.9M12.5 4.5l-.9.9"/><path d="M8.5 19a3.5 3.5 0 0 1-.3-7A4.8 4.8 0 0 1 17.5 12a3.5 3.5 0 0 1 0 7z"/>'),
  rain: P('<path d="M7 14.5a4 4 0 0 1-.5-7.9A5.5 5.5 0 0 1 17 6a4.5 4.5 0 0 1 .5 8.5z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>'),
  snow: P('<path d="M7 14.5a4 4 0 0 1-.5-7.9A5.5 5.5 0 0 1 17 6a4.5 4.5 0 0 1 .5 8.5z"/><path d="M8 18h.01M12 20h.01M16 18h.01" stroke-width="2.6"/>'),
  bolt: P('<path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12z"/>'),
  fog: P('<path d="M5 9h14M3.5 13h17M6 17h12"/>'),
  translate: P('<path d="M4 6h9M8.5 4v2M6 6c.5 3 2.5 5.5 5.5 7M11 6c-.6 3-3 6-6.5 8"/><path d="M13 20l4-9 4 9M14.4 17h5.2"/>'),
  sparkle: P('<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'),
  wrench: P('<path d="M14.5 4.5a4.5 4.5 0 0 0-4 6.2l-6 6a1.9 1.9 0 0 0 2.8 2.8l6-6a4.5 4.5 0 0 0 6.2-4l-2.7 2.7-2.4-.6-.6-2.4z"/>'),
  calc: P('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 7.5h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01" stroke-width="2.4"/>'),
  close: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  minus: P('<path d="M5 12h14"/>'),
  edit: P('<path d="M4.5 19.5l1-4L16 5a2 2 0 0 1 3 3L8.5 18.5z"/><path d="M14.5 6.5l3 3"/>'),
  trash: P('<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/><path d="M10.5 11v5M13.5 11v5"/>'),
  copy: P('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>'),
  link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.8 6.5"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
  external: P('<path d="M13 4.5h6.5V11M19.5 4.5 11 13"/><path d="M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V9.5A1.5 1.5 0 0 1 6.5 8H10"/>'),
  dots: P('<path d="M12 5.5h.01M12 12h.01M12 18.5h.01" stroke-width="2.8"/>'),
  monitor: P('<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4"/>'),
  phone: P('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'),
  tablet: P('<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M11 17.5h2"/>'),
  incognito: P('<path d="M4 11l2-5h12l2 5M3 11h18"/><circle cx="8" cy="16" r="2.5"/><circle cx="16" cy="16" r="2.5"/><path d="M10.5 15.5h3"/>'),
  volume: P('<path d="M4.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute: P('<path d="M4.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3z"/><path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5"/>'),
  print: P('<path d="M7 9V4.5h10V9"/><rect x="4" y="9" width="16" height="8" rx="2"/><rect x="7" y="14" width="10" height="6" rx="1"/>'),
  camera: P('<path d="M4 8.5h3.5L9 6h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>'),
  doc: P('<path d="M6.5 3.5h7l5 5V20a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M13.5 3.5v5h5M8.5 13h7M8.5 16.5h7"/>'),
  code: P('<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/>'),
  book: P('<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5v13"/>'),
  moon: P('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>'),
  expand: P('<path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15"/>'),
  alert: P('<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17.2h.01"/>'),
  tab: P('<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M3.5 7V6a1.5 1.5 0 0 1 1.5-1.5h5L11.5 7"/>'),
  undo: P('<path d="M9 6.5 4.5 11 9 15.5"/><path d="M5 11h8.5a5 5 0 0 1 0 10H11"/>'),
  signal: P('<path d="M5 12a7 7 0 0 1 14 0M8 12a4 4 0 0 1 8 0"/><circle cx="12" cy="12" r="1"/><path d="M12 13v7"/>'),
  clipboard: P('<rect x="5.5" y="5" width="13" height="15.5" rx="2"/><path d="M9 5V4h6v1M9 11h6M9 15h6"/>'),
  info: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>'),
  calendar: P('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  note: P('<path d="M5.5 4h13v16h-13z"/><path d="M9 9h6M9 13h6M9 17h3"/>'),
  todo: P('<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/><path d="M8.5 12.2l2.5 2.5 4.5-5"/>'),
  timer: P('<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3.5h5M12 3.5v3"/>'),
  stopwatch: P('<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5l3-3M9.5 3.5h5M12 3.5v3M18.5 6.5l1.2-1.2"/>'),
  hourglass: P('<path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8"/>'),
  dice: P('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.4"/>'),
  palette: P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.5-2.2-.6-1.4.3-2.8 2-2.8h2.3a2.7 2.7 0 0 0 2.7-2.7C20.5 7 16.8 3.5 12 3.5z"/><path d="M8 11h.01M11 7.8h.01M15.2 8.5h.01" stroke-width="2.4"/>'),
  braces: P('<path d="M9 4.5c-2 0-3 1-3 3v2c0 1.5-.8 2.5-2.2 2.5 1.4 0 2.2 1 2.2 2.5v2c0 2 1 3 3 3M15 4.5c2 0 3 1 3 3v2c0 1.5.8 2.5 2.2 2.5-1.4 0-2.2 1-2.2 2.5v2c0 2-1 3-3 3"/>'),
  hash: P('<path d="M9 4 7.5 20M16.5 4 15 20M4.5 9h15M4 15h15"/>'),
  type: P('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'),
  percent: P('<path d="M18.5 5.5 5.5 18.5"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>'),
  yen: P('<path d="M7 4.5 12 12l5-7.5M12 12v8M8 12.5h8M8 16h8"/>'),
  heart: P('<path d="M12 19.5C5.5 15 3.5 11.5 3.5 8.8A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8.5 1.8c0 2.7-2 6.2-8.5 10.7z"/>'),
  bank: P('<path d="M3.5 9 12 4l8.5 5z"/><path d="M5.5 9v8M9.5 9v8M14.5 9v8M18.5 9v8M3.5 19.5h17"/>'),
  briefcase: P('<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5h6v2M3.5 13h17"/>'),
  gift: P('<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3.5 9h17V6.5h-17zM12 6.5V20M12 6.5C10 3 7 4 8 6.5M12 6.5C14 3 17 4 16 6.5"/>'),
  diff: P('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M8 9.5h6M11 6.5v6M9 16.5h6"/>'),
  regex: P('<path d="M12 5v9M8 7.5l8 4M16 7.5l-8 4"/><path d="M6 19h.01" stroke-width="3"/>'),
  table: P('<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M10 5v14"/>'),
  fingerprint: P('<path d="M5 12.5C5 8 8 4.5 12 4.5s7 3.5 7 8M8 11.5a4 4 0 0 1 8 0v3c0 2 .5 3.5 1.5 5M12 11.5v4c0 2 .8 3.5 2 5"/>'),
  qr: P('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><path d="M14 14h2.2v2.2H14zM18 18h2M18 14h2M14 19v1"/>'),
  swap: P('<path d="M4.5 8h13M14 4.5 17.5 8 14 11.5M19.5 16h-13M10 12.5 6.5 16 10 19.5"/>'),
  lines: P('<path d="M6 7h12M6 12h12M6 17h7"/>'),
  markdown: P('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 15V9l2.5 3 2.5-3v6M17 9v6M14.8 13l2.2 2.2 2.2-2.2"/>'),
  kanji: '<text x="12" y="17.5" font-size="15" text-anchor="middle" fill="currentColor" stroke="none">漢</text>',
  kana: '<text x="12" y="17.5" font-size="15" text-anchor="middle" fill="currentColor" stroke="none">あ</text>',
  square: P('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
  sleep: P('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/><path d="M14 4h4l-4 4h4"/>'),
  plug: P('<path d="M9 4v4M15 4v4M7 8h10v3a5 5 0 0 1-10 0zM12 16v4.5"/>'),
};
/* 絵文字・記号 → アイコン名 */
export const EMOJI = {
  '👤': 'user', '🔑': 'key', '🔒': 'lock', '🛡': 'shield', '📤': 'send', '📥': 'inbox', '📨': 'inbox', '⬇': 'download', '⚙': 'settings', '🔍': 'search', '🔎': 'search', '🎤': 'mic', '📁': 'folder',
  '★': 'star-fill', '☆': 'star', '⏲': 'history', '↺': 'history', '🌐': 'globe', '🖥': 'monitor', '📱': 'phone', '📡': 'signal', '🕶': 'incognito', '🔇': 'mute', '🔊': 'volume', '🖨': 'print', '📷': 'camera',
  '📄': 'doc', '📋': 'clipboard', '📖': 'book', '🌙': 'moon', '⛶': 'expand', '⚠': 'alert', '⇥': 'tab', '↩': 'undo', '🛠': 'wrench', '☀': 'sun', '⛅': 'cloud-sun', '☁': 'cloud', '🌫': 'fog', '☂': 'rain',
  '❄': 'snow', '⚡': 'bolt', '✎': 'edit', '✕': 'close', '✓': 'check', '◀': 'back', '▶': 'forward', '▲': 'up', '▼': 'down', '⌂': 'home', '✨': 'sparkle', '⟳': 'reload', '⋮': 'dots', '＋': 'plus', 'ℹ': 'info', '◻': 'square'
};
const NS = 'http://www.w3.org/2000/svg';
export function icon(name, cls = '') {
  const s = document.createElement('span'); s.className = 'icn' + (cls ? ' ' + cls : ''); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg xmlns="' + NS + '" viewBox="0 0 24 24">' + (ICONS[name] || ICONS.square) + '</svg>';
  return s;
}
/* 文字として書かれた絵文字を、アイコンに置き換える */
const KEYS = Object.keys(EMOJI); const RE = new RegExp('(' + KEYS.join('|') + ')\\uFE0F?', 'gu');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'SVG', 'TITLE', 'CODE', 'PRE']);
function convert(node) {
  if (!node) return;
  if (node.nodeType === 3) {
    const t = node.nodeValue; if (!t || !RE.test(t)) { RE.lastIndex = 0; return; } RE.lastIndex = 0;
    const p = node.parentNode; if (!p || SKIP.has(p.nodeName.toUpperCase()) || p.closest?.('[data-noicon]')) return;
    const f = document.createDocumentFragment(); let last = 0; let m;
    while ((m = RE.exec(t))) { if (m.index > last) f.append(t.slice(last, m.index)); f.append(icon(EMOJI[m[1]])); last = m.index + m[0].length; }
    if (last < t.length) f.append(t.slice(last)); RE.lastIndex = 0; p.replaceChild(f, node); return;
  }
  if (node.nodeType === 1) { if (SKIP.has(node.nodeName.toUpperCase()) || node.hasAttribute('data-noicon')) return; for (const c of [...node.childNodes]) convert(c); }
}
const css = document.createElement('style');
css.textContent = '.icn{display:inline-flex;width:1.15em;height:1.15em;vertical-align:-.2em;flex:none}.icn svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.icn+*{margin-left:.0em}nav.main a .icn{margin-right:.35em}.tools-nav .icn{margin-right:.3em}.big .icn{width:1em;height:1em}';
document.head.append(css);
export function autoIcons(root = document.body) {
  convert(root);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') convert(m.target); else m.addedNodes.forEach(convert); } }).observe(root, { childList: true, subtree: true, characterData: true });
}
if (document.body) autoIcons(); else addEventListener('DOMContentLoaded', () => autoIcons());
/* マウスのホイールで、横にはみ出た一覧(メニュー・ブックマーク・タブ)を横へ動かす */
addEventListener('wheel', (e) => {
  if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  const el = e.target.closest && e.target.closest('nav.main,.bmbar,#bmbar,#tabs');
  if (el && el.scrollWidth > el.clientWidth + 2) { el.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
