import { store, backup, U, vault, account, sync, devices, ENGINES, VERSION, IS_DESKTOP, LSX } from './core.js';
import { h, toast, modal, confirmBox, promptBox, copy, download, pickFile, favImg, section, empty, tabs } from './ui.js';
import { keys } from './search.js';

const sw = (checked, on) => h('label', { class: 'sw' }, h('input', { type: 'checkbox', checked, onchange: (e) => on(e.target.checked) }), h('i'));
const setRow = (label, desc, ctl) => h('div', { class: 'set' }, h('div', h('div', label), desc && h('div', { class: 'd' }, desc)), ctl);

/* ================= ブックマーク ================= */
export function pageBookmarks(root) {
  let folder = '', qs = '';
  const box = h('div'); const bar = h('div', { class: 'row' });
  const all = () => store.live('bookmarks');
  const addDlg = async (b = {}) => {
    const folders = [...new Set(all().map(x => x.folder).filter(Boolean))];
    const r = await promptBox(b.id ? 'ブックマークを編集' : 'ブックマークを追加', [{ name: 'title', label: 'タイトル', value: b.title }, { name: 'url', label: 'URL', value: b.url || '', ph: 'https://' }, { name: 'folder', label: 'フォルダ(空欄=なし)' + (folders.length ? ' 例: ' + folders.slice(0, 4).join('、') : ''), value: b.folder || '' }, { name: 'tags', label: 'タグ(カンマ区切り)', value: (b.tags || []).join(',') }]);
    if (!r || !r.url) return; const url = /^[a-z]+:/i.test(r.url) ? r.url : 'https://' + r.url; const o = { title: r.title || U.host(url), url, folder: r.folder.trim(), tags: r.tags.split(',').map(s => s.trim()).filter(Boolean) };
    if (b.id) store.updItem('bookmarks', b.id, o); else store.addItem('bookmarks', o);
  };
  const draw = () => {
    const fs = [...new Set(all().map(x => x.folder).filter(Boolean))];
    bar.replaceChildren(h('button', { class: 'chip' + (!folder ? ' ok' : ''), onclick: () => { folder = ''; draw(); } }, 'すべて(' + all().length + ')'), ...fs.map(f => h('button', { class: 'chip' + (folder === f ? ' ok' : ''), onclick: () => { folder = f; draw(); } }, '📁 ' + f)));
    const l = all().filter(b => (!folder || b.folder === folder) && (!qs || (b.title + b.url + (b.tags || []).join(' ')).toLowerCase().includes(qs.toLowerCase()))).sort((a, b) => (a.folder || '').localeCompare(b.folder || '') || b.u - a.u);
    box.replaceChildren(l.length ? h('div', { class: 'list' }, l.map(b => h('div', favImg(b.url), h('a', { class: 't', href: b.url, style: { color: 'var(--tx)' } }, h('b', b.title), h('div', { class: 's' }, b.url)), b.folder && h('span', { class: 'tag' }, b.folder), (b.tags || []).map(t => h('span', { class: 'tag' }, '#' + t)),
      h('button', { class: 'btn sm', onclick: () => addDlg(b) }, '編集'), h('button', { class: 'btn sm danger', onclick: () => store.delItem('bookmarks', b.id) }, '削除')))) : empty('ブックマークがありません'));
  };
  const dups = () => { const m = new Map(); all().forEach(b => { const k = b.url.replace(/\/$/, ''); if (m.has(k)) store.delItem('bookmarks', b.id); else m.set(k, 1); }); };
  const exportHtml = () => { const g = {}; all().forEach(b => (g[b.folder || ''] ||= []).push(b)); const li = (b) => `<DT><A HREF="${U.esc(b.url)}" ADD_DATE="${Math.floor(b.u / 1000)}">${U.esc(b.title)}</A>`; let s = '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n'; for (const [f, arr] of Object.entries(g)) { if (f) s += `<DT><H3>${U.esc(f)}</H3>\n<DL><p>\n` + arr.map(li).join('\n') + '\n</DL><p>\n'; else s += arr.map(li).join('\n') + '\n'; } download('bookmarks.html', s + '</DL><p>', 'text/html'); };
  const importHtml = async () => { const f = await pickFile('.html,.htm'); if (!f) return; const doc = new DOMParser().parseFromString(await f.text(), 'text/html'); let n = 0; const have = new Set(all().map(b => b.url)); doc.querySelectorAll('a[href]').forEach(a => { const url = a.getAttribute('href'); if (!/^https?:/i.test(url) || have.has(url)) return; const dl = a.closest('dl'); const hh = dl && (dl.previousElementSibling?.tagName === 'H3' ? dl.previousElementSibling : dl.parentElement?.querySelector(':scope > h3')); store.addItem('bookmarks', { title: a.textContent.trim() || U.host(url), url, folder: hh?.textContent.trim() || '', tags: [] }); have.add(url); n++; }); toast(n + '件取り込みました'); };
  const s = h('input', { type: 'search', placeholder: 'ブックマークを検索', oninput: (e) => { qs = e.target.value; draw(); } });
  root.append(section('ブックマーク', h('div', { class: 'col' }, h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '180px' } }, s), h('button', { class: 'btn primary', onclick: () => addDlg() }, '追加')), bar,
    h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => { const l = all(); if (l.length) location.href = l[Math.floor(Math.random() * l.length)].url; } }, 'ランダムに開く'), h('button', { class: 'btn sm', onclick: () => { dups(); toast('重複を整理しました'); } }, '重複を削除'), h('button', { class: 'btn sm', onclick: importHtml }, 'HTMLを取込'), h('button', { class: 'btn sm', onclick: exportHtml }, 'HTMLで書出'),
      h('button', { class: 'btn sm', onclick: () => download('bookmarks.json', JSON.stringify(all(), null, 1), 'application/json') }, 'JSONで書出'), h('button', { class: 'btn sm', onclick: async () => { const f = await pickFile('.json'); if (!f) return; try { JSON.parse(await f.text()).forEach(b => { if (b.url && !all().some(x => x.url === b.url)) store.addItem('bookmarks', { title: b.title, url: b.url, folder: b.folder || '', tags: b.tags || [] }); }); toast('取り込みました'); } catch { toast('読み込めませんでした'); } } }, 'JSONを取込'),
      h('label', { class: 'chip' }, sw(store.setting('showBookmarkBar'), (v) => store.setSetting('showBookmarkBar', v)), 'ブックマークバーを表示'))), box));
  draw(); const o = store.on((w) => { if (['bookmarks', 'sync', 'remote-tab'].includes(w)) draw(); }); root._cleanup = o;
}

