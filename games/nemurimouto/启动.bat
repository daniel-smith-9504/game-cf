@echo off
chcp 65001 >nul
title Nemurimouto Offline Archive
cd /d "%~dp0"

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)
if not defined PY (
  echo.
  echo  [!] 未找到 Python 3。
  echo      请先到 https://www.python.org/downloads/ 安装，安装时勾选 "Add python.exe to PATH"。
  echo      或者安装 Node.js 后在本目录执行:  npx serve -l 8765 .
  echo.
  pause
  exit /b 1
)

set /a PORT=8765
:findport
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  set /a PORT+=1
  if %PORT% LEQ 8770 goto findport
  set /a PORT=8765
)

echo.
echo  ===============================================
echo    Nemurimouto 离线典藏版  -^>  http://127.0.0.1:%PORT%/
echo    保持本窗口开启；关闭窗口或按 Ctrl+C 即停止服务
echo  ===============================================
echo.
start "" "http://127.0.0.1:%PORT%/"
%PY% -m http.server %PORT% --bind 127.0.0.1
echo.
echo  服务已停止。
pause
