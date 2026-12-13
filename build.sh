#!/bin/bash
set -eu
cd "$(dirname "$0")"
app=build/Beanie.app
dest="$app/Contents"
mkdir -p "$dest/MacOS" build/Modules
cp Info.plist "$dest/"
cp -R Resources "$dest/"
export CLANG_MODULE_CACHE_PATH="$PWD/build/Modules"
for src in main mcp; do
  binary=Beanie
  if [ "$src" = mcp ]; then binary=beanie-mcp; fi
  xcrun swiftc -sdk "$(xcrun --show-sdk-path)" -target arm64-apple-macosx13.0 -module-cache-path "$PWD/build/Modules" "$src.swift" -o "$dest/MacOS/$binary"
done
codesign -f -s - "$dest/MacOS/beanie-mcp"
codesign -f -s - "$app"
codesign --verify --deep --strict "$app"