/* ================= 履歴 ================= */
export function pageHistory(root) {
  let qs = ''; const box = h('div');
  const draw = () => {
    const l = store.liveHist().filter(x => !qs || (x.title + x.url).toLowerCase().includes(qs.toLowerCase())).sort((a, b) => b.ts - a.ts).slice(0, 400);
    if (!l.length) { box.replaceChildren(empty('履歴はありません')); return; }
    const groups = {}; l.forEach(x => (groups[U.fmtDate(x.ts)] ||= []).push(x));
    box.replaceChildren(...Object.entries(groups).map(([d, arr]) => h('div', h('h3', d), h('div', { class: 'list' }, arr.map(x => h('div', h('span', { class: 'muted small' }, U.fmtTime(x.ts)), favImg(x.url), h('a', { class: 't', href: x.url, style: { color: 'var(--tx)' } }, h('b', x.title), h('div', { class: 's' }, x.url)), h('button', { class: 'btn sm ghost', onclick: () => store.delHistory(x.id) }, '×')))))));
  };
  const clear = async (ms, label) => { if (await confirmBox(label + 'の履歴を削除しますか?', '削除')) { store.clearHistory(ms ? Date.now() - ms : 0); toast('削除しました'); } };
  root.append(section('履歴', h('div', { class: 'col' }, h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '180px' } }, h('input', { type: 'search', placeholder: '履歴を検索', oninput: (e) => { qs = e.target.value; draw(); } })),
    h('label', { class: 'chip' }, sw(store.setting('historyOn'), (v) => store.setSetting('historyOn', v)), '履歴を記録')),
    h('div', { class: 'row' }, h('button', { class: 'btn sm danger', onclick: () => clear(3600e3, '直近1時間') }, '1時間分を削除'), h('button', { class: 'btn sm danger', onclick: () => clear(864e5, '24時間') }, '24時間分を削除'), h('button', { class: 'btn sm danger', onclick: () => clear(7 * 864e5, '7日間') }, '7日分を削除'), h('button', { class: 'btn sm danger', onclick: () => clear(0, 'すべて') }, 'すべて削除')))), section('', box));
  draw(); const o = store.on((w) => { if (['history', 'sync', 'remote-tab'].includes(w)) draw(); }); root._cleanup = o;
  const days = store.setting('historyDays'); if (days > 0) { const lim = Date.now() - days * 864e5; if (store.liveHist().some(x => x.ts < lim)) { store.hist.forEach(x => { if (x.ts < lim && !x.del) { x.del = true; x.u = Date.now(); } }); } }
}

