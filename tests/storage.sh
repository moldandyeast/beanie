#!/bin/bash
set -eu
export BEANIE_QA_ID="session-$(uuidgen)"
bash tests/native.sh
node tests/native.cjs --reopen
node tests/server.cjs
export BEANIE_QA_ID="invalid-$(uuidgen)"
mkdir -p "build/QA-$BEANIE_QA_ID"
file="build/QA-$BEANIE_QA_ID/projects.json"
printf '%s' 'invalid-json' > "$file"
node tests/native.cjs --corrupt
node tests/server.cjs
test "$(cat "$file")" = invalid-json
echo 'PASS unreadable data preserved byte for byte'
