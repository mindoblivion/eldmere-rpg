#!/bin/sh
# Eldmere release gate — one command, one status table.
# Run from anywhere: sh scripts/release-gate.sh
#
# Reports Passed / Failed / Not run / Blocked per step. A green run here is a
# LOCAL headless run only: it is not CI, and it is not a device test.

set -u
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LOGDIR="${TMPDIR:-/tmp}"
# Shared env: X11 libs for headless Chromium (test:perf) and for Blender.
if [ -f "$ROOT/tools/bpy.env" ]; then . "$ROOT/tools/bpy.env"; fi
FAILED=0
ROWS=""

row() { # name, status, detail
  printf '%-24s %-8s %s\n' "$1" "$2" "$3"
}

run() { # name, dir, command
  name="$1"; dir="$2"; cmd="$3"
  safe="$(printf '%s' "$name" | tr ' :' '__')"
  log="$LOGDIR/eldmere-gate-$safe.log"
  if (cd "$ROOT/$dir" && sh -c "$cmd") > "$log" 2>&1; then
    row "$name" "PASSED" "$(tail -n 1 "$log" | cut -c1-76)"
  else
    FAILED=1
    row "$name" "FAILED" "see $log"
  fi
}

echo "Eldmere release gate — local headless run, $(date -u +%Y-%m-%dT%H:%MZ)"
echo "commit: $(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
echo

row "step" "status" "detail"
row "----" "------" "------"

if ! command -v python3 >/dev/null 2>&1; then
  row "art budget" "BLOCKED" "python3 not found"
else
  run "art budget" "." "python3 scripts/art-pipeline.py --check"
fi

if [ ! -d "$ROOT/web/node_modules" ]; then
  row "typecheck" "BLOCKED" "web/node_modules missing — run: cd web && npm ci"
  row "build" "BLOCKED" "web/node_modules missing"
  row "test:all" "BLOCKED" "web/node_modules missing"
  row "test:perf" "BLOCKED" "web/node_modules missing"
else
  run "typecheck" "web" "npx tsc --noEmit && npx tsc --noEmit -p tsconfig.test.json"
  run "build" "web" "npm run build"
  run "test:all" "web" "npm run test:all"
  run "test:perf" "web" "npm run test:perf"
fi

echo
row "CI (GitHub Actions)" "NOT RUN" "not a CI run; local result only"
row "device test" "NOT RUN" "needs a real Android phone + signed build"
row "store/console" "NOT RUN" "Walter gate: keystore, Console forms, closed test"
echo

if [ "$FAILED" -ne 0 ]; then
  echo "GATE: FAILED — fix the failing rows above before any placement."
  exit 1
fi
echo "GATE: all local checks passed. Device, CI and store gates stay open."