/* ================= パスワード ================= */
export function pagePasswords(root) {
  const body = h('div'); let qs = '', shown = new Set();
  const draw = () => {
    const st = vault.state(); body.replaceChildren();
    if (st === 'none') {
      const p1 = h('input', { type: 'password', placeholder: 'マスターパスフレーズ(6文字以上)' }), p2 = h('input', { type: 'password', placeholder: 'もう一度' });
      body.append(section('パスワードマネージャーを設定', h('p', { class: 'muted' }, 'パスワードは「マスターパスフレーズ」で暗号化(AES-256)してから保存・同期されます。パスフレーズは誰にも送られないので、忘れると復元できません。'), h('div', { class: 'form' }, p1, p2, h('button', { class: 'btn primary', onclick: async () => { if (p1.value !== p2.value) return toast('確認用が一致しません'); try { await vault.setup(p1.value); toast('設定しました'); } catch (e) { toast(e.message); } } }, '設定する'))));
      return;
    }
    if (st === 'locked') {
      const p = h('input', { type: 'password', placeholder: 'マスターパスフレーズ', onkeydown: (e) => e.key === 'Enter' && go() }); const go = async () => { try { await vault.unlock(p.value); } catch (e) { toast(e.message); } };
      body.append(section('ロック中', h('div', { class: 'form' }, p, h('button', { class: 'btn primary', onclick: go }, 'ロック解除')), vault.conflict && h('p', { class: 'err small' }, 'この端末とアカウントで別のマスターパスフレーズが設定されています。同期されません。「リセット」で作り直すとアカウント側に合わせられます。'), h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox('保存したパスワードをこの端末から全て削除します。', '削除してリセット')) vault.reset(); } }, 'リセット')));
      setTimeout(() => p.focus(), 50); return;
    }
    const items = vault.items().filter(x => x.kind !== 'apikey');
    const pc = {}; items.forEach(x => { if (x.pass) pc[x.pass] = (pc[x.pass] || 0) + 1; });
    const weak = items.filter(x => vault.strength(x.pass).score <= 1), reused = items.filter(x => pc[x.pass] > 1);
    const l = items.filter(x => !qs || ((x.site || '') + (x.url || '') + (x.user || '')).toLowerCase().includes(qs.toLowerCase())).sort((a, b) => (a.site || '').localeCompare(b.site || ''));
    const edit = async (it = {}) => {
      const gen = h('button', { class: 'btn sm', type: 'button' }, '生成'); const f = [{ name: 'site', label: 'サイト名', value: it.site }, { name: 'url', label: 'URL', value: it.url, ph: 'https://' }, { name: 'user', label: 'ユーザー名/メール', value: it.user }, { name: 'pass', label: 'パスワード', value: it.pass }, { name: 'note', label: 'メモ', value: it.note }];
      const r = await promptBox(it.id ? '編集' : 'パスワードを追加', f); if (r && (r.pass || r.user)) { await vault.upsert(Object.assign({}, it, r, { site: r.site || U.host(r.url) })); toast('保存しました'); }
    };
    body.append(section('パスワード', h('div', { class: 'col' }, h('div', { class: 'row' }, h('div', { style: { flex: 1, minWidth: '160px' } }, h('input', { type: 'search', placeholder: '検索', oninput: (e) => { qs = e.target.value; draw(); } })), h('button', { class: 'btn primary', onclick: () => edit() }, '追加'), h('button', { class: 'btn', onclick: () => vault.lock() }, 'ロック')),
      h('div', { class: 'row' }, h('span', { class: 'chip' }, items.length + '件'), h('span', { class: 'chip' + (weak.length ? ' err' : ' ok') }, '弱い ' + weak.length), h('span', { class: 'chip' + (reused.length ? ' err' : ' ok') }, '使い回し ' + reused.length)))),
      section('', l.length ? h('div', { class: 'list' }, l.map(it => h('div', favImg(it.url || ''), h('div', { class: 't' }, h('b', it.site || U.host(it.url)), h('div', { class: 's' }, it.user || '')), shown.has(it.id) && h('code', { class: 'small' }, it.pass),
        weak.includes(it) && h('span', { class: 'tag err' }, '弱い'), reused.includes(it) && h('span', { class: 'tag err' }, '使い回し'),
        h('button', { class: 'btn sm', onclick: () => copy(it.user || '') }, 'ID'), h('button', { class: 'btn sm', onclick: () => copy(it.pass || '') }, 'PW'),
        h('button', { class: 'btn sm', onclick: () => { shown.has(it.id) ? shown.delete(it.id) : shown.add(it.id); draw(); } }, shown.has(it.id) ? '隠す' : '表示'), h('button', { class: 'btn sm', onclick: () => edit(it) }, '編集'), h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox('削除しますか?')) vault.remove(it.id); } }, '削除')))) : empty('保存されたパスワードはありません')),
      section('管理', h('div', { class: 'row' },
        h('button', { class: 'btn sm', onclick: () => download('passwords.csv', vault.exportCSV(), 'text/csv') }, 'CSVで書出'), h('button', { class: 'btn sm', onclick: async () => { const f = await pickFile('.csv'); if (!f) return; const n = await vault.importCSV(await f.text()); toast(n + '件取り込みました'); } }, 'CSVを取込(Chrome形式)'),
        h('button', { class: 'btn sm', onclick: async () => { const r = await promptBox('パスフレーズの変更', [{ name: 'a', label: '今のパスフレーズ', type: 'password' }, { name: 'b', label: '新しいパスフレーズ(6文字以上)', type: 'password' }]); if (r) try { if (r.b.length < 6) throw new Error('6文字以上にしてください'); await vault.changePass(r.a, r.b); toast('変更しました'); } catch (e) { toast(e.message); } } }, 'パスフレーズ変更'),
        h('button', { class: 'btn sm', onclick: async () => { const k = keys.get('gemini'), y = keys.get('youtube'); await vault.upsert({ id: 'apikeys', kind: 'apikey', gemini: k, youtube: y }); toast('APIキーを暗号化して保存しました'); } }, 'APIキーを保存'),
        h('button', { class: 'btn sm', onclick: () => { const a = vault.items().find(x => x.kind === 'apikey'); if (!a) return toast('保存されたAPIキーがありません'); keys.set('gemini', a.gemini); keys.set('youtube', a.youtube); toast('APIキーを読み込みました'); } }, 'APIキーを読込'),
        h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox('保存したパスワードをすべて削除してリセットします。', 'リセット')) vault.reset(); } }, 'リセット'))));
  };
  root.append(body); draw(); const o = vault.on(draw); root._cleanup = o;
}

