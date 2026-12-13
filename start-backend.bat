@echo off
REM ============================================================
REM  Chay backend MoniQ (Spring Boot) tren cong 8083
REM  Chay: nhap dup vao file nay
REM  Yeu cau: Docker Desktop dang chay (pft_mysql, pft_qdrant)
REM ============================================================
setlocal

set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
cd /d "%~dp0Backend"

if not exist "%JAVA_HOME%\bin\java.exe" (
  echo [LOI] Khong tim thay JDK 21 tai: %JAVA_HOME%
  pause
  exit /b 1
)

echo === Kiem tra Docker (MySQL + Qdrant) ===
docker ps --format "{{.Names}}" 2>nul | findstr /C:"pft_mysql" >nul
if errorlevel 1 (
  echo [CANH BAO] Khong thay container pft_mysql. Hay mo Docker Desktop
  echo            va chay: docker compose up -d
  echo.
)

echo === Khoi dong backend tren cong 8083 ===
echo    Giu cua so nay mo trong khi dung app. Ctrl+C de tat.
echo.

call mvnw.cmd spring-boot:run "-Dspring-boot.run.jvmArguments=-Xms128m -Xmx768m"

echo.
echo === Backend da dung ===
pause
