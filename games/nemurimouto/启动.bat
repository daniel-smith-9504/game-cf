@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8137
echo Nemurimouto Web Remake -^> http://127.0.0.1:%PORT%/
start "" http://127.0.0.1:%PORT%/
where python >nul 2>nul && (python -m http.server %PORT%) || (where py >nul 2>nul && (py -3 -m http.server %PORT%) || (echo 未找到 Python，请安装 Python 3 后重试 & pause))