/* ================= 端末へ送る・受信箱 ================= */
export function pageInbox(root) {
  const box = h('div');
  const draw = () => {
    if (!account.user) { box.replaceChildren(section('端末間の送受信', h('p', { class: 'muted' }, 'ログインすると、PC・iPad・スマホなど同じアカウントの端末へページを送れます。'), h('a', { class: 'btn primary', href: '#/account' }, 'ログイン'))); return; }
    const url = h('input', { placeholder: '送るURL', value: new URLSearchParams(location.hash.split('?')[1] || '').get('u') || '' }), title = h('input', { placeholder: 'タイトル(任意)' });
    const to = h('select', h('option', { value: '*' }, 'ほかのすべての端末'), devices.list().filter(d => d.id !== devices.id).map(d => h('option', { value: d.id }, d.name)));
    const inbox = devices.inbox();
    box.replaceChildren(
      section('ページを他の端末に送る', h('div', { class: 'form' }, url, title, to, h('button', { class: 'btn primary', onclick: async () => { if (!url.value.trim()) return; try { await devices.send(to.value, /^https?:/i.test(url.value) ? url.value.trim() : 'https://' + url.value.trim(), title.value); toast('送信しました'); url.value = ''; } catch (e) { toast('送信できません: ' + account.friendly(e)); } } }, '送信'))),
      section('受信箱', inbox.length ? h('div', { class: 'list' }, inbox.map(x => h('div', favImg(x.url), h('a', { class: 't', href: x.url, style: { color: 'var(--tx)' }, onclick: () => devices.markRead(x.id) }, h('b', { style: { fontWeight: x.read ? 400 : 700 } }, (x.read ? '' : '● ') + x.title), h('div', { class: 's' }, x.fromName + ' ・ ' + U.fmtDate(x.ts) + ' ' + U.fmtTime(x.ts))), h('button', { class: 'btn sm danger', onclick: () => devices.remove(x.id) }, '削除')))) : empty('届いたページはありません')),
      section('この端末のアカウントの端末', h('div', { class: 'list' }, devices.list().map(d => h('div', h('div', { class: 't' }, h('b', d.name + (d.id === devices.id ? '(この端末)' : '')), h('div', { class: 's' }, (d.kind === 'desktop' ? 'PCアプリ' : 'ブラウザ') + ' ・ 最終 ' + U.fmtDate(d.seen) + ' ' + U.fmtTime(d.seen))), d.id !== devices.id && h('button', { class: 'btn sm danger', onclick: () => devices.removeDevice(d.id) }, '削除')))) ));
  };
  root.append(box); draw(); const o1 = account.onUser(draw), o2 = devices.onInbox(draw); root._cleanup = () => { o1(); o2(); };
}

