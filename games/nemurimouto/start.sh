#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT=8137
echo "Nemurimouto Web Remake → http://127.0.0.1:$PORT/"
( sleep 1; (command -v xdg-open >/dev/null && xdg-open "http://127.0.0.1:$PORT/") || (command -v open >/dev/null && open "http://127.0.0.1:$PORT/") >/dev/null 2>&1 ) &
exec python3 -m http.server $PORT --bind 127.0.0.1
