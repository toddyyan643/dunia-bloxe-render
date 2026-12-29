#!/bin/bash
# Bundle ulang contoh setelah entry.ts diedit. Pakai: bash build.sh [folderContoh]
set -e
cd "$(dirname "$0")"
DIR="${1:-contoh/guru}"
npx esbuild "$DIR/entry.ts" --bundle --format=iife --outfile="$DIR/bundle.js"
echo "BUNDLE BERES: $DIR/bundle.js"
