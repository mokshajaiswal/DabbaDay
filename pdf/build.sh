#!/bin/sh
# Prints pdf/layout.html to pdf/DabbaDay-design-journey.pdf with headless Chrome.
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf="$PWD/DabbaDay-design-journey.pdf" "file://$PWD/layout.html" 2>/dev/null
