#!/usr/bin/env bash
# Usage: tools/wasm/build.sh /path/to/delve /path/to/unravel-marshal-ui
# Use clean checkouts of 73c254886593e9e4599981cae370a42259632690 (Delve)
# and a12961d7388c04c097039d598d1b5b2124cb59ee (UI). Run make web-deps
# in Delve first to get its pinned raylib and Emscripten 7.0.5.
set -eo pipefail
here=$(cd "$(dirname "$0")" && pwd)
ui=$(realpath "$2")
out="$here/../../static/play"
delve=$(realpath "$1")
source "$delve/vendor/emsdk/emsdk_env.sh"
# Apply blog-only changes to temporary sources, never to the project trees.
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
cp -R "$delve"/{src,web,Makefile} "$ui/marshal_raylib_demo.c" "$work/"
ln -s "$delve/vendor" "$work/vendor"
cd "$work"
patch --batch -p0 < "$here/browser.patch"
make -j3 web
mkdir -p "$out/delve" "$out/marshal"
cp build/web/index.{js,wasm} "$out/delve/"
# Compile the same set of core files as the desktop UI, without its dlopen host.
core=$(make -s -C "$ui" --eval='web-sources:;@echo $(CORE_SRCS)' web-sources)
args=()
for file in $core; do args+=("$ui/$file"); done
emcc -O2 -std=gnu99 -w -DPLATFORM_WEB -Ivendor/raylib/src -I"$ui" \
  marshal_raylib_demo.c "$here/marshal_web.c" "${args[@]}" \
  build/web/libraylib.web.a -sUSE_GLFW=3 -sALLOW_MEMORY_GROWTH=1 \
  -sINITIAL_MEMORY=67108864 -sSTACK_SIZE=2097152 -sFORCE_FILESYSTEM=1 \
  -o "$out/marshal/index.js"
