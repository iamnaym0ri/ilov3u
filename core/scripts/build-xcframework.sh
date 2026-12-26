#!/bin/sh
# Builds the Rust core for iOS and hands it to the ios/Core Swift package (ENCRYPTION.md §10):
#
#   ios/Core/Ilov3uCore.xcframework     one dynamic framework, two slices:
#                                         ios-arm64                      the iPhone
#                                         ios-arm64_x86_64-simulator     Intel and Apple-silicon Macs
#   ios/Core/Sources/Ilov3uKit/Ilov3uKit.swift   the uniffi Swift bindings (committed)
#
# The framework is a build output (git-ignored): run this before building the iOS app. The
# arm64-sim slice compiles on this Intel Mac but can't run here.
#
# The iPhone's slice carries its dSYM (setup 2h U3; the simulator's never ships, so it has none), so Apple's crash reports name the core's functions and
# lines: the release build keeps line tables (CARGO_PROFILE_RELEASE_DEBUG, for this script only;
# the shipped binary is stripped of them), dsymutil gathers them before the strip, and the archive
# takes the dSYM from the xcframework. Every path in it is mapped (/ilov3u/core, /cargo, /rustup);
# dsymutil runs on a copy outside the home folder (a dSYM's relocation file names the binary's
# path), and the script stops if this Mac's home folder is anywhere in a dSYM.
#
# Usage: sh core/scripts/build-xcframework.sh [--check-bindings]
#   --check-bindings   fail if the committed Swift bindings differ from freshly generated ones
#
# Needs cargo (core/rust-toolchain.toml) and Xcode's command-line tools.
set -eu

CORE=$(cd "$(dirname "$0")/.." && pwd)
ROOT=$(dirname "$CORE")
PKG="$ROOT/ios/Core"
NAME=Ilov3uCore
BUNDLE_ID=love.ilov3u.app.core
MIN_IOS=17.0
CHECK=0
[ "${1:-}" = "--check-bindings" ] && CHECK=1

cd "$CORE"
VERSION=$(cargo metadata --format-version 1 --no-deps --locked | node -e '
let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
  console.log(JSON.parse(s).packages.find((p) => p.name === "ilov3u-ffi").version);
});')