/* ================= アカウント ================= */
export function pageAccount(root) {
  const box = h('div'); const st = h('div');
  const draw = () => {
    const u = account.user;
    if (!account.ready) { box.replaceChildren(empty('確認中…')); return; }
    if (account.error && !u) { box.replaceChildren(section('アカウント', h('p', { class: 'err' }, 'アカウントサービスに接続できません: ' + account.error), h('p', { class: 'muted' }, 'インターネットに接続して再読み込みしてください。'))); return; }
    if (!u) {
      let mode = 'in'; const em = h('input', { type: 'email', placeholder: 'メールアドレス', autocomplete: 'username' }), pw = h('input', { type: 'password', placeholder: 'パスワード(6文字以上)', autocomplete: 'current-password' }), msg = h('div', { class: 'err small' });
      const run = async () => { msg.textContent = ''; try { mode === 'in' ? await account.login(em.value.trim(), pw.value) : await account.signup(em.value.trim(), pw.value); toast('ログインしました'); } catch (e) { msg.textContent = account.friendly(e); } };
      pw.addEventListener('keydown', e => e.key === 'Enter' && run());
      const tb = h('div'); const dt = () => tb.replaceChildren(tabs([['in', 'ログイン'], ['up', '新規登録']], mode, (k) => { mode = k; dt(); go.textContent = k === 'in' ? 'ログイン' : '登録する'; })); dt();
      const go = h('button', { class: 'btn primary', onclick: run }, 'ログイン');
      box.replaceChildren(section('アカウント', h('p', { class: 'muted' }, 'ログインするとブックマーク・履歴・設定・パスワード(暗号化)が、PCアプリとブラウザ版で同期されます。たいアカウントと同じアカウントです。'), h('div', { class: 'form' }, tb, em, pw, msg, go, IS_DESKTOP && h('p', { class: 'muted small' }, 'PCアプリでは、メールとパスワード、またはGoogle(ふだんのブラウザが開きます)でログインできます。'),
        h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { try { if (IS_DESKTOP) { msg.textContent = 'ブラウザが開きます。Googleでログインしたら、このアプリに戻ってください…'; const t = await window.niceDesktop.googleLogin(); await account.googleCred(t); msg.textContent = ''; } else await account.google(); } catch (e) { msg.textContent = account.friendly(e); } } }, IS_DESKTOP ? 'Googleでログイン(ブラウザで開く)' : 'Googleでログイン'), h('button', { class: 'btn ghost', onclick: async () => { if (!em.value) return msg.textContent = 'メールアドレスを入力してください'; try { await account.reset(em.value.trim()); toast('再設定メールを送りました'); } catch (e) { msg.textContent = account.friendly(e); } } }, 'パスワードを忘れた')))));
      return;
    }
    const name = h('input', { value: u.displayName || '', placeholder: '表示名' }), dn = h('input', { value: store.setting('deviceName'), placeholder: U.deviceDefaultName() });
    box.replaceChildren(section('アカウント', h('div', { class: 'row sp' }, h('div', h('b', u.displayName || u.email), h('div', { class: 'muted small' }, u.email)), h('button', { class: 'btn danger', onclick: async () => { await account.logout(); toast('ログアウトしました'); } }, 'ログアウト'))),
      section('同期', setRow('同期する', 'ブックマーク・履歴・設定・メモ・ToDo・パスワード(暗号化)', sw(store.setting('syncOn'), (v) => { store.setSetting('syncOn', v); v ? sync.start(u) : sync.stop(true); })), h('div', { class: 'set' }, h('div', h('div', '状態'), h('div', { class: 'd' }, st)), h('button', { class: 'btn', onclick: () => sync.start(u) }, '今すぐ同期')),
        setRow('この端末の名前', '他の端末に送るときの表示名', h('div', { class: 'row' }, dn, h('button', { class: 'btn sm', onclick: () => { store.setSetting('deviceName', dn.value); devices.rename(); toast('変更しました'); } }, '保存')))),
      section('プロフィール', h('div', { class: 'row' }, name, h('button', { class: 'btn', onclick: async () => { await account.rename(name.value); toast('変更しました'); draw(); } }, '表示名を変更'))));
  };
  root.append(box); draw(); const o1 = account.onUser(draw), o2 = sync.onState((s) => { st.textContent = { ok: '同期済み ' + (s.last ? U.fmtTime(s.last) : ''), syncing: '同期中…', off: 'オフ', error: 'エラー: ' + s.msg }[s.status] || ''; st.className = s.status === 'error' ? 'err' : ''; });
  root._cleanup = () => { o1(); o2(); };
}

