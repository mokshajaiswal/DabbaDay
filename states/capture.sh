#!/bin/sh
# Photographs every state in states.js into states/shots/. Pass ids to redo only those.
# Needs the board's server running; set BASE if it isn't on port 8081.
cd "$(dirname "$0")"
BASE=${BASE:-http://127.0.0.1:8081}
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ids=${*:-$(grep -oE "^    \['[a-z-]+'" states.js | tr -d "[' ")}
for id in $ids; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --force-device-scale-factor=2 --window-size=500,852 \
    --virtual-time-budget=20000 --screenshot="$PWD/shots/$id.png" "$BASE/states/capture.html?id=$id" 2>/dev/null
  sips -c 1704 788 "shots/$id.png" >/dev/null
  echo "$id"
done
