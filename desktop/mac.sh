#!/bin/bash
set -eu
node desktop/prepare.mjs
base=dist/image/Thinkle.app/Contents
mkdir -p "$base/MacOS" "$base/Resources"
mkdir -p "$base/Resources/game"
cp -R dist/game/. "$base/Resources/game/"
cp desktop/Thinkle.icns "$base/Resources/"
swiftc desktop/Mac.swift -o "$base/MacOS/Thinkle"
cat > "$base/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Thinkle</string>
<key>CFBundleIdentifier</key><string>io.github.gcb2018.thinkle</string>
<key>CFBundleIconFile</key><string>Thinkle.icns</string>
<key>CFBundleName</key><string>Thinkle</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>2</string>
<key>CFBundleShortVersionString</key><string>1.0.0</string>
</dict></plist>
PLIST
codesign --force --deep --sign - dist/image/Thinkle.app
codesign --verify --deep dist/image/Thinkle.app
ln -sfn /Applications dist/image/Applications
hdiutil create -ov -format UDZO -volname Thinkle -srcfolder dist/image "dist/Thinkle-macOS-$(uname -m).dmg"
