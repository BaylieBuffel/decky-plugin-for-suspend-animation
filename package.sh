#!/bin/sh
# Bundles the built plugin into a zip that Decky can install.
set -e
cd "$(dirname "$0")"
name=full-suspend-animation
rm -rf out
mkdir -p "out/$name/dist"
cp plugin.json package.json README.md LICENSE "out/$name/"
cp dist/index.js "out/$name/dist/"
(cd out && zip -qr "$name.zip" "$name")
echo "out/$name.zip"