/* ================= 設定 ================= */
export function pageSettings(root) {
  const S = () => store.allSettings(); const box = h('div');
  const toggle = (k, label, desc) => setRow(label, desc, sw(S()[k], (v) => store.setSetting(k, v)));
  const select = (k, label, opts, desc, num) => setRow(label, desc, h('select', { onchange: (e) => store.setSetting(k, num ? +e.target.value : e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: String(S()[k]) === String(v) }, l))));
  const text = (k, label, desc, ph, type) => { const i = h('input', { value: S()[k] || '', placeholder: ph || '', type: type || 'text' }); return setRow(label, desc, h('div', { class: 'row' }, i, h('button', { class: 'btn sm', onclick: () => { store.setSetting(k, i.value.trim()); toast('保存しました'); } }, '保存'))); };
  const keyRow = (n, label) => { const i = h('input', { value: keys.get(n), placeholder: 'キーを貼り付け', type: 'password' }); return setRow(label, 'この端末だけに保存(アカウントには保存しません。「パスワード」画面で暗号化して同期可)', h('div', { class: 'row' }, i, h('button', { class: 'btn sm', onclick: () => { keys.set(n, i.value.trim()); toast('保存しました'); } }, '保存'))); };
  const W = S().widgets;
  const nd = window.niceDesktop;
  const desk = h('div'); if (nd) { nd.getConfig().then((c) => { const set = (p) => nd.setConfig(p).then(() => { const m = {}; for (const k in p) if (k !== 'downloadDir') m['d_' + k] = p[k]; if (Object.keys(m).length) store.setSettings(m); toast('保存しました'); }); const dirI = h('input', { value: c.downloadDir || '', placeholder: '例 D:\\Downloads' }); desk.replaceChildren(section('PCアプリ',
    setRow('ダウンロードの保存先', 'フォルダのパスを入力するか「選ぶ」', h('div', { class: 'row' }, dirI, h('button', { class: 'btn sm', onclick: async () => { const p = await nd.chooseFolder(); if (p) { dirI.value = p; set({ downloadDir: p }); } } }, '選ぶ'), h('button', { class: 'btn sm', onclick: () => set({ downloadDir: dirI.value.trim() }) }, '保存'))),
    setRow('既定のブラウザにする', 'リンクやHTMLファイルを、このアプリで開けるようにします。登録後に開く「既定のアプリ」画面で、nice browser を選んでください', h('button', { class: 'btn sm primary', onclick: async () => { const r = await nd.defaultBrowser(); if (r && r.ok) toast('登録しました。開いた画面で nice browser を選んでください'); else toast('登録できません: ' + (r && r.msg || '')); } }, '既定にする')),
    setRow('保存先を毎回聞く', null, sw(c.askDownload, (v) => set({ askDownload: v }))), setRow('広告・トラッカーをブロック', '主要な広告配信ドメインへの通信を止めます', sw(c.adblock, (v) => set({ adblock: v }))),
    setRow('起動時に前回のタブを復元', null, sw(c.restoreTabs, (v) => set({ restoreTabs: v }))), setRow('全ページをダークモード風に', '色を反転して暗くします(画像は除く)', sw(c.forceDark, (v) => set({ forceDark: v }))),
    setRow('ホームページ', '空欄=このサイト(nice browser)', h('div', { class: 'row' }, (() => { const i = h('input', { value: c.home || '', placeholder: 'https://' }); return [i, h('button', { class: 'btn sm', onclick: () => set({ home: i.value.trim() }) }, '保存')]; })())),
    setRow('スマホ用のサイト表示', 'ユーザーエージェントをスマホにします', sw(c.uaMobile, (v) => set({ uaMobile: v }))),
    setRow('Cookie・キャッシュを削除', null, h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox('Cookieとキャッシュを削除します(ログイン状態も消えます)。', '削除')) { await nd.clearData(); toast('削除しました'); } } }, '削除')))); }); }
  const bkInfo = h('p', { class: 'muted small' }, '');
  const showBk = async () => { try { const i = await backup.info(); bkInfo.textContent = i ? '最後のバックアップ: ' + new Date(i.t).toLocaleString('ja-JP') + (i.from ? '(' + i.from + ')' : '') : (backup.ready() ? 'まだバックアップはありません' : 'ログインするとバックアップできます'); } catch { bkInfo.textContent = ''; } };
  showBk(); account.onUser(() => setTimeout(showBk, 800));
  box.append(
    section('見た目', select('theme', 'テーマ', [['dark', 'ダーク'], ['light', 'ライト'], ['auto', '端末に合わせる']]), setRow('アクセントカラー', null, h('div', { class: 'row' }, h('input', { type: 'color', value: S().accent, onchange: (e) => store.setSetting('accent', e.target.value) }), ['#ff9f2d', '#4da3ff', '#46c37b', '#ff5d8f', '#b07cff', '#ffd23f', '#2ec4b6', '#ff6b35'].map(c => h('button', { class: 'btn sm', style: { background: c, width: '1.8rem', height: '1.8rem', padding: 0 }, 'aria-label': c, onclick: () => { store.setSetting('accent', c); } })))),
      select('fontSize', '文字の大きさ', [[14, '小'], [16, '標準'], [18, '大'], [20, '特大']], null, true), toggle('compact', '余白を詰める'), select('wallpaperKind', '壁紙', [['none', 'なし'], ['grad1', 'オーロラ'], ['grad2', '夕焼け'], ['grad3', '深海'], ['url', '画像URL']]), text('wallpaper', '壁紙の画像URL', '壁紙を「画像URL」にしたとき', 'https://…/image.jpg'),
      toggle('clock24', '24時間表示'), text('greetName', 'あいさつの名前', 'ホームのあいさつに使います')),
    section('ホームに表示する部品', ...Object.entries({ clock: '時計', weather: '天気', news: 'ニュース', notes: 'メモ', todo: 'ToDo', calendar: 'カレンダー', frequent: 'よく見るサイト', bookmarks: '最近のブックマーク', inbox: '他端末から届いたページ' }).map(([k, l]) => setRow(l, null, sw(W[k], (v) => store.setSetting('widgets', Object.assign({}, S().widgets, { [k]: v })))))),
    section('検索', select('aiProvider', 'AI', [['free', '無料AI(キー不要)'], ['gemini', 'Gemini(APIキー)']]), text('cx', 'Google検索エンジンID(cx)', 'Googleモードの結果をサイト内に表示します。programmablesearchengine.google.com で作成(任意)', 'cxの値'), select('engine', '検索エンジン', [['nice', 'このサイト内(ナイス検索)'], ...Object.entries(ENGINES).map(([k, e]) => [k, e.name])]), toggle('searchSuggest', '検索候補を表示(Wikipedia)'), toggle('openInNewTab', 'リンクを新しいタブで開く(ブラウザ版)'),
      text('weatherCity', '天気の都市'), text('newsQuery', 'ホームのニュース検索語', '空欄=トップニュース')),
    section('APIキー(必要な機能を開いた時に尋ねます)', select('aiModel', 'Geminiのモデル', [['gemini-2.5-flash', '2.5 Flash(速い)'], ['gemini-2.5-pro', '2.5 Pro(賢い)'], ['gemini-2.0-flash', '2.0 Flash']]), keyRow('gemini', 'Gemini APIキー'), keyRow('youtube', 'YouTube Data APIキー')),
    section('プライバシー・セキュリティ', toggle('historyOn', '閲覧履歴を記録する'), select('historyDays', '履歴の保存期間', [[0, 'ずっと'], [7, '7日'], [30, '30日'], [90, '90日'], [365, '1年']], null, true), select('vaultLockMin', 'パスワードの自動ロック', [[0, 'しない'], [5, '5分'], [15, '15分'], [60, '60分']], '操作がないとロックします', true)),
    desk,
    section('設定のバックアップ(アカウント)', bkInfo, h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: async () => { try { const d = {}; if (window.niceDesktop) { const c = await window.niceDesktop.getConfig(); for (const k of ['adblock', 'restoreTabs', 'forceDark', 'uaMobile', 'askDownload']) d[k] = c[k]; } await backup.save(d); toast('アカウントにバックアップしました'); showBk(); } catch (e) { toast(account.friendly(e)); } } }, '設定をバックアップ(アカウント)'), h('button', { class: 'btn', onclick: async () => { try { if (!await confirmBox('アカウントのバックアップで、この端末の設定を上書きします。', '復元する')) return; const j = await backup.restore(); if (window.niceDesktop && j.desk) await window.niceDesktop.setConfig(j.desk); toast('復元しました'); } catch (e) { toast(account.friendly(e)); } } }, 'バックアップから復元')), h('p', { class: 'muted small' }, '設定は、ログイン中は自動でも他の端末と同期されます。このボタンは、いまの設定を安全のために残しておく手動のバックアップです。')),
    section('バージョン', h('p', {}, 'nice browser v' + VERSION + ' ・ ' + (IS_DESKTOP ? 'PCアプリ版' : 'ブラウザ版'))),
    section('データ', h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => download('nice-browser-backup.json', store.exportAll(), 'application/json') }, 'バックアップを書き出す'), h('button', { class: 'btn', onclick: async () => { const f = await pickFile('.json'); if (!f) return; try { store.importAll(await f.text()); toast('読み込みました'); } catch (e) { toast(e.message); } } }, 'バックアップを読み込む'), h('button', { class: 'btn danger', onclick: async () => { if (await confirmBox('この端末のブックマーク・履歴・設定を消します(アカウントに同期済みのデータは残ります)。', '消す')) { store.reset(); toast('消しました'); } } }, 'この端末のデータを消す'))));
  root.append(box);
}