# Keep this Mac's paths out of the binary: panic locations name source files.
CARGO_HOME_DIR=${CARGO_HOME:-$HOME/.cargo}
RUSTUP_HOME_DIR=${RUSTUP_HOME:-$HOME/.rustup}
export RUSTFLAGS="--remap-path-prefix=$CORE=/ilov3u/core --remap-path-prefix=$CARGO_HOME_DIR=/cargo --remap-path-prefix=$RUSTUP_HOME_DIR=/rustup"
# The C the crates compile (SQLite, through rusqlite and the cc crate) the same way (phase 6b).
export CFLAGS="-ffile-prefix-map=$CORE=/ilov3u/core -ffile-prefix-map=$CARGO_HOME_DIR=/cargo"
export IPHONEOS_DEPLOYMENT_TARGET=$MIN_IOS
# Line tables for the dSYM (U3), left in the object files (unpacked) for dsymutil to gather below.
export CARGO_PROFILE_RELEASE_DEBUG=line-tables-only
export CARGO_PROFILE_RELEASE_STRIP=none
export CARGO_PROFILE_RELEASE_SPLIT_DEBUGINFO=unpacked
# dsymutil's copy of each binary: outside the home folder (the system's per-user temporary folder).
DSYM_WORK=$(mktemp -d "${TMPDIR:-/tmp}/ilov3u-core-dsym.XXXXXX")
case "$DSYM_WORK" in "$HOME"/*) echo "core: $DSYM_WORK is inside the home folder"; exit 1 ;; esac
trap 'rm -rf "$DSYM_WORK"' EXIT

for target in aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim; do
  echo "core: building ilov3u-ffi for $target"
  cargo build --locked --release -p ilov3u-ffi --target "$target"
done

STAGE="$CORE/build/xcframework"
rm -rf "$STAGE"
mkdir -p "$STAGE/bindings" "$STAGE/ios-arm64" "$STAGE/ios-simulator"

echo "core: generating the Swift bindings"
cargo run --locked -q -p uniffi-bindgen -- generate \
  --library "$CORE/target/aarch64-apple-ios/release/libilov3u_ffi.dylib" \
  --language swift --out-dir "$STAGE/bindings" > /dev/null
[ -f "$STAGE/bindings/$NAME.h" ] || { echo "core: uniffi wrote no $NAME.h"; exit 1; }
[ -f "$STAGE/bindings/Ilov3uKit.swift" ] || { echo "core: uniffi wrote no Ilov3uKit.swift"; exit 1; }

lipo -create \
  "$CORE/target/x86_64-apple-ios/release/libilov3u_ffi.dylib" \
  "$CORE/target/aarch64-apple-ios-sim/release/libilov3u_ffi.dylib" \
  -output "$STAGE/ios-simulator/libilov3u_ffi.dylib"
cp "$CORE/target/aarch64-apple-ios/release/libilov3u_ffi.dylib" "$STAGE/ios-arm64/libilov3u_ffi.dylib"

# One Ilov3uCore.framework per slice: the dylib renamed, its install name set, its dSYM made,
# local and debug symbols stripped, the uniffi header as the umbrella header, a module map, an
# Info.plist and its privacy manifest.
make_framework() {
  slice_dir=$1
  platform=$2
  fw="$slice_dir/$NAME.framework"
  mkdir -p "$fw/Headers" "$fw/Modules"
  mv "$slice_dir/libilov3u_ffi.dylib" "$fw/$NAME"
  install_name_tool -id "@rpath/$NAME.framework/$NAME" "$fw/$NAME" 2> /dev/null
  if [ "$platform" = iPhoneOS ]; then
  # The dSYM before the strip (U3): same UUIDs as the shipped binary (strip and codesign keep them).
  work="$DSYM_WORK/$(basename "$slice_dir")"
  mkdir -p "$work"
  cp "$fw/$NAME" "$work/$NAME"
  dsymutil "$work/$NAME" -o "$slice_dir/$NAME.framework.dSYM"
  [ -f "$slice_dir/$NAME.framework.dSYM/Contents/Resources/DWARF/$NAME" ] || { echo "core: dsymutil made no dSYM for $slice_dir"; exit 1; }
  if grep -rlF "$HOME" "$slice_dir/$NAME.framework.dSYM" > /dev/null; then
    echo "core: this Mac's home folder is in $NAME.framework.dSYM ($(grep -rlF "$HOME" "$slice_dir/$NAME.framework.dSYM" | sed "s|$slice_dir/||" | tr '\n' ' '))"
    exit 1
  fi
  fi
  strip -S -x "$fw/$NAME" 2> /dev/null
  cp "$STAGE/bindings/$NAME.h" "$fw/Headers/$NAME.h"
  # Its privacy manifest (phase 6b): what the core's own code touches (core/apple/PrivacyInfo.xcprivacy).
  cp "$CORE/apple/PrivacyInfo.xcprivacy" "$fw/PrivacyInfo.xcprivacy"
  cat > "$fw/Modules/module.modulemap" <<EOF
framework module $NAME {
  umbrella header "$NAME.h"
  export *
  module * { export * }
}
EOF
  cat > "$fw/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleExecutable</key><string>$NAME</string>
  <key>CFBundleIdentifier</key><string>$BUNDLE_ID</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleName</key><string>$NAME</string>
  <key>CFBundlePackageType</key><string>FMWK</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleSupportedPlatforms</key><array><string>$platform</string></array>
  <key>MinimumOSVersion</key><string>$MIN_IOS</string>
</dict>
</plist>
EOF
  plutil -lint -s "$fw/Info.plist"
  # install_name_tool and strip invalidate the linker's ad-hoc signature; Xcode re-signs on embed.
  codesign --force --sign - --timestamp=none "$fw/$NAME" 2> /dev/null
}
make_framework "$STAGE/ios-arm64" iPhoneOS
make_framework "$STAGE/ios-simulator" iPhoneSimulator

rm -rf "$STAGE/$NAME.xcframework"
xcodebuild -create-xcframework \
  -framework "$STAGE/ios-arm64/$NAME.framework" -debug-symbols "$STAGE/ios-arm64/$NAME.framework.dSYM" \
  -framework "$STAGE/ios-simulator/$NAME.framework" \
  -output "$STAGE/$NAME.xcframework" > /dev/null
# Nothing of this Mac's home folder in the shipped binaries either (the strip took the debug map).
if grep -rlF "$HOME" "$STAGE/$NAME.xcframework" > /dev/null; then
  echo "core: this Mac's home folder is in $(grep -rlF "$HOME" "$STAGE/$NAME.xcframework" | sed "s|$STAGE/||" | tr '\n' ' ')"
  exit 1
fi

# Hand over to the Swift package.
mkdir -p "$PKG/Sources/Ilov3uKit"
if [ $CHECK = 1 ]; then
  cmp -s "$STAGE/bindings/Ilov3uKit.swift" "$PKG/Sources/Ilov3uKit/Ilov3uKit.swift" ||
    { echo "core: ios/Core/Sources/Ilov3uKit/Ilov3uKit.swift is stale; run this script and commit it"; exit 1; }
else
  cp "$STAGE/bindings/Ilov3uKit.swift" "$PKG/Sources/Ilov3uKit/Ilov3uKit.swift"
fi
rm -rf "$PKG/$NAME.xcframework"
cp -R "$STAGE/$NAME.xcframework" "$PKG/$NAME.xcframework"

echo "core: $PKG/$NAME.xcframework (core $VERSION, iOS $MIN_IOS)"
for slice in "$PKG/$NAME.xcframework"/*/; do
  bin="$slice$NAME.framework/$NAME"
  [ -f "$bin" ] || continue
  printf 'core:   %-28s %8d bytes  %s\n' "$(basename "$slice")" "$(stat -f %z "$bin")" "$(lipo -archs "$bin")"
  for arch in $(lipo -archs "$bin"); do
    lipo -thin "$arch" "$bin" -output "$STAGE/thin" 2> /dev/null || cp "$bin" "$STAGE/thin"
    printf 'core:     %-26s %8d bytes\n' "$arch" "$(stat -f %z "$STAGE/thin")"
  done
done
rm -f "$STAGE/thin"
