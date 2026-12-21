#!/bin/sh
# Prints pdf/layout.html to pdf/DabbaDay-process-book-layout.pdf with headless Chrome.
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --virtual-time-budget=8000 --print-to-pdf="$PWD/DabbaDay-process-book-layout.pdf" "file://$PWD/layout.html" 2>/dev/null
