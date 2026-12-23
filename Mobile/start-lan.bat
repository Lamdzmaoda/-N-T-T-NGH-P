@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

echo [1/3] Dang tim IP LAN cua Wi-Fi...
set "TMPIP=%TEMP%\expo_lan_ip.txt"
powershell -NoProfile -Command "Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi' -ErrorAction SilentlyContinue | Where-Object IPAddress -NotLike '169.254.*' | Select-Object -First 1 -ExpandProperty IPAddress | Set-Content -LiteralPath '%TMPIP%' -Encoding ascii"
set "LANIP="
if exist "%TMPIP%" set /p LANIP=<"%TMPIP%"
del "%TMPIP%" >nul 2>&1

if "%LANIP%"=="" (
  echo    Khong tim thay IP Wi-Fi. Kiem tra ket noi Wi-Fi roi chay lai.
  pause
  exit /b 1
)
echo    IP Wi-Fi: %LANIP%

echo [2/3] Dat bien moi truong cho phien chay nay...
set "REACT_NATIVE_PACKAGER_HOSTNAME=%LANIP%"
set "EXPO_PUBLIC_API_URL=http://%LANIP%:8083/api"
echo    API: %EXPO_PUBLIC_API_URL%

echo [3/3] Khoi dong Metro (LAN)...
echo    Tren dien thoai: mo Expo Go, quet QR co dang exp://%LANIP%:8081
echo.
call npx expo start --lan
