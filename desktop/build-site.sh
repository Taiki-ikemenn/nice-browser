#!/bin/sh
# サイト(ブラウザ版)をPCアプリ内にコピーする
set -e
cd "$(dirname "$0")"
rm -rf site && mkdir site
cp -r ../index.html ../manifest.webmanifest ../sw.js ../css ../js ../icons site/
