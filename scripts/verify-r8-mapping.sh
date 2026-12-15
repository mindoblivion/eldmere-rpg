#!/usr/bin/env bash
set -euo pipefail

mapping="${1:-app/build/outputs/mapping/release/mapping.txt}"
if [[ ! -s "$mapping" ]]; then
  echo "R8 mapping file missing: $mapping" >&2
  exit 1
fi

grep -Fq 'com.phatass.eldmere.MainActivity -> com.phatass.eldmere.MainActivity:' "$mapping" || {
  echo "MainActivity was renamed by R8; Android launcher configuration may break." >&2
  exit 1
}
grep -Fq 'com.phatass.eldmere.MainActivity$SaveBridge -> com.phatass.eldmere.MainActivity$SaveBridge:' "$mapping" || {
  echo "SaveBridge was renamed by R8; JavaScript bridge lookup may break." >&2
  exit 1
}
echo "R8 SaveBridge mapping entries:"
grep -E 'SaveBridge|exportSave' "$mapping" || true
grep -Eq '^[[:space:]]+[0-9]+:[0-9]+:void exportSave\(java\.lang\.String,java\.lang\.String\):[0-9]+(:[0-9]+)? -> exportSave$' "$mapping" || {
  echo "SaveBridge.exportSave was renamed or removed by R8; save export from WebView may break." >&2
  exit 1
}

grep -Eq '^[[:space:]]+[0-9]+:[0-9]+:void ready\(\):[0-9]+(:[0-9]+)? -> ready$' "$mapping" || {
  echo "SaveBridge.ready was renamed or removed by R8; the emulator smoke cannot see the page render." >&2
  exit 1
}
grep -Eq '^[[:space:]]+[0-9]+:[0-9]+:void exitToDesktop\(\):[0-9]+(:[0-9]+)? -> exitToDesktop$' "$mapping" || {
  echo "SaveBridge.exitToDesktop was renamed or removed by R8; Save and exit may break." >&2
  exit 1
}

echo "R8 mapping preserves MainActivity, SaveBridge and the exportSave, ready and exitToDesktop JavaScript bridges."
