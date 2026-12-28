#!/bin/sh
# Rebuild the headless Blender toolchain in tools/.
#
# The workspace restore drops tools/ (it is gitignored), so run this from the
# repo root after a restore: sh art/blender/setup.sh
#
# Steps:
#  1. tools/python  — standalone CPython 3.13 (install_only tarball, x86_64)
#  2. tools/bpy313  — venv with the `bpy` wheel (Blender 5.x as a module)
#  3. tools/libs    — X11/GL shared libs Blender needs (extracted .deb files,
#                     no root needed; Ubuntu 24.04 noble pool)
#  4. tools/bpy.env — LD_LIBRARY_PATH to source before running render scripts
set -e
cd "$(dirname "$0")/../.."
ROOT="$(pwd)"
mkdir -p tools

PY_URL="${PY_URL:-https://github.com/astral-sh/python-build-standalone/releases/download/20261215/cpython-3.13.18%2B20261215-x86_64-unknown-linux-gnu-install_only.tar.gz}"

if [ ! -x tools/python/bin/python3 ]; then
  echo "== fetching standalone CPython 3.13"
  curl -sSL -o tools/py313.tar.gz "$PY_URL"
  tar xzf tools/py313.tar.gz -C tools
fi

if [ ! -x tools/bpy313/bin/python ]; then
  echo "== creating tools/bpy313 and installing bpy (large download)"
  tools/python/bin/python3 -m venv tools/bpy313
  tools/bpy313/bin/pip install -q --upgrade pip
  tools/bpy313/bin/pip install -q bpy
fi

if [ ! -f tools/libs/usr/lib/x86_64-linux-gnu/libX11.so.6 ]; then
  echo "== fetching X11/GL libs into tools/libs"
  mkdir -p tools/debs tools/libs
  curl -sS -m 90 -o tools/debs/Packages.gz \
    http://archive.ubuntu.com/ubuntu/dists/noble/main/binary-amd64/Packages.gz
  gzip -dc tools/debs/Packages.gz > tools/debs/Packages.txt
  # Blender (bpy) needs X11/GL; headless Chromium (test:perf) needs GLib/NSS.
  for p in libx11-6 libxext6 libxrender1 libxfixes3 libxi6 libsm6 libice6 \
           libxkbcommon0 libgl1 libglx0 libopengl0 libglvnd0 libxcb1 \
           libxau6 libxdmcp6 libbsd0 libmd0 \
           libxcomposite1 libxdamage1 libxrandr2 libasound2t64 libatk1.0-0t64 \
           libatk-bridge2.0-0t64 libatspi2.0-0t64 libdbus-1-3 libgbm1 \
           libglib2.0-0t64 libnspr4 libnss3 libcups2t64 libcairo2 \
           libpango-1.0-0 libpangocairo-1.0-0 libdrm2 libexpat1 \
           libwayland-server0 libwayland-client0 libxcb-randr0 libxcb-shm0 \
           libxcb-xfixes0 libxcb-shape0 libxcb-render0 libxcb-glx0 \
           libxcb-present0 libxcb-sync1 libxshmfence1 \
           libfontconfig1 libfreetype6 fonts-dejavu-core libpng16-16t64; do
    line=$(awk -v pkg="$p" 'BEGIN{RS="";FS="\n"}
      $0 ~ "^Package: "pkg"\n" {for(i=1;i<=NF;i++) if($i ~ /^Filename: /) print substr($i,11)}' \
      tools/debs/Packages.txt | head -1)
    if [ -n "$line" ]; then
      curl -sS -m 60 -o "tools/debs/$p.deb" "http://archive.ubuntu.com/ubuntu/$line"
      dpkg-deb -x "tools/debs/$p.deb" tools/libs
    else
      echo "   (missing in noble/main: $p — skipped)"
    fi
  done
fi

mkdir -p /tmp/xdg-runtime
cat > tools/fonts.conf <<EOF
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>$ROOT/tools/libs/usr/share/fonts</dir>
  <cachedir>/tmp/fontconfig-cache</cachedir>
</fontconfig>
EOF
cat > tools/bpy.env <<EOF
# source this before running Blender or test:perf from the repo:
#   . tools/bpy.env
#   tools/bpy313/bin/python art/blender/render_prop.py ...
#   cd web && npm run test:perf
export LD_LIBRARY_PATH="$ROOT/tools/libs/usr/lib/x86_64-linux-gnu:\${LD_LIBRARY_PATH:-}"
export FONTCONFIG_FILE="$ROOT/tools/fonts.conf"
export XDG_RUNTIME_DIR="/tmp/xdg-runtime"
EOF

. tools/bpy.env
tools/bpy313/bin/python -c "import bpy; print('bpy', bpy.app.version_string)"
# Headless Chromium for npm run test:perf (playwright browsers live in the user cache).
if [ ! -d "$HOME/.cache/ms-playwright" ]; then
  echo "== installing Playwright Chromium (needed by npm run test:perf)"
  (cd web && npx playwright install chromium)
fi
echo "OK — run: . tools/bpy.env && tools/bpy313/bin/python art/blender/render_prop.py ..."
