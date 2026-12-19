#!/usr/bin/env bash
# Nemurimouto Offline Archive - local static server launcher (macOS / Linux)
cd "$(dirname "$0")" || exit 1
PY=""
if command -v python3 >/dev/null 2>&1; then PY="python3"; elif command -v python >/dev/null 2>&1; then PY="python"; fi
if [ -z "$PY" ]; then
  echo "[!] 未找到 Python 3，请先安装 python3，或用任意静态服务器托管本目录。"
  exit 1
fi
PORT=8765
for p in 8765 8766 8767 8768 8769 8770; do
  if ! (exec 3<>"/dev/tcp/127.0.0.1/$p") 2>/dev/null; then PORT=$p; break; fi
done
echo "==============================================="
echo "  Nemurimouto 离线典藏版  ->  http://127.0.0.1:$PORT/"
echo "  按 Ctrl+C 停止服务器"
echo "==============================================="
(
  sleep 1
  if command -v open >/dev/null 2>&1; then open "http://127.0.0.1:$PORT/" >/dev/null 2>&1
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "http://127.0.0.1:$PORT/" >/dev/null 2>&1
  fi
) &
exec "$PY" -m http.server "$PORT" --bind 127.0.0.1
