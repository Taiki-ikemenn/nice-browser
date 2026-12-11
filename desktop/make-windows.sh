#!/bin/sh
# Windows用の配布zipを作る。Electron(win32-x64)のzipを取得して nice-browser.exe + resources/app を組み立てる。
set -e
cd "$(dirname "$0")"
V=$(node -p "require('./node_modules/electron/package.json').version")
W=/tmp/nbwin; rm -rf "$W"; mkdir -p "$W" ../dist
[ -f /tmp/elwin/win.zip ] || { mkdir -p /tmp/elwin; curl -sL -o /tmp/elwin/win.zip "https://github.com/electron/electron/releases/download/v$V/electron-v$V-win32-x64.zip"; }
unzip -q /tmp/elwin/win.zip -d "$W/nice-browser"
mv "$W/nice-browser/electron.exe" "$W/nice-browser/nice-browser.exe"
rm -f "$W/nice-browser/resources/default_app.asar"
sh build-site.sh
A="$W/nice-browser/resources/app"; mkdir -p "$A"
cp main.js preload-shell.js preload-guest.js "$A/"
node -e "const p=require('./package.json');delete p.devDependencies;p.productName='nice browser';require('fs').writeFileSync('$A/package.json',JSON.stringify(p,null,1))"
cp -r site shell "$A/"
cp ../README.md "$W/nice-browser/README.md"
cat > "$W/nice-browser/はじめにお読みください.txt" <<'TXT'
nice browser (PC版)

1. このフォルダごと好きな場所に置きます(例: C:\Apps\nice-browser)
2. nice-browser.exe をダブルクリック
   (初回は「WindowsによってPCが保護されました」と出たら「詳細情報」→「実行」)
3. 右上の人型ボタンからログインすると、iPadのブラウザ版と同期します

ダウンロードの保存先・広告ブロックなどは 設定 画面(メニュー ⋮ → 設定)で変えられます。
iPad側はブラウザ版サイトを開いて「共有 → ホーム画面に追加」で使えます。
TXT
rm -f ../dist/nice-browser-windows.zip
(cd "$W" && zip -q -r -9 "$OLDPWD/../dist/nice-browser-windows.zip" nice-browser)
ls -la ../dist
