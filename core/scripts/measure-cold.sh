#!/bin/sh
# Peak memory and time to process one application message from a cold store, on this Mac
# (ENCRYPTION.md §6: a first number for the notification extension's budget; the iPhone sign-off
# measures the real one). Release profile, as the framework ships. Each run copies a fresh store,
# so every run processes the same message from the same state.
#
# Usage: sh core/scripts/measure-cold.sh [runs]   (default 5)
set -eu

CORE=$(cd "$(dirname "$0")/.." && pwd)
RUNS=${1:-5}
WORK=$(mktemp -d "${TMPDIR:-/tmp}/ilov3u-measure.XXXXXX")
trap 'rm -rf "$WORK"' EXIT

(cd "$CORE" && cargo build --locked --release -p ilov3u-mls --example cold_message --quiet)
BIN="$CORE/target/release/examples/cold_message"
"$BIN" setup "$WORK/setup"

peak() { grep -E "$1" "$2" | awk '{print $1}'; }

/usr/bin/time -l "$BIN" noop 2> "$WORK/noop.txt"
echo "baseline (empty run): max RSS $(peak 'maximum resident set size' "$WORK/noop.txt") B, peak footprint $(peak 'peak memory footprint' "$WORK/noop.txt") B"

i=1
while [ "$i" -le "$RUNS" ]; do
  rm -rf "$WORK/run"
  cp -R "$WORK/setup" "$WORK/run"
  /usr/bin/time -l "$BIN" open "$WORK/run" > "$WORK/out.txt" 2> "$WORK/time.txt"
  echo "run $i: $(cat "$WORK/out.txt"); max RSS $(peak 'maximum resident set size' "$WORK/time.txt") B, peak footprint $(peak 'peak memory footprint' "$WORK/time.txt") B, wall $(grep -E ' real ' "$WORK/time.txt" | awk '{print $1}') s"
  i=$((i + 1))
done
