#!/bin/sh
# Rebuild the headless Blender toolchain in tools/.
#
# The workspace restore drops virtual environments, so tools/bpy313 must be
# rebuilt after a restore. tools/python, tools/libs and tools/py313.tar.gz
# survive. Run from the repo root: sh art/blender/setup.sh
set -e
cd "$(dirname "$0")/../.."

if [ ! -x tools/python/bin/python3 ]; then
  echo "no tools/python: download a standalone CPython 3.13 install_only tarball"
  echo "into tools/py313.tar.gz, then: tar xzf tools/py313.tar.gz -C tools"
  exit 1
fi

tools/python/bin/python3 -m venv tools/bpy313
tools/bpy313/bin/pip install -q --upgrade pip
tools/bpy313/bin/pip install -q bpy
tools/bpy313/bin/python -c "import bpy; print('bpy', bpy.app.version_string)"