/* ================= ダウンロード(PC版) ================= */
export function pageDownloads(root) {
  const nd = window.niceDesktop; const box = h('div');
  if (!nd) { root.append(section('ダウンロード', h('p', { class: 'muted' }, 'ダウンロード管理はPCアプリで使えます。ブラウザ版ではお使いのブラウザのダウンロードを使います。'))); return; }
  const sz = (n) => n > 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : (n / 1e3).toFixed(0) + ' KB';
  const draw = async () => {
    const l = await nd.listDownloads(); const c = await nd.getConfig();
    box.replaceChildren(section('保存先', h('div', { class: 'row sp' }, h('code', c.downloadDir || '(既定のダウンロードフォルダ)'), h('a', { class: 'btn sm', href: '#/settings' }, '変更'))),
      section('ダウンロード', l.length ? h('div', { class: 'list' }, l.map(d => h('div', h('div', { class: 't' }, h('b', d.name), h('div', { class: 's' }, { progressing: d.paused ? '一時停止中 ' : 'ダウンロード中 ', completed: '完了 ', cancelled: 'キャンセル ', interrupted: '失敗 ' }[d.state] + (d.total ? sz(d.received) + ' / ' + sz(d.total) : sz(d.received)))), d.state === 'progressing' && d.total ? h('div', { style: { width: '90px' } }, h('div', { class: 'bar-meter' }, h('i', { style: { width: Math.round(d.received / d.total * 100) + '%' } }))) : null,
        d.state === 'completed' && h('button', { class: 'btn sm', onclick: () => nd.openPath(d.path) }, '開く'), d.state === 'completed' && h('button', { class: 'btn sm', onclick: () => nd.showItem(d.path) }, 'フォルダ'),
        d.state === 'progressing' && h('button', { class: 'btn sm', onclick: () => nd.dlAction(d.id, d.paused ? 'resume' : 'pause') }, d.paused ? '再開' : '一時停止'), d.state === 'progressing' && h('button', { class: 'btn sm danger', onclick: () => nd.dlAction(d.id, 'cancel') }, '中止'),
        d.state !== 'progressing' && h('button', { class: 'btn sm ghost', onclick: () => nd.dlAction(d.id, 'remove').then(draw) }, '×')))) : empty('ダウンロードはありません'), l.length ? h('button', { class: 'btn sm', onclick: () => nd.dlAction('', 'clear').then(draw) }, '一覧を消去') : null));
  };
  root.append(box); draw(); const id = setInterval(draw, 1200); root._cleanup = () => clearInterval(id);
}
