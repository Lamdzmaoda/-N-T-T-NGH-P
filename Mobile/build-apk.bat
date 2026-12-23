@echo off
REM ============================================================
REM  Build APK release cho app MoniQ (chi kien truc arm64-v8a)
REM  Chay: nhap dup vao file nay, hoac go build-apk.bat
REM  Ket qua: D:\appchitieu\Chitieu.apk
REM ============================================================
setlocal

set "PROJECT=%~dp0"
set "SDK=%LOCALAPPDATA%\Android\Sdk"
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"

if not exist "%SDK%" (
  echo [LOI] Khong tim thay Android SDK tai: %SDK%
  pause
  exit /b 1
)
if not exist "%JAVA_HOME%\bin\java.exe" (
  echo [LOI] Khong tim thay JDK 21 tai: %JAVA_HOME%
  pause
  exit /b 1
)

set "ANDROID_HOME=%SDK%"
set "ANDROID_SDK_ROOT=%SDK%"

echo.
echo === Backend se nhung vao APK ===
findstr /B /C:"EXPO_PUBLIC_API_URL=" "%PROJECT%.env" 2>nul
if errorlevel 1 echo [CANH BAO] Khong thay EXPO_PUBLIC_API_URL trong Mobile\.env

echo.
echo === Kiem tra typecheck ===
pushd "%PROJECT%"
call npx tsc --noEmit
if errorlevel 1 (
  echo [LOI] Typecheck that bai. Dung build.
  popd
  pause
  exit /b 1
)
popd

echo.
echo === Build APK (co the mat 10-25 phut) ===
REM Xoa thu muc hay bi antivirus/process cu giu file gay loi "being used by another process"
if exist "%PROJECT%android\app\build\intermediates\merged_res" (
  rmdir /S /Q "%PROJECT%android\app\build\intermediates\merged_res" 2>nul
)
pushd "%PROJECT%android"
call gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=3 --console=plain
set "BUILD_RESULT=%errorlevel%"
popd

if not "%BUILD_RESULT%"=="0" (
  echo.
  echo [LOI] Build that bai. Xem log phia tren.
  pause
  exit /b 1
)

set "APK=%PROJECT%android\app\build\outputs\apk\release\app-release.apk"
set "OUT=%~dp0..\Chitieu.apk"

if not exist "%APK%" (
  echo [LOI] Khong tim thay APK: %APK%
  pause
  exit /b 1
)

copy /Y "%APK%" "%OUT%" >nul

echo.
echo ============================================================
echo  BUILD THANH CONG
echo  APK: %OUT%
echo ============================================================
echo  Cai len dien thoai: chep file Chitieu.apk sang may,
echo  mo file va cho phep "Cai tu nguon khong xac dinh".
echo ============================================================
pause
