import { IS_DESKTOP } from './core.js';
import { h, section } from './ui.js';

const REPO = 'Taiki-ikemenn/nice-browser';
const TAG = 'v1.0.0';
const BASE = 'https://github.com/' + REPO + '/releases/download/' + TAG + '/';
const SETUP = 'nice-browser-setup-1.0.0.exe';
const ZIP = 'nice-browser-windows.zip';

export function pageInstall(root) {
  if (IS_DESKTOP) {
    root.append(section('アプリをインストール', h('p', 'いまPCアプリで開いています。インストールは不要です。')));
    return;
  }
  root.append(
    section('Windows版をインストール',
      h('p', 'nice browserのPCアプリです。このサイトがホームページになり、ほかのサイトはアプリ内で開きます。'),
      h('div', { class: 'row' },
        h('a', { class: 'btn', href: BASE + SETUP, download: SETUP }, 'インストーラーをダウンロード (約116MB)'),
        h('a', { class: 'btn', href: BASE + ZIP, download: ZIP }, 'ポータブル版 zip (約158MB)')),
      h('p', { class: 'muted small' }, 'Windows 10 / 11 (64bit) 用。管理者権限は不要で、ユーザーフォルダにインストールされます。')),
    section('インストール手順', h('div', { class: 'list' }, [
      '1. 上のボタンでインストーラーをダウンロードして開きます。',
      '2. 「WindowsによってPCが保護されました」と出たら「詳細情報」→「実行」を選びます。署名をしていないアプリのため出る表示です。',
      '3. 画面の案内に従って進めます。デスクトップとスタートメニューにショートカットができます。',
      '4. nice browserを起動し、アカウントでログインします。'
    ].map(t => h('div', h('span', { class: 't' }, t))))),
    section('アップデートとアンインストール',
      h('p', '新しいインストーラーを上書きでインストールすると更新できます。アンインストールは Windowsの設定 → アプリ から行えます。')),
    section('iPad / スマホ (ホーム画面に追加)',
      h('p', 'このサイトはアプリのようにホーム画面に追加できます。'),
      h('div', { class: 'list' }, [
        'iPad・iPhone: Safariの共有ボタン → 「ホーム画面に追加」',
        'Android: Chromeのメニュー → 「アプリをインストール」または「ホーム画面に追加」'
      ].map(t => h('div', h('span', { class: 't' }, t))))),
    section('アプリ版の使い方 (最初に1回)',
      h('p', 'ブラウザ版とアプリ版を同じアカウントで使うと、ブックマーク・履歴・パスワードが同期され、タブを相互に送れます。同期にはFirestoreのルール設定が必要です (「このアプリ」ページに手順があります)。'))
  );
}
