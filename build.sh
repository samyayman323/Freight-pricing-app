#!/bin/sh
# Assemble the single-file app: index.html
cd "$(dirname "$0")"
cat src/01-head.html src/02-data.js src/02b-logo.js src/03-core.js src/03b-arabic.js src/04-ui.js src/05-editor.js src/06-parse-pdf.js src/07-pages.js src/08-settings.js > index.html
echo "built index.html ($(wc -c < index.html) bytes)"
mkdir -p deploy && cp index.html deploy/index.html
echo "deploy/index.html ready for upload"
