# nice browser

Chrome のようなブラウザ「nice browser」。**ブラウザ版(このサイト)** と **PC版(Windowsアプリ)** があり、同じアカウントでつながります。

- ブラウザ版: `index.html` を GitHub Pages などで公開するとそのまま使えます(iPad の Safari では「ホーム画面に追加」で全画面アプリになります)。
- PC版: `desktop/` (Electron)。ブラウザ版サイトがホームページで、ほかのサイトもすべてアプリ内のタブで開きます。

## 主な機能(全部で 260 以上。アプリ内の「?」→機能一覧)

- 調べる: ウェブ検索 / 画像 / AI(Gemini) / マップ / YouTube / Wikipedia / ニュース / 天気 / 翻訳
- ホーム: 時計・クイックリンク・天気・ニュース・メモ・ToDo・カレンダー・壁紙・テーマ
- ブックマーク・履歴・パスワード(マスターパスフレーズで暗号化)
- アカウント同期 / 他の端末へページを送る(PC ↔ iPad ↔ スマホ)
- ツール 30 種(電卓・単位換算・QR・タイマー など)
- PC版: タブ、アドレスバー、戻る/進む/再読み込み、ブックマーク★、パスワード保存と自動入力、ダウンロード管理(保存先をパスで指定)、広告ブロック、プライベートウィンドウ ほか

## はじめに(1回だけ)

アカウント同期は Firebase(たいアカウントと同じプロジェクト `tai-account`)を使います。Firestore のルールに次の1ブロックを追加して「公開」してください。

```
match /users/{uid}/nb/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

(`match /databases/{database}/documents { ... }` の中に入れます。アプリ内「?」画面にも同じ内容があります。)

## APIキー(必要な機能を開いたときだけ尋ねます)

- AI: Google AI Studio の Gemini API キー
- YouTube 検索: YouTube Data API v3 のキー(キーなしでも URL を貼れば再生できます)
- Google 検索をサイト内に表示: Programmable Search Engine の ID(cx)。設定画面で入力

## PC版の使い方

1. `nice-browser-windows.zip` を展開
2. `nice-browser.exe` を起動

開発・ビルド:

```
cd desktop
npm install          # electron を取得
sh build-site.sh     # ブラウザ版サイトを desktop/site にコピー
npx electron .       # 起動
sh make-windows.sh   # Windows 用 zip を作成(dist/)
```

## 仕組み

PC版はアプリ内で `http://localhost:38417` にブラウザ版サイトを配信し、それをホームページとして表示します。タブ・ツールバーは `desktop/shell/`、ページ表示は Electron の `<webview>` です。ホームページと上部のツールバーは同じオリジンなので、ログイン状態・ブックマーク・パスワードのロック解除を共有します。

## 注意

- PC版は Google ログインのポップアップに対応していません(メールでログイン)。
- 広告ブロックは主要な広告配信ドメインの簡易リストです。
- パスワードのマスターパスフレーズは保存されません。忘れると復元できません。
