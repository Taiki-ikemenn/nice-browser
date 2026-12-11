import { VERSION, IS_DESKTOP } from './core.js';
import { h, section, copy } from './ui.js';
import { FEATURES } from './features.js';

const RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // nice browser (既存のルールの中に追加)
    match /users/{uid}/nb/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}`;
export function pageAbout(root) {
  const total = FEATURES.reduce((n, c) => n + c[1].length, 0);
  root.append(
    section('nice browser ' + VERSION, h('p', { class: 'muted' }, (IS_DESKTOP ? 'PCアプリ版' : 'ブラウザ版') + ' ・ 機能 ' + total + ' 個'), h('p', 'ブラウザ版(このサイト)とPCアプリは同じアカウントでつながります。ブックマーク・履歴・設定・パスワード(暗号化)が同期され、ページを他の端末へ送れます。')),
    section('ショートカット', h('div', { class: 'list' }, [['/', '検索ボックスへ移動'], ['Enter', '検索 / 開く'], ['↑ ↓', '候補を選ぶ'], ['Ctrl+Enter', 'AIに送信'], ['(PCアプリ) Ctrl+T', '新しいタブ'], ['(PCアプリ) Ctrl+W', 'タブを閉じる'], ['(PCアプリ) Ctrl+Shift+T', '閉じたタブを復元'], ['(PCアプリ) Ctrl+L', 'アドレスバー'], ['(PCアプリ) Ctrl+D', 'ブックマーク'], ['(PCアプリ) Ctrl+F', 'ページ内検索'], ['(PCアプリ) Ctrl+R / F5', '再読み込み'], ['(PCアプリ) Alt+←/→', '戻る / 進む'], ['(PCアプリ) Ctrl+Tab', '次のタブ'], ['(PCアプリ) Ctrl++ / - / 0', 'ズーム'], ['(PCアプリ) F11 / F12', '全画面 / 開発者ツール'], ['(PCアプリ) Ctrl+Shift+N', 'プライベートウィンドウ'], ['(PCアプリ) Ctrl+Shift+A', 'タブを検索'], ['(PCアプリ) Ctrl+P', '印刷']].map(([k, d]) => h('div', h('span', { class: 'kbd' }, k), h('span', { class: 't' }, d))))),
    section('はじめに: Firestoreのルール(1回だけ)', h('p', { class: 'muted small' }, 'アカウント同期に必要です。Firebaseコンソール → Firestore Database → ルール に、下の1ブロックを追加して「公開」します。'), h('pre', RULES), h('button', { class: 'btn', onclick: () => copy(RULES) }, 'ルールをコピー')),
    section('機能一覧(' + total + ')', ...FEATURES.map(([cat, list]) => h('div', { style: { marginBottom: '.8rem' } }, h('h3', cat + '(' + list.length + ')'), h('div', { class: 'row' }, list.map(f => h('span', { class: 'chip' }, f)))))),
  );
}
