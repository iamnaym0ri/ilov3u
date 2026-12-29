#!/bin/sh
# Starts mochi in its container (Dockerfile). A new volume belongs to root: it's given to the user "node", and mochi runs
# as that user. `exec`: a stop from outside reaches mochi itself, which then writes down where it was.
set -e
DIR="${DEMO_PARTNER_DIR:-/data}"
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$DIR"
  chown -R node:node "$DIR"
  exec setpriv --reuid=node --regid=node --init-groups node tools/demo-partner/mochi.mjs
fi
exec node tools/demo-partner/mochi.mjs
